import { Chessground } from "chessground";
import { prefs, setPrefs, BOARDS, PIECE_COLORS, ACCENTS, DEFAULTS, boardSvg } from "../prefs.js?v=20261221191013";
import { PIECE_SETS, pieceUrl } from "../pieces.js?v=20261221191013";
const svgUrl = (svg) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
import { configured, sb, session, loadMyProfile, uploadAvatar, signOut, updatePassword, onAuth, rpc, offlineNote } from "../supa.js?v=20261221191013";
import { avatar, esc, toast, go, confirmBox, passwordToggles } from "../ui.js?v=20261221191013";

const SAMPLE = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 3 5";

export async function render(root) {
  root.innerHTML = `<div class="page settings">
    <div class="page-head"><p class="label">Compte et préférences</p><h1 class="display">Réglages</h1></div>
    <section class="block account-top" id="account"></section>
    <h2 class="section-title">Apparence et jeu</h2>
    <div class="settings-grid">
      <div class="preview-col">
        <div class="preview-board cg-wrap"></div>
        <p class="label dim center">Aperçu en direct · réglages enregistrés automatiquement</p>
      </div>
      <div class="settings-col">
        <section class="block">
          <h2 class="label">Style des pièces</h2>
          <div class="choice-grid sets" id="sets"></div>
        </section>
        <section class="block">
          <h2 class="label">Couleurs des pièces</h2>
          <div class="chips" id="pcolors"></div>
          <div class="color-pickers">
            <label><span class="label">Blancs · fond</span><input type="color" data-k="whiteFill"></label>
            <label><span class="label">Blancs · trait</span><input type="color" data-k="whiteLine"></label>
            <label><span class="label">Noirs · fond</span><input type="color" data-k="blackFill"></label>
            <label><span class="label">Noirs · trait</span><input type="color" data-k="blackLine"></label>
          </div>
        </section>
        <section class="block">
          <h2 class="label">Plateau</h2>
          <p class="sublabel">Classiques</p>
          <div class="choice-grid boards" id="boards"></div>
          <p class="sublabel">Style affiche</p>
          <div class="choice-grid boards" id="boards2"></div>
          <div class="color-pickers">
            <label><span class="label">Cases claires</span><input type="color" data-k="boardLight"></label>
            <label><span class="label">Cases foncées</span><input type="color" data-k="boardDark"></label>
            <label class="switch inline"><input type="checkbox" id="hatch"><span></span>Cases hachurées</label>
          </div>
        </section>
        <section class="block">
          <h2 class="label">Couleur d'accent</h2>
          <div class="chips" id="accents"></div>
        </section>
        <section class="block">
          <h2 class="label">Jeu</h2>
          <div class="toggles">
            ${[["coords", "Coordonnées autour du plateau"], ["showDests", "Afficher les coups possibles"], ["premoves", "Pré-coups (jouer pendant le tour adverse)"],
               ["autoQueen", "Promotion automatique en dame"], ["animation", "Animations"], ["sound", "Sons"]]
              .map(([k, l]) => `<label class="switch"><input type="checkbox" data-t="${k}"><span></span>${l}</label>`).join("")}
          </div>
          <button class="btn ghost sm" id="resetPrefs">Réinitialiser l'apparence</button>
          <details class="credits"><summary class="label">Crédits des jeux de pièces</summary><ul>${Object.values(PIECE_SETS).map((s) => `<li><b>${s.name}</b> : ${s.author} (${s.license})</li>`).join("")}</ul><p class="muted small">Dessins diffusés par le projet lichess.org.</p></details>
        </section>
      </div>
    </div></div>`;

  const cg = Chessground(root.querySelector(".preview-board"), {
    fen: SAMPLE, viewOnly: true, coordinates: true, lastMove: ["g1", "f3"], drawable: { enabled: false },
  });
  const ro = new ResizeObserver(() => cg.redrawAll()); ro.observe(root.querySelector(".preview-board"));

  const $ = (s) => root.querySelector(s);

  function paint() {
    $("#sets").innerHTML = Object.entries(PIECE_SETS).map(([k, set]) => `
      <button class="choice ${prefs.pieceSet === k ? "on" : ""}" data-set="${k}" title="${set.desc}">
        <span class="set-prev" style="background:${prefs.boardLight}">
          <i class="tint-w" style='background-image:url("${pieceUrl(k, "white", "knight")}")'></i>
          <i class="tint-b" style='background-image:url("${pieceUrl(k, "black", "queen")}")'></i>
        </span><span class="label">${set.name}</span><small class="set-desc">${set.desc}</small></button>`).join("");
    $("#pcolors").innerHTML = Object.entries(PIECE_COLORS).map(([k, c]) => `
      <button class="chip ${prefs.pieceColors === k ? "on" : ""}" data-pc="${k}"><i style="background:${c.whiteFill};border-color:${c.whiteLine}"></i><i style="background:${c.blackFill};border-color:${c.blackLine}"></i>${c.name}</button>`).join("")
      + `<button class="chip ${prefs.pieceColors === "custom" ? "on" : ""}" disabled>Perso</button>`;
    const boardBtns = (g) => Object.entries(BOARDS).filter(([, b]) => b.group === g).map(([k, b]) => `
      <button class="choice ${prefs.board === k ? "on" : ""}" data-board="${k}"${b.desc ? ` title="${b.desc}"` : ""}>
        <span class="board-prev" style='background-image:${svgUrl(boardSvg(b.light, b.dark, b.pattern || ""))}'></span><span class="label">${b.name}</span>${b.desc ? `<small class="set-desc">${b.desc}</small>` : ""}</button>`).join("");
    $("#boards").innerHTML = boardBtns("classique");
    $("#boards2").innerHTML = boardBtns("affiche");
    $("#accents").innerHTML = ACCENTS.map((c) => `<button class="swatch ${prefs.accent === c ? "on" : ""}" data-accent="${c}" style="background:${c}" aria-label="${c}"></button>`).join("")
      + `<label class="swatch picker" title="Autre couleur"><input type="color" id="accentPick" value="${prefs.accent}"></label>`;
    root.querySelectorAll("input[type=color][data-k]").forEach((i) => (i.value = prefs[i.dataset.k]));
    root.querySelectorAll("[data-t]").forEach((i) => (i.checked = !!prefs[i.dataset.t]));
    $("#hatch").checked = prefs.boardPattern === "hatch";
    cg.set({ coordinates: prefs.coords });
  }
  paint();

  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-set],[data-pc],[data-board],[data-accent]");
    if (!t) return;
    if (t.dataset.set) setPrefs({ pieceSet: t.dataset.set });
    else if (t.dataset.pc) { const c = PIECE_COLORS[t.dataset.pc]; setPrefs({ pieceColors: t.dataset.pc, whiteFill: c.whiteFill, whiteLine: c.whiteLine, blackFill: c.blackFill, blackLine: c.blackLine }); }
    else if (t.dataset.board) { const b = BOARDS[t.dataset.board]; setPrefs({ board: t.dataset.board, boardLight: b.light, boardDark: b.dark, boardPattern: b.pattern || "" }); }
    else if (t.dataset.accent) setPrefs({ accent: t.dataset.accent });
    paint();
  });
  root.addEventListener("input", (e) => {
    const i = e.target;
    if (i.dataset.k) {
      const patch = { [i.dataset.k]: i.value };
      if (i.dataset.k.startsWith("board")) patch.board = "custom"; else patch.pieceColors = "custom";
      setPrefs(patch);
      clearTimeout(paint._t); paint._t = setTimeout(paint, 250);
    } else if (i.id === "accentPick") { setPrefs({ accent: i.value }); }
  });
  root.addEventListener("change", (e) => {
    const i = e.target;
    if (i.dataset.t) { setPrefs({ [i.dataset.t]: i.checked }); paint(); }
    else if (i.id === "hatch") { setPrefs({ boardPattern: i.checked ? "hatch" : "" }); paint(); }
    else if (i.id === "accentPick") paint();
  });
  $("#resetPrefs").onclick = () => { setPrefs({ ...DEFAULTS }); paint(); };

  /* ---------- Compte ---------- */
  function paintAccount() {
    const acc = $("#account");
    if (!configured) { acc.innerHTML = `<h2 class="label">Compte</h2><p class="muted small">${offlineNote("Le compte joueur")} Vos réglages d'apparence sont mémorisés sur cet appareil.</p>`; return; }
    const p = session.profile;
    if (!p) { acc.innerHTML = `<h2 class="label">Compte</h2><p class="muted small">Connectez-vous pour retrouver vos réglages sur tous vos appareils.</p><div class="row"><a class="btn primary" href="#/connexion">Connexion</a><a class="btn" href="#/inscription">Créer un compte</a></div>`; return; }
    acc.innerHTML = `<h2 class="label">Compte</h2>
      <div class="account-grid">
        <div class="account-photo">${avatar(p, 120, "xl")}<div>
          <label class="btn sm">Changer la photo<input type="file" accept="image/*" id="photo" hidden></label>
          ${p.avatar_url ? `<button class="btn ghost sm" id="rmPhoto">Retirer</button>` : ""}
          <p class="muted small">JPG ou PNG, recadrée en carré.</p></div></div>
        <form class="form" id="profForm">
          <label class="field"><span class="label">Nom &amp; prénom</span><input name="full_name" value="${esc(p.full_name || "")}" maxlength="80" autocomplete="name" placeholder="Ex. : Marie Dupont"><small class="muted">Visible sur votre profil, pour que les autres joueurs sachent qui vous êtes.</small></label>
          <label class="field"><span class="label">Pseudo</span><input name="username" value="${esc(p.username)}" required pattern="[A-Za-z0-9_\\-]{3,20}" maxlength="20"></label>
          <label class="field"><span class="label">Bio</span><textarea name="bio" maxlength="300" rows="3" placeholder="Ouverture favorite, club, ville…">${esc(p.bio || "")}</textarea></label>
          <button class="btn primary">Enregistrer le profil</button>
        </form>
        <div class="account-side">
          <form class="form" id="pwForm">
            <label class="field"><span class="label">Nouveau mot de passe</span><input name="pw" type="password" minlength="6" autocomplete="new-password" required></label>
            <button class="btn">Changer le mot de passe</button>
          </form>
          <div class="row"><a class="btn ghost" href="#/@/${esc(p.username)}">Voir mon profil</a><button class="btn ghost" id="logout">Se déconnecter</button></div>
        </div>
      </div>`;
    passwordToggles(acc);
    $("#photo").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { toast("Envoi de la photo…"); await uploadAvatar(f); toast("Photo mise à jour"); paintAccount(); }
      catch (err) { toast(err.message, "error"); }
    };
    $("#rmPhoto")?.addEventListener("click", async () => {
      await sb.from("profiles").update({ avatar_url: null }).eq("id", p.id); await loadMyProfile(); paintAccount();
    });
    $("#profForm").onsubmit = async (e) => {
      e.preventDefault();
      const username = e.target.username.value.trim(), bio = e.target.bio.value.trim();
      const full_name = e.target.full_name.value.trim().replace(/\s+/g, " ");
      if (username.toLowerCase() !== p.username.toLowerCase() && !(await rpc("username_available", { p_username: username }))) { toast("Ce pseudo est déjà pris.", "error"); return; }
      const { error } = await sb.from("profiles").update({ username, bio, full_name }).eq("id", p.id);
      if (error) toast(error.message.includes("duplicate") ? "Ce pseudo est déjà pris." : error.message, "error");
      else { toast("Profil enregistré"); await loadMyProfile(); paintAccount(); }
    };
    $("#pwForm").onsubmit = async (e) => {
      e.preventDefault();
      try { await updatePassword(e.target.pw.value); toast("Mot de passe modifié"); e.target.reset(); } catch (err) { toast(err.message, "error"); }
    };
    $("#logout").onclick = async () => { if (await confirmBox("Déconnexion", "Se déconnecter de cet appareil ?", "Se déconnecter")) { await signOut(); go("#/"); } };
  }
  paintAccount();
  const off = onAuth(paintAccount);

  return () => { off(); ro.disconnect(); cg.destroy(); };
}
