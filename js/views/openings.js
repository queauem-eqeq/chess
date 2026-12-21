import { Chess } from "chess.js";
import { GameUI } from "../game-ui.js?v=20261221155124";
import { esc, go, avatar } from "../ui.js?v=20261221155124";
import { session } from "../supa.js?v=20261221155124";
import { play } from "../sound.js?v=20261221155124";
import { loadOpenings, sanList, POPULAR, familyOf } from "../training-data.js?v=20261221155124";

const DATA_URL = new URL("../../data/ouvertures.tsv", import.meta.url).href;

/** Liste SAN → coups UCI (null si la ligne est invalide) */
function toUci(sans) {
  const c = new Chess(); const out = [];
  try { for (const s of sans) { const m = c.move(s); out.push(m.from + m.to + (m.promotion || "")); } } catch { return null; }
  return out;
}

export async function render(root, { query }) {
  root.innerHTML = `<div class="page training-page openings-page">
    <div class="page-head"><p class="label">Entraînement · théorie</p><h1 class="display">Ouvertures</h1></div>
    <div class="op-layout">
      <div class="op-board"></div>
      <aside class="op-list">
        <input id="opSearch" type="search" placeholder="Rechercher : sicilienne, Najdorf, C50…" autocomplete="off" aria-label="Rechercher une ouverture">
        <div class="op-tabs"><button class="chip on" data-tab="pop">À connaître</button><button class="chip" data-tab="all">Toutes (familles)</button></div>
        <div id="opResults" class="op-results"><div class="loading"><span class="spinner"></span></div></div>
      </aside>
    </div></div>`;

  let all;
  try { all = await loadOpenings(DATA_URL); }
  catch (e) { root.querySelector("#opResults").innerHTML = `<p class="muted">${esc(e.message)}</p>`; return; }

  let current = null, ucis = [], mode = "study", color = "white", errors = 0, timers = [], destroyed = false, tab = "pop";
  const later = (fn, ms) => timers.push(setTimeout(() => !destroyed && fn(), ms));
  const ui = new GameUI(root.querySelector(".op-board"), { onMove: (uci) => practiceMove(uci) });
  const players = () => {
    const me = { name: session.profile?.username || "Vous", avatar: avatar(session.profile || { username: "Vous" }, 34), sub: "Vous" };
    const theory = { name: "Théorie", avatar: `<span class="avatar avatar-ai" style="width:34px;height:34px"></span>`, sub: "Ligne de référence" };
    ui.setPlayers(color === "white" ? { white: me, black: theory } : { white: theory, black: me });
  };
  players();

  /* ---------- Liste ---------- */
  const byName = new Map(all.map((o) => [o.name, o]));
  const popular = POPULAR.map((n) => byName.get(n) || all.find((o) => o.name.startsWith(n))).filter(Boolean);
  const families = [...new Map(all.map((o) => [familyOf(o.name), o])).values()]   // 1re ligne (la plus courte) de chaque famille
    .map((o) => all.find((x) => familyOf(x.name) === familyOf(o.name) && x.name === familyOf(o.name)) || o);
  const count = (o) => all.filter((x) => familyOf(x.name) === familyOf(o.name)).length;

  function item(o, showCount = false) {
    return `<button class="op-item ${current === o ? "on" : ""}" data-i="${o.i}">
      <span class="op-eco mono">${esc(o.eco)}</span>
      <span class="grow"><b>${esc(o.fr)}</b><small>${esc(o.name)}${showCount ? ` · ${count(o)} lignes` : ""}</small></span>
      <span class="op-plies mono">${Math.ceil(o.plies / 2)}</span></button>`;
  }
  function list() {
    const q = root.querySelector("#opSearch").value.trim().toLowerCase();
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let rows;
    if (q) {
      const nq = norm(q);
      rows = all.filter((o) => norm(o.name).includes(nq) || norm(o.fr).includes(nq) || o.eco.toLowerCase() === nq || norm(o.pgn).includes(nq)).slice(0, 120);
    } else rows = tab === "pop" ? popular : families.sort((a, b) => count(b) - count(a));
    root.querySelector("#opResults").innerHTML = rows.length ? rows.map((o) => item(o, !q && tab === "all")).join("") + (q && rows.length === 120 ? `<p class="muted small">Affinez la recherche pour voir plus de lignes.</p>` : "")
      : `<div class="empty">Aucune ouverture trouvée.</div>`;
  }
  root.querySelector("#opSearch").addEventListener("input", list);
  root.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
    tab = b.dataset.tab; root.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x === b));
    root.querySelector("#opSearch").value = ""; list();
  });
  root.querySelector("#opResults").addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    select(all[+b.dataset.i]);
    if (matchMedia("(max-width: 900px)").matches) root.querySelector(".op-board").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- Étude ---------- */
  function select(o, practice = false) {
    timers.forEach(clearTimeout); timers = [];
    current = o; ucis = toUci(sanList(o.pgn)) || [];
    // couleur proposée : les Noirs pour une « défense », sinon les Blancs
    color = /Defen[cs]e|Counter|Countergambit/.test(familyOf(o.name)) ? "black" : "white";
    list();
    practice ? startPractice() : study();
  }

  function study() {
    mode = "study"; players();
    ui.setStart();
    ui.setOrientation(color);
    ui.setMovable(null);
    ui.setMoves(ucis);
    ui.goTo(0);
    panel();
  }

  /* ---------- Entraînement : rejouer la ligne de mémoire ---------- */
  function startPractice() {
    mode = "practice"; errors = 0; players();
    ui.setStart();
    ui.setOrientation(color);
    ui.setMovable(color);
    panel();
    if (color === "black") later(opponent, 500);
  }
  function opponent() {
    if (ui.moves.length >= ucis.length) return finished();
    ui.setMoves([...ui.moves, ucis[ui.moves.length]]);
    if (ui.moves.length >= ucis.length) return finished();
    ui.setMovable(color); panel();
  }
  function practiceMove(uci) {
    if (mode !== "practice") return;
    const ply = ui.moves.length - 1, expected = ucis[ply];
    ui.cg.setAutoShapes([]);
    if (uci !== expected) {
      errors++; play("low"); ui.setMovable(null);
      panel("wrong");
      later(() => {
        ui.setMoves(ui.moves.slice(0, -1)); ui.setMovable(color);
        if (errors >= 2) ui.cg.setAutoShapes([{ orig: expected.slice(0, 2), dest: expected.slice(2, 4), brush: "green" }]);
        panel(errors >= 2 ? "hint" : "");
      }, 650);
      return;
    }
    if (ui.moves.length >= ucis.length) return finished();
    ui.setMovable(null); panel("good");
    later(opponent, 420);
  }
  function finished() {
    mode = "done"; ui.setMovable(null); play("end"); panel();
  }

  function panel(flash = "") {
    if (!current) {
      ui.setHead(`<span class="label">Choisissez une ouverture</span>`);
      ui.setStatus(`<p class="muted small">Sélectionnez une ligne dans la liste pour l'étudier coup par coup, puis entraînez-vous à la rejouer de mémoire.</p>`);
      ui.setActions([{ label: "Ouverture au hasard", cls: "primary", onClick: random }]);
      return;
    }
    ui.setHead(`<span class="label">${esc(current.eco)} · ${Math.ceil(current.plies / 2)} coups</span><span class="label dim">${color === "white" ? "Côté Blancs" : "Côté Noirs"}</span>`);
    let h = `<div class="op-title">${esc(current.fr)}</div><p class="muted small">${esc(current.name)}</p>`;
    if (mode === "study") h += `<p class="small">Parcourez la ligne avec les flèches ◀ ▶ (ou le clavier), puis lancez l'entraînement.</p>`;
    else if (mode === "done") h += `<div class="result-box"><div class="result-score">${errors ? "Terminé" : "Parfait"}</div><div>${errors ? `Ligne rejouée avec ${errors} erreur${errors > 1 ? "s" : ""}.` : "Ligne rejouée sans erreur !"}</div></div>`;
    else if (flash === "wrong") h += `<div class="status-line accent-text">Ce n'est pas le coup de la ligne</div>`;
    else if (flash === "hint") h += `<div class="status-line your-turn">À vous</div><p class="muted small">La flèche verte montre le coup attendu.</p>`;
    else if (flash === "good") h += `<div class="status-line your-turn">Exact !</div>`;
    else h += `<div class="status-line your-turn">À vous : jouez le coup de la ligne</div><p class="muted small">Coup ${Math.floor(ui.moves.length / 2) + 1} · ${errors} erreur${errors > 1 ? "s" : ""}</p>`;
    ui.setStatus(h);
    ui.setExtra(`<div class="seg op-color" role="radiogroup" aria-label="Côté joué">
      <label><input type="radio" name="opc" value="white" ${color === "white" ? "checked" : ""}><span>Je joue les Blancs</span></label>
      <label><input type="radio" name="opc" value="black" ${color === "black" ? "checked" : ""}><span>Je joue les Noirs</span></label></div>`)
      .querySelectorAll("input[name=opc]").forEach((r) => r.onchange = () => { color = r.value; mode === "study" ? study() : startPractice(); });
    ui.setActions(mode === "study"
      ? [{ label: "S'entraîner", cls: "primary", onClick: startPractice }, { label: "Au hasard", cls: "ghost", onClick: random }]
      : [{ label: mode === "done" ? "Recommencer" : "Recommencer", cls: mode === "done" ? "primary" : "ghost", onClick: startPractice },
         { label: "Étudier", cls: "ghost", onClick: study }, { label: "Au hasard", cls: "ghost", onClick: random }]);
  }

  function random() {
    const pool = popular.length ? all.filter((o) => popular.some((p) => familyOf(p.name) === familyOf(o.name)) && o.plies >= 6 && o.plies <= 16) : all;
    select(pool[Math.floor(Math.random() * pool.length)], true);
  }

  list();
  if (query.practice === "random") random(); else panel();
  return () => { destroyed = true; timers.forEach(clearTimeout); ui.destroy(); };
}
