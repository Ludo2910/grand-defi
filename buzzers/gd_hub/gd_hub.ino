/*
  Le Grand Défi : la centrale (6e carte ESP32-C3 SuperMini, sans bouton, alimentée en USB-C)

  Rôle : elle reçoit les appuis des 5 buzzers par radio (ESP-NOW), retient le PREMIER,
  prévient tout le monde, et parle au téléphone de l'admin en Bluetooth (BLE).

  Réglages dans l'IDE Arduino : voir README.md (USB CDC On Boot : Enabled, partition « Huge APP »).
*/

#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include "protocol.h"
#include "arbiter.h"

static const uint8_t RADIO_CHANNEL = 1;
static const uint8_t BCAST[6] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};
static const int PIN_STATUS_LED = 8;  // petite LED bleue de la carte (allumée quand le niveau est BAS)

static gd::HubArbiter arbiter;

// ---- File des paquets reçus par radio (la radio écrit, loop() lit) ----------
static const int QN = 32;
static gd::Packet queue_[QN];
static volatile uint8_t qHead = 0, qTail = 0;
static portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;

#if ESP_ARDUINO_VERSION_MAJOR >= 3
static void onRecv(const esp_now_recv_info_t* info, const uint8_t* data, int len) {
#else
static void onRecv(const uint8_t* mac, const uint8_t* data, int len) {
#endif
  gd::Packet p;
  if (!gd::parsePacket(data, len, p) || p.type == gd::PKT_STATE) return;
  portENTER_CRITICAL(&mux);
  uint8_t next = (qHead + 1) % QN;
  if (next != qTail) { queue_[qHead] = p; qHead = next; }
  portEXIT_CRITICAL(&mux);
}

static bool popPacket(gd::Packet& out) {
  bool ok = false;
  portENTER_CRITICAL(&mux);
  if (qTail != qHead) { out = queue_[qTail]; qTail = (qTail + 1) % QN; ok = true; }
  portEXIT_CRITICAL(&mux);
  return ok;
}

// ---- Commandes reçues du téléphone (Bluetooth) ----------------------------
static volatile bool cmdNew = false;
static volatile uint8_t cmdType = gd::CMD_NONE, cmdTeam = gd::NO_TEAM;

// ---- Bluetooth ------------------------------------------------------------
static BLECharacteristic* evtChar = nullptr;
static volatile bool bleConnected = false;
static volatile bool bleJustConnected = false;

class ServerCB : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { bleConnected = true; bleJustConnected = true; }
  void onDisconnect(BLEServer*) override { bleConnected = false; BLEDevice::startAdvertising(); }
};

class CmdCB : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) override {
    auto v = c->getValue();
    gd::Command cmd = gd::parseCommand(v.c_str(), v.length());
    if (cmd.type != gd::CMD_NONE) { cmdType = cmd.type; cmdTeam = cmd.team; cmdNew = true; }
  }
};

static void notifyPhone(uint32_t now) {
  if (!evtChar) return;
  char line[24];
  int n = gd::formatState(line, sizeof line, arbiter.state, arbiter.winner, arbiter.onlineMask(now));
  evtChar->setValue(reinterpret_cast<uint8_t*>(line), n);
  if (bleConnected) evtChar->notify();
}

// ---- Diffusion de l'état aux buzzers ----------------------------------------
static uint8_t burstLeft = 0;
static uint32_t nextBurstAt = 0;

static void broadcastState(uint32_t now) {
  gd::Packet p = gd::makePacket(gd::PKT_STATE, arbiter.winner, arbiter.changes,
                                arbiter.state, arbiter.onlineMask(now));
  esp_now_send(BCAST, reinterpret_cast<const uint8_t*>(&p), sizeof(p));
}

// Après un changement : l'état part tout de suite, puis 2 fois encore (10 ms et 30 ms plus tard).
static void stateChanged(uint32_t now) {
  broadcastState(now);
  burstLeft = 2; nextBurstAt = now + 10;
  notifyPhone(now);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_STATUS_LED, OUTPUT);
  digitalWrite(PIN_STATUS_LED, HIGH);

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  esp_wifi_set_channel(RADIO_CHANNEL, WIFI_SECOND_CHAN_NONE);
  if (esp_now_init() != ESP_OK) { Serial.println("ESP-NOW : echec"); delay(3000); ESP.restart(); }
  esp_now_register_recv_cb(onRecv);
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, BCAST, 6);
  peer.channel = RADIO_CHANNEL;
  peer.ifidx = WIFI_IF_STA;
  peer.encrypt = false;
  esp_now_add_peer(&peer);

  BLEDevice::init(GD_BLE_NAME);
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new ServerCB());
  BLEService* service = server->createService(GD_BLE_SERVICE_UUID);
  evtChar = service->createCharacteristic(GD_BLE_EVT_UUID,
              BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  evtChar->addDescriptor(new BLE2902());
  BLECharacteristic* cmdChar = service->createCharacteristic(GD_BLE_CMD_UUID,
              BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  cmdChar->setCallbacks(new CmdCB());
  service->start();
  BLEAdvertising* adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(GD_BLE_SERVICE_UUID);
  adv->setScanResponse(true);
  BLEDevice::startAdvertising();

  uint32_t now = millis();
  notifyPhone(now);
  Serial.println("Centrale prete. Bluetooth : " GD_BLE_NAME);
}

void loop() {
  uint32_t now = millis();

  // 1. Paquets des buzzers
  gd::Packet p;
  while (popPacket(p)) {
    if (p.type == gd::PKT_HELLO) {
      arbiter.onHello(p.team, now);
    } else if (p.type == gd::PKT_PRESS) {
      if (arbiter.onPress(p.team, p.seq, now)) {
        Serial.printf("Appui gagnant : equipe %u\n", p.team);
        stateChanged(now);
      }
    }
  }

  // 2. Ordres du téléphone
  if (cmdNew) {
    uint8_t t = cmdType, team = cmdTeam;
    cmdNew = false;
    if (t == gd::CMD_REARM) arbiter.rearm();
    else if (t == gd::CMD_CLOSE) arbiter.close();
    else if (t == gd::CMD_TEST) arbiter.forceWinner(team);
    Serial.printf("Commande %u equipe %u\n", t, team);
    stateChanged(now);
  }

  // 3. Répétitions rapides après un changement
  if (burstLeft && gd::reached(now, nextBurstAt)) {
    broadcastState(now);
    burstLeft--; nextBurstAt = now + 20;
  }

  // 4. Rappel de l'état toutes les 0,5 s (un buzzer qui a raté un message se remet à jour)
  static uint32_t lastState = 0;
  if ((uint32_t)(now - lastState) >= gd::STATE_MS) { lastState = now; broadcastState(now); }

  // 5. Téléphone : nouvelle connexion, puis état + buzzers en ligne toutes les 2 s
  static uint32_t lastPhone = 0;
  if (bleJustConnected) { bleJustConnected = false; lastPhone = now; notifyPhone(now); }
  if ((uint32_t)(now - lastPhone) >= 2000) { lastPhone = now; notifyPhone(now); }

  // 6. LED de la carte : fixe = téléphone connecté, clignote = en attente du téléphone
  bool on = bleConnected || (now % 1000) < 100;
  digitalWrite(PIN_STATUS_LED, on ? LOW : HIGH);

  delay(1);
}
