import { configured, sb, session, onlineIds, onPresence, offlineNote } from "../supa.js?v=20261221192025";
import { avatar, esc, timeAgo } from "../ui.js?v=20261221192025";

const SORTS = [
  ["rating", "Elo"], ["games", "Parties jouées"], ["winrate", "% de victoires"],
  ["recent", "Dernière partie"], ["new", "Inscription récente"], ["name", "Pseudo (A → Z)"],
];

export async function render(root) {
  root.innerHTML = `<div class="page members">
    <div class="page-head"><p class="label" id="mbCount">Joueurs inscrits</p><h1 class="display">Membres</h1></div>
    <div class="mb-tools">
      <input id="mbSearch" type="search" placeholder="Rechercher un pseudo ou un nom…" autocomplete="off" aria-label="Rechercher un membre">
      <label class="field mb-sort"><span class="label">Trier par</span><select id="mbSort">${SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
      <label class="switch"><input type="checkbox" id="mbOnline"><span></span>En ligne seulement</label>
    </div>
    <div id="mbList" class="table-wrap"><div class="loading"><span class="spinner"></span></div></div>
  </div>`;
  const box = root.querySelector("#mbList");
  if (!configured) { box.innerHTML = `<p class="muted">${offlineNote("La liste des membres")}</p>`; return; }

  const [{ data: profiles, error }, { data: games }] = await Promise.all([
    sb.from("profiles").select("id,username,full_name,avatar_url,bio,rating,games,wins,draws,losses,created_at").order("created_at", { ascending: true }).limit(2000),
    sb.from("games").select("white,black,ended_at").eq("status", "finished").order("ended_at", { ascending: false }).limit(1000),
  ]);
  if (error) { box.innerHTML = `<p class="muted">${esc(error.message)}</p>`; return; }

  // dernière partie terminée de chaque joueur (en ligne ou contre l'ordinateur)
  const last = new Map();
  for (const g of games || []) for (const id of [g.white, g.black]) if (id && !last.has(id)) last.set(id, g.ended_at);
  const rows = profiles.map((p) => ({ ...p, last: last.get(p.id) || null, winrate: p.games ? p.wins / p.games : -1 }));

  function draw() {
    const q = root.querySelector("#mbSearch").value.trim().toLowerCase();
    const sort = root.querySelector("#mbSort").value;
    const onlyOnline = root.querySelector("#mbOnline").checked;
    let list = rows.filter((p) => (!q || p.username.toLowerCase().includes(q) || (p.full_name || "").toLowerCase().includes(q)) && (!onlyOnline || onlineIds.has(p.id)));
    const by = {
      rating: (a, b) => b.rating - a.rating || b.games - a.games,
      games: (a, b) => b.games - a.games || b.rating - a.rating,
      winrate: (a, b) => b.winrate - a.winrate || b.games - a.games,
      recent: (a, b) => (b.last || "").localeCompare(a.last || ""),
      new: (a, b) => b.created_at.localeCompare(a.created_at),
      name: (a, b) => a.username.localeCompare(b.username, "fr", { sensitivity: "base" }),
    }[sort];
    list.sort(by);
    const online = rows.filter((p) => onlineIds.has(p.id)).length;
    root.querySelector("#mbCount").textContent = `${rows.length} joueur${rows.length > 1 ? "s" : ""} inscrit${rows.length > 1 ? "s" : ""} · ${online} en ligne`;
    box.innerHTML = list.length ? `<table class="table mb-table stack">
      <thead><tr><th>Joueur</th><th class="r">Elo</th><th class="r">Parties</th><th class="r">V / N / D</th><th class="r">Victoires</th><th>Dernière partie</th><th>Membre depuis</th></tr></thead>
      <tbody>${list.map((p) => `
        <tr class="${p.id === session.user?.id ? "me" : ""}">
          <td><a class="player-cell" href="#/@/${esc(p.username)}"><span class="mb-av">${avatar(p, 36)}${onlineIds.has(p.id) ? `<i class="dot on" title="En ligne"></i>` : ""}</span>
            <span class="mb-id"><b>${esc(p.username)}</b>${p.full_name ? `<small>${esc(p.full_name)}</small>` : ""}</span></a></td>
          <td data-l="Elo" class="r mono big">${p.rating}</td>
          <td data-l="Parties" class="r mono">${p.games}</td>
          <td data-l="V / N / D" class="r mono">${p.wins} / ${p.draws} / ${p.losses}</td>
          <td data-l="Victoires" class="r">${p.games ? `<span class="mono">${Math.round(100 * p.winrate)} %</span><i class="bar mb-bar"><s style="width:${Math.round(100 * p.winrate)}%"></s></i>` : `<span class="dim">—</span>`}</td>
          <td data-l="Dernière partie" class="dim">${p.last ? timeAgo(p.last) : "Aucune"}</td>
          <td data-l="Membre depuis" class="dim">${new Date(p.created_at).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}</td>
        </tr>`).join("")}</tbody></table>`
      : `<div class="empty">${onlyOnline ? "Aucun membre en ligne pour le moment." : "Aucun membre ne correspond à la recherche."}</div>`;
  }
  root.querySelector("#mbSearch").addEventListener("input", draw);
  root.querySelector("#mbSort").addEventListener("change", draw);
  root.querySelector("#mbOnline").addEventListener("change", draw);
  draw();
  const off = onPresence(draw);
  return () => off();
}
