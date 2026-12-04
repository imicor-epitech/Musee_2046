// Salle du Cosmos : observatoire à coupole. Rotonde de marbre, coupole à nervures dorées
// ouverte par une fente sur le ciel étoilé, grand télescope, planétaire (orrery) et sphère armillaire.
import { T, alpha } from './theme3d.js';
import { rotonde, mat, metal, placer, anneau } from './commun.js';
import { PIECES } from './pieces/cosmos.js';

// Ambiance nocturne : murs bleu nuit, sol en carte du ciel, cartel bleu nuit lettré d'or
export const config = P => ({
  rayon: 8, hauteur: 4, ciel: T['nuit-3'],
  cartel: { fond: P.marine, encre: P.ivoire, encre2: T['clair-6'], accent: P.orClair, filet: P.or, bandeau: P.salle, veines: T['bleu-8'] },
  pupitre: { pied: T['bleu-12'], socle: T['bleu-2'], cadre: P.or }
});

// Sol : ciel étoilé, constellations imaginaires, cercle gradué d'astrolabe
function solCiel(c, n, P) {
  const m = n / 2;
  const g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, T['bleu-11']); g.addColorStop(1, T['nuit-8']);
  c.fillStyle = g; c.fillRect(0, 0, n, n);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const etoiles = Array.from({ length: 260 }, () => [r() * n, r() * n, r()]);
  etoiles.forEach(([x, y, k]) => { c.beginPath(); c.arc(x, y, k > .92 ? 3 : 1.3, 0, 7); c.fillStyle = k > .8 ? P.orClair : T['clair-23']; c.fill(); });
  c.strokeStyle = alpha(P.orClair, .45); c.lineWidth = 1.5;
  for (let i = 0; i < 40; i += 4) { c.beginPath(); etoiles.slice(i, i + 4).forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  anneau(c, m, 488, 18, P.or); anneau(c, m, 462, 2, P.orClair);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2, l = i % 6 ? 14 : 30;
    c.beginPath(); c.moveTo(m + Math.cos(a) * 460, m + Math.sin(a) * 460); c.lineTo(m + Math.cos(a) * (460 - l), m + Math.sin(a) * (460 - l));
    c.strokeStyle = P.orClair; c.lineWidth = 2; c.stroke();
  }
  anneau(c, m, 210, 3, P.or);
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 50 : 170; c.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = P.salle; c.fill(); c.lineWidth = 3; c.strokeStyle = P.or; c.stroke();
  anneau(c, m, 30, 8, P.or);
}

export function construire(THREE, P, { rayon: R, hauteur: H }, oeuvre) {
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, {
    rayon: R, hauteur: H, colonnes: 12, mur: T['bleu-6'], plinthe: P.marine, corniche: P.marine2, filet: P.or,
    colonneCouleur: T['clair-11'], colonneAccent: P.or, sol: solCiel
  }));

  // --- Coupole : fente orientée vers le fond (-z), là où pointe le télescope ---
  const fente = .42;
  const coupole = new THREE.Mesh(
    new THREE.SphereGeometry(R, 40, 14, Math.PI * 1.5 + fente / 2, Math.PI * 2 - fente, 0, Math.PI / 2),
    mat(THREE, T['bleu-2'], { side: THREE.BackSide }));
  coupole.position.y = H;
  scene.add(coupole);
  // Étoiles peintes à l'or sur la coupole (hors de la fente)
  const peintes = [];
  for (let i = 0; i < 300; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * .97), rr = R - .1;
    const x = -Math.cos(u) * Math.sin(v) * rr, z = Math.sin(u) * Math.sin(v) * rr;
    if (z < 0 && Math.abs(x) < 1.8) continue;
    peintes.push(x, H + Math.cos(v) * rr, z);
  }
  const geoP = new THREE.BufferGeometry(); geoP.setAttribute('position', new THREE.Float32BufferAttribute(peintes, 3));
  scene.add(new THREE.Points(geoP, new THREE.PointsMaterial({ color: P.orClair, size: .09 })));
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
  ciel.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), new THREE.MeshBasicMaterial({ color: T['nuit-3'], side: THREE.BackSide })));
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * .95);   // hémisphère supérieur
    const r = 36;
    pos.set([Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r + 2, Math.sin(v) * Math.sin(u) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const etoiles = new THREE.Points(geo, new THREE.PointsMaterial({ color: T['clair-21'], size: .32, sizeAttenuation: true }));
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
  const lumieres = [
    new THREE.HemisphereLight(T['bleu-17'], T['bleu-6'], .8),
    placer(new THREE.DirectionalLight(T['clair-1'], 1.4), 0, 12, -9),
    placer(new THREE.PointLight(T['sable-23'], 18, 0, 2), 0, 3.2, 3.2),
    placer(new THREE.PointLight(P.salle, 6, 0, 2), 0, 6, -4)
  ];
  scene.add(...lumieres);

  // --- Pièce maîtresse propre à l'œuvre (remplace la pièce par défaut de la salle) ---
  const piece = PIECES[oeuvre?.id]?.(THREE, P);
  if (piece) {
    telescope.position.set(-2.3, 0, -5.4); telescope.rotation.y = .35;
    piece.objet.position.set(0, 0, -3.3);
    scene.add(piece.objet);
    if (piece.decor) scene.add(piece.decor);
  }

  return {
    scene,
    // Petites animations d'ambiance (désactivées si l'utilisateur réduit les mouvements)
    animer(t) {
      piece?.animer?.(t);
      ciel.rotation.y = t * .01;
      orbites.forEach(o => { o.rotation.y = t * .35 * o.userData.v; });
      spheres.rotation.y = t * .25;
      axe.rotation.z = Math.sin(t * .2) * .08;
      soleil.rotation.y = t * .5;
    }
  };
}
