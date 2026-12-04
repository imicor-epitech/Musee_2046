// L'aventure de Pingu : la page HTML devient le niveau.
// Titres, paragraphes, cartes = plateformes · boutons = trampolines · listes = échelles · champs de saisie = glace
// Les éléments du DOM sont lus en direct : changer de filtre dans les collections modifie le niveau !
'use strict';
window.PinguGame = (() => {
  const W = 40, H = 48, GRAV = 0.6, SPEED = 4.2, JUMP = 12.5, SPRING = 19;
  const SOLID_SEL = '.stats li, .badge, .annee';
  const ONEWAY_SEL = '.oeuvre, .panel, .attraction, footer, h1, h2, h3, p, .notice, label, legend';
  const SPRING_SEL = 'button:not(#pg-quit):not([data-k]), a.btn';
  const LADDER_SEL = 'ul, ol';
  const ICE_SEL = 'textarea, input[type="text"], select';

  let on = false, raf = 0, frame = 0;
  let p, keys = {}, rects = [], ladders = [], fragments = [], bugs = [], balls = [], portal = null;
  let collected = 0, lives = 3, lastSafe = null, invul = 0, cooldown = 0, dropT = 0;
  const hud = id => document.getElementById(id);
  const say = t => { hud('pg-story').textContent = t; };

  const docRect = el => {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, el };
  };
  const visible = el => !el.closest('.site-header, #pingu-hud, .pingu-touch, .copilot-window') && el.offsetParent !== null;

  function scan() {
    const pick = (sel, type) => [...document.querySelectorAll(sel)].filter(visible).map(el => ({ ...docRect(el), type }))
      .filter(r => r.w > 8 && r.h > 4);
    rects = [...pick(SOLID_SEL, 'solid'), ...pick(ONEWAY_SEL, 'oneway'), ...pick(SPRING_SEL, 'spring'), ...pick(ICE_SEL, 'ice')];
    ladders = pick(LADDER_SEL, 'ladder').filter(r => r.h > 30);
  }

  function makeEl(cls, html = '') {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html;
    d.setAttribute('aria-hidden', 'true');
    document.body.append(d);
    return d;
  }
  const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };

  function setup() {
    scan();
    const docH = document.documentElement.scrollHeight;
    // 5 fragments répartis du haut vers le bas de la page, posés sur des plateformes
    const tops = rects.filter(r => r.type !== 'ice' && r.w > 60).sort((a, b) => a.y - b.y);
    fragments.forEach(f => f.el.remove()); fragments = [];
    // Un fragment n'est posé que là où Pingu peut se tenir debout (aucun bloc solide, ex. une année, dans l'espace de Pingu)
    const solids = rects.filter(r => r.type === 'solid');
    const free = (x, top) => !solids.some(s => x - 7 < s.x + s.w && x + 33 > s.x && top - H < s.y + s.h && top > s.y);
    for (let i = 0; i < 5; i++) {
      const start = Math.floor((i + 0.5) / 5 * tops.length);
      let spot = null;
      for (let k = 0; k < tops.length && !spot; k++) {
        const r = tops[(start + k) % tops.length];
        if (fragments.some(f => Math.abs(f.y - (r.y - 34)) < 1 && Math.abs(f.x - r.x) < r.w)) continue;   // une seule étoile par plateforme
        for (let t = 0; t < 8 && !spot; t++) {
          const x = r.x + r.w * (0.2 + Math.random() * 0.6);
          if (free(x, r.y)) spot = { x, y: r.y - 34 };
        }
      }
      if (!spot) continue;
      const f = { ...spot, el: makeEl('fragment'), got: false };
      place(f.el, f.x, f.y); fragments.push(f);
    }
    // Glitchs temporels qui patrouillent sur les grandes plateformes
    bugs.forEach(b => b.el.remove()); bugs = [];
    const big = rects.filter(r => r.el.matches('.oeuvre, .attraction') && r.w > 150);
    for (let i = 0; i < 4 && big.length; i++) {
      const r = big[Math.floor(Math.random() * big.length)];
      const b = { r, x: r.x + 10, y: r.y - 22, vx: 1.2 + Math.random(), el: makeEl('glitch-bug'), dead: false };
      place(b.el, b.x, b.y); bugs.push(b);
    }
    portal?.remove(); portal = null;
    collected = 0; lives = 3;
    p.x = 40; p.y = 140 + scrollY; p.vx = p.vy = 0;
    lastSafe = { x: p.x, y: p.y };
    updateHud();
    void docH;
  }

  function updateHud() { hud('pg-frag').textContent = collected; hud('pg-life').textContent = lives; }

  const STORY = [
    "Pingu revient de 2046… mais ses souvenirs se sont éparpillés dans le musée ! Récupère les 5 fragments ⭐",
    "Un souvenir revient : en 2046, les récifs coralliens renaissent…",
    "Un autre : une base sur la Lune, partagée par vingt pays !",
    "Encore un : des lunettes qui traduisent la langue des signes…",
    "Presque ! Pingu se souvient d'une nuit où des étudiants codaient jusqu'à l'aube…",
    "Tous les souvenirs sont là ! Un portail temporel s'ouvre en bas du musée 🌀"
  ];

  function hurt() {
    if (invul > 0) return;
    lives--; invul = 90;
    p.el.classList.add('shake');
    setTimeout(() => p.el.classList.remove('shake'), 300);
    if (lives <= 0) { say('Pingu a été avalé par un glitch temporel… Le temps se rembobine !'); setTimeout(setup, 600); }
    else { say('Aïe, un glitch temporel ! Lance des boules de neige avec X.'); Object.assign(p, lastSafe, { vx: 0, vy: 0 }); }
    updateHud();
  }

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // Physique à pas fixe (60 pas/s) : même vitesse de jeu sur un écran 60 Hz, 120 Hz ou 144 Hz
  const STEP_MS = 1000 / 60;
  let lastT = 0, acc = 0;
  function step(ts) {
    if (!on) return;
    if (!lastT) lastT = ts;
    acc += Math.min(100, ts - lastT); lastT = ts;
    while (acc >= STEP_MS) { acc -= STEP_MS; if (!tick()) return; }
    raf = requestAnimationFrame(step);
  }

  function tick() {
    frame++;
    if (frame % 30 === 0) scan();                // le niveau suit les changements de la page
    const docW = document.documentElement.scrollWidth, docH = document.documentElement.scrollHeight;
    const left = keys.ArrowLeft || keys.KeyA || keys.KeyQ, right = keys.ArrowRight || keys.KeyD;
    const up = keys.ArrowUp || keys.KeyW || keys.KeyZ, down = keys.ArrowDown || keys.KeyS;
    const box = { x: p.x, y: p.y, w: W, h: H };

    // Échelles (listes HTML)
    const ladder = ladders.find(l => overlap(box, l));
    p.climbing = Boolean(ladder && (up || down || p.climbing) && !p.jumpedOff);
    if (!ladder) p.climbing = false;

    const friction = p.onIce ? 0.03 : 0.25;
    const target = (right ? SPEED : 0) - (left ? SPEED : 0);
    p.vx += (target - p.vx) * (p.onIce ? 0.05 : friction + 0.15);
    if (target) p.el.classList.toggle('flip', target < 0);

    if (p.climbing) { p.vy = up ? -3.5 : down ? 3.5 : 0; }
    else p.vy = Math.min(p.vy + GRAV, 16);

    if ((keys.Space || (up && !ladder)) && p.grounded) { p.vy = -JUMP; p.grounded = false; p.jumpedOff = true; }
    if (!keys.Space && !up) p.jumpedOff = false;
    if (down && p.grounded && !ladder) dropT = 12;   // ↓ : traverser la plateforme
    if (dropT > 0) dropT--;

    // Déplacement horizontal + murs (éléments « solid »)
    p.x = Math.max(0, Math.min(docW - W, p.x + p.vx));
    for (const r of rects) {
      if (r.type !== 'solid') continue;
      const b = { x: p.x, y: p.y + 4, w: W, h: H - 8 };
      if (overlap(b, r)) { p.x = p.vx > 0 ? r.x - W : r.x + r.w; p.vx = 0; }
    }
    // Déplacement vertical
    const prevBottom = p.y + H;
    p.y += p.vy;
    p.grounded = false; p.onIce = false;
    for (const r of rects) {
      const b = { x: p.x + 6, y: p.y, w: W - 12, h: H };
      if (!overlap(b, r)) continue;
      if (p.vy >= 0 && prevBottom <= r.y + 6 && !(p.climbing && down) && !(dropT > 0 && r.type !== 'solid')) {
        // Atterrissage par le dessus
        p.y = r.y - H;
        if (r.type === 'spring') {
          p.vy = -SPRING; r.el.classList.add('shake'); setTimeout(() => r.el.classList.remove('shake'), 300);
        } else {
          p.vy = 0; p.grounded = true; p.onIce = r.type === 'ice';
          lastSafe = { x: p.x, y: p.y };
        }
      } else if (r.type === 'solid' && p.vy < 0 && p.y > r.y + r.h - 18) {
        p.y = r.y + r.h; p.vy = 0;                   // coup de tête sous un bloc
      }
    }
    if (p.y + H >= docH) { p.y = docH - H; p.vy = 0; p.grounded = true; }

    // Fragments
    for (const f of fragments) {
      if (!f.got && overlap({ x: p.x, y: p.y, w: W, h: H }, { x: f.x, y: f.y, w: 26, h: 26 })) {
        f.got = true; f.el.remove(); collected++; updateHud(); say(STORY[fragments.every(x => x.got) ? 5 : Math.min(collected, 4)]);
        if (fragments.every(x => x.got)) {
          const ft = docRect(document.querySelector('footer'));
          portal = { x: ft.x + ft.w / 2 - 30, y: ft.y - 80, el: makeEl('portal') };
          place(portal.el, portal.x, portal.y);
        }
      }
    }
    // Glitchs
    for (const b of bugs) {
      if (b.dead) continue;
      b.x += b.vx;
      if (b.x < b.r.x || b.x > b.r.x + b.r.w - 30) b.vx *= -1;
      place(b.el, b.x, b.y);
      if (overlap({ x: p.x + 6, y: p.y + 6, w: W - 12, h: H - 6 }, { x: b.x, y: b.y, w: 30, h: 22 })) {
        if (p.vy > 2 && p.y + H - b.y < 16) { b.dead = true; b.el.classList.add('melt'); p.vy = -9; say('Écrasé ! Le glitch disparaît.'); }
        else hurt();
      }
    }
    // Boules de neige
    if ((keys.KeyX || keys.KeyF) && cooldown <= 0) {
      const dir = p.el.classList.contains('flip') ? -1 : 1;
      balls.push({ x: p.x + W / 2, y: p.y + 18, vx: dir * 9, life: 70, el: makeEl('snowball') });
      cooldown = 18;
    }
    cooldown--;
    balls = balls.filter(s => {
      s.x += s.vx; s.life--;
      place(s.el, s.x, s.y);
      for (const b of bugs) if (!b.dead && overlap({ x: s.x, y: s.y, w: 12, h: 12 }, { x: b.x, y: b.y, w: 30, h: 22 })) { b.dead = true; b.el.classList.add('melt'); s.life = 0; }
      // Une boule qui touche un paragraphe gèle un mot (détournement du texte)
      const hit = rects.find(r => r.el.tagName === 'P' && overlap({ x: s.x, y: s.y, w: 12, h: 12 }, r));
      if (hit) { freezeWord(hit.el); s.life = 0; }
      if (s.life <= 0) s.el.remove();
      return s.life > 0;
    });
    // Portail
    if (portal && overlap({ x: p.x, y: p.y, w: W, h: H }, { x: portal.x, y: portal.y, w: 60, h: 80 })) { win(); return false; }

    if (invul > 0) { invul--; p.el.style.opacity = invul % 10 < 5 ? 0.4 : 1; } else p.el.style.opacity = 1;
    p.el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    // Caméra : la page défile pour suivre Pingu
    const wantY = p.y - innerHeight * 0.45;
    if (Math.abs(wantY - scrollY) > 4) scrollTo({ top: scrollY + (wantY - scrollY) * 0.12, behavior: 'instant' });
    return true;
  }

  function freezeWord(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) if (walker.currentNode.textContent.trim().length > 3) nodes.push(walker.currentNode);
    if (!nodes.length) return;
    const n = nodes[Math.floor(Math.random() * nodes.length)];
    const m = n.textContent.match(/\S{4,}/);
    if (!m) return;
    const span = document.createElement('span');
    span.className = 'frozen';
    const after = n.splitText(m.index);
    after.splitText(m[0].length);
    span.textContent = after.textContent;
    after.replaceWith(span);
  }

  function win() {
    say('Pingu traverse le portail : le futur est sauvé, et il se souvient de tout. Merci ! 🎉');
    portal.el.remove(); portal = null;
    setTimeout(stop, 2500);
  }

  const kd = e => {
    if (e.code === 'Escape') return stop();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
  };
  const ku = e => { keys[e.code] = false; };

  function start() {
    if (on) return;
    on = true;
    document.activeElement?.blur();
    document.body.classList.add('pingu-on');
    document.querySelectorAll(SPRING_SEL).forEach(el => el.classList.add('pg-spring'));
    document.querySelectorAll(LADDER_SEL).forEach(el => el.classList.add('pg-ladder'));
    document.querySelectorAll(ICE_SEL).forEach(el => el.classList.add('pg-ice'));
    p = { x: 40, y: 0, vx: 0, vy: 0, el: makeEl('pingu', '<img src="/img/pingu.svg" alt="">') };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    document.querySelectorAll('.pingu-touch button').forEach(b => {
      b.onpointerdown = () => { keys[b.dataset.k] = true; };
      b.onpointerup = b.onpointerleave = () => { keys[b.dataset.k] = false; };
    });
    hud('pg-quit').onclick = stop;
    setup();
    say(STORY[0] + ' Flèches pour bouger, Espace pour sauter, X pour la neige, ↑ sur une liste pour grimper.');
    lastT = 0; acc = 0;
    raf = requestAnimationFrame(step);
  }

  function stop() {
    if (!on) return;
    on = false;
    cancelAnimationFrame(raf);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku);
    [p.el, ...fragments.map(f => f.el), ...bugs.map(b => b.el), ...balls.map(b => b.el), portal?.el].forEach(el => el?.remove());
    fragments = []; bugs = []; balls = []; portal = null; keys = {};
    document.body.classList.remove('pingu-on');
    document.querySelectorAll('.pg-spring, .pg-ladder, .pg-ice').forEach(el => el.classList.remove('pg-spring', 'pg-ladder', 'pg-ice'));
    document.getElementById('pingu-start')?.focus();
  }

  return { start, stop };
})();
