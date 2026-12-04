// Entrée dans une salle : la porte s'ouvre, la lumière sort, la « caméra » traverse l'ouverture.
// Destination : une vue plein écran (dialog modal) avec la version texte de la salle sur un pupitre.
// La scène 3D (étape suivante) viendra se loger dans .salle-scene ; la version texte reste toujours disponible.
// prefers-reduced-motion : simple fondu.
'use strict';
window.Salle = (() => {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const css = getComputedStyle(document.documentElement);
  const D = (parseFloat(css.getPropertyValue('--duree-porte')) || 1.2) * 1000;
  const EASE = css.getPropertyValue('--easing-porte').trim() || 'ease-in-out';
  const FONDU = 260;

  let moteur = null;       // promesse du module 3D (chargé au premier clic seulement)
  const chargerMoteur = () => moteur || (moteur = import('/js/salles/moteur.js').catch(e => {
    console.warn('[salle 3D] indisponible, version texte seule :', e.message); moteur = null; return null;
  }));
  // Test léger (sans créer de contexte) ; si WebGL échoue quand même, monterScene() retombe sur la version texte
  const webgl = 'WebGL2RenderingContext' in window;
  let visite = 0;          // identifiant de la visite en cours (évite de monter une scène après être ressorti)

  let vue = null;          // le <dialog> de la salle
  let courant = null;      // { article, bouton, anims: [], k }
  let occupe = false;

  function creerVue() {
    vue = document.createElement('dialog');
    vue.className = 'salle-vue';
    vue.setAttribute('aria-labelledby', 'sv-titre');
    // Échap : on joue l'animation de sortie au lieu de fermer brutalement
    vue.addEventListener('cancel', e => { e.preventDefault(); demanderRetour(); });
    vue.addEventListener('click', e => {
      if (e.target.closest('[data-retour]')) demanderRetour();
      const bt = e.target.closest('[data-version-texte]');
      if (bt) bt.setAttribute('aria-pressed', vue.classList.toggle('texte-visible'));
    });
    document.body.append(vue);
    addEventListener('popstate', () => { if (courant && !occupe) retour(); });
  }

  function remplir(o, s) {
    const { esc, accesHtml, metaHtml, couleur } = window.Musee;
    vue.style.setProperty('--c', couleur(s));
    vue.dataset.salle = s.id;
    vue.classList.remove('avec-3d', 'texte-visible');
    vue.innerHTML = `
      <header class="sv-barre">
        <button class="btn ghost" type="button" data-retour>← Retour au hall</button>
        <p class="sv-lieu">${esc(s.nom)} <span aria-hidden="true">·</span> <span>${esc(s.theme)}</span></p>
        <button class="btn ghost sv-texte" type="button" data-version-texte aria-pressed="false" aria-controls="sv-pupitre" hidden>Version texte</button>
      </header>
      <div class="salle-scene" aria-hidden="true"></div>
      <p class="sv-aide" id="sv-aide" hidden>Glissez pour regarder autour<span class="sv-aide-clavier"> · au clavier : flèches, et Début pour recentrer</span></p>
      <article class="pupitre" id="sv-pupitre">
        <div class="pupitre-vitrail" aria-hidden="true"></div>
        <span class="annee">${o.annee}</span>
        <h2 id="sv-titre">${esc(o.titre)}</h2>
        <p class="meta">${metaHtml(o, s)}</p>
        <p class="resume">${esc(o.resume)}</p>
        ${accesHtml(o)}
      </article>`;
  }

  const fini = a => a.finished.catch(() => {});

  async function entrer(o, s, bouton) {
    if (occupe || courant) return;
    occupe = true;
    if (!vue) creerVue();
    remplir(o, s);
    const article = bouton.closest('.porte');
    courant = { article, bouton, anims: [], id: ++visite };
    history.pushState({ salle: o.id }, '');
    // Three.js + la salle se chargent pendant l'animation de la porte
    const m3d = webgl ? chargerMoteur() : Promise.resolve(null);

    if (reduit.matches) {
      vue.showModal();
      monterScene(o, s, m3d, courant.id);
      await fini(vue.animate({ opacity: [0, 1] }, { duration: FONDU, easing: 'ease-out' }));
      vue.querySelector('[data-retour]').focus();
      occupe = false;
      return;
    }

    // 1. Les battants s'ouvrent (transition CSS sur .ouverte), la lumière monte derrière
    const r = bouton.getBoundingClientRect();
    article.classList.add('ouverte');

    // 2. Caméra : on agrandit la page autour du centre de la porte jusqu'à ce que l'ouverture remplisse l'écran
    const main = document.getElementById('contenu');
    const m = main.getBoundingClientRect();
    const k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15;
    main.style.transformOrigin = `${r.left + r.width / 2 - m.left}px ${r.top + r.height / 2 - m.top}px`;
    document.documentElement.classList.add('en-passage');

    // 3. Halo de lumière posé sur l'ouverture, qui grandit avec elle
    const lumiere = document.createElement('div');
    lumiere.className = 'lumiere-porte';
    lumiere.setAttribute('aria-hidden', 'true');
    Object.assign(lumiere.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.append(lumiere);

    const opts = { duration: D, easing: EASE, fill: 'forwards' };
    const camera = main.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1)', offset: .38 }, { transform: `scale(${k})` }
    ], opts);
    const halo = lumiere.animate([
      { opacity: 0, transform: 'scale(1)' },
      { opacity: .55, transform: 'scale(1)', offset: .38 },
      { opacity: 1, transform: `scale(${k})`, offset: .85 },
      { opacity: 1, transform: `scale(${k})` }
    ], opts);
    const entete = document.querySelector('.site-header')?.animate({ opacity: [1, 0] }, { ...opts, duration: D * .6, delay: D * .35 });
    courant.anims = [camera, halo, entete].filter(Boolean);
    courant.k = k;
    await fini(camera);

    // 4. On est dans la salle : la vue apparaît dans la lumière
    vue.showModal();
    vue.querySelector('[data-retour]').focus();
    // On laisse un court instant à la scène pour son premier rendu, sinon elle apparaîtra dès qu'elle est prête
    await Promise.race([monterScene(o, s, m3d, courant.id), new Promise(r => setTimeout(r, 450))]);
    await fini(vue.animate({ opacity: [0, 1] }, { duration: FONDU, easing: 'ease-out' }));
    lumiere.remove();
    occupe = false;
  }

  // Monte la scène 3D de l'aile dans la vue ; en cas d'échec (pas de WebGL, réseau…), la version texte reste affichée
  async function monterScene(o, s, m3d, id) {
    try {
      const m = await m3d;
      if (!m || !m.aUneScene(s.id) || id !== visite) return;
      const conteneur = vue.querySelector('.salle-scene');
      const scene = await m.monter(conteneur, { oeuvre: o, salle: s, reduit: reduit.matches });
      if (!scene) return;
      if (id !== visite || !courant) { scene.detruire(); return; }
      courant.scene = scene;
      conteneur.removeAttribute('aria-hidden');
      Object.assign(conteneur, { tabIndex: 0 });
      conteneur.setAttribute('role', 'img');
      conteneur.setAttribute('aria-label', `Vue en 3D de la ${s.nom}. Le cartel de l'œuvre est sur le pupitre central.`);
      conteneur.setAttribute('aria-describedby', 'sv-aide');
      vue.querySelector('[data-version-texte]').hidden = false;
      vue.querySelector('#sv-aide').hidden = false;
      vue.classList.add('avec-3d');
    } catch (e) {
      console.warn('[salle 3D] échec, version texte seule :', e.message);
    }
  }

  // Bouton Retour / Échap : on passe par l'historique pour que le bouton « précédent » du navigateur fasse pareil
  function demanderRetour() {
    if (occupe) return;
    if (history.state?.salle) history.back(); else retour();
  }

  async function retour() {
    if (!courant || occupe) return;
    occupe = true;
    const { article, bouton, anims, k } = courant;
    await fini(vue.animate({ opacity: [1, 0] }, { duration: FONDU, easing: 'ease-in', fill: 'forwards' }));
    vue.close();
    vue.getAnimations().forEach(a => a.cancel());
    courant.scene?.detruire();
    visite++;

    if (anims.length) {
      // On ressort : la lumière couvre l'écran puis se resserre sur l'ouverture, la caméra recule, la porte se referme
      const r = bouton.getBoundingClientRect();
      const lumiere = document.createElement('div');
      lumiere.className = 'lumiere-porte';
      lumiere.setAttribute('aria-hidden', 'true');
      document.body.append(lumiere);
      // Le bouton est encore agrandi par la caméra : on retrouve sa taille d'origine
      const w = r.width / k, h = r.height / k;
      Object.assign(lumiere.style, { left: (r.left + r.width / 2 - w / 2) + 'px', top: (r.top + r.height / 2 - h / 2) + 'px', width: w + 'px', height: h + 'px' });
      const halo = lumiere.animate([
        { opacity: 1, transform: `scale(${k})` }, { opacity: .6, transform: 'scale(1)', offset: .62 }, { opacity: 0, transform: 'scale(1)' }
      ], { duration: D, easing: EASE, fill: 'forwards' });
      anims.forEach(a => a.reverse());
      setTimeout(() => article.classList.remove('ouverte'), D * .55);
      await Promise.all([fini(halo), ...anims.map(fini)]);
      anims.forEach(a => a.cancel());
      lumiere.remove();
      document.getElementById('contenu').style.transformOrigin = '';
      document.documentElement.classList.remove('en-passage');
    }
    courant = null;
    bouton.focus({ preventScroll: true });
    occupe = false;
  }

  return { entrer, retour: demanderRetour };
})();
