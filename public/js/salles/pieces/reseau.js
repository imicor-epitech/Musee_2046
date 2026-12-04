// Pièces maîtresses de la Salle du Réseau : une par œuvre, posées derrière le pupitre.
import { T, alpha } from '../theme3d.js';
import { mat, metal, placer, socle, textureCanvas } from '../commun.js';

const arrondi = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

export const PIECES = {
  // Smartphone à écran tactile : un téléphone géant, ses applications s'en échappent
  smartphone(THREE, P) {
    const g = socle(THREE, P, 1.85, T['bleu-5']);
    const tel = new THREE.Group(); tel.position.y = 3.05; g.add(tel);
    tel.add(new THREE.Mesh(new THREE.BoxGeometry(.95, 1.85, .09), metal(THREE, T['nuit-7'], { metalness: .5, roughness: .3 })));
    const couleurs = [P.salles.vivant, P.salles.planete, P.salles.cosmos, P.salles.reseau, P.salles.commun, P.orClair, T['eau-6'], T['sable-5']];
    const ecran = textureCanvas(THREE, 256, 512, (c, w, h) => {
      const fond = c.createLinearGradient(0, 0, 0, h); fond.addColorStop(0, T['bleu-9']); fond.addColorStop(1, P.marine);
      c.fillStyle = fond; c.fillRect(0, 0, w, h);
      c.fillStyle = T['clair-23']; c.font = '600 22px system-ui, sans-serif'; c.fillText('20:07', 20, 32);
      for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { c.fillStyle = couleurs[(r * 4 + k) % couleurs.length]; arrondi(c, 20 + k * 58, 70 + r * 72, 44, 44, 11); c.fill(); }
      c.fillStyle = alpha(T['gris-10'], .18); arrondi(c, 14, 432, w - 28, 60, 18); c.fill();
      for (let k = 0; k < 4; k++) { c.fillStyle = couleurs[k + 4]; arrondi(c, 26 + k * 56, 440, 42, 42, 11); c.fill(); }
    });
    tel.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(.85, 1.72), new THREE.MeshBasicMaterial({ map: ecran, toneMapped: false })), 0, 0, .047));
    const icones = couleurs.map((c, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .04), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
      m.userData.ph = i; g.add(m); return m;
    });
    return {
      objet: g,
      animer(t) {
        tel.rotation.y = Math.sin(t * .5) * .45;
        icones.forEach(m => { const a = t * .5 + m.userData.ph * .785; m.position.set(Math.cos(a) * 1.15, 3.05 + Math.sin(a * 2) * .5, Math.sin(a) * .7); m.rotation.y = -a; });
      }
    };
  },

  // La forge du code partagé : sur l'enclume, un bloc de code martelé ; autour, les contributeurs du monde entier
  opensource(THREE, P) {
    const g = socle(THREE, P, 2.1, T['bleu-5'], .6);
    const fer = metal(THREE, T['gris-1'], { metalness: .6, roughness: .4 });
    const enclume = new THREE.Group(); enclume.position.y = 2.14; g.add(enclume);
    enclume.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.8, .2, .5), fer), 0, .1, 0));
    enclume.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.42, .35, .32), fer), 0, .37, 0));
    enclume.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1.1, .22, .44), fer), .05, .65, 0));
    enclume.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 6).rotateZ(Math.PI / 2), fer), .87, .65, 0));
    const code = textureCanvas(THREE, 256, 160, (c, w, h) => {
      c.fillStyle = T['nuit-5']; c.fillRect(0, 0, w, h);
      c.fillStyle = T['sable-19']; c.font = '700 96px ui-monospace, Menlo, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('{ }', w / 2, h / 2 + 4);
    });
    const bloc = placer(new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .32), new THREE.MeshBasicMaterial({ map: code, color: T['sable-11'], toneMapped: false })), -.05, .91, 0);
    enclume.add(bloc);
    const chaleur = new THREE.PointLight(T['sable-7'], 5, 0, 2); chaleur.userData.piece = true; chaleur.position.set(0, 1.2, .4); enclume.add(chaleur);
    const marteau = new THREE.Group(); marteau.position.set(.5, 1.05, .1); enclume.add(marteau);
    marteau.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .7, 5), mat(THREE, T['bois-10'])), 0, .35, 0));
    marteau.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.28, .13, .13), fer), -.08, .72, 0));
    const etincelles = Array.from({ length: 12 }, () => { const e = new THREE.Mesh(new THREE.IcosahedronGeometry(.025, 0), new THREE.MeshBasicMaterial({ color: T['sable-20'], toneMapped: false })); enclume.add(e); return e; });
    // Contributeurs : un anneau d'avatars reliés au bloc
    const anneau = new THREE.Group(); anneau.position.y = 3.75; g.add(anneau);
    const couleurs = [P.salles.vivant, P.salles.planete, P.salles.cosmos, P.salles.reseau, P.salles.commun, P.orClair], segs = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, x = Math.cos(a) * 1.45, z = Math.sin(a) * .9, y = Math.sin(a * 3) * .15;
      anneau.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 0), new THREE.MeshBasicMaterial({ color: couleurs[i % 6], toneMapped: false })), x, y, z));
      segs.push(x, y, z, 0, -.7, 0);
    }
    const geoL = new THREE.BufferGeometry(); geoL.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    anneau.add(new THREE.LineSegments(geoL, new THREE.LineBasicMaterial({ color: T['sable-14'], transparent: true, opacity: .35 })));
    return {
      objet: g,
      animer(t) {
        const f = (t * 1.1) % 1, frappe = f < .25 ? f / .25 : 1 - (f - .25) / .75;
        marteau.rotation.z = .9 * (1 - frappe) + .15;
        const eclat = f < .25 ? 0 : (f - .25) / .75;
        etincelles.forEach((e, i) => { const a = i * .52; e.visible = eclat < .6; e.position.set(-.05 + Math.cos(a) * eclat * .7, 1.1 + Math.sin(i * 1.7) * .1 + eclat * .5 - eclat * eclat * .7, Math.sin(a) * eclat * .5); });
        chaleur.intensity = 4 + (1 - eclat) * 6;
        anneau.rotation.y = t * .12;
      }
    };
  },

  // L'IA sobre dans une montre : un réseau de neurones sur le cadran, des feuilles pour la sobriété
  'ia-sobre'(THREE, P) {
    const g = socle(THREE, P, 1.9, T['bleu-5']);
    const montre = new THREE.Group(); montre.position.y = 3.1; g.add(montre);
    const or = metal(THREE, P.salle, { metalness: .7, roughness: .3 });
    montre.add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .16, 28).rotateX(Math.PI / 2), or));
    const lunette = new THREE.Mesh(new THREE.TorusGeometry(.6, .04, 6, 28), metal(THREE, T['sable-14'], { metalness: .8 })); lunette.position.z = .08; montre.add(lunette);
    const cadran = textureCanvas(THREE, 512, 512, (c, w) => {
      const m = w / 2; c.fillStyle = T['nuit-4']; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill();
      const couches = [3, 5, 5, 2], pts = couches.map((n, k) => Array.from({ length: n }, (_, i) => [110 + k * 98, m + (i - (n - 1) / 2) * 62]));
      c.strokeStyle = alpha(T['sable-14'], .45); c.lineWidth = 2;
      pts.slice(0, -1).forEach((col, k) => col.forEach(a => pts[k + 1].forEach(b => { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); })));
      pts.flat().forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 12, 0, 7); c.fillStyle = T['sable-14']; c.fill(); });
      c.fillStyle = T['vegetal-7']; c.beginPath(); c.ellipse(m, 420, 22, 40, .6, 0, 7); c.fill();
      c.fillStyle = T['gris-8']; c.font = '600 30px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('hors ligne', m, 96);
    });
    montre.add(placer(new THREE.Mesh(new THREE.CircleGeometry(.56, 28), new THREE.MeshBasicMaterial({ map: cadran, toneMapped: false })), 0, 0, .082));
    const cuir = mat(THREE, T['bois-3']);
    for (const s of [-1, 1]) montre.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.5, .9, .05), cuir), 0, s * 1.05, -.02));
    montre.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .12, 8).rotateZ(Math.PI / 2), or), .68, 0, 0));
    const feuilles = Array.from({ length: 7 }, (_, i) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), mat(THREE, i % 2 ? T['vegetal-7'] : T['vegetal-5']));
      f.scale.set(.45, .15, 1); f.userData.ph = i; g.add(f); return f;
    });
    return {
      objet: g,
      animer(t) {
        montre.rotation.y = Math.sin(t * .4) * .5; montre.position.y = 3.1 + Math.sin(t * .8) * .05;
        feuilles.forEach(f => { const k = f.userData.ph, a = t * .3 + k * .9; f.position.set(Math.cos(a) * 1.2, 2.5 + ((t * .08 + k / 7) % 1) * 2, Math.sin(a) * .7); f.rotation.set(t + k, t * .7, k); });
      }
    };
  }
};
