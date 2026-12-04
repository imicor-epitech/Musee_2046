// Charge le jeu Pingu seulement quand on le demande (économie mémoire : 0 octet de jeu tant qu'on ne joue pas)
'use strict';
(() => {
  let loading = null;
  function start() {
    if (window.PinguGame) return window.PinguGame.start();
    loading = loading || new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = '/js/pingu.js';
      s.onload = ok; s.onerror = () => { loading = null; s.remove(); ko(new Error('pingu.js introuvable')); };
      document.head.append(s);
    });
    loading.then(() => window.PinguGame.start()).catch(e => console.warn('[pingu]', e.message));
  }
  ['pingu-start', 'pingu-start-2'].forEach(id => document.getElementById(id)?.addEventListener('click', start));
  // Code caché : taper « pingu » n'importe où lance l'aventure
  let buf = '';
  addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    buf = (buf + e.key.toLowerCase()).slice(-5);
    if (buf === 'pingu') start();
  });
})();
