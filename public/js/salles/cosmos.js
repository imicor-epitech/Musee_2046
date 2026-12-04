// Salle du Cosmos : observatoire à coupole. Rotonde de marbre, coupole à nervures dorées
// ouverte par une fente sur le ciel étoilé, grand télescope, planétaire (orrery) et sphère armillaire.
import { rotonde, mat, metal } from './commun.js';

export const config = { rayon: 8, hauteur: 4, ciel: '#0b1633' };

export function construire(THREE, P) {
  const { rayon: R, hauteur: H } = config;
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, { rayon: R, hauteur: H, colonnes: 12 }));

  // --- Coupole : fente orientée vers le fond (-z), là où pointe le télescope ---
  const fente = .42;
  const coupole = new THREE.Mesh(
    new THREE.SphereGeometry(R, 40, 14, Math.PI * 1.5 + fente / 2, Math.PI * 2 - fente, 0, Math.PI / 2),
    mat(THREE, P.marbre, { side: THREE.BackSide }));
  coupole.position.y = H;
  scene.add(coupole);
  const nervures = new THREE.Group(); nervures.position.y = H;
  const or = metal(THREE, P.or, { metalness: .5, roughness: .45 });
  for (let i = 0; i < 8; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(R - .06, .05, 4, 40, Math.PI), or);
    arc.rotation.y = i * Math.PI / 8 + Math.PI / 16;
    nervures.add(arc);
  }
  const oculus = new THREE.Mesh(new THREE.TorusGeometry(.9, .08, 4, 24), or);
  oculus.rotation.x = Math.PI / 2; oculus.position.y = R - .06;
  nervures.add(oculus);
  scene.add(nervures);

  // --- Ciel nocturne derrière la fente ---
  const ciel = new THREE.Group();
  ciel.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), new THREE.MeshBasicMaterial({ color: config.ciel, side: THREE.BackSide })));
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * .95);   // hémisphère supérieur
    const r = 36;
    pos.set([Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r + 2, Math.sin(v) * Math.sin(u) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const etoiles = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff6dc', size: .32, sizeAttenuation: true }));
  ciel.add(etoiles);
  scene.add(ciel);

  // --- Télescope sur son pilier, pointé vers la fente ---
  const telescope = new THREE.Group(); telescope.position.set(0, 0, -3.4);
  const pierre = mat(THREE, P.pierreOmbre), marine = mat(THREE, P.marine), blanc = mat(THREE, P.marbre);
  const pilier = new THREE.Mesh(new THREE.CylinderGeometry(.38, .55, 1.5, 8), pierre); pilier.position.y = .75;
  const fourche = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .3), marine); fourche.position.y = 1.7;
  const axe = new THREE.Group(); axe.position.y = 2.05; axe.rotation.x = -.85;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, 3.4, 12), blanc); tube.position.y = .6;
  const pare = new THREE.Mesh(new THREE.CylinderGeometry(.36, .32, .6, 12), marine); pare.position.y = 2.25;
  const oculaire = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .4, 6), marine); oculaire.position.set(0, -1.05, .16); oculaire.rotation.x = .9;
  axe.add(tube, pare, oculaire);
  for (const y of [-.6, .4, 1.5]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.3, .045, 4, 16), or); a.rotation.x = Math.PI / 2; a.position.y = y; axe.add(a); }
  telescope.add(pilier, fourche, axe);
  scene.add(telescope);

  // --- Planétaire (orrery) à droite ---
  const orrery = new THREE.Group(); orrery.position.set(3.3, 0, -.6);
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 1.1, 8), blanc); socle.position.y = .55;
  const soleil = new THREE.Mesh(new THREE.IcosahedronGeometry(.26, 1), new THREE.MeshStandardMaterial({ color: P.orClair, emissive: P.or, emissiveIntensity: .8, flatShading: true }));
  soleil.position.y = 1.45;
  orrery.add(socle, soleil);
  const orbites = [];
  [[.55, .07, P.marine2, 1.6], [.85, .11, P.salle, 1], [1.2, .09, P.orFonce, .6]].forEach(([r, t, c, vit]) => {
    const pivot = new THREE.Group(); pivot.position.y = 1.45; pivot.userData.v = vit;
    const bras = new THREE.Mesh(new THREE.BoxGeometry(r, .02, .02), or); bras.position.x = r / 2;
    const planete = new THREE.Mesh(new THREE.IcosahedronGeometry(t, 0), mat(THREE, c));
    planete.position.x = r;
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 3, 48), or); anneau.rotation.x = Math.PI / 2;
    pivot.add(bras, planete); orrery.add(pivot);
    const a = anneau.clone(); a.position.y = 1.45; orrery.add(a);
    orbites.push(pivot);
  });
  scene.add(orrery);

  // --- Sphère armillaire à gauche ---
  const armillaire = new THREE.Group(); armillaire.position.set(-3.3, 0, -.6);
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 1.1, 8), blanc); pied.position.y = .55;
  const spheres = new THREE.Group(); spheres.position.y = 1.65; spheres.rotation.z = .41;
  [[0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [Math.PI / 2, Math.PI / 4]].forEach(([rx, ry]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(.55, .025, 4, 32), or); t.rotation.set(rx, ry, 0); spheres.add(t);
  });
  spheres.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), mat(THREE, P.salle)));
  armillaire.add(pied, spheres);
  scene.add(armillaire);

  // --- Lumières : clair de lune froid par la fente, lumière chaude sur le pupitre ---
  const placer = (l, x, y, z) => { l.position.set(x, y, z); return l; };
  const lumieres = [
    new THREE.HemisphereLight('#f1f2ff', P.pierre, 1.5),
    placer(new THREE.DirectionalLight('#c9d4ff', 1.4), 0, 12, -9),
    placer(new THREE.PointLight('#ffd9a0', 14, 0, 2), 0, 3.2, 3.2),
    placer(new THREE.PointLight(P.salle, 6, 0, 2), 0, 6, -4)
  ];
  scene.add(...lumieres);

  return {
    scene,
    // Petites animations d'ambiance (désactivées si l'utilisateur réduit les mouvements)
    animer(t) {
      ciel.rotation.y = t * .01;
      orbites.forEach(o => { o.rotation.y = t * .35 * o.userData.v; });
      spheres.rotation.y = t * .25;
      axe.rotation.z = Math.sin(t * .2) * .08;
      soleil.rotation.y = t * .5;
    }
  };
}
