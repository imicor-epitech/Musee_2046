// La Salle des Portes Temporelles — défi Lasergame Evolution
'use strict';
(() => {
  const C = PortesCore, { COLS, ROWS, T, FLOOR, WALL, BREAK, FAKE, DOOR, EXIT, ERAS } = C;
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  cv.width = COLS * T; cv.height = ROWS * T;
  const bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const bgx = bg.getContext('2d');

  const DUREE = 180;                 // secondes de jeu
  const ICON = { plus: '➕', moins: '➖', inverse: '🔄', pointsInv: '🔃', tele: '🌀', turbo: '⚡', lent: '🐌', triple: '🔱', rebond: '🎱', son: '🔊', brouillard: '🌫️', gel: '⏸️', bouclier: '🛡️', chapeau: '🎩', derive: '🎲', ailes: '🥤', rainbow: '🌈' };
  const LABEL = { plus: '+50 points', moins: '−30 points', inverse: 'Commandes inversées !', pointsInv: 'Points inversés !', tele: 'Téléportation !', turbo: 'Turbo !', lent: 'Ralenti…', triple: 'Laser triple !', rebond: 'Laser rebondissant !', son: 'Son surprise', brouillard: 'Brouillard temporel', gel: 'Chrono gelé', bouclier: 'Accessoire : bouclier', chapeau: 'Accessoire : chapeau haut-de-forme (+25)', derive: 'Perte des commandes !' };

  let maze, players, bots, lasers, particles, state = 'menu', mode = 'solo', t0 = 0, elapsed = 0, frozenAcc = 0, lastTs = 0;
  let jeton = null, revealUntil = 0, konami = [], typed = '', muted = false, liveId = Math.random().toString(36).slice(2, 10), lastLive = 0, shake = 0;

  // ---------- Audio (synthétisé : aucun fichier, libre de droits) ----------
  let ac = null, musicTimer = null;
  function audio() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
  function beep(f = 440, d = 0.1, type = 'square', vol = 0.06, slide = 0) {
    if (muted) return;
    const a = audio(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), a.currentTime + d);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d);
  }
  const SFX = {
    shoot: () => beep(880, 0.08, 'square', 0.04, -500),
    good: () => { beep(660, 0.08, 'triangle'); setTimeout(() => beep(990, 0.12, 'triangle'), 80); },
    bad: () => beep(180, 0.25, 'sawtooth', 0.06, -100),
    door: () => beep(520, 0.15, 'sine', 0.08, 300),
    wall: () => beep(120, 0.12, 'square', 0.05),
    weird: () => { for (let i = 0; i < 6; i++) setTimeout(() => beep(200 + Math.random() * 1200, 0.09, ['sine', 'square', 'sawtooth'][i % 3], 0.05), i * 60); },
    secret: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'triangle', 0.07), i * 90))
  };
  function music(onOff) {
    clearInterval(musicTimer);
    if (!onOff) return;
    const notes = [220, 277, 330, 415, 330, 277, 196, 247, 294, 370, 294, 247];
    let i = 0;
    musicTimer = setInterval(() => { if (!muted && state === 'play') beep(notes[i++ % notes.length], 0.18, 'triangle', 0.025); }, 220);
  }

  // ---------- Joueurs ----------
  const CTRL = {
    solo: [{ up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], fire: ['Space', 'Enter'] }],
    duo: [
      { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], fire: ['Enter', 'ShiftRight'] },
      { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], fire: ['Space'] }
    ]
  };
  const keys = {};
  const pressed = list => list.some(k => keys[k]);

  function newPlayer(i, pseudo) {
    return {
      i, pseudo, x: 1.5 * T, y: (1.5 + i * 2) * T, dir: [1, 0], color: i ? '#ff8fab' : '#4cc9f0',
      score: 0, portes: 0, tirs: 0, clics: 0, fx: {}, shield: false, hat: false, stun: 0, cool: 0,
      eras: [], doorIds: [], doorTimes: [], onDoor: null, mult: 1, multUntil: 0, sortie: false, temps: null
    };
  }
  const active = (p, k) => (p.fx[k] || 0) > elapsed;

  function addPoints(p, n, label) {
    let v = n;
    if (active(p, 'pointsInv')) v = -v;
    if (v > 0 && p.multUntil > elapsed) v *= p.mult;
    p.score += Math.round(v);
    floatText(p.x, p.y - 18, (v >= 0 ? '+' : '') + Math.round(v) + (label ? ' ' + label : ''), v >= 0 ? '#3ddc97' : '#ff6b81');
  }

  // ---------- Partie ----------
  function start() {
    mode = document.querySelector('input[name="mode"]:checked').value;
    const p1 = ($('pseudo').value.trim() || 'Anonyme').slice(0, 16);
    const p2 = ($('pseudo2').value.trim() || 'Joueur 2').slice(0, 16);
    const seed = $('aleatoire').checked ? Math.floor(Math.random() * 1e9) : C.daySeed();
    // Partie classée : le serveur délivre un jeton, exigé pour enregistrer le score (anti-triche)
    jeton = null;
    if (!$('aleatoire').checked) {
      fetch('/api/partie', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode }) })
        .then(r => r.ok ? r.json() : null).then(d => { jeton = d?.jeton || null; }).catch(() => {});
    }
    maze = C.generate(seed);
    players = mode === 'duo' ? [newPlayer(0, p1), newPlayer(1, p2)] : [newPlayer(0, p1)];
    bots = [];
    if (mode === 'bots') for (let i = 0; i < 3; i++) bots.push(spawnBot());
    lasers = []; particles = []; revealUntil = 0; frozenAcc = 0; elapsed = 0;
    redrawBg();
    $('menu').hidden = true;
    state = 'play'; t0 = performance.now(); lastTs = t0;
    announce('C\'est parti ! Trouvez la sortie 2046 en bas à droite.');
    audio(); music(true);
    cv.focus(); cv.scrollIntoView({ block: 'center' });
    requestAnimationFrame(loop);
  }

  function redrawBg() { C.drawMaze(bgx, maze, { reveal: revealUntil > elapsed }); }

  function randomFloor(far) {
    for (let k = 0; k < 500; k++) {
      const x = 1 + Math.floor(Math.random() * (COLS - 2)), y = 1 + Math.floor(Math.random() * (ROWS - 2));
      if (maze.g[y][x] === FLOOR && (!far || x + y > 14)) return [(x + 0.5) * T, (y + 0.5) * T];
    }
    return [1.5 * T, 1.5 * T];
  }
  function spawnBot() { const [x, y] = randomFloor(true); return { x, y, dir: [1, 0], cool: 2, dead: 0, change: 0 }; }

  const tileAt = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) ? WALL : maze.g[ty][tx]; };
  const solid = v => v === WALL || v === BREAK || v === FAKE;
  function blocked(x, y, r = 9) { return [[-r, -r], [r, -r], [-r, r], [r, r]].some(([dx, dy]) => solid(tileAt(x + dx, y + dy))); }

  function move(ent, dx, dy) {
    if (dx && !blocked(ent.x + dx, ent.y)) ent.x += dx;
    if (dy && !blocked(ent.x, ent.y + dy)) ent.y += dy;
  }

  function fire(p) {
    if (p.cool > 0 || p.stun > 0) return;
    p.cool = 0.28; p.tirs++;
    const [dx, dy] = p.dir, sp = 9;
    const mk = (vx, vy) => lasers.push({ x: p.x, y: p.y, vx, vy, owner: p, life: 1.4, bounce: active(p, 'rebond') ? 3 : 0, rainbow: active(p, 'rainbow') });
    mk(dx * sp, dy * sp);
    if (active(p, 'triple')) { mk(dx * sp + dy * 3, dy * sp + dx * 3); mk(dx * sp - dy * 3, dy * sp - dx * 3); }
    SFX.shoot();
  }

  function applyEffect(p, e, door) {
    const D = (s) => { p.fx[e] = elapsed + s; };
    switch (e) {
      case 'plus': addPoints(p, 50); SFX.good(); break;
      case 'moins': addPoints(p, -30); SFX.bad(); break;
      case 'inverse': D(8); SFX.bad(); break;
      case 'pointsInv': D(10); SFX.bad(); break;
      case 'tele': { const [x, y] = randomFloor(false); p.x = x; p.y = y; burst(x, y, '#b388ff'); SFX.weird(); break; }
      case 'turbo': D(8); delete p.fx.lent; SFX.good(); break;
      case 'lent': D(6); delete p.fx.turbo; SFX.bad(); break;
      case 'triple': D(15); SFX.good(); break;
      case 'rebond': D(15); SFX.good(); break;
      case 'son': SFX.weird(); shake = 0.5; addPoints(p, 10); break;
      case 'brouillard': D(10); SFX.bad(); break;
      case 'gel': D(6); SFX.good(); break;
      case 'bouclier': p.shield = true; SFX.good(); break;
      case 'chapeau': p.hat = true; addPoints(p, 25); SFX.good(); break;
      case 'derive': D(3); p.drift = [Math.random() - 0.5, Math.random() - 0.5]; SFX.bad(); break;
    }
    announce(`${p.pseudo} : porte ${ERAS[door.era].an} → ${LABEL[e]}`);
  }

  function crossDoor(p, d) {
    const now = elapsed;
    if (now - d.last[p.i] < 3) return;
    d.last[p.i] = now;
    p.portes++;
    SFX.door();
    // L'effet d'une porte change toutes les 15 secondes
    const e = d.effects[(Math.floor(now / 15) + d.seed) % d.effects.length];
    applyEffect(p, e, d);
    burst(d.x * T + T / 2, d.y * T + T / 2, ERAS[d.era].c);
    d.hidden = false;                                   // une fois traversée, elle révèle son époque
    // ---- Séquences cachées ----
    // (les séquences exigent des portes différentes : impossible de les obtenir en faisant des allers-retours)
    const id = d.x + ',' + d.y;
    p.eras.push(d.era); p.eras = p.eras.slice(-4);
    p.doorIds.push(id); p.doorIds = p.doorIds.slice(-4);
    p.doorTimes.push({ t: now, id }); p.doorTimes = p.doorTimes.filter(x => now - x.t < 12);
    const last3 = p.eras.slice(-3).join('');
    const distinct3 = new Set(p.doorIds.slice(-3)).size === 3;
    if (last3 === '012' || last3 === '234') secret(p, 'Chronologie respectée ! +150', () => addPoints(p, 150));
    else if (distinct3 && p.eras.length >= 3 && p.eras.slice(-3).every(x => x === p.eras[p.eras.length - 1])) secret(p, 'Boucle temporelle : toutes les portes et les fausses vitrines sont révélées 20 s', () => { revealUntil = elapsed + 20; redrawBg(); });
    else if (p.eras.slice(-4).join('') === '4321') secret(p, 'Retour vers le passé : chrono −20 s !', () => { frozenAcc += 20; });
    if (new Set(p.doorTimes.map(x => x.id)).size >= 5) { p.doorTimes = []; secret(p, 'Rush temporel : points ×2 pendant 15 s', () => { p.mult = 2; p.multUntil = elapsed + 15; }); }
  }

  function secret(p, txt, fn) { fn(); SFX.secret(); announce('★ SÉQUENCE SECRÈTE ★ ' + txt); floatText(p.x, p.y - 30, '★ ' + txt.split(' ')[0], '#ffd43b'); }

  function hitPlayer(p, by) {
    if (p.shield) { p.shield = false; announce(`${p.pseudo} : le bouclier a absorbé le tir`); return; }
    p.stun = 1; addPoints(p, -20); SFX.bad(); burst(p.x, p.y, '#ff6b81');
    if (by?.score !== undefined && by !== p) addPoints(by, 30);
  }

  // ---------- Boucle ----------
  function loop(ts) {
    if (state !== 'play' && state !== 'pause') return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
    if (state === 'pause') { requestAnimationFrame(loop); return; }
    const anyGel = players.some(p => active(p, 'gel'));
    if (anyGel) frozenAcc += dt;
    elapsed += dt;
    const restant = Math.max(0, DUREE - (elapsed - frozenAcc));
    update(dt);
    draw();
    hudUpdate(restant);
    sendLive();
    if (restant <= 0) return end('Temps écoulé !');
    if (players.every(p => p.sortie)) return end('Sortie trouvée !');
    if (mode === 'duo' && players.some(p => p.sortie)) return end(`${players.find(p => p.sortie).pseudo} atteint 2046 en premier !`);
    requestAnimationFrame(loop);
  }

  function update(dt) {
    const ctrls = CTRL[mode === 'duo' ? 'duo' : 'solo'];
    for (const p of players) {
      if (p.sortie) continue;
      const c = ctrls[p.i];
      p.cool -= dt; p.stun -= dt;
      let dx = (pressed(c.right) ? 1 : 0) - (pressed(c.left) ? 1 : 0);
      let dy = (pressed(c.down) ? 1 : 0) - (pressed(c.up) ? 1 : 0);
      if (active(p, 'inverse')) { dx = -dx; dy = -dy; }
      if (active(p, 'derive')) { dx = p.drift[0] * 2; dy = p.drift[1] * 2; }
      if (p.stun > 0) dx = dy = 0;
      if (dx || dy) { const l = Math.hypot(dx, dy); if (!active(p, 'derive')) p.dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; dx /= l; dy /= l; }
      const speed = 150 * (active(p, 'turbo') || active(p, 'ailes') ? 1.6 : 1) * (active(p, 'lent') ? 0.5 : 1) * dt;
      move(p, dx * speed, dy * speed);
      if (pressed(c.fire)) fire(p);
      const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), v = maze.g[ty][tx];
      // Une porte se déclenche en y entrant : rester dessus ne rapporte rien, il faut en sortir puis revenir
      const here = tx + ',' + ty;
      if (v === DOOR && p.onDoor !== here) crossDoor(p, maze.doors.get(here));
      p.onDoor = v === DOOR ? here : null;
      if (v === EXIT && !p.sortie) {
        p.sortie = true; p.temps = Math.round((elapsed - frozenAcc) * 10) / 10;
        addPoints(p, 200 + Math.round(DUREE - p.temps) * 2, 'sortie');
        SFX.secret();
      }
    }
    // Bots
    for (const b of bots) {
      if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) Object.assign(b, spawnBot()); continue; }
      b.change -= dt; b.cool -= dt;
      const target = players.find(p => !p.sortie);
      if (b.change <= 0 || blocked(b.x + b.dir[0] * 12, b.y + b.dir[1] * 12)) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !blocked(b.x + dx * 15, b.y + dy * 15));
        if (dirs.length) b.dir = dirs[Math.floor(Math.random() * dirs.length)];
        b.change = 0.6 + Math.random() * 1.4;
        b.x = (Math.floor(b.x / T) + 0.5) * T; b.y = (Math.floor(b.y / T) + 0.5) * T;  // recentrage sur la grille
      }
      move(b, b.dir[0] * 70 * dt, b.dir[1] * 70 * dt);
      if (target && b.cool <= 0 && lineOfSight(b, target)) {
        const dx = Math.sign(Math.round((target.x - b.x) / T)), dy = Math.sign(Math.round((target.y - b.y) / T));
        lasers.push({ x: b.x, y: b.y, vx: dx * 6, vy: dy * 6, owner: b, life: 1.5, bounce: 0, bot: true });
        b.cool = 1.6; beep(300, 0.08, 'sawtooth', 0.03);
      }
    }
    // Lasers
    const k = dt * 60;                 // vitesses exprimées « par image à 60 i/s » : même rendu sur un écran 120 Hz
    lasers = lasers.filter(l => {
      l.life -= dt;
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        l.x += l.vx * k / steps; l.y += l.vy * k / steps;
        const tx = Math.floor(l.x / T), ty = Math.floor(l.y / T), v = tileAt(l.x, l.y);
        if (solid(v)) {
          const p = l.owner;
          if (l.rainbow && tx > 0 && ty > 0 && tx < COLS - 1 && ty < ROWS - 1) { maze.g[ty][tx] = FLOOR; redrawBg(); burst(l.x, l.y, '#fff'); return false; }
          if (v === BREAK && !l.bot) { maze.g[ty][tx] = FLOOR; redrawBg(); burst((tx + .5) * T, (ty + .5) * T, '#7d8fd6'); addPoints(p, 5); SFX.good(); return false; }
          if (v === FAKE && !l.bot) {          // fausse vitrine : on perd du temps
            if (p.shield) { p.shield = false; announce('Fausse vitrine ! Le bouclier vous protège.'); }
            else { p.stun = 1.2; frozenAcc -= 5; announce(`${p.pseudo} : fausse vitrine ! Ricochet, −5 secondes`); SFX.wall(); shake = 0.3; }
            return false;
          }
          if (l.bounce > 0) { l.bounce--; l.x -= l.vx * k / steps; l.y -= l.vy * k / steps; if (solid(tileAt(l.x + l.vx, l.y))) l.vx = -l.vx; else l.vy = -l.vy; continue; }
          if (!l.bot) SFX.wall();
          return false;
        }
        if (l.bot) {
          for (const p of players) if (!p.sortie && Math.hypot(p.x - l.x, p.y - l.y) < 12) { hitPlayer(p, null); return false; }
        } else {
          for (const b of bots) if (b.dead <= 0 && Math.hypot(b.x - l.x, b.y - l.y) < 13) { b.dead = 6; burst(b.x, b.y, '#ff6b81'); addPoints(l.owner, 40, 'bot'); return false; }
          for (const p of players) if (p !== l.owner && !p.sortie && Math.hypot(p.x - l.x, p.y - l.y) < 12) { hitPlayer(p, l.owner); return false; }
        }
      }
      return l.life > 0;
    });
    particles = particles.filter(q => { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.life > 0; });
    if (revealUntil && revealUntil < elapsed) { revealUntil = 0; redrawBg(); }
    shake = Math.max(0, shake - dt);
  }

  function lineOfSight(a, b) {
    const ax = Math.floor(a.x / T), ay = Math.floor(a.y / T), bx = Math.floor(b.x / T), by = Math.floor(b.y / T);
    if (ax !== bx && ay !== by) return false;
    if (Math.abs(ax - bx) + Math.abs(ay - by) > 8) return false;
    const n = Math.max(Math.abs(ax - bx), Math.abs(ay - by));
    for (let i = 1; i < n; i++) if (solid(maze.g[ay + Math.sign(by - ay) * i][ax + Math.sign(bx - ax) * i])) return false;
    return true;
  }

  // ---------- Rendu ----------
  function burst(x, y, c) { for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 120; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, c }); } }
  function floatText(x, y, txt, c) { particles.push({ x, y, vx: 0, vy: -40, life: 1.1, c, txt }); }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
    ctx.drawImage(bg, 0, 0);
    // Portes
    const showAll = revealUntil > elapsed;
    for (const d of maze.doors.values()) {
      const px = d.x * T, py = d.y * T, hidden = d.hidden && !showAll;
      ctx.fillStyle = hidden ? '#555b7a' : ERAS[d.era].c;
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(elapsed * 4 + d.x);
      ctx.fillRect(px + 4, py + 2, T - 8, T - 4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#111'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(hidden ? '?' : ICON[d.effects[(Math.floor(elapsed / 15) + d.seed) % 3]], px + T / 2, py + T / 2 + 5);
    }
    // Bots
    for (const b of bots) if (b.dead <= 0) {
      ctx.fillStyle = '#ff6b81'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(b.x - 6, b.y - 3, 12, 4);
    }
    // Joueurs
    for (const p of players) {
      if (p.sortie) continue;
      ctx.fillStyle = p.stun > 0 && Math.floor(elapsed * 10) % 2 ? '#fff' : p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(p.x + p.dir[0] * 7 - 2, p.y + p.dir[1] * 7 - 2, 4, 4);
      if (p.shield) { ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, 7); ctx.stroke(); }
      if (p.hat) { ctx.fillStyle = '#111'; ctx.fillRect(p.x - 7, p.y - 22, 14, 10); ctx.fillRect(p.x - 10, p.y - 13, 20, 3); }
      if (mode === 'duo') { ctx.fillStyle = '#fff'; ctx.font = '10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(p.pseudo, p.x, p.y + 24); }
    }
    // Lasers
    for (const l of lasers) {
      ctx.strokeStyle = l.rainbow ? `hsl(${(elapsed * 600) % 360},100%,60%)` : l.bot ? '#ff6b81' : l.owner.color;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x - l.vx * 1.5, l.y - l.vy * 1.5); ctx.stroke();
    }
    for (const q of particles) {
      ctx.globalAlpha = Math.max(0, q.life * 2);
      if (q.txt) { ctx.fillStyle = q.c; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(q.txt, q.x, q.y); }
      else { ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, 3, 3); }
    }
    ctx.globalAlpha = 1;
    // Brouillard
    const fogged = players.find(p => active(p, 'brouillard') && !p.sortie);
    if (fogged) {
      const g = ctx.createRadialGradient(fogged.x, fogged.y, 40, fogged.x, fogged.y, 120);
      g.addColorStop(0, 'rgba(5,8,34,0)'); g.addColorStop(1, 'rgba(5,8,34,.97)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    }
    ctx.restore();
  }

  let lastHud = '';
  function hudUpdate(restant) {
    const s = players.map(p => `${mode === 'duo' ? p.pseudo + ' ' : ''}⭐ ${p.score} · 🚪 ${p.portes}${p.mult > 1 && p.multUntil > elapsed ? ' ×2' : ''}`).join(' | ');
    const fx = players.flatMap(p => Object.keys(p.fx).filter(k => active(p, k)).map(k => ICON[k] || '✨')).join(' ');
    const html = `<span>⏱ ${restant.toFixed(0)} s${players.some(p => active(p, 'gel')) ? ' ⏸️' : ''}</span><span>${s}</span><span aria-label="Effets actifs">${fx || '—'}</span>`;
    if (html !== lastHud) { $('hud').innerHTML = html; lastHud = html; }
  }
  let annTimer;
  function announce(t) { $('effects').textContent = t; clearTimeout(annTimer); annTimer = setTimeout(() => { $('effects').textContent = ''; }, 3500); }

  function sendLive(fin) {
    const now = performance.now();
    if (!fin && now - lastLive < 250) return;
    lastLive = now;
    const p = players[0];
    fetch('/api/live', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: Boolean(fin),
      body: JSON.stringify({ id: liveId, pseudo: p.pseudo, x: p.x, y: p.y, score: p.score, portes: p.portes, seed: maze.seed, fin: Boolean(fin) }) }).catch(() => {});
  }

  async function end(msg) {
    state = 'over'; music(false); sendLive(true);
    draw();
    const ranked = !$('aleatoire').checked;
    const lines = players.map(p => `<li><strong>${esc(p.pseudo)}</strong> : ${p.score} points, ${p.portes} portes, ${p.tirs} tirs, ${p.clics} actions${p.sortie ? `, sortie en ${p.temps} s` : ''}</li>`).join('');
    $('end-text').innerHTML = `<p>${esc(msg)}</p><ul>${lines}</ul>${ranked ? '' : '<p class="notice">Labyrinthe aléatoire : score non classé.</p>'}`;
    $('end').showModal();
    if (ranked && jeton) {
      for (const p of players) {
        await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jeton, pseudo: p.pseudo, score: p.score, portes: p.portes, temps: p.temps || 3600, tirs: p.tirs, sortie: p.sortie, mode }) }).catch(() => {});
      }
      jeton = null;
      loadBoards();
    }
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Classements ----------
  let boards = null, currentBoard = 'score';
  async function loadBoards() {
    try { boards = await (await fetch('/api/scores')).json(); } catch { boards = null; }
    showBoard(currentBoard);
  }
  function showBoard(k) {
    currentBoard = k;
    document.querySelectorAll('#board-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.b === k));
    const list = boards?.[k] || [];
    const fmt = e => k === 'score' ? `${e.score} pts` : k === 'portes' ? `${e.portes} portes` : `${e.temps} s`;
    $('board').innerHTML = list.length ? list.map(e => `<li>${esc(e.pseudo)} · ${fmt(e)} <small>(${e.mode})</small></li>`).join('') : '<li>Aucun score pour l\'instant. Soyez le premier !</li>';
  }
  document.querySelectorAll('#board-tabs button').forEach(b => b.addEventListener('click', () => showBoard(b.dataset.b)));
  loadBoards();
  setInterval(loadBoards, 30000);

  // ---------- Entrées ----------
  // Comparé sur e.key (le caractère tapé) et non e.code (la position physique) : marche en AZERTY comme en QWERTY
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  addEventListener('keydown', e => {
    if (e.target.matches('input[type="text"]')) return;
    if (state === 'play' || state === 'pause') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      keys[e.code] = true;
      if (e.code === 'KeyP') { state = state === 'pause' ? 'play' : 'pause'; announce(state === 'pause' ? 'Pause' : 'Reprise'); }
      if (e.code === 'KeyM') { muted = !muted; announce(muted ? 'Son coupé' : 'Son activé'); }
      // Code Konami → Mode 2046 (laser arc-en-ciel qui traverse tout)
      konami.push(e.key.toLowerCase()); konami = konami.slice(-10);
      if (konami.join() === KONAMI.join()) { players.forEach(p => { p.fx.rainbow = elapsed + 10; }); SFX.secret(); announce('★ MODE 2046 ★ Le laser arc-en-ciel détruit tous les murs pendant 10 s'); }
      // Taper « redbull » → des ailes (turbo 10 s)
      if (e.key.length === 1) typed = (typed + e.key.toLowerCase()).slice(-7);
      if (typed === 'redbull') { players.forEach(p => { p.fx.ailes = elapsed + 10; }); SFX.secret(); announce('★ Red Bull donne des ailes ★ Vitesse ×1,6 pendant 10 s'); }
    }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  // Commandes tactiles : chaque bouton simule la touche correspondante tant qu'il est appuyé
  document.querySelectorAll('.portes-touch button').forEach(b => {
    const set = v => e => { e.preventDefault(); keys[b.dataset.k] = v && state === 'play'; };
    b.addEventListener('pointerdown', set(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, set(false)));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  addEventListener('blur', () => Object.keys(keys).forEach(k => { keys[k] = false; }));
  // Compteur d'actions (clics) : chaque appui de touche de jeu compte
  addEventListener('keydown', e => { if (state === 'play' && !e.repeat && players) players[0].clics++; });

  $('start').addEventListener('click', start);
  $('again').addEventListener('click', () => { $('end').close(); $('menu').hidden = false; state = 'menu'; $('pseudo').focus(); });
  document.querySelectorAll('input[name="mode"]').forEach(r => r.addEventListener('change', () => { $('p2-row').hidden = r.value !== 'duo' || !r.checked; }));
  $('help-btn').addEventListener('click', () => $('aide-dialog').showModal());
  try { $('pseudo').value = localStorage.getItem('pseudo') || ''; } catch {}
  $('pseudo').addEventListener('change', () => { try { localStorage.setItem('pseudo', $('pseudo').value); } catch {} });

  // Écran d'accueil : aperçu du labyrinthe du jour
  maze = C.generate(C.daySeed()); redrawBg(); ctx.drawImage(bg, 0, 0);
})();
