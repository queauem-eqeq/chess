import { pieceCss, PIECE_SETS, DEFAULT_SET } from "./pieces.js?v=20261221214319";

/* Plateaux : couleur claire, couleur foncée, motif éventuel des cases foncées.
   « classique » = couleurs reconnues (sites de référence, plateaux de club) ; « affiche » = style du site. */
export const BOARDS = {
  brun:      { group: "classique", name: "Brun",            desc: "lichess",              light: "#f0d9b5", dark: "#b58863" },
  vert:      { group: "classique", name: "Vert",            desc: "chess.com",            light: "#eeeed2", dark: "#769656" },
  bleu:      { group: "classique", name: "Bleu gris",       desc: "lichess",              light: "#dee3e6", dark: "#8ca2ad" },
  marine:    { group: "classique", name: "Bleu",            desc: "chess.com",            light: "#eae9d2", dark: "#4b7399" },
  tournoi:   { group: "classique", name: "Tournoi",         desc: "Vinyle vert de club",  light: "#ebece8", dark: "#316549" },
  noyer:     { group: "classique", name: "Érable & noyer",  desc: "Plateau en bois",      light: "#e8c99a", dark: "#8b5a2b" },
  ivoire:    { group: "classique", name: "Ivoire & ébène",  desc: "Marqueterie",          light: "#efe6d2", dark: "#3b3330" },
  violet:    { group: "classique", name: "Violet",          desc: "chess.com",            light: "#efeff0", dark: "#8877b7" },
  ic:        { group: "classique", name: "Olive pâle",      desc: "Internet Chess Club",  light: "#ececec", dark: "#c1c18e" },
  gris:      { group: "classique", name: "Gris",            desc: "Neutre",               light: "#dcdcdc", dark: "#a2a2a2" },

  pierre:    { group: "affiche", name: "Pierre",        light: "#e9e2d8", dark: "#9d9284" },
  affiche:   { group: "affiche", name: "Affiche",       light: "#e9e2d8", dark: "#1b1a18" },
  hachure:   { group: "affiche", name: "Hachuré",       light: "#ece8e1", dark: "#2a2826", pattern: "hatch" },
  rouge:     { group: "affiche", name: "Rouge",         light: "#f6eedc", dark: "#d4432f" },
  sable:     { group: "affiche", name: "Sable",         light: "#e1d4c4", dark: "#2f2d2b" },
  pixel:     { group: "affiche", name: "Gris acier",    light: "#a3a2a6", dark: "#626166" },
  olive:     { group: "affiche", name: "Olive",         light: "#f1ece0", dark: "#7c8a6c" },
  turquoise: { group: "affiche", name: "Turquoise",     light: "#ffffff", dark: "#1fc8b4" },
  ardoise:   { group: "affiche", name: "Ardoise",       light: "#e4e9f2", dark: "#8296c6" },
  contraste: { group: "affiche", name: "Noir & blanc",  light: "#ffffff", dark: "#000000" },
};

/* Couleurs de pièces : remplissage / trait pour chaque camp.
   « origine » = dessin d'origine du jeu, sans filtre de couleur. */
export const PIECE_COLORS = {
  origine:   { name: "Couleurs d'origine", whiteFill: "#ffffff", whiteLine: "#111111", blackFill: "#141414", blackLine: "#ececec" },
  creme:     { name: "Crème & encre",  whiteFill: "#f4ecdc", whiteLine: "#1b1a18", blackFill: "#1b1a18", blackLine: "#f4ecdc" },
  pixel:     { name: "Pixel",          whiteFill: "#ffffff", whiteLine: "#9b9aa0", blackFill: "#15172b", blackLine: "#9b9aa0" },
  rouge:     { name: "Rouge & noir",   whiteFill: "#f6eedc", whiteLine: "#d4432f", blackFill: "#111111", blackLine: "#f6eedc" },
  or:        { name: "Or & argent",    whiteFill: "#e8c872", whiteLine: "#3a2c12", blackFill: "#a7adb7", blackLine: "#1d2126" },
};

export const ACCENTS = ["#e23a1e", "#e9e2d8", "#e8b23a", "#1fc8b4", "#7c8a6c", "#8296c6", "#b06ad9"];

export const DEFAULTS = {
  pieceSet: "cburnett",
  board: "pierre", boardLight: "#e9e2d8", boardDark: "#9d9284", boardPattern: "",
  pieceColors: "origine",
  whiteFill: "#ffffff", whiteLine: "#111111", blackFill: "#141414", blackLine: "#ececec",
  accent: "#e23a1e",
  coords: true, showDests: true, animation: true, sound: true, autoQueen: false, premoves: true,
};

const KEY = "echiquier-prefs-v2";
export let prefs = { ...DEFAULTS };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch {}

const listeners = new Set();
export const onPrefs = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export function setPrefs(patch, { save = true, sync = true } = {}) {
  Object.assign(prefs, patch);
  if (save) { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} }
  applyPrefs();
  listeners.forEach((fn) => fn(prefs, sync));
}

export function boardSvg(light, dark, pattern) {
  let defs = "", fill = dark;
  if (pattern === "hatch") {
    // hachures fines façon diagramme imprimé : ~12 traits par case, traits fins inclinés « / »
    defs = `<defs><pattern id="h" width=".06" height=".06" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".06" height=".06" fill="${light}"/><rect width=".02" height=".06" fill="${dark}" shape-rendering="geometricPrecision"/></pattern></defs>`;
    fill = "url(#h)";
  }
  let sq = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) sq += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${defs}<rect width="8" height="8" fill="${light}"/>${sq}</svg>`;
}

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/* Filtre bicolore : les zones sombres du dessin prennent une couleur, les zones claires l'autre.
   Il recolore n'importe quel jeu en gardant ses nuances et son lissage. */
const hex3 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(4)); };
function duoFilter(id, dark, light) {
  const a = hex3(dark), b = hex3(light);
  const ch = (i, n) => `<feFunc${n} type="table" tableValues="${a[i]} ${b[i]}"/>`;
  return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0"/><feComponentTransfer>${ch(0, "R")}${ch(1, "G")}${ch(2, "B")}</feComponentTransfer></filter>`;
}
let filterEl;
function applyPieceFilters(p) {
  if (!filterEl) {
    filterEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    filterEl.setAttribute("aria-hidden", "true");
    filterEl.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    document.body.prepend(filterEl);
  }
  // Blancs : contour sombre → couleur du trait, corps clair → couleur du fond. Noirs : l'inverse.
  filterEl.innerHTML = duoFilter("duo-w", p.whiteLine, p.whiteFill) + duoFilter("duo-b", p.blackFill, p.blackLine);
  document.documentElement.classList.toggle("duo", p.pieceColors !== "origine");
}

let styleEl;
export function applyPrefs() {
  if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "prefs-style"; document.head.appendChild(styleEl); }
  const p = prefs;
  if (!PIECE_SETS[p.pieceSet]) p.pieceSet = DEFAULT_SET;   // anciens jeux (Minimal, Lettres…) retirés
  if (p.pieceColors === "classique") p.pieceColors = "origine";
  if (p.board === "bois") p.board = "brun";              // ancien nom du plateau brun
  if ((p.accent || "").toLowerCase() === "#d94a33") p.accent = "#e23a1e"; // ancien rouge → rouge Red Knight
  applyPieceFilters(p);
  const board = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(boardSvg(p.boardLight, p.boardDark, p.boardPattern))}")`;
  const accentInk = lum(p.accent) > 0.6 ? "#111" : "#fff";
  styleEl.textContent = `
:root{--accent:${p.accent};--accent-ink:${accentInk};--sq-light:${p.boardLight};--sq-dark:${p.boardDark};}
cg-board{background-image:${board};background-size:100% 100%;}
.board-swatch-current{background-image:${board};}
${pieceCss(p.pieceSet)}`;
  document.documentElement.classList.toggle("no-coords", !p.coords);
}

/** Préférences propres à l'appareil + synchronisées au profil */
export function prefsForProfile() {
  const { pieceSet, board, boardLight, boardDark, boardPattern, pieceColors, whiteFill, whiteLine, blackFill, blackLine,
    accent, coords, showDests, animation, sound, autoQueen, premoves } = prefs;
  return { pieceSet, board, boardLight, boardDark, boardPattern, pieceColors, whiteFill, whiteLine, blackFill, blackLine,
    accent, coords, showDests, animation, sound, autoQueen, premoves };
}
