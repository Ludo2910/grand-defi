/*
  Le Grand Défi : buzzer lumineux (une carte ESP32-C3 SuperMini par équipe)

  À FAIRE AVANT DE TÉLÉVERSER : choisir la couleur de CE buzzer ci-dessous (TEAM_ID).
  Téléverser ensuite le même programme dans chaque carte, en changeant seulement cette ligne.

  Câblage (voir README.md) :
    micro-contact du bouton : GPIO4 <-> GND
    voyant du dôme : GPIO5 -> résistance 1 kΩ -> base du transistor BC547
    (collecteur au fil « - » du dôme, émetteur au GND, « + » du dôme au 5 V)
*/

#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include "protocol.h"
#include "buzzer_logic.h"

// ============ À MODIFIER : la couleur de ce buzzer ============
//   0 = BLANC   1 = JAUNE   2 = VERT   3 = BLEU   4 = ROUGE
#define TEAM_ID 0
// ==============================================================

static const int PIN_BUTTON = 4;  // micro-contact vers GND (entrée avec résistance interne)
static const int PIN_LED    = 5;  // commande du transistor : HIGH = dôme allumé
static const uint8_t RADIO_CHANNEL = 1;
static const uint8_t BCAST[6] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

static gd::BuzzerLogic logic(TEAM_ID);
static gd::Debounce debounce;

// Dernier état reçu de la centrale (déposé par la radio, lu par loop()).
static portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;
static volatile bool     rxNew = false;
static volatile uint8_t  rxState = gd::ST_OPEN;
static volatile uint8_t  rxWinner = gd::NO_TEAM;

#if ESP_ARDUINO_VERSION_MAJOR >= 3
static void onRecv(const esp_now_recv_info_t* info, const uint8_t* data, int len) {
#else
static void onRecv(const uint8_t* mac, const uint8_t* data, int len) {
#endif
  gd::Packet p;
  if (!gd::parsePacket(data, len, p) || p.type != gd::PKT_STATE) return;
  portENTER_CRITICAL(&mux);
  rxState = p.state; rxWinner = p.team; rxNew = true;
  portEXIT_CRITICAL(&mux);
}

static void sendPacket(const gd::Packet& p) {
  esp_now_send(BCAST, reinterpret_cast<const uint8_t*>(&p), sizeof(p));
}

static void setLed(bool on) { digitalWrite(PIN_LED, on ? HIGH : LOW); }

static void blinkError() {  // radio impossible à démarrer : clignote vite puis redémarre
  for (int i = 0; i < 20; i++) { setLed(i % 2 == 0); delay(100); }
  ESP.restart();
}

void setup() {
  pinMode(PIN_LED, OUTPUT);
  setLed(false);
  pinMode(PIN_BUTTON, INPUT_PULLUP);

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  esp_wifi_set_channel(RADIO_CHANNEL, WIFI_SECOND_CHAN_NONE);
  if (esp_now_init() != ESP_OK) blinkError();
  esp_now_register_recv_cb(onRecv);
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, BCAST, 6);
  peer.channel = RADIO_CHANNEL;
  peer.ifidx = WIFI_IF_STA;
  peer.encrypt = false;
  if (esp_now_add_peer(&peer) != ESP_OK) blinkError();

  // 3 éclairs au démarrage : le buzzer est prêt
  for (int i = 0; i < 3; i++) { setLed(true); delay(120); setLed(false); delay(120); }
}

void loop() {
  uint32_t now = millis();

  // 1. Nouvel état annoncé par la centrale
  if (rxNew) {
    uint8_t st, w;
    portENTER_CRITICAL(&mux);
    st = rxState; w = rxWinner; rxNew = false;
    portEXIT_CRITICAL(&mux);
    logic.onState(static_cast<gd::State>(st), w, now);
  }

  // 2. Bouton : on envoie l'appui 3 fois de suite (la radio n'accuse pas réception)
  bool pressed = digitalRead(PIN_BUTTON) == LOW;
  if (debounce.update(pressed, now) && logic.onButton(now)) {
    gd::Packet p = gd::makePacket(gd::PKT_PRESS, TEAM_ID, logic.seq(), 0, 0);
    sendPacket(p);
    delay(4); sendPacket(p);
    delay(6); sendPacket(p);
  }

  // 3. « Je suis là » toutes les 2 s (décalé selon la couleur pour ne pas émettre en même temps)
  static uint32_t lastHello = 0;
  if ((uint32_t)(now - lastHello) >= gd::HELLO_MS + TEAM_ID * 37) {
    lastHello = now;
    sendPacket(gd::makePacket(gd::PKT_HELLO, TEAM_ID, 0, 0, 0));
  }

  // 4. Voyant : allumé fixe si ce buzzer a la main, petit éclair si la centrale est introuvable
  setLed(logic.ledOn(now));
  delay(1);
}
