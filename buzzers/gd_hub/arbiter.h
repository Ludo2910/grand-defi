// Le Grand Défi : buzzers lumineux. Logique de l'arbitre (la centrale).
// Aucune dépendance Arduino : ce fichier est testé sur ordinateur (tests/test_logic.cpp).
#pragma once
#include "protocol.h"

namespace gd {

// Compare deux dates en millisecondes sans se tromper quand le compteur repasse par zéro.
inline bool reached(uint32_t now, uint32_t t) { return (int32_t)(now - t) >= 0; }

class HubArbiter {
 public:
  State   state  = ST_OPEN;
  uint8_t winner = NO_TEAM;
  uint8_t changes = 0;  // compteur de changements d'état (informatif)

  // Un buzzer appuie. Renvoie vrai si CET appui prend la main.
  // Règles : manche ouverte, buzzer hors délai de 10 s, copie radio du même appui ignorée.
  bool onPress(uint8_t team, uint8_t seq, uint32_t now) {
    if (team >= NUM_TEAMS) return false;
    seen(team, now);
    if (haveSeq_[team] && seq == lastSeq_[team] && (uint32_t)(now - lastPressAt_[team]) < 200) return false;
    haveSeq_[team] = true; lastSeq_[team] = seq; lastPressAt_[team] = now;
    if (state != ST_OPEN) return false;
    if (cooldownLeftMs(team, now) > 0) return false;
    state = ST_LOCKED; winner = team; changes++;
    cdActive_[team] = true; cooldownUntil_[team] = now + COOLDOWN_MS;
    return true;
  }

  // Un buzzer signale sa présence.
  void onHello(uint8_t team, uint32_t now) { if (team < NUM_TEAMS) seen(team, now); }

  // Réarmer : rouvre les buzzers. Les délais de 10 s déjà lancés continuent de courir.
  void rearm() { setState(ST_OPEN, NO_TEAM); }

  // Fermer : plus aucun appui n'est pris en compte.
  void close() { setState(ST_CLOSED, NO_TEAM); }

  // Test : allume le buzzer n° team sans délai de 10 s (pour vérifier le câblage).
  void forceWinner(uint8_t team) { if (team < NUM_TEAMS) setState(ST_LOCKED, team); }

  uint8_t onlineMask(uint32_t now) const {
    uint8_t m = 0;
    for (uint8_t i = 0; i < NUM_TEAMS; i++)
      if (everSeen_[i] && (uint32_t)(now - lastSeen_[i]) < ONLINE_TIMEOUT_MS) m |= (1 << i);
    return m;
  }

  // Secondes restantes avant que ce buzzer puisse de nouveau gagner la main (0 si libre).
  uint32_t cooldownLeftMs(uint8_t team, uint32_t now) const {
    if (team >= NUM_TEAMS || !cdActive_[team] || reached(now, cooldownUntil_[team])) return 0;
    return cooldownUntil_[team] - now;
  }

 private:
  void setState(State s, uint8_t w) {
    if (state != s || winner != w) changes++;
    state = s; winner = w;
  }
  void seen(uint8_t team, uint32_t now) { lastSeen_[team] = now; everSeen_[team] = true; }

  uint32_t lastSeen_[NUM_TEAMS]      = {0};
  bool     everSeen_[NUM_TEAMS]      = {false};
  uint32_t cooldownUntil_[NUM_TEAMS] = {0};
  bool     cdActive_[NUM_TEAMS]      = {false};
  uint8_t  lastSeq_[NUM_TEAMS]       = {0};
  bool     haveSeq_[NUM_TEAMS]       = {false};
  uint32_t lastPressAt_[NUM_TEAMS]   = {0};
};

}  // namespace gd
