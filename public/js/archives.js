// Cyber Escape : les réponses ne sont jamais en clair, seulement leur empreinte SHA-256
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const HASH = {
    1: '91278776838c8071aeb7476f31413f00c7d003cf589bb11139c1c6004c069f5a',
    2: 'c2b2f4becc316a55bc67606fee7e46f4d8f40fd59900abe1f0bf9778fdd13fd0',
    3: 'a8dff86bc7aaf8d9af449c58a3878f23c846e9f06bb9d3322de39dfefac63726'
  };
  const LOGIN_HASH = '5b4d227ddb7cd691f1ab4c85d784623386aeeb72bd3770570409d37d45e356fe';
  const SEALED_FLAG = 'CjkvIklmfWZzBTsrOgAAAABc';   // drapeau chiffré par XOR avec le mot de passe
  const HINTS = {
    1: ['Le message se termine par « = » : c\'est un encodage très courant sur le Web.', 'Après le Base64, chaque lettre a été décalée. De combien ? Relisez la phrase sur la 20e édition.', 'Chiffre de César, décalage de 20 : décalez chaque lettre de 6 vers l\'avant (ou 20 vers l\'arrière).'],
    2: ['Les développeurs laissent parfois des notes dans le code source HTML.', 'Clic droit, puis « Afficher le code source » (Ctrl+U), et cherchez un commentaire <!-- … --> près du formulaire.'],
    3: ['Cherchez une IP qui obtient plusieurs 401 (refusé) puis un 200 (accepté) sur /intranet/login.', 'Attention aux IP qui se ressemblent ! L\'adresse cache un nombre qui vous est familier.']
  };
  const hintIdx = { 1: 0, 2: 0, 3: 0 };
  const solved = new Set();
  const t0 = Date.now();

  const norm = s => s.trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
  async function sha(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function unlock(n) {
    solved.add(n);
    $('e' + n).classList.add('solved');
    $('lock' + n).classList.add('on');
    $('progress').textContent = `Verrous ouverts : ${solved.size} / 3`;
    const next = $('e' + (n + 1));
    if (next) { next.removeAttribute('aria-disabled'); next.querySelector('input').focus(); }
    if (solved.size === 3) finish();
  }

  async function finish() {
    const data = await Musee.load();
    $('avenir').innerHTML = data.oeuvres.filter(o => !o.reel).sort((a, b) => a.annee - b.annee)
      .map(o => `<li><strong>${o.annee}</strong> · ${Musee.esc(o.titre)}</li>`).join('');
    const s = Math.round((Date.now() - t0) / 1000);
    const nbHints = Object.values(hintIdx).reduce((a, b) => a + b, 0);
    $('final-time').textContent = `Archives ouvertes en ${Math.floor(s / 60)} min ${s % 60} s avec ${nbHints} indice(s).`;
    $('final').hidden = false;
    $('final').focus();
  }

  document.querySelectorAll('form[data-e]').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const n = Number(f.dataset.e), fb = $('f' + n);
    if (n > 1 && !solved.has(n - 1)) { fb.className = 'feedback ko'; fb.textContent = 'Ouvrez d\'abord le verrou précédent.'; return; }
    if (solved.has(n)) return;
    const raw = $('a' + n).value;
    const val = n === 2 ? raw.trim() : norm(raw);
    if ((await sha(val)) === HASH[n]) { fb.className = 'feedback ok'; fb.textContent = '✔ Verrou ouvert !'; unlock(n); }
    else { fb.className = 'feedback ko'; fb.textContent = '✘ Accès refusé. Réessayez ou demandez un indice.'; $('e' + n).classList.add('shake'); setTimeout(() => $('e' + n).classList.remove('shake'), 300); }
  }));

  document.querySelectorAll('[data-hint]').forEach(b => b.addEventListener('click', () => {
    const n = b.dataset.hint, list = HINTS[n];
    const fb = $('f' + n);
    fb.className = 'feedback';
    fb.textContent = '💡 ' + list[Math.min(hintIdx[n], list.length - 1)];
    hintIdx[n] = Math.min(hintIdx[n] + 1, list.length);
  }));

  // Faux intranet : le drapeau n'est déchiffrable qu'avec le bon mot de passe
  $('login').addEventListener('submit', async e => {
    e.preventDefault();
    const user = $('lg-user').value.trim(), pass = $('lg-pass').value;
    const msg = $('login-msg');
    if (!solved.has(1)) { msg.textContent = 'Intranet verrouillé : ouvrez d\'abord le verrou 1.'; return; }
    if (user.toLowerCase() === 'conservateur' && (await sha(pass)) === LOGIN_HASH) {
      const enc = atob(SEALED_FLAG);
      const flag = [...enc].map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ pass.charCodeAt(i % pass.length))).join('');
      msg.textContent = `Bienvenue, conservateur. Note interne : ${flag}`;
    } else msg.textContent = 'Identifiants invalides.';
  });
})();
