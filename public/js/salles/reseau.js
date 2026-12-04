// Salle du Réseau : salle des machines. Baies de serveurs en arc (LED qui clignotent, un seul InstancedMesh),
// console centrale avec écran, câbles au sol parcourus de « paquets », constellation de nœuds sous la coupole.
import { T, alpha } from './theme3d.js';
import { rotonde, coupole, contreMur, mat, metal, placer, anneau } from './commun.js';
import { PIECES } from './pieces/reseau.js';

// Ambiance de salle des machines : graphite et ocre, faux plancher, anneau de LED, cartel façon écran
export const config = P => ({
  rayon: 8, hauteur: 3.8, fond: T['nuit-9'], brouillard: [T['nuit-9'], 10, 24],
  cartel: { fond: T['nuit-10'], encre: T['clair-14'], encre2: T['gris-8'], accent: T['sable-14'], filet: P.salle, bandeau: P.salle, veines: T['bleu-3'] },
  pupitre: { pied: T['bleu-5'], socle: T['nuit-11'], cadre: P.salle }
});

// Sol : faux plancher technique (dalles, dalles perforées) et pistes de circuit ocre depuis le centre
function solTechnique(c, n, P) {
  const m = n / 2, d = 64;
  c.fillStyle = T['bleu-1']; c.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += d) for (let x = 0; x < n; x += d) {
    c.fillStyle = (x / d + y / d) % 2 ? T['bleu-10'] : T['bleu-7']; c.fillRect(x + 2, y + 2, d - 4, d - 4);
    if ((x * 7 + y * 3) % 5 === 0) { c.fillStyle = T['bleu-1']; for (let i = 10; i < d - 6; i += 9) for (let j = 10; j < d - 6; j += 9) c.fillRect(x + i, y + j, 3, 3); }
  }
  c.strokeStyle = P.salle; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r1 = 120, r2 = 250 + (i % 3) * 70, coude = (i % 2 ? .18 : -.18);
    const p = (r, an) => [m + Math.cos(an) * r, m + Math.sin(an) * r];
    c.beginPath(); c.moveTo(...p(r1, a)); c.lineTo(...p(r2, a)); c.lineTo(...p(r2 + 60, a + coude)); c.stroke();
    c.beginPath(); c.arc(...p(r2 + 60, a + coude), 9, 0, 7); c.fillStyle = T['sable-14']; c.fill();
  }
  anneau(c, m, 120, 6, P.salle); anneau(c, m, 470, 8, P.salle); anneau(c, m, 490, 2, T['sable-14']);
  c.beginPath(); c.arc(m, m, 70, 0, 7); c.fillStyle = T['nuit-10']; c.fill(); anneau(c, m, 70, 3, T['sable-14']);
}

function textureEcran(THREE, P) {
  const W = 512, H = 320, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = P.marine; c.fillRect(0, 0, W, H);
  // Graphe de réseau stylisé
  const pts = Array.from({ length: 14 }, (_, i) => [60 + (i * 97) % 400, 50 + (i * 61) % 220]);
  c.strokeStyle = alpha(P.orClair, .55); c.lineWidth = 2;
  pts.forEach((p, i) => pts.slice(i + 1).forEach(q => { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 150) { c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); } }));
  pts.forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, i % 4 ? 6 : 10, 0, Math.PI * 2); c.fillStyle = i % 4 ? P.orClair : T['vegetal-11']; c.fill(); });
  c.fillStyle = alpha(P.orClair, .8); c.font = '600 18px ui-monospace, Menlo, monospace';
  c.fillText('> paquets acheminés : 2006 → 2046', 18, H - 18);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function construire(THREE, P, { rayon: R, hauteur: H }, oeuvre) {
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, {
    rayon: R, hauteur: H, colonnes: 12, segments: 12, style: 'pilastre', mur: T['bleu-4'], plinthe: T['nuit-11'],
    corniche: T['bleu-13'], filet: P.salle, colonneCouleur: T['bleu-13'], colonneAccent: P.salle, sol: solTechnique
  }));
  scene.add(coupole(THREE, P, { rayon: R, hauteur: H, aplat: .35, oculus: .9, segments: 12, couleur: T['bleu-1'], nervure: T['bleu-13'], lumiere: T['sable-25'] }));
  // Anneau de LED sous la corniche
  const led = placer(new THREE.Mesh(new THREE.TorusGeometry(R - .35, .03, 4, 12), new THREE.MeshBasicMaterial({ color: T['sable-14'], toneMapped: false })), 0, H - .45, 0);
  led.rotation.x = Math.PI / 2; scene.add(led);
  const marine = mat(THREE, T['bleu-5'], { roughness: .6 }), marine2 = mat(THREE, T['bleu-13'], { roughness: .6 });
  const or = metal(THREE, P.or, { metalness: .5, roughness: .45 });

  // --- Baies de serveurs ---
  const NB = 7, LED_PAR_BAIE = 24;
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .035, .02), new THREE.MeshBasicMaterial({ toneMapped: false }), NB * LED_PAR_BAIE);
  const tmp = new THREE.Object3D(), baies = [];
  const couleursLed = [new THREE.Color(T['vegetal-11']), new THREE.Color(P.orClair), new THREE.Color(P.marine2)];
  let n = 0;
  for (let i = 0; i < NB; i++) {
    const a = (i - (NB - 1) / 2) * .26;
    const baie = new THREE.Group();
    baie.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.9, 2.3, .7), marine), 0, 1.15, 0));
    baie.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.94, .06, .74), or), 0, 2.33, 0));
    for (let k = 0; k < 6; k++) baie.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.78, .28, .02), marine2), 0, .35 + k * .33, .36));
    contreMur(baie, a, 5.4, 0);
    scene.add(baie); baies.push(baie);
    baie.updateMatrixWorld(true);
    for (let k = 0; k < LED_PAR_BAIE; k++) {
      tmp.position.set(-.28 + (k % 4) * .1, .35 + Math.floor(k / 4) * .33, .38);
      tmp.updateMatrix();
      tmp.matrix.premultiply(baie.matrix);
      leds.setMatrixAt(n, tmp.matrix);
      leds.setColorAt(n, couleursLed[k % 3]);
      n++;
    }
  }
  scene.add(leds);

  // --- Console centrale avec écran ---
  const console_ = new THREE.Group(); console_.position.set(0, 0, -2.9);
  console_.add(placer(new THREE.Mesh(new THREE.BoxGeometry(2.2, .9, .8), marine), 0, .45, 0));
  console_.add(placer(new THREE.Mesh(new THREE.BoxGeometry(2.3, .06, .9), or), 0, .92, 0));
  // Grand écran surélevé : il dépasse au-dessus du pupitre
  const ecran = placer(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.63), new THREE.MeshBasicMaterial({ map: textureEcran(THREE, P), toneMapped: false })), 0, 2.95, -.1);
  const cadre = placer(new THREE.Mesh(new THREE.BoxGeometry(2.76, 1.78, .06), or), 0, 2.95, -.14);
  const support = placer(new THREE.Mesh(new THREE.BoxGeometry(.14, 1.2, .08), marine2), 0, 1.55, -.18);
  console_.add(cadre, ecran, support);
  scene.add(console_);

  // --- Câbles au sol, parcourus de paquets lumineux ---
  const cable = mat(THREE, P.marine2);
  const rayons = [3.2, 4.4];
  rayons.forEach(r => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 4, 64, Math.PI * 1.3), cable);
    t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI * .85; t.position.y = .04;
    scene.add(t);
  });
  const paquets = [], geoPaquet = new THREE.IcosahedronGeometry(.08, 0), matPaquet = new THREE.MeshBasicMaterial({ color: P.orClair, toneMapped: false });
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Mesh(geoPaquet, matPaquet);
    p.userData = { r: rayons[i % 2], phase: i / 10, v: i % 2 ? .08 : -.06 };
    scene.add(p); paquets.push(p);
  }

  // --- Constellation de nœuds sous la coupole ---
  const reseau = new THREE.Group(); reseau.position.set(0, 3.5, -2);
  const noeuds = Array.from({ length: 18 }, (_, i) => new THREE.Vector3(Math.sin(i * 2.4) * 2.6, Math.cos(i * 1.7) * .6, Math.cos(i * 2.4) * 1.6));
  const geoN = new THREE.IcosahedronGeometry(.09, 0), matN = new THREE.MeshBasicMaterial({ color: P.salle, toneMapped: false });
  noeuds.forEach(v => reseau.add(placer(new THREE.Mesh(geoN, matN), v.x, v.y, v.z)));
  const segs = [];
  noeuds.forEach((a, i) => noeuds.slice(i + 1).forEach(b => { if (a.distanceTo(b) < 1.7) segs.push(a.x, a.y, a.z, b.x, b.y, b.z); }));
  const geoL = new THREE.BufferGeometry(); geoL.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
  reseau.add(new THREE.LineSegments(geoL, new THREE.LineBasicMaterial({ color: P.or, transparent: true, opacity: .7 })));
  scene.add(reseau);

  scene.add(
    new THREE.HemisphereLight(T['bleu-18'], T['nuit-9'], 1.0),
    placer(new THREE.DirectionalLight(T['clair-30'], .9), -3, 10, 5),
    placer(new THREE.PointLight(T['sable-27'], 12, 0, 2), 0, 3.2, 3.2),
    placer(new THREE.PointLight(P.salle, 8, 0, 2), 0, 2.5, -4)
  );

  let prochain = 0;
  const c = new THREE.Color();
  // --- Pièce maîtresse propre à l'œuvre (remplace la pièce par défaut de la salle) ---
  const piece = PIECES[oeuvre?.id]?.(THREE, P);
  if (piece) {
    console_.visible = false;
    piece.objet.position.set(0, 0, -3.3);
    scene.add(piece.objet);
    if (piece.decor) scene.add(piece.decor);
  }

  return {
    scene,
    animer(t) {
      piece?.animer?.(t);
      // Clignotement : quelques LED changent d'état ~8 fois par seconde
      if (t > prochain) {
        prochain = t + .12;
        for (let k = 0; k < 10; k++) {
          const i = (Math.random() * leds.count) | 0;
          leds.setColorAt(i, c.copy(couleursLed[(Math.random() * 3) | 0]));
        }
        leds.instanceColor.needsUpdate = true;
      }
      paquets.forEach(p => {
        const { r, phase, v } = p.userData, a = Math.PI * (.85 + 1.3 * (((t * v + phase) % 1 + 1) % 1));   // même arc que les câbles
        p.position.set(Math.cos(a) * r, .12, Math.sin(a) * r);
      });
      reseau.rotation.y = Math.sin(t * .15) * .3;
    }
  };
}
