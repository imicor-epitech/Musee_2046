// Salle des Communs : bibliothèque. Étagères en arc (tous les livres en un seul InstancedMesh),
// tables de lecture avec lampes, grand livre ouvert sous l'oculus, pages qui flottent dans le puits de lumière.
import { T } from './theme3d.js';
import { rotonde, coupole, contreMur, mat, metal, placer, anneau } from './commun.js';
import { PIECES, AMBIANCES } from './pieces/communs.js';
export const ambiances = AMBIANCES;

// Ambiance de bibliothèque : parquet, bois sombre, lumière ambrée, cartel papier à l'encre brune
export const config = P => ({
  rayon: 8, hauteur: 4.4, fond: T['nuit-6'],
  cartel: { fond: T['clair-20'], encre: T['bois-1'], encre2: T['bois-4'], accent: T['bois-9'], filet: T['bois-13'], bandeau: P.salle, veines: T['sable-29'] },
  pupitre: { pied: T['bois-10'], socle: T['bois-3'], cadre: P.or }
});

// Sol : parquet à bâtons rompus, bordure de bois sombre, grand tapis rond à la couleur de la salle
function solParquet(c, n, P) {
  const m = n / 2, L = 64, l = 16, bois = [T['bois-16'], T['bois-14'], T['sable-2'], T['bois-15']];
  c.fillStyle = T['bois-12']; c.fillRect(0, 0, n, n);
  let k = 0;
  for (let y = -L; y < n + L; y += l * 2) for (let x = -L; x < n + L; x += L) {
    for (const [dx, sens] of [[0, 1], [L / 2, -1]]) {
      c.save(); c.translate(x + dx, y); c.rotate(sens * Math.PI / 4);
      c.fillStyle = bois[k++ % 4]; c.fillRect(0, 0, L * .7, l - 1.5); c.restore();
    }
  }
  anneau(c, m, 490, 30, T['bois-3']); anneau(c, m, 474, 3, P.or);
  c.beginPath(); c.arc(m, m, 330, 0, 7); c.fillStyle = T['corail-3']; c.fill();   // tapis : rose de la salle, assombri pour la lumière ambrée
  anneau(c, m, 330, 22, T['corail-1']); anneau(c, m, 314, 3, P.or); anneau(c, m, 342, 3, P.or);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    c.beginPath(); c.arc(m + Math.cos(a) * 260, m + Math.sin(a) * 260, 12, 0, 7); c.fillStyle = i % 2 ? P.orClair : T['corail-1']; c.fill();
  }
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? 70 : 150; c.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = T['sable-29']; c.fill(); c.strokeStyle = P.or; c.lineWidth = 3; c.stroke();
}

export function construire(THREE, P, { rayon: R, hauteur: H }, oeuvre) {
  const scene = new THREE.Group();
  scene.add(rotonde(THREE, P, { rayon: R, hauteur: H, colonnes: 0, mur: T['sable-33'], plinthe: T['bois-3'], corniche: T['sable-26'], filet: P.or, sol: solParquet }));
  const aplat = .38;
  scene.add(coupole(THREE, P, { rayon: R, hauteur: H, aplat, oculus: 1.2, couleur: T['sable-32'], nervure: T['sable-17'] }));
  const marine = mat(THREE, T['bois-6'], { roughness: .7 }), or = metal(THREE, P.or, { metalness: .5, roughness: .45 });
  const marbre = mat(THREE, P.marbre);

  // --- Étagères et livres ---
  const UNITES = 11, ECART = .36, L = 2.55, ETAGES = 5, HE = .66;
  const couleurs = [P.marine, P.marine2, P.salle, P.or, P.orFonce, P.pierreOmbre, T['corail-1'], T['gris-2'], T['sable-1']].map(c => new THREE.Color(c));
  const livres = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), UNITES * ETAGES * 30);
  const tmp = new THREE.Object3D();
  let n = 0, graine = 7;
  const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  for (let u = 0; u < UNITES; u++) {
    const meuble = new THREE.Group();
    meuble.add(placer(new THREE.Mesh(new THREE.BoxGeometry(L, ETAGES * HE + .2, .08), marine), 0, (ETAGES * HE + .2) / 2, -.22));
    for (const s of [-1, 1]) meuble.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.08, ETAGES * HE + .3, .5), marine), s * L / 2, (ETAGES * HE + .3) / 2, 0));
    meuble.add(placer(new THREE.Mesh(new THREE.BoxGeometry(L + .2, .08, .56), or), 0, ETAGES * HE + .32, 0));
    for (let k = 0; k <= ETAGES; k++) meuble.add(placer(new THREE.Mesh(new THREE.BoxGeometry(L, .04, .46), marine), 0, .1 + k * HE, 0));
    contreMur(meuble, (u - (UNITES - 1) / 2) * ECART, R - .45, 0);
    meuble.updateMatrixWorld(true);
    scene.add(meuble);
    for (let k = 0; k < ETAGES; k++) {
      let x = -L / 2 + .08;
      while (x < L / 2 - .14 && n < livres.count) {
        const w = .05 + alea() * .06, h = .34 + alea() * .22, penche = alea() > .93 ? .18 : 0;
        tmp.position.set(x + w / 2, .12 + k * HE + h / 2, -.03);
        tmp.rotation.set(0, 0, penche);
        tmp.scale.set(w, h, .3);
        tmp.updateMatrix();
        tmp.matrix.premultiply(meuble.matrix);
        livres.setMatrixAt(n, tmp.matrix);
        livres.setColorAt(n, couleurs[(alea() * couleurs.length) | 0]);
        n++;
        x += w + .004 + (alea() > .9 ? .12 : 0);
      }
    }
  }
  livres.count = n;
  scene.add(livres);

  // --- Tables de lecture avec lampe et piles de livres ---
  const abatJour = new THREE.MeshStandardMaterial({ color: P.orClair, emissive: P.orClair, emissiveIntensity: .7, flatShading: true });
  [[-3.3, .45], [3.3, -.45]].forEach(([x, rot]) => {
    const t = new THREE.Group(); t.position.set(x, 0, -.6); t.rotation.y = rot;
    t.add(placer(new THREE.Mesh(new THREE.BoxGeometry(2, .08, 1), marine), 0, .86, 0));
    for (const [px, pz] of [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]]) t.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.07, .82, .07), marine), px, .41, pz));
    t.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .45, 6), or), -.6, 1.12, -.2));
    t.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.2, .2, 8, 1, true), abatJour), -.6, 1.38, -.2));
    for (let i = 0; i < 4; i++) {
      const l = placer(new THREE.Mesh(new THREE.BoxGeometry(.42 - i * .03, .07, .3), mat(THREE, [P.marine2, P.salle, P.orFonce, P.veine][i])), .55, .94 + i * .07, .1);
      l.rotation.y = i * .25; t.add(l);
    }
    scene.add(t);
  });

  // --- Grand livre ouvert sur son socle ---
  const livre = new THREE.Group(); livre.position.set(0, 0, -3.3);
  livre.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.4, .75, 2.8, 10), marbre), 0, 1.4, 0));
  // L'ouvrage, surélevé et incliné vers le visiteur pour dépasser au-dessus du pupitre
  const ouvrage = new THREE.Group(); ouvrage.position.y = 2.95; ouvrage.rotation.x = .75; livre.add(ouvrage);
  const page = mat(THREE, T['clair-34']), couv = mat(THREE, P.marine);
  for (const s of [-1, 1]) {
    const moitie = new THREE.Group(); moitie.rotation.z = s * -.18;
    moitie.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.85, .03, 1.1), couv), s * .43, -.02, 0));
    moitie.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.8, .09, 1.02), page), s * .41, .04, 0));
    ouvrage.add(moitie);
  }
  ouvrage.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .5), or), .05, .1, .55));
  scene.add(livre);

  // --- Puits de lumière depuis l'oculus, pages qui flottent ---
  const haut = H + R * aplat;
  const faisceau = placer(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.9, haut, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: T['sable-31'], transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide })), 0, haut / 2, -.6);
  scene.add(faisceau);
  const pages = [], geoPage = new THREE.PlaneGeometry(.2, .26), matPage = new THREE.MeshStandardMaterial({ color: T['clair-34'], side: THREE.DoubleSide, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(geoPage, matPage);
    p.userData = { a: i * 2.1, r: .4 + (i % 3) * .35, v: .12 + (i % 4) * .03, h: i / 9 };
    scene.add(p); pages.push(p);
  }

  scene.add(
    new THREE.HemisphereLight(T['clair-7'], T['bois-3'], 1.3),
    placer(new THREE.DirectionalLight(T['sable-36'], 1.2), 0, 12, 0),
    placer(new THREE.PointLight(T['sable-23'], 12, 0, 2), 0, 3.2, 3.2),
    placer(new THREE.PointLight(T['sable-21'], 5, 0, 2), -3.3, 1.6, -.6),
    placer(new THREE.PointLight(T['sable-21'], 5, 0, 2), 3.3, 1.6, -.6)
  );

  // --- Pièce maîtresse propre à l'œuvre (remplace la pièce par défaut de la salle) ---
  const piece = PIECES[oeuvre?.id]?.(THREE, P);
  if (piece) {
    livre.visible = false;
    piece.objet.position.set(0, 0, -3.3);
    scene.add(piece.objet);
    if (piece.decor) scene.add(piece.decor);
  }

  return {
    scene,
    animer(t) {
      piece?.animer?.(t);
      pages.forEach(p => {
        const { a, r, v, h } = p.userData, f = (t * v * .25 + h) % 1;
        p.position.set(Math.cos(a + t * .2) * r, 1.3 + f * (haut - 2), -.6 + Math.sin(a + t * .2) * r);
        p.rotation.set(t * .5 + a, t * .3, Math.sin(t + a) * .5);
      });
    }
  };
}
