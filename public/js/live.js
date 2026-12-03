// Vue visiteur : reçoit les positions en Server-Sent Events et redessine le labyrinthe de chaque joueur à partir de sa graine
'use strict';
(() => {
  const C = PortesCore, cv = document.getElementById('live'), ctx = cv.getContext('2d');
  cv.width = C.COLS * C.T; cv.height = C.ROWS * C.T;
  const cache = new Map();
  const bgFor = seed => {
    if (!cache.has(seed)) {
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      C.drawMaze(c.getContext('2d'), C.generate(seed)); cache.set(seed, c);
    }
    return cache.get(seed);
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const colors = ['#4cc9f0', '#ff8fab', '#3ddc97', '#ffd43b', '#b388ff'];
  let list = [];
  const es = new EventSource('/api/live');
  es.onmessage = e => { list = JSON.parse(e.data); render(); };
  function render() {
    const seed = list[0]?.seed || C.daySeed();
    ctx.drawImage(bgFor(seed), 0, 0);
    list.forEach((p, i) => {
      if (p.seed && p.seed !== seed) return;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(p.pseudo, p.x, p.y - 14);
    });
    document.getElementById('players').innerHTML = list.length
      ? list.map((p, i) => `<li><span class="pc${i % 5}">●</span> ${esc(p.pseudo)} : ${p.score} pts, ${p.portes} portes</li>`).join('')
      : '<li>Personne ne joue pour l\'instant.</li>';
  }
  render();
})();
