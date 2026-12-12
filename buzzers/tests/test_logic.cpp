// Tests de la logique des buzzers, sur ordinateur (sans carte).
// Lancer : ./run_tests.sh
#include "../common/buzzer_logic.h"
#include <cstdio>
#include <cstring>
#include <cstdlib>

using namespace gd;

static int checks = 0, fails = 0;
#define CHECK(cond) do { checks++; if (!(cond)) { fails++; printf("ECHEC ligne %d : %s\n", __LINE__, #cond); } } while (0)

static void testPacket() {
  Packet p = makePacket(PKT_PRESS, 3, 42, 0, 0);
  Packet q;
  CHECK(parsePacket((const uint8_t*)&p, sizeof p, q));
  CHECK(q.type == PKT_PRESS && q.team == 3 && q.seq == 42);
  // un seul octet abîmé => refusé
  for (size_t i = 0; i < sizeof p; i++) {
    uint8_t b[sizeof p]; memcpy(b, &p, sizeof p); b[i] ^= 0x10;
    CHECK(!parsePacket(b, sizeof b, q));
  }
  // mauvaise longueur, mauvais réseau, équipe hors limites
  CHECK(!parsePacket((const uint8_t*)&p, sizeof p - 1, q));
  Packet bad = p; bad.net = 0x1234; bad.sum = 0; bad.sum = checksum(bad);
  CHECK(!parsePacket((const uint8_t*)&bad, sizeof bad, q));
  Packet far = makePacket(PKT_PRESS, 9, 0, 0, 0);
  CHECK(!parsePacket((const uint8_t*)&far, sizeof far, q));
  Packet st = makePacket(PKT_STATE, NO_TEAM, 1, ST_OPEN, 0x1F);
  CHECK(parsePacket((const uint8_t*)&st, sizeof st, q) && q.mask == 0x1F && q.team == NO_TEAM);
  Packet st2 = makePacket(PKT_STATE, 2, 1, 7, 0);  // état inconnu
  CHECK(!parsePacket((const uint8_t*)&st2, sizeof st2, q));
}

static void testText() {
  char buf[32];
  formatState(buf, sizeof buf, ST_OPEN, NO_TEAM, 0b10110);
  CHECK(strcmp(buf, "S|o|-|01101") == 0);
  formatState(buf, sizeof buf, ST_LOCKED, 3, 0x1F);
  CHECK(strcmp(buf, "S|l|3|11111") == 0);
  formatState(buf, sizeof buf, ST_CLOSED, NO_TEAM, 0);
  CHECK(strcmp(buf, "S|c|-|00000") == 0);
  CHECK(parseCommand("R", 1).type == CMD_REARM);
  CHECK(parseCommand("C", 1).type == CMD_CLOSE);
  Command t = parseCommand("T4", 2);
  CHECK(t.type == CMD_TEST && t.team == 4);
  CHECK(parseCommand("T9", 2).type == CMD_NONE);
  CHECK(parseCommand("T", 1).type == CMD_NONE);
  CHECK(parseCommand("", 0).type == CMD_NONE);
  CHECK(parseCommand("zzz", 3).type == CMD_NONE);
}

static void testFirstPressWins() {
  HubArbiter a;
  CHECK(a.state == ST_OPEN);
  CHECK(a.onPress(3, 1, 1000));                  // le bleu appuie en premier
  CHECK(a.state == ST_LOCKED && a.winner == 3);
  CHECK(!a.onPress(0, 1, 1002));                 // le blanc arrive 2 ms après : refusé
  CHECK(!a.onPress(4, 7, 1003));
  CHECK(a.winner == 3);                          // le gagnant ne change pas
  CHECK(!a.onPress(3, 2, 1500));                 // même le gagnant ne peut pas rappuyer
}

static void testCooldown() {
  HubArbiter a;
  CHECK(a.onPress(3, 1, 1000));
  a.rearm();
  CHECK(a.state == ST_OPEN && a.winner == NO_TEAM);
  CHECK(!a.onPress(3, 2, 5000));                 // 4 s après sa victoire : encore bloqué
  CHECK(a.state == ST_OPEN);
  CHECK(a.cooldownLeftMs(3, 5000) == 6000);
  CHECK(a.onPress(1, 1, 5100));                  // un autre buzzer peut gagner
  a.rearm();
  CHECK(!a.onPress(3, 3, 10999));                // 9 999 ms : toujours bloqué
  CHECK(a.onPress(3, 4, 11000));                 // 10 000 ms : libre
}

static void testDuplicatesAndClosed() {
  HubArbiter a;
  // 3 copies radio du même appui : une seule victoire, pas de blocage du buzzer ensuite
  CHECK(a.onPress(2, 9, 100));
  CHECK(!a.onPress(2, 9, 106));
  CHECK(!a.onPress(2, 9, 120));
  a.rearm();
  a.close();
  CHECK(a.state == ST_CLOSED);
  CHECK(!a.onPress(0, 1, 50000));                // fermé : personne ne prend la main
  CHECK(a.state == ST_CLOSED);
  a.rearm();
  CHECK(a.onPress(0, 2, 50100));
  // test de câblage : pas de délai de 10 s
  a.rearm();
  a.forceWinner(4);
  CHECK(a.state == ST_LOCKED && a.winner == 4);
  a.rearm();
  CHECK(a.onPress(4, 1, 50200));
}

static void testOnline() {
  HubArbiter a;
  CHECK(a.onlineMask(0) == 0);
  a.onHello(0, 1000); a.onHello(3, 1500);
  CHECK(a.onlineMask(2000) == 0b01001);
  a.onPress(4, 1, 2500);                         // un appui prouve aussi la présence
  CHECK(a.onlineMask(3000) == 0b11001);
  CHECK(a.onlineMask(1000 + ONLINE_TIMEOUT_MS + 1) == 0b11000);  // blanc a disparu
  a.onHello(9, 1000);                            // équipe invalide ignorée
  CHECK(a.onlineMask(3000) == 0b11001);
}

static void testClockWrap() {
  // le compteur de ms repasse par zéro après 49 jours : rien ne doit se bloquer
  HubArbiter a;
  uint32_t t = 0xFFFFFF00u;
  CHECK(a.onPress(1, 1, t));
  a.rearm();
  CHECK(!a.onPress(1, 2, t + 5000));             // 5 s après (compteur déjà reparti de 0)
  CHECK(a.onPress(1, 3, t + 10000));             // 10 s après : libre
  HubArbiter b;
  CHECK(b.onPress(2, 1, 0x80000010u));           // premier appui quand le compteur est déjà grand
  BuzzerLogic z(2);
  CHECK(z.onButton(0x90000000u));                // pas de délai fantôme au démarrage
}

static void testBuzzerLogic() {
  BuzzerLogic b(3);
  uint32_t t = 100000;
  // pas encore de centrale : éclair de recherche, l'appui part quand même
  CHECK(!b.linkOk(t));
  CHECK(b.ledSearchFlash(t - (t % 2000) + 10));  // pendant l'éclair
  CHECK(!b.ledSearchFlash(t - (t % 2000) + 500));
  CHECK(b.onButton(t));
  uint8_t s1 = b.seq();
  CHECK(!b.onButton(t + 50));                    // double détection dans les 150 ms : ignorée
  CHECK(b.onButton(t + 200));
  CHECK(b.seq() == (uint8_t)(s1 + 1));
  // la centrale répond : manche ouverte
  b.onState(ST_OPEN, NO_TEAM, t + 300);
  CHECK(b.linkOk(t + 400));
  CHECK(b.ledOn(t + 300 + 50));                  // double éclair de confirmation : 1er éclair
  CHECK(!b.ledOn(t + 300 + 180));                //   pause
  CHECK(b.ledOn(t + 300 + 300));                 //   2e éclair
  CHECK(!b.ledOn(t + 300 + 400) && !b.ledOn(t + 300 + 1500));  // puis éteint : tout va bien
  CHECK(b.onButton(t + 400));
  // quelqu'un d'autre gagne : on reste éteint et on ne peut plus appuyer
  b.onState(ST_LOCKED, 1, t + 420);
  CHECK(!b.ledOn(t + 430));
  CHECK(!b.onButton(t + 600));
  // la centrale rouvre
  b.onState(ST_OPEN, NO_TEAM, t + 5000);
  CHECK(b.onButton(t + 5200));
  // on gagne : voyant allumé tant qu'on a la main, délai de 10 s ensuite
  uint32_t w = t + 6000;
  b.onState(ST_LOCKED, 3, w);
  CHECK(b.ledSolid(w + 1) && b.ledOn(w + 2000));
  b.onState(ST_LOCKED, 3, w + 500);              // répétition de l'état : le délai ne repart pas
  CHECK(b.cooldownLeftMs(w + 500) == COOLDOWN_MS - 500);
  b.onState(ST_LOCKED, 3, w + 2500); b.onState(ST_LOCKED, 3, w + 5000); b.onState(ST_LOCKED, 3, w + 7500);  // la centrale répète son annonce
  b.onState(ST_OPEN, NO_TEAM, w + 8000);         // réarmé avant la fin du délai
  CHECK(!b.ledOn(w + 8100));
  CHECK(!b.onButton(w + 8200));                  // encore 1,8 s de délai
  CHECK(b.onButton(w + COOLDOWN_MS + 10));       // libre
  // la centrale disparaît : le voyant du gagnant s'éteint et la recherche reprend
  b.onState(ST_LOCKED, 3, w + 20000);
  CHECK(b.ledSolid(w + 20100));
  CHECK(!b.ledSolid(w + 20000 + LINK_TIMEOUT_MS + 1));
  // fermé : pas d'appui
  b.onState(ST_CLOSED, NO_TEAM, w + 40000);
  CHECK(!b.onButton(w + 40100));
  // la centrale disparaît puis revient : nouvel éclair de confirmation (buzzer neuf, temps indépendant)
  {
    BuzzerLogic r(1);
    r.onState(ST_OPEN, NO_TEAM, 1000);
    CHECK(r.ledOn(1050) && !r.ledOn(2000));
    r.onState(ST_OPEN, NO_TEAM, 2500);           // annonce suivante, liaison déjà bonne : pas de nouvel éclair
    CHECK(!r.ledOn(2550));
    r.onState(ST_OPEN, NO_TEAM, 3000);
    CHECK(!r.linkOk(3000 + LINK_TIMEOUT_MS + 10));
    r.onState(ST_OPEN, NO_TEAM, 9000);
    CHECK(r.ledOn(9050) && !r.ledOn(10000));
    // même chose juste avant le retour à zéro du compteur de temps (~49 jours)
    BuzzerLogic q(2);
    q.onState(ST_OPEN, NO_TEAM, 0xFFFFFF00u);
    CHECK(q.ledOn(0xFFFFFF00u + 50) && !q.ledOn(0xFFFFFF00u + 1000));
    CHECK(!q.ledOn(0x00000200u));                // après le retour à zéro : pas d'éclair fantôme
  }
}

static void testDebounce() {
  Debounce d;
  uint32_t t = 0; int presses = 0;
  // rebonds : 1 0 1 0 1 puis stable appuyé
  bool seq[] = {1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1};
  for (bool raw : seq) { if (d.update(raw, t++, 25)) presses++; }
  CHECK(presses == 1);
  CHECK(d.stable);
  // maintenir ne renvoie pas d'appuis en plus
  for (int i = 0; i < 200; i++) if (d.update(true, t++, 25)) presses++;
  CHECK(presses == 1);
  // relâcher puis ré-appuyer : un deuxième appui
  for (int i = 0; i < 60; i++) d.update(false, t++, 25);
  CHECK(!d.stable);
  for (int i = 0; i < 60; i++) if (d.update(true, t++, 25)) presses++;
  CHECK(presses == 2);
  // un parasite de 10 ms ne compte pas
  Debounce e; t = 1000; int n = 0;
  for (int i = 0; i < 10; i++) if (e.update(true, t++, 25)) n++;
  for (int i = 0; i < 100; i++) if (e.update(false, t++, 25)) n++;
  CHECK(n == 0);
}

// Simulation complète : une centrale et 5 buzzers, radio parfaite, 3 manches.
static void testFullGame() {
  HubArbiter hub;
  BuzzerLogic bz[NUM_TEAMS] = {BuzzerLogic(0), BuzzerLogic(1), BuzzerLogic(2), BuzzerLogic(3), BuzzerLogic(4)};
  auto broadcast = [&](uint32_t t) {
    for (auto& b : bz) b.onState(hub.state, hub.winner, t);
  };
  auto press = [&](uint8_t team, uint32_t t) {
    if (bz[team].onButton(t)) { if (hub.onPress(team, bz[team].seq(), t)) {} broadcast(t + 3); }
  };
  broadcast(1000);
  // manche 1 : rouge et jaune appuient à 4 ms d'écart
  press(4, 2000); press(1, 2004);
  CHECK(hub.winner == 4);
  CHECK(bz[4].ledSolid(2010));
  for (int i = 0; i < 4; i++) CHECK(!bz[i].ledOn(2010));
  // l'animateur réarme à 7 s : le rouge est encore dans son délai de 10 s
  hub.rearm(); broadcast(7000);
  press(4, 8000);
  CHECK(hub.state == ST_OPEN);                   // le rouge est ignoré
  press(0, 8500);                                // le blanc gagne
  CHECK(hub.winner == 0 && bz[0].ledSolid(8510));
  hub.rearm(); broadcast(14000);
  press(4, 14000);                               // 12 s après sa victoire : le rouge est libre
  CHECK(hub.winner == 4);
  CHECK(bz[4].cooldownLeftMs(14010) > 0);
}

int main() {
  testPacket(); testText(); testFirstPressWins(); testCooldown(); testDuplicatesAndClosed();
  testOnline(); testClockWrap(); testBuzzerLogic(); testDebounce(); testFullGame();
  printf("%d verifications, %d echec(s)\n", checks, fails);
  return fails ? 1 : 0;
}
