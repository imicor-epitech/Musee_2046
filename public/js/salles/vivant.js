// Salle du Vivant : serre-laboratoire. Rotonde sous une verrière à armature blanche, plantes en pots,
// paillasse avec verrerie, microscope, et une double hélice d'ADN qui tourne derrière le pupitre.
import { rotonde, mat, metal, placer } from './commun.js';

export const config = { rayon: 8, hauteur: 3.6, ciel: '#dcebe3' };

export function construire(THREE, P) {
  const { rayon: R, hauteur: H } = config;
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, { rayon: R, hauteur: H, colonnes: 10 }));

  // --- Verrière : verre teinté + armature (méridiens et parallèles) ---
  const verriere = new THREE.Group(); verriere.position.y = H;
  verriere.add(new THREE.Mesh(new THREE.SphereGeometry(R, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#d6efe1', transparent: true, opacity: .22, roughness: .1, side: THREE.DoubleSide, depthWrite: false })));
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
  const nuage = mat(THREE, '#ffffff', { roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const n = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + Math.random(), 0), nuage);
    const a = i / 7 * Math.PI * 2;
    n.position.set(Math.cos(a) * 18, 14 + Math.random() * 4, Math.sin(a) * 18);
    n.scale.set(2.2, .6, 1.2);
    scene.add(n);
  }

  // --- Plantes en pots le long du mur ---
  const terre = mat(THREE, '#b97c5e'), verts = ['#5f8f6e', P.salle, '#4b7a5c', '#86ad74'].map(c => mat(THREE, c));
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
  [[-.7, P.salle], [-.3, '#bfe3f0'], [.15, P.or], [.6, P.salle]].forEach(([x, c], i) => {
    const fiole = i % 2
      ? new THREE.Mesh(new THREE.CylinderGeometry(.05, .17, .38, 8), verre(c))
      : new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), verre(c));
    fiole.position.set(x, 1.12, (i % 2) * .15 - .05);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .22, 6), verre('#e8f4ee'));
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
    new THREE.HemisphereLight('#f4fff6', P.pierre, 1.6),
    placer(new THREE.DirectionalLight('#fff1d6', 1.3), 4, 12, 3),
    placer(new THREE.PointLight('#ffe2b0', 10, 0, 2), 0, 3, 3.2)
  );

  return {
    scene,
    animer(t) {
      helice.rotation.y = t * .4;
      plantes.forEach((f, i) => { f.rotation.z = Math.sin(t * .8 + i) * .04; });
    }
  };
}
