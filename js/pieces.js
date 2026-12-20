/* Jeux de pièces (dessins SVG du projet lichess, avec leurs licences).
   Les couleurs personnalisées sont appliquées par un filtre bicolore (voir prefs.js). */
export const ROLES = ["pawn", "knight", "bishop", "rook", "queen", "king"];
export const ROLE_OF = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const LETTER = { pawn: "P", knight: "N", bishop: "B", rook: "R", queen: "Q", king: "K" };

export const PIECE_SETS = {
  cburnett:     { name: "Wikipédia",   desc: "Standard de Wikipédia et lichess",        author: "Colin M.L. Burnett",       license: "GPLv2+" },
  merida:       { name: "Merida",      desc: "Le classique des logiciels (1998)",        author: "Armando Hernández Marroquín", license: "GPLv2+" },
  alpha:        { name: "Alpha",       desc: "Net et équilibré, très utilisé",           author: "Eric Bentzen",             license: "usage personnel non commercial" },
  leipzig:      { name: "Leipzig",     desc: "Livres du XIXᵉ siècle",                    author: "Armando Hernández Marroquín", license: "freeware" },
  companion:    { name: "Companion",   desc: "Livres et revues des années 1940-60",      author: "David L. Brown",           license: "freeware" },
  staunty:      { name: "Staunton",    desc: "Pièces en bois, dessinées",                author: "sadsnake1",                license: "CC BY-NC-SA 4.0" },
  maestro:      { name: "Maestro",     desc: "Classique raffiné, contemporain",          author: "sadsnake1",                license: "CC BY-NC-SA 4.0" },
  chessnut:     { name: "Chessnut",    desc: "Moderne et plat",                          author: "Alexis Luengas",           license: "Apache 2.0" },
  "kiwen-suwi": { name: "Pictogramme", desc: "Formes épurées",                           author: "neverRare",                license: "CC BY 4.0" },
  pixel:        { name: "Pixel",       desc: "Rétro, jeux vidéo",                        author: "therealqtpi",              license: "AGPLv3+" },
};
export const DEFAULT_SET = "cburnett";

let base = "pieces/";
/** Préfixe des fichiers (avec numéro de version pour le cache) */
export function setPieceBase(b) { base = b; }

export function pieceUrl(set, color, role) {
  if (!PIECE_SETS[set]) set = DEFAULT_SET;
  return `${base}${set}/${color[0]}${LETTER[role]}.svg`;
}

/** CSS appliquant le jeu choisi aux plateaux chessground et aux icônes .pc */
export function pieceCss(set) {
  let css = "";
  for (const color of ["white", "black"]) for (const role of ROLES)
    css += `.cg-wrap piece.${role}.${color},.pc.${role}.${color}{background-image:url("${pieceUrl(set, color, role)}")}\n`;
  return css;
}
