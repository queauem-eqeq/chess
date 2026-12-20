/* Données partagées de l'entraînement : thèmes de problèmes, statistiques locales, noms d'ouvertures en français */

/* Thèmes de problèmes (clés de l'API lichess) */
export const PUZZLE_THEMES = [
  ["", "Tous thèmes"],
  ["mateIn1", "Mat en 1"], ["mateIn2", "Mat en 2"], ["mateIn3", "Mat en 3"],
  ["fork", "Fourchette"], ["pin", "Clouage"], ["skewer", "Enfilade"],
  ["discoveredAttack", "Attaque à la découverte"], ["sacrifice", "Sacrifice"],
  ["hangingPiece", "Pièce en prise"], ["backRankMate", "Mat du couloir"],
  ["deflection", "Déviation"], ["promotion", "Promotion"],
  ["opening", "Ouverture"], ["middlegame", "Milieu de partie"], ["endgame", "Finale"],
];
export const DIFFICULTIES = [["easier", "Facile"], ["normal", "Normal"], ["harder", "Difficile"]];

const THEME_FR = Object.fromEntries(PUZZLE_THEMES.filter(([k]) => k));
Object.assign(THEME_FR, {
  mateIn4: "Mat en 4", mateIn5: "Mat en 5+", mate: "Mat", short: "Court", long: "Long", veryLong: "Très long",
  oneMove: "Un seul coup", crushing: "Avantage décisif", advantage: "Avantage", equality: "Égalisation",
  trappedPiece: "Pièce piégée", attraction: "Attraction", clearance: "Dégagement", interference: "Interception",
  intermezzo: "Coup intermédiaire", quietMove: "Coup tranquille", xRayAttack: "Rayon X", zugzwang: "Zugzwang",
  defensiveMove: "Coup défensif", capturingDefender: "Élimination du défenseur", doubleCheck: "Échec double",
  discoveredCheck: "Échec à la découverte", exposedKing: "Roi exposé", kingsideAttack: "Attaque à l'aile roi",
  queensideAttack: "Attaque à l'aile dame", advancedPawn: "Pion avancé", underPromotion: "Sous-promotion",
  castling: "Roque", enPassant: "Prise en passant", master: "Partie de maître", masterVsMaster: "Maître contre maître",
  superGM: "Super grand maître", rookEndgame: "Finale de tours", pawnEndgame: "Finale de pions",
  queenEndgame: "Finale de dames", bishopEndgame: "Finale de fous", knightEndgame: "Finale de cavaliers",
  queenRookEndgame: "Finale dame et tour", smotheredMate: "Mat à l'étouffée", anastasiaMate: "Mat d'Anastasia",
  arabianMate: "Mat arabe", bodenMate: "Mat de Boden", doubleBishopMate: "Mat des deux fous",
  dovetailMate: "Mat en queue d'aronde", hookMate: "Mat du crochet", cornerMate: "Mat dans le coin",
  killBoxMate: "Mat en boîte", vukovicMate: "Mat de Vukovic", triangleMate: "Mat du triangle",
  balestraMate: "Mat Balestra", blindSwineMate: "Mat des cochons aveugles", operaMate: "Mat de l'opéra",
  pillsburysMate: "Mat de Pillsbury", morphysMate: "Mat de Morphy",
});
export const themeFr = (k) => THEME_FR[k] || k;

/* Statistiques des problèmes, gardées sur l'appareil */
const SKEY = "echequemat-problemes";
export function loadPuzzleStats() {
  try { return { solved: 0, failed: 0, streak: 0, best: 0, rating: 1500, ...JSON.parse(localStorage.getItem(SKEY) || "{}") }; }
  catch { return { solved: 0, failed: 0, streak: 0, best: 0, rating: 1500 }; }
}
export function savePuzzleStats(s) { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch {} }
/** Classement « problèmes » local, façon Elo : gagne plus en réussissant un problème difficile */
export function updatePuzzleRating(stats, puzzleRating, win) {
  const e = 1 / (1 + 10 ** ((puzzleRating - stats.rating) / 400));
  stats.rating = Math.max(400, Math.round(stats.rating + 24 * ((win ? 1 : 0) - e)));
}

/* Ouvertures : noms français des familles les plus courantes */
const FAMILY_FR = {
  "Sicilian Defense": "Défense sicilienne", "Ruy Lopez": "Partie espagnole", "French Defense": "Défense française",
  "Queen's Gambit Declined": "Gambit dame refusé", "Queen's Gambit Accepted": "Gambit dame accepté", "Queen's Gambit": "Gambit dame",
  "Italian Game": "Partie italienne", "English Opening": "Ouverture anglaise", "King's Gambit Accepted": "Gambit du roi accepté",
  "King's Gambit Declined": "Gambit du roi refusé", "King's Gambit": "Gambit du roi", "King's Indian Defense": "Défense est-indienne",
  "King's Indian Attack": "Attaque est-indienne", "Caro-Kann Defense": "Défense Caro-Kann", "Nimzo-Indian Defense": "Défense nimzo-indienne",
  "Queen's Pawn Game": "Partie du pion dame", "King's Pawn Game": "Partie du pion roi", "Semi-Slav Defense": "Défense semi-slave",
  "Slav Defense": "Défense slave", "Dutch Defense": "Défense hollandaise", "Benoni Defense": "Défense Benoni",
  "Grünfeld Defense": "Défense Grünfeld", "Neo-Grünfeld Defense": "Défense néo-Grünfeld", "Queen's Indian Defense": "Défense ouest-indienne",
  "Alekhine Defense": "Défense Alekhine", "Scotch Game": "Partie écossaise", "Indian Defense": "Défense indienne",
  "Petrov's Defense": "Défense Petrov (russe)", "Four Knights Game": "Partie des quatre cavaliers", "Three Knights Opening": "Partie des trois cavaliers",
  "Zukertort Opening": "Ouverture Zukertort", "Scandinavian Defense": "Défense scandinave", "Philidor Defense": "Défense Philidor",
  "Réti Opening": "Ouverture Réti", "Nimzowitsch Defense": "Défense Nimzowitsch", "Vienna Game": "Partie viennoise",
  "Vienna Gambit": "Gambit viennois", "Bishop's Opening": "Ouverture du fou", "Modern Defense": "Défense moderne",
  "Catalan Opening": "Ouverture catalane", "Pirc Defense": "Défense Pirc", "Bird Opening": "Ouverture Bird",
  "Tarrasch Defense": "Défense Tarrasch", "Polish Opening": "Ouverture polonaise", "Bogo-Indian Defense": "Défense bogo-indienne",
  "Hungarian Opening": "Ouverture hongroise", "Grob Opening": "Ouverture Grob", "Nimzo-Larsen Attack": "Attaque Nimzo-Larsen",
  "Center Game": "Partie du centre", "Latvian Gambit": "Gambit letton", "Ponziani Opening": "Ouverture Ponziani",
  "Old Indian Defense": "Vieille défense indienne", "Trompowsky Attack": "Attaque Trompowsky", "Benko Gambit": "Gambit Benko",
  "Englund Gambit": "Gambit Englund", "Owen Defense": "Défense Owen", "English Defense": "Défense anglaise", "Torre Attack": "Attaque Torre",
  "London System": "Système de Londres", "Evans Gambit": "Gambit Evans", "Danish Gambit": "Gambit danois",
  "Budapest Defense": "Gambit de Budapest", "Two Knights Defense": "Défense des deux cavaliers", "Elephant Gambit": "Gambit de l'éléphant",
  "Blackmar-Diemer Gambit": "Gambit Blackmar-Diemer", "Richter-Veresov Attack": "Attaque Richter-Veresov", "Van Geet Opening": "Ouverture Van Geet",
  "Rat Defense": "Défense du rat", "Pterodactyl Defense": "Défense ptérodactyle", "Rubinstein Opening": "Ouverture Rubinstein",
  "Colle System": "Système Colle", "Stonewall Attack": "Attaque Stonewall", "Kádas Opening": "Ouverture Kádas", "Ware Opening": "Ouverture Ware",
  "Amar Opening": "Ouverture Amar", "Saragossa Opening": "Ouverture Saragosse", "Clemenz Opening": "Ouverture Clemenz",
  "Mieses Opening": "Ouverture Mieses", "Sodium Attack": "Attaque Sodium", "Anderssen Opening": "Ouverture Anderssen",
  "Robatsch Defense": "Défense Robatsch", "St. George Defense": "Défense Saint-Georges", "Lion Defense": "Défense du lion",
  "Goldsmith Defense": "Défense Goldsmith", "Carr Defense": "Défense Carr", "Borg Defense": "Défense Borg",
};
const WORDS = [
  [/\bMain Line\b/g, "ligne principale"], [/\bAccepted\b/g, "accepté"], [/\bDeclined\b/g, "refusé"],
  [/\bExchange Variation\b/g, "variante d'échange"], [/\bAdvance Variation\b/g, "variante d'avance"],
  [/\b([\wÀ-ÿ'.-]+(?: [\wÀ-ÿ'.-]+)?) Variation\b/g, "variante $1"], [/\b([\wÀ-ÿ'.-]+) Attack\b/g, "attaque $1"],
  [/\b([\wÀ-ÿ'.-]+) Gambit\b/g, "gambit $1"], [/\b([\wÀ-ÿ'.-]+) System\b/g, "système $1"], [/\b([\wÀ-ÿ'.-]+) Defense\b/g, "défense $1"],
  [/\bwith\b/g, "avec"], [/\bLine\b/g, "ligne"], [/\bDeferred\b/g, "différée"], [/\bModern\b/g, "moderne"], [/\bClassical\b/g, "classique"], [/\bNormal\b/g, "normale"], [/\bClosed\b/g, "fermée"], [/\bOpen\b/g, "ouverte"],
];
/** Nom français approché (famille traduite, variante adaptée) ; le nom d'origine reste affiché à côté */
export function openingFr(name) {
  const [fam, ...rest] = name.split(":");
  const f = FAMILY_FR[fam.trim()] || fam.trim();
  if (!rest.length) return f;
  let v = rest.join(":").trim();
  for (const [re, to] of WORDS) v = v.replace(re, to);
  return `${f} : ${v}`;
}
export const familyOf = (name) => name.split(":")[0].trim();

/* Ouvertures à connaître : un point d'entrée par grande famille (nom exact de la base) */
export const POPULAR = [
  "Italian Game: Giuoco Piano", "Ruy Lopez: Morphy Defense", "Sicilian Defense: Najdorf Variation", "French Defense: Winawer Variation",
  "Caro-Kann Defense: Classical Variation", "Queen's Gambit Declined", "Queen's Gambit Accepted", "Slav Defense",
  "King's Indian Defense: Normal Variation", "Nimzo-Indian Defense", "English Opening", "Scotch Game",
  "Scandinavian Defense", "Petrov's Defense", "Grünfeld Defense", "Dutch Defense",
  "King's Gambit Accepted", "Pirc Defense", "Alekhine Defense", "Catalan Opening",
];

let cache = null;
/** Charge la base d'ouvertures (lichess chess-openings, CC0) */
export async function loadOpenings(url) {
  if (cache) return cache;
  const txt = await fetch(url).then((r) => { if (!r.ok) throw new Error("Base d'ouvertures introuvable"); return r.text(); });
  cache = txt.trim().split("\n").slice(1).map((l, i) => {
    const [eco, name, pgn] = l.split("\t");
    return { i, eco, name, pgn, fr: openingFr(name), plies: pgn.split(" ").filter((t) => !/^\d+\.$/.test(t)).length };
  });
  return cache;
}
/** « 1. e4 e5 2. Nf3 » → ["e4","e5","Nf3"] */
export const sanList = (pgn) => pgn.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t));
