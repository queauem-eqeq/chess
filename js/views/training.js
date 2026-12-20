import { loadPuzzleStats } from "../training-data.js?v=20261220234727";

export async function render(root) {
  const s = loadPuzzleStats();
  const rate = s.solved + s.failed ? Math.round((100 * s.solved) / (s.solved + s.failed)) : 0;
  root.innerHTML = `
  <div class="page training">
    <div class="page-head"><p class="label">Progresser</p><h1 class="display">Entraînement</h1></div>
    <div class="train-grid">
      <a class="train-card" href="#/entrainement/problemes">
        <span class="train-art checker" aria-hidden="true"></span>
        <span class="label">Tactique</span>
        <span class="train-title">Problèmes</span>
        <span class="train-text">Trouvez le meilleur coup : mats, fourchettes, clouages, finales… Des milliers de positions issues de vraies parties, au niveau choisi.</span>
        <span class="train-stats mono">${s.solved} réussis · ${rate} % · série record ${s.best} · niveau ${s.rating}</span>
      </a>
      <a class="train-card" href="#/entrainement/ouvertures">
        <span class="train-art stripes" aria-hidden="true"></span>
        <span class="label">Théorie</span>
        <span class="train-title">Ouvertures</span>
        <span class="train-text">Plus de 3 800 lignes nommées, de la Partie italienne à la Défense sicilienne. Étudiez-les coup par coup, puis rejouez-les de mémoire.</span>
        <span class="train-stats mono">Codes ECO · noms en français</span>
      </a>
    </div>
    <div class="row train-quick">
      <a class="btn primary" href="#/entrainement/problemes?daily=1">Problème du jour</a>
      <a class="btn" href="#/entrainement/problemes?theme=mateIn2">Mat en 2</a>
      <a class="btn" href="#/entrainement/problemes?theme=fork">Fourchettes</a>
      <a class="btn" href="#/entrainement/ouvertures?practice=random">Ouverture au hasard</a>
    </div>
    <p class="muted small credit-line">Problèmes fournis en direct par la base libre de <a href="https://lichess.org/training" target="_blank" rel="noopener">lichess.org</a> · ouvertures : base <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener">chess-openings</a> (domaine public).</p>
  </div>`;
}
