// Le Grand Défi : buzzers lumineux. Logique d'un buzzer (anti-rebond, délai de 10 s, voyant).
// Aucune dépendance Arduino : ce fichier est testé sur ordinateur (tests/test_logic.cpp).
#pragma once
#include "arbiter.h"

namespace gd {

// Anti-rebond : renvoie vrai une seule fois par appui, au moment où le bouton devient stable.
struct Debounce {
  bool stable = false;   // état stable (vrai = appuyé)
  bool lastRaw = false;
  uint32_t changedAt = 0;
  bool update(bool rawPressed, uint32_t now, uint32_t holdMs = 25) {
    if (rawPressed != lastRaw) { lastRaw = rawPressed; changedAt = now; }
    if (rawPressed != stable && (uint32_t)(now - changedAt) >= holdMs) {
      stable = rawPressed;
      return stable;  // front montant = nouvel appui
    }
    return false;
  }
};

class BuzzerLogic {
 public:
  explicit BuzzerLogic(uint8_t team) : team_(team) {}

  // La centrale annonce l'état de la manche.
  void onState(State st, uint8_t winner, uint32_t now) {
    if (!linkOk(now)) { connFlash_ = true; connAt_ = now; }  // la centrale vient d'être trouvée : double éclair de confirmation
    heardEver_ = true; lastHeard_ = now;
    st_ = st; winner_ = winner;
    if (st == ST_LOCKED && winner == team_) {
      if (!iWon_) { iWon_ = true; cdActive_ = true; cooldownUntil_ = now + COOLDOWN_MS; }  // le délai part de la victoire
    } else {
      iWon_ = false;
    }
  }

  // Appui détecté (déjà anti-rebondi). Renvoie vrai s'il faut envoyer l'appui à la centrale.
  bool onButton(uint32_t now) {
    if (linkOk(now) && st_ != ST_OPEN) return false;      // manche verrouillée ou fermée
    if (cooldownLeftMs(now) > 0) return false;            // délai de 10 s
    if (sentOnce_ && (uint32_t)(now - sentAt_) < 150) return false;  // appui déjà envoyé à l'instant
    sentOnce_ = true; sentAt_ = now;
    seq_++;
    return true;
  }

  uint8_t seq() const { return seq_; }

  // Le voyant du dôme reste allumé tant que CE buzzer a la main.
  bool ledSolid(uint32_t now) const { return iWon_ && linkOk(now); }

  // Liaison avec la centrale : vraie si on l'a entendue récemment.
  bool linkOk(uint32_t now) const { return heardEver_ && (uint32_t)(now - lastHeard_) < LINK_TIMEOUT_MS; }

  // Petit éclair toutes les 2 s tant que la centrale est introuvable.
  bool ledSearchFlash(uint32_t now) const { return !linkOk(now) && (now % 2000) < 80; }

  // Double éclair (120 ms allumé, 120 ms éteint, 120 ms allumé) quand la liaison s'établit ou se rétablit.
  bool ledConnectFlash(uint32_t now) {
    if (!connFlash_) return false;
    uint32_t t = now - connAt_;
    if (t >= 360) { connFlash_ = false; return false; }
    return t < 120 || t >= 240;
  }

  bool ledOn(uint32_t now) { return ledSolid(now) || ledSearchFlash(now) || ledConnectFlash(now); }

  uint32_t cooldownLeftMs(uint32_t now) const {
    return (!cdActive_ || reached(now, cooldownUntil_)) ? 0 : cooldownUntil_ - now;
  }

  State state() const { return st_; }
  uint8_t team() const { return team_; }

 private:
  uint8_t  team_;
  State    st_ = ST_OPEN;
  uint8_t  winner_ = NO_TEAM;
  bool     iWon_ = false;
  bool     connFlash_ = false;
  uint32_t connAt_ = 0;
  bool     heardEver_ = false;
  uint32_t lastHeard_ = 0;
  uint32_t cooldownUntil_ = 0;
  bool     cdActive_ = false;
  uint32_t sentAt_ = 0;
  bool     sentOnce_ = false;
  uint8_t  seq_ = 0;
};

}  // namespace gd
