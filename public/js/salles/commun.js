// Briques partagées par les 5 salles 3D : palette (lue dans theme.css), matériaux, rotonde, colonnes, pupitre.
// Low-poly : géométries simples, flatShading, aucune ombre portée, aucune ressource externe.

const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export function palette(salleId) {
  return {
    ivoire: cssVar('--ivoire'), pierre: cssVar('--pierre'), pierreOmbre: cssVar('--pierre-ombre'),
    marbre: cssVar('--marbre'), veine: cssVar('--veine'), bois: cssVar('--bois-blanc'),
    marine: cssVar('--marine'), marine2: cssVar('--marine-2'), doux: cssVar('--texte-doux'),
    or: cssVar('--or'), orClair: cssVar('--or-clair'), orFonce: cssVar('--or-fonce'), orTexte: cssVar('--or-texte'),
    salle: cssVar('--salle-' + salleId) || cssVar('--or')
  };
}

export const mat = (THREE, color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .85, metalness: 0, ...o });
export const metal = (THREE, color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .35, metalness: .6, ...o });

// Colonne ionique simplifiée : base, fût à 10 pans, chapiteau avec deux volutes
export function colonne(THREE, P, h = 4) {
  const g = new THREE.Group();
  const m = mat(THREE, P.marbre), mo = mat(THREE, P.veine);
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

// Rotonde : sol en marbre (rose de motifs), mur circulaire, corniche dorée, colonnes engagées
export function rotonde(THREE, P, { rayon = 8, hauteur = 4, colonnes = 12 } = {}) {
  const g = new THREE.Group();
  const sol = new THREE.Mesh(new THREE.CircleGeometry(rayon, 48), new THREE.MeshStandardMaterial({ map: textureSol(THREE, P), roughness: .6 }));
  sol.rotation.x = -Math.PI / 2;
  const mur = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, hauteur, 40, 1, true), mat(THREE, P.ivoire, { side: THREE.BackSide }));
  mur.position.y = hauteur / 2;
  const plinthe = new THREE.Mesh(new THREE.CylinderGeometry(rayon - .02, rayon - .02, .35, 40, 1, true), mat(THREE, P.veine, { side: THREE.BackSide }));
  plinthe.position.y = .175;
  const corniche = new THREE.Mesh(new THREE.TorusGeometry(rayon - .08, .14, 4, 48), mat(THREE, P.marbre));
  corniche.rotation.x = Math.PI / 2; corniche.position.y = hauteur;
  const filet = new THREE.Mesh(new THREE.TorusGeometry(rayon - .2, .035, 4, 48), metal(THREE, P.or));
  filet.rotation.x = Math.PI / 2; filet.position.y = hauteur - .22;
  g.add(sol, mur, plinthe, corniche, filet);
  for (let i = 0; i < colonnes; i++) {
    const a = (i / colonnes) * Math.PI * 2, c = colonne(THREE, P, hauteur - .14);
    c.position.set(Math.sin(a) * (rayon - .45), 0, Math.cos(a) * (rayon - .45));
    c.rotation.y = a;
    g.add(c);
  }
  return g;
}

function textureSol(THREE, P) {
  const n = 1024, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d'), m = n / 2;
  c.fillStyle = P.ivoire; c.fillRect(0, 0, n, n);
  const anneau = (r, w, col) => { c.beginPath(); c.arc(m, m, r, 0, Math.PI * 2); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  // Dallage rayonnant
  c.strokeStyle = P.veine; c.lineWidth = 2;
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; c.beginPath(); c.moveTo(m + Math.cos(a) * 180, m + Math.sin(a) * 180); c.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); c.stroke(); }
  [260, 360, 440].forEach(r => anneau(r, 2, P.veine));
  anneau(500, 14, P.marine); anneau(482, 4, P.or);
  anneau(180, 10, P.marine); anneau(166, 3, P.or);
  // Étoile à 8 branches (rose de motifs)
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 60 : 160; c.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = P.salle; c.fill(); c.lineWidth = 3; c.strokeStyle = P.or; c.stroke();
  anneau(40, 6, P.or);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- Pupitre : année, titre et description de l'œuvre ----------
function lignes(c, texte, largeur) {
  const mots = texte.split(/\s+/), out = []; let l = '';
  for (const w of mots) { const essai = l ? l + ' ' + w : w; if (c.measureText(essai).width > largeur && l) { out.push(l); l = w; } else l = essai; }
  if (l) out.push(l);
  return out;
}

export async function texturePupitre(THREE, P, { oeuvre, salle }) {
  await Promise.all(['700 64px "Cormorant Garamond"', '400 32px "Source Sans 3"', '600 26px "Source Sans 3"'].map(f => document.fonts.load(f).catch(() => {})));
  const W = 1024, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = P.marbre; c.fillRect(0, 0, W, H);
  // Veines du marbre
  c.globalAlpha = .25; c.strokeStyle = P.veine; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-50, 80 + i * 110); c.bezierCurveTo(300, 20 + i * 120, 700, 160 + i * 90, 1100, 60 + i * 115); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = P.salle; c.fillRect(0, 0, W, 16);
  c.strokeStyle = P.or; c.lineWidth = 4; c.strokeRect(22, 34, W - 44, H - 56);
  c.lineWidth = 1.5; c.strokeRect(32, 44, W - 64, H - 76);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.orTexte; c.font = '700 44px "Cormorant Garamond", Georgia, serif';
  c.fillText(String(oeuvre.annee).split('').join(' '), W / 2, 112);
  // Titre : 2 lignes max, la taille s'adapte
  let taille = 68, tl;
  do { c.font = `700 ${taille}px "Cormorant Garamond", Georgia, serif`; tl = lignes(c, oeuvre.titre, W - 140); taille -= 4; } while (tl.length > 2 && taille > 40);
  c.fillStyle = P.marine;
  let y = 180;
  tl.slice(0, 2).forEach(l => { c.fillText(l, W / 2, y); y += taille + 6; });
  c.strokeStyle = P.or; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 90, y - 20); c.lineTo(W / 2 + 90, y - 20); c.stroke();
  // Description
  // Description : la plus grande taille qui tient dans la place restante (lisibilité sur mobile)
  c.fillStyle = P.marine2; c.textAlign = 'left';
  const haut = H - 100 - (y + 10);
  let ft = 40, dl, lh;
  do { c.font = `400 ${ft}px "Source Sans 3", system-ui, sans-serif`; lh = ft * 1.28; dl = lignes(c, oeuvre.resume, W - 160); ft -= 2; } while (dl.length * lh > haut && ft > 26);
  const max = Math.floor(haut / lh);
  dl.slice(0, max).forEach((l, i) => c.fillText(i === max - 1 && dl.length > max ? l.replace(/\s*\S*$/, ' …') : l, 80, y + 10 + ft + i * lh));
  c.textAlign = 'center'; c.font = '600 24px "Source Sans 3", system-ui, sans-serif'; c.fillStyle = P.orTexte;
  c.fillText(`${salle.nom.toUpperCase()}  ·  ${oeuvre.reel ? 'RÉEL' : 'SOUVENIR DU FUTUR'}`, W / 2, H - 46);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Pupitre de marbre : colonne, tablette inclinée portant le cartel. Le cartel mesure 2.2 × 1.375.
export const CARTEL = { l: 2.2, h: 1.375, y: 1.5, inclinaison: -.32 };
export function pupitre(THREE, P, texture) {
  const g = new THREE.Group();
  const m = mat(THREE, P.marbre), mo = mat(THREE, P.veine);
  const socle = new THREE.Mesh(new THREE.BoxGeometry(1.1, .14, .8), mo); socle.position.y = .07;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, .6, 8), m); pied.position.y = .44;
  const chapeau = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .4), mo); chapeau.position.y = .78;
  const tablette = new THREE.Group(); tablette.position.set(0, CARTEL.y, 0); tablette.rotation.x = CARTEL.inclinaison;
  const cadre = new THREE.Mesh(new THREE.BoxGeometry(CARTEL.l + .14, CARTEL.h + .14, .08), metal(THREE, P.or, { metalness: .4, roughness: .5 }));
  cadre.position.z = -.045;
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(CARTEL.l, CARTEL.h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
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
export function coupole(THREE, P, { rayon = 8, hauteur = 4, aplat = .42, oculus = 1, couleur, nervures = 16 } = {}) {
  const g = new THREE.Group();
  const voute = new THREE.Group(); voute.position.y = hauteur; voute.scale.y = aplat;
  voute.add(new THREE.Mesh(new THREE.SphereGeometry(rayon, 36, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(THREE, couleur || P.marbre, { side: THREE.BackSide })));
  const filet = mat(THREE, P.veine), or = metal(THREE, P.or, { metalness: .5, roughness: .45 });
  for (let i = 0; i < nervures / 2; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(rayon - .05, .05, 4, 36, Math.PI), filet);
    arc.rotation.y = i * Math.PI / (nervures / 2);
    voute.add(arc);
  }
  for (const k of [1, 2, 3]) {
    const lat = k / 4 * Math.PI / 2, r = rayon * Math.cos(lat) - .05;
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(r, .06, 4, 40), k === 3 ? or : filet);
    anneau.rotation.x = Math.PI / 2; anneau.position.y = rayon * Math.sin(lat);
    voute.add(anneau);
  }
  g.add(voute);
  if (oculus) {
    const y = hauteur + rayon * aplat - .03;
    const disque = new THREE.Mesh(new THREE.CircleGeometry(oculus, 24), new THREE.MeshBasicMaterial({ color: '#fff7e2' }));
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
