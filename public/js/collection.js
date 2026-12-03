// Chargement de la collection + affichage des œuvres (page d'accueil)
'use strict';
window.Musee = (() => {
  let cache = null;
  const load = () => cache || (cache = fetch('/data/collection.json').then(r => r.json()));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ACCES = { audio: 'Audiodescription', tactile: 'Tactile', lsf: 'LSF' };

  function card(o, salles) {
    const s = salles.find(x => x.id === o.salle);
    const el = document.createElement('article');
    el.className = 'oeuvre';
    el.id = 'oeuvre-' + o.id;
    el.style.setProperty('--c', s.couleur);
    el.innerHTML = `
      <span class="annee">${o.annee}</span>
      <h3>${esc(o.titre)}</h3>
      <span><span class="badge ${o.reel ? 'reel' : 'futur'}">${o.reel ? 'Réel' : 'Souvenir du futur'}</span> · ${esc(s.nom)} · ${o.duree} min</span>
      <p>${esc(o.resume)}</p>
      <ul class="tags" aria-label="Accessibilité">${o.acces.map(a => `<li>♿ ${ACCES[a]}</li>`).join('')}</ul>`;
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
      b.addEventListener('click', () => draw(s.id));
      filters.append(b);
    });
    draw('*');
  }

  document.addEventListener('DOMContentLoaded', renderHome);
  return { load, esc };
})();
