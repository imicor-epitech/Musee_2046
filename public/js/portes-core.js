// Noyau partagé du labyrinthe (jeu + vue visiteur) : génération déterministe à partir d'une graine
'use strict';
window.PortesCore = (() => {
  const COLS = 31, ROWS = 21, T = 30;
  const FLOOR = 0, WALL = 1, BREAK = 2, FAKE = 3, DOOR = 4, EXIT = 5;
  const ERAS = [
    { an: 2006, c: '#3ddc97' }, { an: 2016, c: '#4cc9f0' }, { an: 2026, c: '#ffd43b' },
    { an: 2036, c: '#b388ff' }, { an: 2046, c: '#ff6b9a' }
  ];
  const EFFECTS = ['plus', 'moins', 'inverse', 'pointsInv', 'tele', 'turbo', 'lent', 'triple', 'rebond', 'son', 'brouillard', 'gel', 'bouclier', 'chapeau', 'derive'];

  function rng(seed) {             // mulberry32
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const daySeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  function generate(seed) {
    const r = rng(seed);
    const g = Array.from({ length: ROWS }, () => Array(COLS).fill(WALL));
    // Labyrinthe parfait par parcours en profondeur
    const stack = [[1, 1]]; g[1][1] = FLOOR;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const n = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dy]) => [x + dx, y + dy, dx, dy])
        .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < COLS - 1 && ny < ROWS - 1 && g[ny][nx] === WALL);
      if (!n.length) { stack.pop(); continue; }
      const [nx, ny, dx, dy] = n[Math.floor(r() * n.length)];
      g[y + dy / 2][x + dx / 2] = FLOOR; g[ny][nx] = FLOOR; stack.push([nx, ny]);
    }
    // Murs internes : certains s'ouvrent, d'autres deviennent destructibles… ou font semblant
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      if (g[y][x] !== WALL) continue;
      const h = g[y][x - 1] === FLOOR && g[y][x + 1] === FLOOR, v = g[y - 1][x] === FLOOR && g[y + 1][x] === FLOOR;
      if (!(h || v)) continue;
      const k = r();
      if (k < 0.07) g[y][x] = FLOOR; else if (k < 0.27) g[y][x] = BREAK; else if (k < 0.33) g[y][x] = FAKE;
    }
    // Portes dans les couloirs
    const doors = new Map();
    const cand = [];
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      if (g[y][x] !== FLOOR || x + y < 5 || (x > COLS - 4 && y > ROWS - 4)) continue;
      const hw = g[y][x - 1] !== FLOOR && g[y][x + 1] !== FLOOR && g[y - 1][x] === FLOOR && g[y + 1][x] === FLOOR;
      const vw = g[y - 1][x] !== FLOOR && g[y + 1][x] !== FLOOR && g[y][x - 1] === FLOOR && g[y][x + 1] === FLOOR;
      if (hw || vw) cand.push([x, y]);
    }
    for (let i = 0; i < 26 && cand.length; i++) {
      const [x, y] = cand.splice(Math.floor(r() * cand.length), 1)[0];
      if ([...doors.values()].some(d => Math.abs(d.x - x) + Math.abs(d.y - y) < 3)) continue;
      g[y][x] = DOOR;
      const fx = [];
      while (fx.length < 3) { const e = EFFECTS[Math.floor(r() * EFFECTS.length)]; if (!fx.includes(e)) fx.push(e); }
      doors.set(x + ',' + y, { x, y, era: Math.floor(r() * ERAS.length), seed: Math.floor(r() * 3), hidden: r() < 0.35, effects: fx, last: [-99, -99] });
    }
    g[ROWS - 2][COLS - 2] = EXIT;
    return { g, doors, seed };
  }

  // Dessin du décor (mis en cache dans un canvas hors écran)
  function drawMaze(ctx, maze, opts = {}) {
    const { g } = maze;
    ctx.fillStyle = '#060a26'; ctx.fillRect(0, 0, COLS * T, ROWS * T);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const v = g[y][x], px = x * T, py = y * T;
      if (v === FLOOR || v === DOOR) {
        ctx.fillStyle = (x + y) % 2 ? '#0b1240' : '#0d1546'; ctx.fillRect(px, py, T, T);
      } else if (v === WALL) {
        ctx.fillStyle = '#26306e'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#323e8a'; ctx.fillRect(px + 2, py + 2, T - 4, 6);
      } else if (v === BREAK || v === FAKE) {
        ctx.fillStyle = '#2d3a78'; ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = '#7d8fd6'; ctx.lineWidth = 1.5;     // vitrine fissurée (identique pour les fausses !)
        ctx.beginPath(); ctx.moveTo(px + 6, py + 5); ctx.lineTo(px + 15, py + 15); ctx.lineTo(px + 11, py + 24); ctx.moveTo(px + 15, py + 15); ctx.lineTo(px + 25, py + 12); ctx.stroke();
        if (opts.reveal && v === FAKE) { ctx.fillStyle = 'rgba(255,107,129,.5)'; ctx.fillRect(px, py, T, T); }
      } else if (v === EXIT) {
        ctx.fillStyle = '#ffd43b'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#111'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('2046', px + T / 2, py + T / 2 + 4);
      }
    }
  }

  return { COLS, ROWS, T, FLOOR, WALL, BREAK, FAKE, DOOR, EXIT, ERAS, EFFECTS, rng, daySeed, generate, drawMaze };
})();
