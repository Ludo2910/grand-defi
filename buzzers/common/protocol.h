// Le Grand Défi : buzzers lumineux. Protocole radio partagé par toutes les cartes.
// Ce fichier est identique dans gd_buzzer/ et gd_hub/ (copié depuis common/ par sync_common.sh).
#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>

namespace gd {

// ---- Réglages du jeu -------------------------------------------------------
constexpr uint8_t  NUM_TEAMS        = 5;      // 0 blanc, 1 jaune, 2 vert, 3 bleu, 4 rouge
constexpr uint8_t  NO_TEAM          = 0xFF;
constexpr uint16_t NET_ID           = 0x4744; // « GD » : évite de mélanger deux jeux de buzzers voisins
constexpr uint32_t COOLDOWN_MS      = 10000;  // délai de 10 s après avoir gagné la main
constexpr uint32_t HELLO_MS         = 2000;   // un buzzer dit « je suis là » toutes les 2 s
constexpr uint32_t STATE_MS         = 500;    // la centrale répète l'état toutes les 0,5 s
constexpr uint32_t ONLINE_TIMEOUT_MS = 6500;  // buzzer vu hors ligne après 6,5 s de silence
constexpr uint32_t LINK_TIMEOUT_MS  = 3000;   // buzzer sans nouvelles de la centrale après 3 s

// ---- Paquets ESP-NOW -------------------------------------------------------
enum PktType : uint8_t { PKT_PRESS = 1, PKT_STATE = 2, PKT_HELLO = 3 };
enum State   : uint8_t { ST_OPEN = 0, ST_LOCKED = 1, ST_CLOSED = 2 };

struct __attribute__((packed)) Packet {
  uint16_t net;    // NET_ID
  uint8_t  type;   // PktType
  uint8_t  team;   // PRESS/HELLO : buzzer émetteur ; STATE : équipe gagnante (NO_TEAM si aucune)
  uint8_t  seq;    // PRESS : numéro d'appui (les 3 copies d'un même appui portent le même numéro)
  uint8_t  state;  // STATE : State
  uint8_t  mask;   // STATE : buzzers en ligne (1 bit par équipe)
  uint8_t  sum;    // somme de contrôle
};
static_assert(sizeof(Packet) == 8, "Packet doit faire 8 octets");

inline uint8_t checksum(const Packet& p) {
  const uint8_t* b = reinterpret_cast<const uint8_t*>(&p);
  uint8_t s = 0xA5;
  for (size_t i = 0; i < sizeof(Packet) - 1; i++) s ^= b[i];
  return s;
}

inline Packet makePacket(PktType type, uint8_t team, uint8_t seq, uint8_t state, uint8_t mask) {
  Packet p;
  p.net = NET_ID; p.type = type; p.team = team; p.seq = seq; p.state = state; p.mask = mask;
  p.sum = 0; p.sum = checksum(p);
  return p;
}

// Vrai si les octets reçus forment un paquet valide de notre réseau.
inline bool parsePacket(const uint8_t* data, int len, Packet& out) {
  if (len != (int)sizeof(Packet)) return false;
  const uint8_t* src = data;
  uint8_t* dst = reinterpret_cast<uint8_t*>(&out);
  for (size_t i = 0; i < sizeof(Packet); i++) dst[i] = src[i];
  if (out.net != NET_ID) return false;
  if (out.sum != checksum(out)) return false;
  if (out.type < PKT_PRESS || out.type > PKT_HELLO) return false;
  if (out.type != PKT_STATE && out.team >= NUM_TEAMS) return false;
  if (out.type == PKT_STATE && out.team != NO_TEAM && out.team >= NUM_TEAMS) return false;
  if (out.type == PKT_STATE && out.state > ST_CLOSED) return false;
  return true;
}

// ---- Bluetooth (centrale <-> téléphone) ------------------------------------
// Service et caractéristiques : le téléphone s'abonne à EVT (notifications) et écrit dans CMD.
#define GD_BLE_SERVICE_UUID "7d1f0001-9a4e-4b6f-8f3a-6c1d5e2b9a01"
#define GD_BLE_EVT_UUID     "7d1f0002-9a4e-4b6f-8f3a-6c1d5e2b9a01"
#define GD_BLE_CMD_UUID     "7d1f0003-9a4e-4b6f-8f3a-6c1d5e2b9a01"
#define GD_BLE_NAME         "GD-Hub"

// Ligne d'état envoyée au téléphone : "S|o|-|10110"
//   état : o = ouvert, l = verrouillé (une équipe a la main), c = fermé
//   gagnant : 0..4 ou -
//   en ligne : 5 chiffres, 1 = buzzer en ligne, dans l'ordre blanc, jaune, vert, bleu, rouge
inline int formatState(char* out, size_t n, State st, uint8_t winner, uint8_t mask) {
  char s = st == ST_OPEN ? 'o' : (st == ST_LOCKED ? 'l' : 'c');
  char w = (winner < NUM_TEAMS) ? char('0' + winner) : '-';
  char m[NUM_TEAMS + 1];
  for (uint8_t i = 0; i < NUM_TEAMS; i++) m[i] = (mask >> i) & 1 ? '1' : '0';
  m[NUM_TEAMS] = 0;
  return snprintf(out, n, "S|%c|%c|%s", s, w, m);
}

// Commandes envoyées par le téléphone (texte) :
//   "R" réarmer : rouvre les buzzers   "C" fermer : plus personne ne peut appuyer
//   "T3" tester : allume le buzzer n° 3 (0..4) comme s'il avait gagné
enum CmdType : uint8_t { CMD_NONE = 0, CMD_REARM, CMD_CLOSE, CMD_TEST };
struct Command { CmdType type; uint8_t team; };

inline Command parseCommand(const char* s, size_t len) {
  Command c{CMD_NONE, NO_TEAM};
  if (!s || len == 0) return c;
  char k = s[0];
  if (k == 'R' || k == 'O') c.type = CMD_REARM;
  else if (k == 'C') c.type = CMD_CLOSE;
  else if (k == 'T' && len >= 2 && s[1] >= '0' && s[1] < char('0' + NUM_TEAMS)) {
    c.type = CMD_TEST; c.team = uint8_t(s[1] - '0');
  }
  return c;
}

}  // namespace gd
