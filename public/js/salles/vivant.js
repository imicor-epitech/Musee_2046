// Salle du Vivant : serre-laboratoire. Rotonde sous une verrière à armature blanche, plantes en pots,
// paillasse avec verrerie, microscope, et une double hélice d'ADN qui tourne derrière le pupitre.
import { T } from './theme3d.js';
import { rotonde, mat, metal, placer, anneau } from './commun.js';
import { PIECES } from './pieces/vivant.js';

// Ambiance de serre : lumière verte et dorée, fonte peinte, terre cuite, cartel vert profond
export const config = P => ({
  rayon: 8, hauteur: 3.6, ciel: T['clair-4'], brouillard: [T['clair-4'], 14, 42],
  cartel: { fond: T['clair-24'], encre: T['vegetal-1'], encre2: T['vegetal-2'], accent: P.orTexte, filet: T['vegetal-6'], bandeau: P.salle, veines: T['vegetal-14'] },
  pupitre: { pied: T['sable-3'], socle: T['corail-2'], cadre: T['vegetal-3'] }
});

// Sol : tomettes hexagonales en terre cuite, frise de feuilles, rosace végétale
function solTomettes(c, n, P) {
  const m = n / 2, t = 30, h = t * Math.sqrt(3);
  c.fillStyle = T['sable-24']; c.fillRect(0, 0, n, n);
  const teintes = [T['sable-3'], T['sable-10'], T['corail-4'], T['sable-24']];
  for (let row = 0, y = 0; y < n + h; row++, y += h / 2) for (let x = (row % 2) * t * 1.5; x < n + t * 2; x += t * 3) {
    c.beginPath();
    for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k * Math.PI / 3) * (t - 1.5), y + Math.sin(k * Math.PI / 3) * (t - 1.5));
    c.closePath(); c.fillStyle = teintes[(row * 7 + Math.floor(x / t)) % 4]; c.fill();
  }
  // Frise : bande verte et feuilles
  anneau(c, m, 470, 46, T['vegetal-5']); anneau(c, m, 494, 3, P.or); anneau(c, m, 446, 3, P.or);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2;
    c.save(); c.translate(m + Math.cos(a) * 470, m + Math.sin(a) * 470); c.rotate(a + (i % 2 ? .5 : -.5));
    c.beginPath(); c.ellipse(0, 0, 16, 7, 0, 0, 7); c.fillStyle = i % 2 ? T['vegetal-12'] : P.orClair; c.fill(); c.restore();
  }
  // Rosace de feuilles au centre
  for (let i = 0; i < 12; i++) {
    c.save(); c.translate(m, m); c.rotate(i * Math.PI / 6);
    c.beginPath(); c.ellipse(0, -95, 30, 90, 0, 0, 7); c.fillStyle = i % 2 ? P.salles.vivant : T['vegetal-5']; c.fill();
    c.strokeStyle = P.or; c.lineWidth = 2; c.stroke(); c.restore();
  }
  c.beginPath(); c.arc(m, m, 40, 0, 7); c.fillStyle = P.orClair; c.fill();
}

export function construire(THREE, P, { rayon: R, hauteur: H }, oeuvre) {
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, {
    rayon: R, hauteur: H, colonnes: 16, style: 'fonte', mur: T['clair-18'], plinthe: T['corail-4'], corniche: T['clair-29'], filet: T['vegetal-6'],
    colonneCouleur: T['clair-10'], colonneAccent: T['vegetal-6'], sol: solTomettes
  }));

  // --- Bassin aux nénuphars, entre le pupitre et l'hélice ---
  const bassin = new THREE.Group(); bassin.position.set(0, 0, -1.2);
  bassin.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, .32, 24), mat(THREE, T['sable-34'])), 0, .16, 0));
  const margelle = new THREE.Mesh(new THREE.TorusGeometry(1.12, .08, 4, 24), mat(THREE, T['corail-4'])); margelle.rotation.x = Math.PI / 2; margelle.position.y = .33;
  const eau = placer(new THREE.Mesh(new THREE.CircleGeometry(1.06, 24), new THREE.MeshStandardMaterial({ color: T['vegetal-9'], roughness: .1, metalness: .3 })), 0, .3, 0);
  eau.rotation.x = -Math.PI / 2;
  bassin.add(margelle, eau);
  const nenuphars = [];
  for (let i = 0; i < 5; i++) {
    const n = new THREE.Mesh(new THREE.CircleGeometry(.16 + (i % 2) * .05, 7, .3, Math.PI * 1.8), mat(THREE, i % 2 ? T['vegetal-5'] : P.salles.vivant, { side: THREE.DoubleSide }));
    n.rotation.x = -Math.PI / 2; n.position.set(Math.cos(i * 1.3) * .6, .31, Math.sin(i * 1.3) * .55);
    bassin.add(n); nenuphars.push(n);
  }
  bassin.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), mat(THREE, T['corail-12'])), nenuphars[0].position.x, .36, nenuphars[0].position.z));
  scene.add(bassin);

  // --- Suspensions végétales sous la verrière ---
  const suspensions = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.15 + i * .14), g = new THREE.Group();
    g.position.set(Math.cos(a) * 4.8, 0, Math.sin(a) * 4.8);
    g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.6, 4), mat(THREE, T['vegetal-6'])), 0, 3.7, 0));
    g.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.22, 7, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(THREE, T['corail-4'])), 0, 2.95, 0));
    for (let k = 0; k < 5; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(.06, .6, 4), mat(THREE, k % 2 ? T['vegetal-5'] : P.salle));
      f.rotation.x = Math.PI; f.position.set(Math.cos(k * 1.26) * .16, 2.62 - (k % 2) * .15, Math.sin(k * 1.26) * .16);
      g.add(f);
    }
    scene.add(g); suspensions.push(g);
  }

  // --- Verrière : verre teinté + armature (méridiens et parallèles) ---
  const verriere = new THREE.Group(); verriere.position.y = H;
  verriere.add(new THREE.Mesh(new THREE.SphereGeometry(R, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: T['clair-2'], transparent: true, opacity: .22, roughness: .1, side: THREE.DoubleSide, depthWrite: false })));
  const fer = mat(THREE, P.marbre, { roughness: .5 });
  for (let i = 0; i < 8; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(R - .05, .045, 4, 32, Math.PI), fer);
    arc.rotation.y = i * Math.PI / 8;
    verriere.add(arc);
  }
  for (const lat of [.35, .7, 1.05, 1.32]) {
    const a = new THREE.Mesh(new THREE.TorusGeometry(R * Math.cos(lat) - .05, .04, 4, 40), fer);
    a.rotation.x = Math.PI / 2; a.position.y = R * Math.sin(lat);
    verriere.add(a);
  }
  scene.add(verriere);
  // Quelques nuages au-dessus de la verrière
  const nuage = mat(THREE, T['gris-10'], { roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const n = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + Math.random(), 0), nuage);
    const a = i / 7 * Math.PI * 2;
    n.position.set(Math.cos(a) * 18, 14 + Math.random() * 4, Math.sin(a) * 18);
    n.scale.set(2.2, .6, 1.2);
    scene.add(n);
  }

  // --- Plantes en pots le long du mur ---
  const terre = mat(THREE, T['corail-4']), verts = [T['vegetal-5'], P.salle, T['vegetal-4'], T['vegetal-8']].map(c => mat(THREE, c));
  const plantes = [];
  function plante(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.32, .24, .5, 8), terre); pot.position.y = .25;
    g.add(pot);
    const feuillage = new THREE.Group(); feuillage.position.y = .5;
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(i % 2 ? new THREE.ConeGeometry(.16, .9, 4) : new THREE.IcosahedronGeometry(.28, 0), verts[i % verts.length]);
      const a = i / 6 * Math.PI * 2;
      f.position.set(Math.cos(a) * .18, .45 + (i % 3) * .2, Math.sin(a) * .18);
      f.rotation.set(Math.cos(a) * .4, 0, Math.sin(a) * .4);
      feuillage.add(f);
    }
    g.add(feuillage); plantes.push(feuillage);
    scene.add(g);
  }
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * (.55 + i / 13 * .9) + Math.PI / 2;   // arc du fond, de gauche à droite
    plante(Math.cos(a) * 6.4, Math.sin(a) * 6.4, .9 + (i % 3) * .25);
  }

  // --- Paillasse et verrerie (à gauche) ---
  const paillasse = new THREE.Group(); paillasse.position.set(-3.4, 0, -.8); paillasse.rotation.y = .5;
  const plateau = placer(new THREE.Mesh(new THREE.BoxGeometry(2, .1, .8), mat(THREE, P.marbre)), 0, .9, 0);
  const caisson = placer(new THREE.Mesh(new THREE.BoxGeometry(1.9, .85, .7), mat(THREE, P.marine)), 0, .43, 0);
  paillasse.add(plateau, caisson);
  const verre = c => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: .55, roughness: .15, flatShading: true });
  [[-.7, P.salle], [-.3, T['eau-14']], [.15, P.or], [.6, P.salle]].forEach(([x, c], i) => {
    const fiole = i % 2
      ? new THREE.Mesh(new THREE.CylinderGeometry(.05, .17, .38, 8), verre(c))
      : new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), verre(c));
    fiole.position.set(x, 1.12, (i % 2) * .15 - .05);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .22, 6), verre(T['clair-17']));
    col.position.set(x, i % 2 ? 1.4 : 1.33, fiole.position.z);
    paillasse.add(fiole, col);
  });
  scene.add(paillasse);

  // --- Microscope (à droite) ---
  const micro = new THREE.Group(); micro.position.set(3.4, 0, -.8); micro.rotation.y = -.5;
  const table = placer(new THREE.Mesh(new THREE.CylinderGeometry(.55, .4, .9, 8), mat(THREE, P.marbre)), 0, .45, 0);
  const marine = mat(THREE, P.marine), or = metal(THREE, P.or, { metalness: .5, roughness: .4 });
  const pied = placer(new THREE.Mesh(new THREE.BoxGeometry(.4, .06, .3), marine), 0, .93, 0);
  const bras = placer(new THREE.Mesh(new THREE.BoxGeometry(.08, .5, .12), marine), 0, 1.2, -.1);
  const tube = placer(new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .45, 8), or), 0, 1.36, .02);
  tube.rotation.x = -.35;
  const platine = placer(new THREE.Mesh(new THREE.BoxGeometry(.26, .03, .22), marine), 0, 1.1, .05);
  micro.add(table, pied, bras, tube, platine);
  scene.add(micro);

  // --- Double hélice d'ADN ---
  const adn = new THREE.Group(); adn.position.set(0, 0, -3.3);
  const socle = placer(new THREE.Mesh(new THREE.CylinderGeometry(.45, .7, 1.7, 10), mat(THREE, P.marbre)), 0, .85, 0);
  scene.add(adn); adn.add(socle);
  const helice = new THREE.Group(); helice.position.y = 1.85; adn.add(helice);
  const brinA = mat(THREE, P.marine2), brinB = mat(THREE, P.salle), barreau = metal(THREE, P.or, { metalness: .4 });
  const perle = new THREE.IcosahedronGeometry(.09, 0), barre = new THREE.CylinderGeometry(.025, .025, .9, 5).rotateZ(Math.PI / 2);
  for (let i = 0; i < 26; i++) {
    const a = i * .48, y = i * .11, r = .45;
    helice.add(placer(new THREE.Mesh(perle, brinA), Math.cos(a) * r, y, Math.sin(a) * r));
    helice.add(placer(new THREE.Mesh(perle, brinB), -Math.cos(a) * r, y, -Math.sin(a) * r));
    if (i % 2 === 0) { const b = new THREE.Mesh(barre, barreau); b.position.y = y; b.rotation.y = -a; helice.add(b); }
  }

  // --- Lumière de serre : ciel clair, soleil chaud ---
  scene.add(
    new THREE.HemisphereLight(T['clair-33'], P.pierre, 1.6),
    placer(new THREE.DirectionalLight(T['clair-13'], 1.3), 4, 12, 3),
    placer(new THREE.PointLight(T['sable-28'], 10, 0, 2), 0, 3, 3.2)
  );

  // --- Pièce maîtresse propre à l'œuvre (remplace la pièce par défaut de la salle) ---
  const piece = PIECES[oeuvre?.id]?.(THREE, P);
  if (piece) {
    adn.visible = false;
    piece.objet.position.set(0, 0, -3.3);
    scene.add(piece.objet);
    if (piece.decor) scene.add(piece.decor);
  }

  return {
    scene,
    animer(t) {
      piece?.animer?.(t);
      helice.rotation.y = t * .4;
      nenuphars.forEach((n, i) => { n.rotation.z = Math.sin(t * .3 + i) * .3; });
      suspensions.forEach((g, i) => { g.rotation.y = Math.sin(t * .4 + i) * .15; });
      plantes.forEach((f, i) => { f.rotation.z = Math.sin(t * .8 + i) * .04; });
    }
  };
}
