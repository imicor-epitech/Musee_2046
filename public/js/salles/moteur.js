// Moteur 3D des salles (chargé dynamiquement au premier clic sur une porte, avec Three.js).
// Une architecture par aile ; chaque œuvre y ajoute sa pièce maîtresse (./pieces/) et son cartel sur le pupitre.
// Regard limité : glisser (souris / doigt) ou flèches du clavier. 60 fps visés : low-poly, pas d'ombres,
// pixel ratio plafonné, rendu en pause quand l'onglet est masqué.
import * as THREE from '/vendor/three-musee.js';
import { palette, texturePupitre, pupitre, CARTEL, liberer } from './commun.js';

// Un modèle par aile (les identifiants sont ceux de data/collection.json)
const SALLES = {
  vivant: () => import('./vivant.js'),
  planete: () => import('./planete.js'),
  cosmos: () => import('./cosmos.js'),
  reseau: () => import('./reseau.js'),
  commun: () => import('./communs.js')
};
const LIMITES = { yaw: .7, pitchBas: -.14, pitchHaut: .8 };
const POS_PUPITRE = 1.5;

export const aUneScene = id => id in SALLES;

export async function monter(conteneur, { oeuvre, salle, reduit }) {
  if (!SALLES[salle.id]) return null;
  const mod = await SALLES[salle.id]();
  const P = palette(salle.id);

  const renderer = new THREE.WebGLRenderer({ antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const canvas = renderer.domElement;

  const scene = new THREE.Scene();
  // Ambiance propre à chaque salle : couleur de fond, brouillard, style du cartel et du pupitre
  const base = typeof mod.config === 'function' ? mod.config(P) : mod.config;
  // L'œuvre peut ajuster l'ambiance de la salle (ex. récifs : sous l'eau ; Nuit de l'Info : pénombre)
  const amb = mod.ambiances?.[oeuvre.id]?.(P) || {};
  const cfg = { ...base, ...amb, cartel: { ...base.cartel, ...amb.cartel }, pupitre: { ...base.pupitre, ...amb.pupitre } };
  scene.background = new THREE.Color(cfg.ciel || cfg.fond || P.pierre);
  if (cfg.brouillard) scene.fog = new THREE.Fog(...cfg.brouillard);
  const salle3d = mod.construire(THREE, P, cfg, oeuvre);
  if (cfg.intensite) salle3d.scene.traverse(o => { if (o.isLight && !o.userData.piece) o.intensity *= cfg.intensite; });
  scene.add(salle3d.scene);
  const lutrin = pupitre(THREE, P, await texturePupitre(THREE, P, { oeuvre, salle, style: cfg.cartel }), cfg.pupitre);
  lutrin.position.z = POS_PUPITRE;
  scene.add(lutrin);

  // --- Caméra « à hauteur d'œil », recule selon le format d'écran pour que le cartel reste lisible ---
  const camera = new THREE.PerspectiveCamera(52, 1, .1, 100);
  const cible = new THREE.Vector3(0, CARTEL.y + .1, POS_PUPITRE);
  const oeil = new THREE.Vector3(0, 2.25, 0);   // on regarde par-dessus le pupitre : la pièce maîtresse reste visible
  let pitch0 = 0;
  function cadrer(w, h) {
    camera.aspect = w / h;
    const demiL = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const dist = THREE.MathUtils.clamp((CARTEL.l + .5) / (2 * demiL), 3.6, cfg.rayon - 2);
    oeil.z = POS_PUPITRE + dist;
    pitch0 = Math.atan2(cible.y - oeil.y, dist);
    camera.updateProjectionMatrix();
  }

  // --- Regard : lacet / tangage limités, amortis ---
  const vise = { yaw: 0, pitch: 0 }, regard = { yaw: 0, pitch: 0 };
  const borner = () => {
    vise.yaw = THREE.MathUtils.clamp(vise.yaw, -LIMITES.yaw, LIMITES.yaw);
    vise.pitch = THREE.MathUtils.clamp(vise.pitch, LIMITES.pitchBas, LIMITES.pitchHaut);
  };
  let drag = null;
  const onDown = e => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    vise.yaw -= (e.clientX - drag.x) * .004; vise.pitch += (e.clientY - drag.y) * .004;
    drag.x = e.clientX; drag.y = e.clientY; borner();
  };
  const onUp = () => { drag = null; };
  const onKey = e => {
    const pas = .12, k = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, pas], ArrowDown: [0, -pas] }[e.key];
    if (k) { vise.yaw += k[0]; vise.pitch += k[1]; borner(); e.preventDefault(); }
    else if (e.key === 'Home' || e.key === '0') { vise.yaw = vise.pitch = 0; e.preventDefault(); }
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  conteneur.addEventListener('keydown', onKey);

  const ro = new ResizeObserver(([e]) => {
    const { width: w, height: h } = e.contentRect;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cadrer(w, h);
  });
  ro.observe(conteneur);

  // --- Boucle : la caméra finit d'avancer à travers la porte, puis ambiance ---
  // Compilation des shaders en tâche de fond (évite de figer la page au premier rendu)
  await renderer.compileAsync(scene, camera);

  let entree = reduit ? 1 : 0, avant = null;
  const dir = new THREE.Vector3(), pos = new THREE.Vector3();
  renderer.setAnimationLoop(ms => {
    const dt = avant === null ? 0 : Math.min((ms - avant) / 1000, .05), t = ms / 1000;
    avant = ms;
    if (entree < 1) entree = Math.min(1, entree + dt / 1.1);
    const e = 1 - Math.pow(1 - entree, 3);
    const f = reduit ? 1 : 1 - Math.exp(-dt * 9);
    regard.yaw += (vise.yaw - regard.yaw) * f;
    regard.pitch += (vise.pitch - regard.pitch) * f;
    pos.copy(oeil); pos.z += (1 - e) * 3.2; pos.y += (1 - e) * .15;
    camera.position.copy(pos);
    const p = pitch0 + regard.pitch;
    dir.set(Math.sin(regard.yaw) * Math.cos(p), Math.sin(p), -Math.cos(regard.yaw) * Math.cos(p));
    camera.lookAt(pos.add(dir));
    if (!reduit) salle3d.animer(t);
    renderer.render(scene, camera);
  });

  conteneur.append(canvas);

  return {
    recentrer() { vise.yaw = vise.pitch = 0; },
    detruire() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      conteneur.removeEventListener('keydown', onKey);
      liberer(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
