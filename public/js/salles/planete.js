// Salle de la Planète : salle des cartes. Grand globe low-poly qui tourne derrière le pupitre,
// tables de cartes, cartes murales encadrées, éoliennes miniatures, coupole à caissons.
// Les continents sont imaginaires et stylisés (aucune carte réelle n'est reproduite).
import { rotonde, coupole, contreMur, mat, metal, placer, anneau } from './commun.js';
import { PIECES, AMBIANCES } from './pieces/planete.js';
export const ambiances = AMBIANCES;

// Ambiance de cabinet de cartographe : salle octogonale, lambris de bois, voûte peinte en ciel, cartel parchemin
export const config = P => ({
  rayon: 8, hauteur: 4.2, fond: '#dfe8ee',
  cartel: { fond: '#f3ead6', encre: P.marine, encre2: '#33435f', accent: '#6b4e1e', filet: '#8a6a3a', bandeau: P.salle, veines: '#e5d6b6' },
  pupitre: { pied: '#7a5636', socle: '#5e4129', cadre: '#4a3220', cadreMetal: false }
});

// Sol : mosaïque de vagues (écailles) et grande rose des vents
function solOcean(c, n, P) {
  const m = n / 2;
  c.fillStyle = '#5f8aa1'; c.fillRect(0, 0, n, n);
  const r = 26;
  for (let row = 0; row * r < n + r; row++) for (let x = (row % 2) * r; x < n + r * 2; x += r * 2) {
    c.beginPath(); c.arc(x, row * r, r - 2, Math.PI, 0); c.strokeStyle = row % 3 ? '#7d9fb3' : '#a9c3d1'; c.lineWidth = 3; c.stroke();
  }
  anneau(c, m, 480, 40, '#2b4f66'); anneau(c, m, 502, 4, P.or); anneau(c, m, 458, 4, P.or);
  c.beginPath(); c.arc(m, m, 300, 0, 7); c.fillStyle = '#efe6cf'; c.fill();
  anneau(c, m, 300, 6, P.or); anneau(c, m, 270, 2, '#8a6a3a');
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * Math.PI * 2 - Math.PI / 2, rr = i % 8 === 0 ? 260 : i % 4 === 0 ? 200 : i % 2 === 0 ? 150 : 110;
    c.beginPath(); c.moveTo(m, m);
    c.lineTo(m + Math.cos(a - .09) * 40, m + Math.sin(a - .09) * 40); c.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr);
    c.lineTo(m + Math.cos(a + .09) * 40, m + Math.sin(a + .09) * 40); c.closePath();
    c.fillStyle = i % 2 ? '#7d9fb3' : (i % 4 ? P.orClair : P.marine); c.fill();
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.5; c.stroke();
  }
  c.fillStyle = P.marine; c.font = '700 54px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  [['N', 0], ['E', 1], ['S', 2], ['O', 3]].forEach(([l, k]) => { const a = k * Math.PI / 2 - Math.PI / 2; c.fillText(l, m + Math.cos(a) * 285 * .82 + 0, m + Math.sin(a) * 285 * .82 + 0); });
  c.beginPath(); c.arc(m, m, 18, 0, 7); c.fillStyle = P.or; c.fill();
}

// Bruit déterministe simple (somme de sinus) pour dessiner terres et mers
const relief = (x, y, z) => Math.sin(x * 2.1 + 1.3) * Math.cos(y * 2.7) + Math.sin(z * 2.4 + y * 1.1) * .8 + Math.sin(x * 4.3 - z * 3.1) * .35;

function textureCarte(THREE, P, graine = 1) {
  const W = 1024, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(125,159,179,.35)'; c.fillRect(40, 40, W - 80, H - 80);
  // Terres : on échantillonne le même relief que le globe, projeté à plat
  const pas = 8;
  for (let y = 40; y < H - 40; y += pas) for (let x = 40; x < W - 40; x += pas) {
    const lon = (x / W) * Math.PI * 2 + graine, lat = (y / H - .5) * Math.PI;
    const v = relief(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
    if (v > .45) { c.fillStyle = v > 1.1 ? '#b9a56f' : '#8fae86'; c.fillRect(x, y, pas, pas); }
  }
  // Graticule et cadre
  c.strokeStyle = 'rgba(19,37,75,.35)'; c.lineWidth = 1.5;
  for (let i = 1; i < 12; i++) { const x = 40 + i * (W - 80) / 12; c.beginPath(); c.moveTo(x, 40); c.lineTo(x, H - 40); c.stroke(); }
  for (let i = 1; i < 6; i++) { const y = 40 + i * (H - 80) / 6; c.beginPath(); c.moveTo(40, y); c.lineTo(W - 40, y); c.stroke(); }
  c.strokeStyle = P.marine; c.lineWidth = 6; c.strokeRect(40, 40, W - 80, H - 80);
  c.strokeStyle = P.or; c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function construire(THREE, P, { rayon: R, hauteur: H }, oeuvre) {
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, {
    rayon: R, hauteur: H, colonnes: 8, segments: 8, style: 'pilastre', mur: '#e4ecf0', plinthe: '#5e4129',
    corniche: '#f5f7f8', filet: P.or, colonneCouleur: '#f5f7f8', colonneAccent: P.salle, sol: solOcean
  }));
  // Lambris de bois sur le bas des murs
  const lambris = placer(new THREE.Mesh(new THREE.CylinderGeometry(R - .04, R - .04, 1.2, 8, 1, true), mat(THREE, '#7a5636', { side: THREE.BackSide })), 0, .6, 0);
  const cimaise = placer(new THREE.Mesh(new THREE.TorusGeometry(R - .07, .05, 4, 8), metal(THREE, P.or, { metalness: .4 })), 0, 1.2, 0);
  cimaise.rotation.x = Math.PI / 2;
  scene.add(lambris, cimaise);
  scene.add(coupole(THREE, P, { rayon: R, hauteur: H, aplat: .4, oculus: 1.1, segments: 8, couleur: '#cfe0ea', nervure: '#f5f7f8' }));
  const or = metal(THREE, P.or, { metalness: .5, roughness: .45 }), marbre = mat(THREE, P.marbre), marine = mat(THREE, P.marine);

  // --- Globe : icosaèdre subdivisé, une couleur par facette (terres / mers / reliefs) ---
  const globe = new THREE.Group(); globe.position.set(0, 0, -3.4);
  const pied = placer(new THREE.Mesh(new THREE.CylinderGeometry(.22, .6, 2.1, 8), marbre), 0, 1.05, 0);
  const anneauPied = placer(new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 4, 16), or), 0, .25, 0); anneauPied.rotation.x = Math.PI / 2;
  globe.add(pied, anneauPied);
  const axe = new THREE.Group(); axe.position.y = 3.3; axe.rotation.z = .41; globe.add(axe);
  const geo = new THREE.IcosahedronGeometry(1.15, 3), pos = geo.attributes.position, cols = [];
  const mer = new THREE.Color(P.salle), merProfonde = new THREE.Color(P.marine2), terre = new THREE.Color('#8fae86'), haut = new THREE.Color('#c2ad72');
  for (let i = 0; i < pos.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += pos.getX(i + k); y += pos.getY(i + k); z += pos.getZ(i + k); }
    const v = relief(x / 3.45, y / 3.45, z / 3.45);
    const c = v > 1.1 ? haut : v > .45 ? terre : v > 0 ? mer : merProfonde;
    for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const sphere = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 }));
  const meridien = new THREE.Mesh(new THREE.TorusGeometry(1.32, .045, 4, 40, Math.PI * 1.4), or);
  meridien.rotation.z = -Math.PI * .2;
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.9, 6), or);
  axe.add(sphere, meridien, tige);
  scene.add(globe);

  // --- Tables de cartes, avec une éolienne miniature chacune ---
  const helices = [];
  [[-3.4, .5, 1], [3.4, -.5, 2]].forEach(([x, rot, graine]) => {
    const table = new THREE.Group(); table.position.set(x, 0, -.7); table.rotation.y = rot;
    const plateau = placer(new THREE.Mesh(new THREE.BoxGeometry(2, .08, 1.3), marine), 0, .92, 0);
    const carte = placer(new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.16), new THREE.MeshBasicMaterial({ map: textureCarte(THREE, P, graine), toneMapped: false })), 0, .965, 0);
    carte.rotation.x = -Math.PI / 2;
    table.add(plateau, carte);
    for (const [px, pz] of [[-.85, -.5], [.85, -.5], [-.85, .5], [.85, .5]]) table.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .88, 6), marbre), px, .44, pz));
    // Éolienne
    const eol = new THREE.Group(); eol.position.set(.6, .96, -.35);
    eol.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.015, .03, .8, 6), marbre), 0, .4, 0));
    const rotor = new THREE.Group(); rotor.position.set(0, .8, .04);
    for (let i = 0; i < 3; i++) {
      const pale = new THREE.Mesh(new THREE.BoxGeometry(.035, .32, .01), marbre);
      pale.position.y = .16; const bras = new THREE.Group(); bras.rotation.z = i * Math.PI * 2 / 3; bras.add(pale); rotor.add(bras);
    }
    eol.add(rotor); helices.push(rotor);
    table.add(eol);
    scene.add(table);
  });

  // --- Cartes murales encadrées, entre les colonnes du fond ---
  [-1.18, -.39, .39, 1.18].forEach((a, i) => {   // au centre des pans de l'octogone
    const cadre = new THREE.Group();
    cadre.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, .06), or));
    cadre.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: textureCarte(THREE, P, 3 + i), toneMapped: false })), 0, 0, .035));
    scene.add(contreMur(cadre, a, R * Math.cos(Math.PI / 8) - .1, 2.3));
  });

  scene.add(
    new THREE.HemisphereLight('#f6f7ff', P.pierre, 1.5),
    placer(new THREE.DirectionalLight('#fff4de', 1.1), 2, 10, 4),
    placer(new THREE.PointLight('#ffe0ad', 12, 0, 2), 0, 3.2, 3.2),
    placer(new THREE.PointLight(P.salle, 4, 0, 2), 0, 5.5, -6.5)
  );

  // --- Pièce maîtresse propre à l'œuvre (remplace la pièce par défaut de la salle) ---
  const piece = PIECES[oeuvre?.id]?.(THREE, P);
  if (piece) {
    globe.visible = false;
    piece.objet.position.set(0, 0, -3.3);
    scene.add(piece.objet);
    if (piece.decor) scene.add(piece.decor);
  }

  return {
    scene,
    animer(t) {
      piece?.animer?.(t);
      sphere.rotation.y = t * .18;
      helices.forEach((h, i) => { h.rotation.z = t * (2.2 + i * .6); });
    }
  };
}
