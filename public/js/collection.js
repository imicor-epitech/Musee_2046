// Chargement de la collection + affichage des œuvres (page d'accueil)
'use strict';
window.Musee = (() => {
  let cache = null;
  const load = () => cache || (cache = fetch('/data/collection.json').then(r => r.json()));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ACCES = { audio: 'Audiodescription', tactile: 'Tactile', lsf: 'LSF' };
  const ACCES_ICONE = { audio: '🎧', tactile: '✋', lsf: '🤟' };
  // Couleur de salle désaturée (theme.css), couleur d'origine des données en secours
  const couleur = s => `var(--salle-${s.id}, ${s.couleur})`;
  const accesHtml = o => `<ul class="acces" aria-label="Accessibilité">${o.acces.map(a =>
    `<li><span aria-hidden="true">${ACCES_ICONE[a] || '♿'}</span> ${ACCES[a]}</li>`).join('')}</ul>`;
  const aile = s => s.nom.replace(/^Salle (du |de la |des )/, '');
  const metaHtml = (o, s) => `<span class="badge ${o.reel ? 'reel' : 'futur'}">${o.reel ? 'Réel' : 'Souvenir du futur'}</span> · ${esc(aile(s))} · ${o.duree} min`;

  // Une œuvre = une porte : fronton, plaque gravée (année + titre), vitrail, double porte, seuil
  function card(o, salles) {
    const s = salles.find(x => x.id === o.salle);
    const el = document.createElement('article');
    el.className = 'oeuvre porte';
    el.id = 'oeuvre-' + o.id;
    el.style.setProperty('--c', couleur(s));
    el.innerHTML = `
      <div class="porte-fronton" aria-hidden="true"></div>
      <header class="porte-plaque">
        <span class="annee">${o.annee}</span>
        <h3>${esc(o.titre)}</h3>
      </header>
      <div class="porte-baie">
        <div class="porte-vitrail" aria-hidden="true"></div>
        <button class="porte-battants" type="button" aria-haspopup="dialog" aria-label="Pousser la porte : ${esc(o.titre)} (${esc(s.nom)})">
          <span class="battant gauche" aria-hidden="true"><span class="panneau"></span><span class="panneau"></span><span class="poignee"></span></span>
          <span class="battant droit" aria-hidden="true"><span class="panneau"></span><span class="panneau"></span><span class="poignee"></span></span>
        </button>
      </div>
      <div class="porte-seuil">
        <p class="meta">${metaHtml(o, s)}</p>
        <p class="resume">${esc(o.resume)}</p>
        ${accesHtml(o)}
      </div>`;
    el.querySelector('.porte-battants').addEventListener('click', e => window.Salle.entrer(o, s, e.currentTarget));
    return el;
  }

  async function renderHome() {
    const grid = document.getElementById('oeuvres');
    if (!grid) return;
    const data = await load();
    document.getElementById('nb-oeuvres').textContent = data.oeuvres.length;
    const filters = document.getElementById('filters');
    const count = document.getElementById('coll-count');
    const all = [{ id: '*', nom: 'Toutes les salles' }, ...data.salles];
    const draw = salle => {
      grid.replaceChildren(...data.oeuvres
        .filter(o => salle === '*' || o.salle === salle)
        .sort((a, b) => a.annee - b.annee)
        .map(o => card(o, data.salles)));
      count.textContent = `${grid.children.length} œuvres affichées`;
      filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.salle === salle));
    };
    all.forEach(s => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.salle = s.id;
      b.textContent = s.nom;
      if (s.couleur) b.style.setProperty('--c', couleur(s));
      b.addEventListener('click', () => draw(s.id));
      filters.append(b);
    });
    draw('*');
  }

  document.addEventListener('DOMContentLoaded', renderHome);
  return { load, esc, couleur, accesHtml, metaHtml };
})();
