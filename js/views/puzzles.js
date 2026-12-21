import { Chess } from "chess.js";
import { GameUI } from "../game-ui.js?v=20261221155124";
import { session } from "../supa.js?v=20261221155124";
import { avatar, esc, toast, go } from "../ui.js?v=20261221155124";
import { play } from "../sound.js?v=20261221155124";
import { PUZZLE_THEMES, DIFFICULTIES, themeFr, loadPuzzleStats, savePuzzleStats, updatePuzzleRating } from "../training-data.js?v=20261221155124";

const API = "https://lichess.org/api/puzzle/";
const PKEY = "echequemat-problemes-reglages";

export async function render(root, { query }) {
  let opts = { theme: "", difficulty: "normal" };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(PKEY) || "{}")); } catch {}
  if (query.theme !== undefined) opts.theme = query.theme;
  const saveOpts = () => { try { localStorage.setItem(PKEY, JSON.stringify(opts)); } catch {} };

  root.innerHTML = `<div class="page game-page training-page"></div>`;
  const stats = loadPuzzleStats();
  let pz = null, step = 0, failed = false, done = false, shown = false, color = "white", hintLevel = 0, timers = [], destroyed = false;
  const later = (fn, ms) => timers.push(setTimeout(() => !destroyed && fn(), ms));

  const ui = new GameUI(root.firstElementChild, { onMove: (uci) => userMove(uci) });

  /* ---------- Chargement d'un problème ---------- */
  async function next(daily = false) {
    timers.forEach(clearTimeout); timers = [];
    ui.setMovable(null); ui.cg.setAutoShapes([]);
    ui.setStatus(`<div class="status-line thinking">Chargement du problème</div>`);
    ui.setActions([]);
    let data;
    try {
      const url = daily ? API + "daily" : API + "next?" + new URLSearchParams({ ...(opts.theme && { angle: opts.theme }), difficulty: opts.difficulty });
      const r = await fetch(url, { headers: { Accept: "application/json" } });
      if (r.status === 429) throw new Error("Trop de demandes : attendez une minute avant le problème suivant.");
      if (!r.ok) throw new Error("Le service de problèmes ne répond pas (lichess.org).");
      data = await r.json();
    } catch (e) {
      ui.setStatus(`<div class="status-line">Problème indisponible</div><p class="muted small">${esc(e.message)}</p>`);
      ui.setActions([{ label: "Réessayer", cls: "primary", onClick: () => next(daily) }]);
      return;
    }
    if (destroyed) return;
    // La partie est donnée jusqu'au dernier coup de l'adversaire ; on part de la position juste avant.
    const sans = data.game.pgn.split(" ");
    const c = new Chess();
    sans.slice(0, -1).forEach((m) => c.move(m));
    const startFen = c.fen();
    const last = c.move(sans.at(-1));
    pz = { id: data.puzzle.id, rating: data.puzzle.rating, themes: data.puzzle.themes, solution: data.puzzle.solution,
           lastUci: last.from + last.to + (last.promotion || ""), gameId: data.game.id };
    color = c.turn() === "w" ? "white" : "black";
    step = 0; failed = false; done = false; shown = false; hintLevel = 0;

    ui.setOrientation(color);
    ui.setStart(startFen);
    ui.setPlayers({
      [color]: { name: session.profile?.username || "Vous", avatar: avatar(session.profile || { username: "Vous" }, 34), rating: stats.rating, sub: "Votre niveau problèmes" },
      [color === "white" ? "black" : "white"]: { name: `Problème ${pz.id}`, avatar: `<span class="avatar avatar-ai" style="width:34px;height:34px"></span>`, rating: daily ? null : pz.rating, sub: daily ? "Problème du jour" : "Difficulté du problème" },
    });
    ui.setHead(`<span class="label">${daily ? "Problème du jour" : esc(PUZZLE_THEMES.find(([k]) => k === opts.theme)?.[1] || "Tous thèmes")}</span><span class="label dim">${DIFFICULTIES.find(([k]) => k === opts.difficulty)?.[1] || ""}</span>`);
    // l'adversaire joue son dernier coup, puis c'est au joueur
    later(() => { ui.setMoves([pz.lastUci]); ui.setMovable(color); status(); }, 500);
    status(true);
  }

  /* ---------- Coups du joueur ---------- */
  function userMove(uci) {
    if (!pz || done) return;
    const expected = pz.solution[step];
    // un autre coup qui mate est aussi accepté
    const ok = uci === expected || (uci.slice(0, 4) === expected.slice(0, 4) && !expected[4]) || ui.chess.isCheckmate();
    if (!ok) {
      if (!failed) { failed = true; stats.failed++; stats.streak = 0; updatePuzzleRating(stats, pz.rating, false); savePuzzleStats(stats); }
      play("low");
      ui.setMovable(null);
      status(false, "wrong");
      later(() => { ui.setMoves(ui.moves.slice(0, -1)); ui.setMovable(color); status(); }, 700);
      return;
    }
    step++; hintLevel = 0; ui.cg.setAutoShapes([]);
    if (step >= pz.solution.length || ui.chess.isCheckmate()) return solved();
    ui.setMovable(null);
    status(false, "good");
    later(() => {
      ui.setMoves([...ui.moves, pz.solution[step]]); step++;
      if (step >= pz.solution.length) return solved();
      ui.setMovable(color); status();
    }, 450);
  }

  function solved() {
    done = true;
    ui.setMovable(null);
    if (!failed) {
      stats.solved++; stats.streak++; stats.best = Math.max(stats.best, stats.streak);
      updatePuzzleRating(stats, pz.rating, true); savePuzzleStats(stats);
    }
    play("end");
    status();
  }

  function showSolution() {
    if (!pz || done) return;
    if (!failed) { failed = true; stats.failed++; stats.streak = 0; updatePuzzleRating(stats, pz.rating, false); savePuzzleStats(stats); }
    ui.setMovable(null); ui.cg.setAutoShapes([]);
    const playRest = () => {
      if (step >= pz.solution.length) { done = true; status(); return; }
      ui.setMoves([...ui.moves, pz.solution[step]]); step++;
      later(playRest, 650);
    };
    done = true; shown = true;
    status(false, "solution");
    later(playRest, 300);
  }

  function hint() {
    if (!pz || done) return;
    const m = pz.solution[step];
    hintLevel++;
    ui.cg.setAutoShapes(hintLevel === 1 ? [{ orig: m.slice(0, 2), brush: "green" }] : [{ orig: m.slice(0, 2), dest: m.slice(2, 4), brush: "green" }]);
  }

  /* ---------- Panneau ---------- */
  function status(loading = false, flash = "") {
    const side = color === "white" ? "Blancs" : "Noirs";
    let h = "";
    if (loading) h = `<div class="status-line">Regardez le coup adverse…</div>`;
    else if (done && !failed) h = `<div class="result-box"><div class="result-score">Réussi</div><div>Bravo, problème résolu !</div></div>`;
    else if (done && shown) h = `<div class="result-box"><div class="result-score">Solution</div><div>${flash === "solution" ? "Voici la solution…" : "Retenez-la pour la prochaine fois."}</div></div>`;
    else if (done) h = `<div class="result-box"><div class="result-score">Terminé</div><div>Résolu, mais après une erreur : la série repart à zéro.</div></div>`;
    else if (flash === "wrong") h = `<div class="status-line accent-text">Ce n'est pas le bon coup</div><p class="muted small">Réessayez : la position revient.</p>`;
    else if (flash === "good") h = `<div class="status-line your-turn">Bon coup !</div><p class="muted small">Continuez…</p>`;
    else h = `<div class="status-line your-turn">À vous : ${step ? "continuez" : "trouvez le meilleur coup"}</div><p class="muted small">Vous jouez les ${side}.</p>`;

    if (done && pz) {
      h += `<div class="pz-info"><span class="label">Difficulté ${pz.rating}</span><div class="tags">${pz.themes.map((t) => `<span class="tag">${esc(themeFr(t))}</span>`).join("")}</div>
        <a class="label link" href="https://lichess.org/training/${esc(pz.id)}" target="_blank" rel="noopener">Voir sur lichess ↗</a></div>`;
    }
    h += `<div class="pz-stats mono"><span>Niveau <b>${stats.rating}</b></span><span>Série <b>${stats.streak}</b></span><span>Réussis <b>${stats.solved}</b></span><span>Record <b>${stats.best}</b></span></div>`;
    ui.setStatus(h);

    ui.setExtra(`
      <div class="pz-filters">
        <label class="field"><span class="label">Thème</span><select id="pzTheme">${PUZZLE_THEMES.map(([k, l]) => `<option value="${k}" ${k === opts.theme ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field"><span class="label">Difficulté</span><select id="pzDiff">${DIFFICULTIES.map(([k, l]) => `<option value="${k}" ${k === opts.difficulty ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      </div>`);
    root.querySelector("#pzTheme").onchange = (e) => { opts.theme = e.target.value; saveOpts(); next(); };
    root.querySelector("#pzDiff").onchange = (e) => { opts.difficulty = e.target.value; saveOpts(); next(); };

    ui.setActions(done || loading
      ? [{ label: "Problème suivant", cls: "primary", disabled: loading, onClick: () => next() }, { label: "Entraînement", cls: "ghost", onClick: () => go("#/entrainement") }]
      : [{ label: "Indice", cls: "ghost", onClick: hint }, { label: "Solution", cls: "ghost", onClick: showSolution }, { label: "Passer", cls: "ghost", onClick: () => { if (!failed) { failed = true; stats.streak = 0; savePuzzleStats(stats); } next(); } }]);
  }

  next(query.daily === "1");
  return () => { destroyed = true; timers.forEach(clearTimeout); ui.destroy(); };
}
