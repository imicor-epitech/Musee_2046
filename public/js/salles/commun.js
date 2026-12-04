// Briques partagées par les 5 salles 3D : palette (lue dans theme.css), matériaux, rotonde, colonnes, pupitre.
// Low-poly : géométries simples, flatShading, aucune ombre portée, aucune ressource externe.
import { T } from './theme3d.js';

const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export function palette(salleId) {
  return {
    ivoire: cssVar('--ivoire'), pierre: cssVar('--pierre'), pierreOmbre: cssVar('--pierre-ombre'),
    marbre: cssVar('--marbre'), veine: cssVar('--veine'), bois: cssVar('--bois-blanc'),
    marine: cssVar('--marine'), marine2: cssVar('--marine-2'), doux: cssVar('--texte-doux'),
    or: cssVar('--or'), orClair: cssVar('--or-clair'), orFonce: cssVar('--or-fonce'), orTexte: cssVar('--or-texte'),
    salle: cssVar('--salle-' + salleId) || cssVar('--or'),
    salles: Object.fromEntries(['vivant', 'planete', 'cosmos', 'reseau', 'commun'].map(id => [id, cssVar('--salle-' + id)]))
  };
}

export const mat = (THREE, color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .85, metalness: 0, ...o });
export const metal = (THREE, color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .35, metalness: .6, ...o });

// ---------- Colonnes : trois styles ----------
// ionique : marbre, volutes · fonte : fine colonne de serre en fonte peinte · pilastre : support carré (salles techniques)
export function colonne(THREE, P, h = 4, { style = 'ionique', couleur, accent } = {}) {
  const g = new THREE.Group();
  if (style === 'fonte') {
    const m = metal(THREE, couleur || P.marbre, { metalness: .3, roughness: .5 }), a = metal(THREE, accent || P.or, { metalness: .5 });
    g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .3, 8), m), 0, .15, 0));
    g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, h - .5, 8), m), 0, .3 + (h - .5) / 2, 0));
    g.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.22, .25, 8, 1, true), m), 0, h - .13, 0));
    for (const y of [.6, h * .5, h - .3]) g.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.08, .025, 4, 10), a), 0, y, 0).rotateX(Math.PI / 2));
    return g;
  }
  if (style === 'pilastre') {
    const m = mat(THREE, couleur || P.marbre), a = metal(THREE, accent || P.or, { metalness: .5 });
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.6, .25, .35), m), 0, .125, 0));
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.42, h - .45, .22), m), 0, .25 + (h - .45) / 2, 0));
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.6, .2, .35), m), 0, h - .1, 0));
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.06, h - .9, .02), a), 0, h / 2, .12));
    return g;
  }
  const m = mat(THREE, couleur || P.marbre), mo = mat(THREE, accent || P.veine);
  const base = new THREE.Mesh(new THREE.BoxGeometry(.62, .16, .62), mo); base.position.y = .08;
  const tore = new THREE.Mesh(new THREE.CylinderGeometry(.27, .3, .14, 10), m); tore.position.y = .23;
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(.21, .25, h - .62, 10), m); fut.position.y = .3 + (h - .62) / 2;
  const abaque = new THREE.Mesh(new THREE.BoxGeometry(.62, .1, .62), mo); abaque.position.y = h - .05;
  const echine = new THREE.Mesh(new THREE.CylinderGeometry(.3, .22, .16, 10), m); echine.position.y = h - .18;
  g.add(base, tore, fut, abaque, echine);
  for (const s of [-1, 1]) {
    const volute = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .5, 8), m);
    volute.rotation.x = Math.PI / 2; volute.position.set(s * .27, h - .2, 0);
    g.add(volute);
  }
  return g;
}

// ---------- Salle : sol dessiné, mur, plinthe, corniche, colonnes ----------
// segments = 40 : rotonde ; segments = 8 : salle octogonale (colonnes aux angles)
export function rotonde(THREE, P, {
  rayon = 8, hauteur = 4, colonnes = 12, segments = 40, style = 'ionique',
  mur = P.ivoire, plinthe = P.veine, corniche = P.marbre, filet = P.or, colonneCouleur, colonneAccent, sol = solMarbre
} = {}) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CircleGeometry(rayon, segments), new THREE.MeshStandardMaterial({ map: textureDisque(THREE, P, sol), roughness: .6 }));
  s.rotation.x = -Math.PI / 2;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, hauteur, segments, 1, true), mat(THREE, mur, { side: THREE.BackSide }));
  m.position.y = hauteur / 2;
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(rayon - .02, rayon - .02, .35, segments, 1, true), mat(THREE, plinthe, { side: THREE.BackSide }));
  pl.position.y = .175;
  const anneauSeg = Math.max(segments, 8);
  const co = new THREE.Mesh(new THREE.TorusGeometry(rayon - .08, .14, 4, anneauSeg), mat(THREE, corniche));
  co.rotation.x = Math.PI / 2; co.position.y = hauteur;
  const fi = new THREE.Mesh(new THREE.TorusGeometry(rayon - .2, .035, 4, anneauSeg), metal(THREE, filet));
  fi.rotation.x = Math.PI / 2; fi.position.y = hauteur - .22;
  g.add(s, m, pl, co, fi);
  const rc = segments <= 12 ? rayon - .35 : rayon - .45;
  for (let i = 0; i < colonnes; i++) {
    const a = (i / colonnes) * Math.PI * 2, c = colonne(THREE, P, hauteur - .14, { style, couleur: colonneCouleur, accent: colonneAccent });
    c.position.set(Math.sin(a) * rc, 0, Math.cos(a) * rc);
    c.rotation.y = a;
    g.add(c);
  }
  return g;
}

// Texture carrée dessinée au canvas 2D (sols, motifs) ; dessin(c, n, P) reçoit le contexte et la taille
export function textureDisque(THREE, P, dessin, n = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  dessin(cv.getContext('2d'), n, P);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const anneau = (c, m, r, w, col) => { c.beginPath(); c.arc(m, m, r, 0, Math.PI * 2); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };

// Sol par défaut : marbre rayonnant et étoile à 8 branches
export function solMarbre(c, n, P) {
  const m = n / 2;
  c.fillStyle = P.ivoire; c.fillRect(0, 0, n, n);
  c.strokeStyle = P.veine; c.lineWidth = 2;
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; c.beginPath(); c.moveTo(m + Math.cos(a) * 180, m + Math.sin(a) * 180); c.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); c.stroke(); }
  [260, 360, 440].forEach(r => anneau(c, m, r, 2, P.veine));
  anneau(c, m, 500, 14, P.marine); anneau(c, m, 482, 4, P.or);
  anneau(c, m, 180, 10, P.marine); anneau(c, m, 166, 3, P.or);
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 60 : 160; c.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = P.salle; c.fill(); c.lineWidth = 3; c.strokeStyle = P.or; c.stroke();
  anneau(c, m, 40, 6, P.or);
}

// ---------- Pupitre : année, titre et description de l'œuvre ----------
function lignes(c, texte, largeur) {
  const mots = texte.split(/\s+/), out = []; let l = '';
  for (const w of mots) { const essai = l ? l + ' ' + w : w; if (c.measureText(essai).width > largeur && l) { out.push(l); l = w; } else l = essai; }
  if (l) out.push(l);
  return out;
}

// style : { fond, encre, encre2, accent, filet, bandeau, veines } (couleurs du cartel propres à chaque salle)
export async function texturePupitre(THREE, P, { oeuvre, salle, style = {} }) {
  const S = { fond: P.marbre, encre: P.marine, encre2: P.marine2, accent: P.orTexte, filet: P.or, bandeau: P.salle, veines: P.veine, ...style };
  await Promise.all(['700 64px "Cormorant Garamond"', '400 32px "Source Sans 3"', '600 26px "Source Sans 3"'].map(f => document.fonts.load(f).catch(() => {})));
  const W = 1024, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = S.fond; c.fillRect(0, 0, W, H);
  // Veines (marbre, papier, écran…)
  c.globalAlpha = .25; c.strokeStyle = S.veines; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-50, 80 + i * 110); c.bezierCurveTo(300, 20 + i * 120, 700, 160 + i * 90, 1100, 60 + i * 115); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = S.bandeau; c.fillRect(0, 0, W, 16);
  c.strokeStyle = S.filet; c.lineWidth = 4; c.strokeRect(22, 34, W - 44, H - 56);
  c.lineWidth = 1.5; c.strokeRect(32, 44, W - 64, H - 76);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = S.accent; c.font = '700 44px "Cormorant Garamond", Georgia, serif';
  c.fillText(String(oeuvre.annee).split('').join(' '), W / 2, 112);
  // Titre : 2 lignes max, la taille s'adapte
  let taille = 68, tl;
  do { c.font = `700 ${taille}px "Cormorant Garamond", Georgia, serif`; tl = lignes(c, oeuvre.titre, W - 140); taille -= 4; } while (tl.length > 2 && taille > 40);
  c.fillStyle = S.encre;
  let y = 180;
  tl.slice(0, 2).forEach(l => { c.fillText(l, W / 2, y); y += taille + 6; });
  c.strokeStyle = S.filet; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 90, y - 20); c.lineTo(W / 2 + 90, y - 20); c.stroke();
  // Description : la plus grande taille qui tient dans la place restante (lisibilité sur mobile)
  c.fillStyle = S.encre2; c.textAlign = 'left';
  const haut = H - 100 - (y + 10);
  let ft = 40, dl, lh;
  do { c.font = `400 ${ft}px "Source Sans 3", system-ui, sans-serif`; lh = ft * 1.28; dl = lignes(c, oeuvre.resume, W - 160); ft -= 2; } while (dl.length * lh > haut && ft > 26);
  const max = Math.floor(haut / lh);
  dl.slice(0, max).forEach((l, i) => c.fillText(i === max - 1 && dl.length > max ? l.replace(/\s*\S*$/, ' …') : l, 80, y + 10 + ft + i * lh));
  c.textAlign = 'center'; c.font = '600 24px "Source Sans 3", system-ui, sans-serif'; c.fillStyle = S.accent;
  c.fillText(`${salle.nom.toUpperCase()}  ·  ${oeuvre.reel ? 'RÉEL' : 'SOUVENIR DU FUTUR'}`, W / 2, H - 46);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Pupitre de marbre : colonne, tablette inclinée portant le cartel. Le cartel mesure 2.2 × 1.375.
export const CARTEL = { l: 2.2, h: 1.375, y: 1.5, inclinaison: -.32 };
// style : { pied, socle, cadre, cadreMetal } (matière du pupitre propre à chaque salle)
export function pupitre(THREE, P, texture, style = {}) {
  const S = { pied: P.marbre, socle: P.veine, cadre: P.or, cadreMetal: true, ...style };
  const g = new THREE.Group();
  const m = mat(THREE, S.pied), mo = mat(THREE, S.socle);
  const socle = new THREE.Mesh(new THREE.BoxGeometry(1.1, .14, .8), mo); socle.position.y = .07;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, .6, 8), m); pied.position.y = .44;
  const chapeau = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .4), mo); chapeau.position.y = .78;
  const tablette = new THREE.Group(); tablette.position.set(0, CARTEL.y, 0); tablette.rotation.x = CARTEL.inclinaison;
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(CARTEL.l + .14, CARTEL.h + .14, .08), S.cadreMetal ? metal(THREE, S.cadre, { metalness: .4, roughness: .5 }) : mat(THREE, S.cadre, { roughness: .6 }));
  cadre.position.z = -.045;
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(CARTEL.l, CARTEL.h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false }));
  tablette.add(cadre, cartel);
  const bras = new THREE.Mesh(new THREE.BoxGeometry(.24, .5, .12), m); bras.position.set(0, 1.0, -.32);
  g.add(socle, pied, chapeau, bras, tablette);
  return g;
}

// Libération de la mémoire GPU
export function liberer(objet) {
  objet.traverse(o => {
    o.geometry?.dispose();
    [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); });
  });
}

// Coupole fermée (salles sans ciel) : calotte aplatie, nervures, anneaux de caissons, oculus lumineux
export function coupole(THREE, P, { rayon = 8, hauteur = 4, aplat = .42, oculus = 1, couleur, nervures = 16, segments = 36, nervure, lumiere = T['clair-27'] } = {}) {
  const g = new THREE.Group();
  const voute = new THREE.Group(); voute.position.y = hauteur; voute.scale.y = aplat;
  voute.add(new THREE.Mesh(new THREE.SphereGeometry(rayon, segments, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(THREE, couleur || P.marbre, { side: THREE.BackSide })));
  const filet = mat(THREE, nervure || P.veine), or = metal(THREE, P.or, { metalness: .5, roughness: .45 });
  for (let i = 0; i < nervures / 2; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(rayon - .05, .05, 4, 36, Math.PI), filet);
    arc.rotation.y = i * Math.PI / (nervures / 2);
    voute.add(arc);
  }
  for (const k of [1, 2, 3]) {
    const lat = k / 4 * Math.PI / 2, r = rayon * Math.cos(lat) - .05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .06, 4, Math.max(segments, 8)), k === 3 ? or : filet);
    ring.rotation.x = Math.PI / 2; ring.position.y = rayon * Math.sin(lat);
    voute.add(ring);
  }
  g.add(voute);
  if (oculus) {
    const y = hauteur + rayon * aplat - .03;
    const disque = new THREE.Mesh(new THREE.CircleGeometry(oculus, 24), new THREE.MeshBasicMaterial({ color: lumiere }));
    disque.rotation.x = Math.PI / 2; disque.position.y = y;
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(oculus, .07, 4, 24), or);
    cercle.rotation.x = Math.PI / 2; cercle.position.y = y - .02;
    g.add(disque, cercle);
  }
  return g;
}

// Place un objet contre le mur, à un angle mesuré depuis le fond de la salle (-z), tourné vers le centre
export function contreMur(objet, angle, r, y = 0) {
  objet.position.set(Math.sin(angle) * r, y, -Math.cos(angle) * r);
  objet.lookAt(0, y, 0);
  return objet;
}

export const placer = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// ---------- Outils pour les pièces maîtresses (une par œuvre, voir ./pieces/) ----------
// Socle cylindrique dont le dessus est à la hauteur h (les pièces sont posées au-dessus du cartel pour rester visibles)
export function socle(THREE, P, h = 2, couleur, r = .5) {
  const g = new THREE.Group();
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r * 1.3, h, 10), mat(THREE, couleur || P.marbre)), 0, h / 2, 0));
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, .08, 10), metal(THREE, P.or, { metalness: .4 })), 0, h + .04, 0));
  return g;
}
// Oriente un mesh dont la géométrie pointe vers +z dans la direction dir (vecteur unitaire)
export function orienter(m, d) { m.rotation.set(-Math.asin(d.y), Math.atan2(d.x, d.z), 0, 'YXZ'); return m; }
// Texture rectangulaire dessinée au canvas 2D
export function textureCanvas(THREE, w, h, dessin) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  dessin(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Directions réparties sur une sphère (spicules, nuages de points…)
export const fibonacci = n => Array.from({ length: n }, (_, i) => {
  const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return { x: Math.cos(a) * r, y, z: Math.sin(a) * r };
});
export const lisser = x => x * x * (3 - 2 * x);
