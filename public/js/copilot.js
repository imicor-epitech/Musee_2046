// Copilote « Le Guide » : appel au serveur (jamais directement à l'API IA) + mode dégradé local
'use strict';
(() => {
  const form = document.getElementById('copilot-form');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const answer = $('answer'), state = $('ai-state'), askBtn = $('ask');
  const esc = s => Musee.esc(s);
  let iaDispo = false;

  const CONF = {
    haute: 'Confiance élevée',
    moyenne: 'Confiance moyenne : vérifiez les cartels des œuvres',
    basse: 'Je ne suis pas sûr : réponse à vérifier',
    hors_sujet: 'Hors de mon domaine',
    degrade: 'Mode sans IA : parcours calculé par des règles simples'
  };

  function setState(on, txt) {
    iaDispo = on;
    state.innerHTML = `<span class="dot ${on ? 'on' : 'off'}" aria-hidden="true"></span> ${txt}`;
  }

  fetch('/api/status').then(r => r.json())
    .then(s => s.ia ? setState(true, `IA disponible (${esc(s.modele)})`) : setState(false, 'IA indisponible : le Guide fonctionne en mode sans IA'))
    .catch(() => setState(false, 'Serveur injoignable : mode sans IA local'));

  // ---------- Mode dégradé : recherche par mots-clés + remplissage du temps ----------
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const SYN = {
    espace: ['espace', 'cosmos', 'astronomie', 'planete', 'lune', 'etoile', 'fusee', 'comete'],
    sante: ['sante', 'medecine', 'vaccin', 'maladie', 'biologie', 'genetique', 'organe'],
    climat: ['climat', 'environnement', 'ecologie', 'ocean', 'eau', 'plastique', 'recyclage', 'energie', 'biodiversite'],
    numerique: ['numerique', 'informatique', 'ia', 'intelligence', 'code', 'internet', 'smartphone', 'logiciel'],
    societe: ['inclusion', 'accessibilite', 'savoir', 'education', 'collectif', 'signes', 'sourd']
  };
  function localGuide(question, temps, besoins, data) {
    const q = norm(question);
    const STOP = ['avec', 'pour', 'dans', 'mais', 'minutes', 'heure', 'heures', 'adore', 'aime', 'quelles', 'quels', 'sont', 'veux', 'voir', 'mon', 'fils', 'fille', 'suis'];
    const words = q.split(/[^a-z0-9]+/).filter(w => w.length > 3 && !STOP.includes(w));
    const themes = Object.entries(SYN).filter(([, l]) => l.some(w => q.includes(w))).map(([k]) => k);
    const scored = data.oeuvres.map(o => {
      const hay = norm([o.titre, o.resume, o.tags.join(' '), o.salle].join(' '));
      let sc = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
      themes.forEach(t => SYN[t].forEach(w => { if (hay.includes(w)) sc += 2; }));
      if (besoins.length && !besoins.every(b => o.acces.includes(b))) sc = -1;
      return { o, sc };
    }).filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc || a.o.annee - b.o.annee);
    const pertinent = scored.some(x => x.sc > 0);
    const parcours = []; let total = 0;
    for (const { o, sc } of scored) {
      if (pertinent && sc === 0) break;
      if (total + o.duree <= temps) { parcours.push(o.id); total += o.duree; }
    }
    return {
      reponse: pertinent
        ? `Voici un parcours de ${total} minutes construit à partir des mots-clés de votre demande.`
        : `Je n'ai pas reconnu de thème dans votre demande : voici une sélection chronologique de ${total} minutes.`,
      parcours, duree_totale: total, confiance: 'degrade',
      limites: "Sans IA, le Guide ne comprend pas les phrases : il compare des mots-clés. Il ne peut pas répondre aux questions ouvertes ni détecter les pièges. Pour en savoir plus, lisez les cartels des œuvres.",
      meta: { modele: 'aucun (règles locales)', appels_ia: 0 }
    };
  }

  async function render(res) {
    const data = await Musee.load();
    const items = res.parcours.map(id => data.oeuvres.find(o => o.id === id)).filter(Boolean);
    answer.innerHTML = `
      <div class="panel">
        <p class="conf ${res.confiance}">${CONF[res.confiance] || CONF.basse}</p>
        <p>${esc(res.reponse)}</p>
        ${items.length ? `<h3>Votre parcours (${res.duree_totale} min)</h3><ol>${items.map(o =>
          `<li><a href="#oeuvre-${o.id}">${esc(o.titre)}</a> (${o.annee}, ${o.duree} min${o.reel ? '' : ', <em>souvenir du futur, fictif</em>'})</li>`).join('')}</ol>` : ''}
        ${res.limites ? `<p class="notice"><strong>Limites :</strong> ${esc(res.limites)}</p>` : ''}
        <p class="meta">Modèle : ${esc(res.meta?.modele || '?')} · appels IA pour cette demande : ${res.meta?.appels_ia ?? 0}${res.meta?.ms ? ` · ${res.meta.ms} ms` : ''}</p>
      </div>`;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const question = $('q').value.trim();
    if (!question) { $('q').focus(); answer.innerHTML = '<p class="notice bad" role="alert">Écrivez d\'abord une demande.</p>'; return; }
    const temps = parseInt($('temps').value, 10);
    const besoins = [...form.querySelectorAll('input[name="besoins"]:checked')].map(i => i.value);
    const data = await Musee.load();
    askBtn.disabled = true; askBtn.textContent = 'Le Guide réfléchit…';
    answer.setAttribute('aria-busy', 'true');
    let res = null;
    if (!$('force-degrade').checked && iaDispo) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 15000);
        const r = await fetch('/api/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, temps, besoins }), signal: ctrl.signal });
        clearTimeout(t);
        if (r.ok) res = await r.json();
      } catch { /* bascule en mode dégradé */ }
    }
    if (!res) {
      res = localGuide(question, temps, besoins, data);
      if (iaDispo && !$('force-degrade').checked) res.limites = "L'IA n'a pas répondu à temps : réponse de secours. " + res.limites;
    }
    await render(res);
    answer.removeAttribute('aria-busy');
    askBtn.disabled = false; askBtn.textContent = 'Demander au Guide';
  });

  form.querySelectorAll('.examples button').forEach(b => b.addEventListener('click', () => {
    $('q').value = b.dataset.q;
    $('temps').value = b.dataset.t || '30';
    form.querySelectorAll('input[name="besoins"]').forEach(i => { i.checked = (b.dataset.b || '').split(',').includes(i.value); });
    $('q').focus();
  }));
})();
