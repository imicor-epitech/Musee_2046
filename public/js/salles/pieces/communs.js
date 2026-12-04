// Pièces maîtresses de la Salle des Communs : une par œuvre, posées derrière le pupitre.
import { T } from '../theme3d.js';
import { mat, metal, placer, socle, textureCanvas } from '../commun.js';

export const AMBIANCES = {
  // La Nuit de l'Info : pénombre, on code jusqu'au lever du soleil
  'nuit-info': () => ({ fond: T['nuit-2'], brouillard: [T['nuit-2'], 4, 17], intensite: .22 })
};

// Lettre de n'importe quelle écriture, sur un petit carré de papier
function glyphe(THREE, lettre) {
  const t = textureCanvas(THREE, 128, 128, (c, w, h) => {
    c.fillStyle = T['clair-20']; c.fillRect(0, 0, w, h); c.strokeStyle = T['bois-13']; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = T['bois-1']; c.font = '700 78px "Cormorant Garamond", "Noto Serif", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lettre, w / 2, h / 2 + 4);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }));
}

export const PIECES = {
  // L'encyclopédie que tout le monde écrit : un grand livre aux pages qui tournent, des lettres de toutes les écritures
  'wikipedia-fr'(THREE, P) {
    const g = socle(THREE, P, 2.6, T['bois-10'], .45);
    const livre = new THREE.Group(); livre.position.y = 2.7; livre.rotation.x = .7; g.add(livre);
    const couv = mat(THREE, T['bois-3']), papier = mat(THREE, T['clair-34']);
    for (const s of [-1, 1]) {
      const m = new THREE.Group(); m.rotation.z = s * -.15;
      m.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.85, .03, 1.1), couv), s * .43, -.02, 0));
      m.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.8, .1, 1.02), papier), s * .41, .05, 0));
      livre.add(m);
    }
    const charniere = new THREE.Group(); charniere.position.y = .1; livre.add(charniere);
    const page = placer(new THREE.Mesh(new THREE.PlaneGeometry(.78, 1), new THREE.MeshStandardMaterial({ color: T['clair-34'], side: THREE.DoubleSide })), .39, 0, 0);
    page.rotation.x = -Math.PI / 2; charniere.add(page);
    const lettres = ['A', 'é', 'Ж', 'Ω', 'ب', '文', 'अ', 'ß', 'ñ', 'Ç', 'ж', 'λ'].map((l, i) => { const m = glyphe(THREE, l); m.userData.ph = i; g.add(m); return m; });
    return {
      objet: g,
      animer(t) {
        const f = (t * .35) % 1; charniere.rotation.z = f < .7 ? (f / .7) * Math.PI : Math.PI;
        page.visible = f < .7;
        lettres.forEach(m => { const k = m.userData.ph, a = t * .25 + k * .52; m.position.set(Math.cos(a) * 1.25, 3.4 + Math.sin(a * 2 + k) * .35, Math.sin(a) * .6); m.rotation.y = -a + Math.PI / 2; });
      }
    };
  },

  // Traduction en langue des signes en temps réel : des lunettes projettent un interprète qui signe
  'lsf-live'(THREE, P) {
    const g = socle(THREE, P, 2.1, T['bois-10']);
    const lunettes = new THREE.Group(); lunettes.position.y = 2.45; g.add(lunettes);
    const monture = mat(THREE, T['bois-1']), verre = new THREE.MeshStandardMaterial({ color: T['eau-14'], transparent: true, opacity: .45, roughness: .1 });
    for (const s of [-1, 1]) {
      lunettes.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.3, .04, 6, 20), monture), s * .38, 0, 0));
      lunettes.add(placer(new THREE.Mesh(new THREE.CircleGeometry(.28, 20), verre), s * .38, 0, 0));
      lunettes.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .7), monture), s * .68, .05, -.35));
    }
    lunettes.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.09, .03, 4, 8, Math.PI), monture), 0, .05, 0));
    // Interprète holographique
    const holo = new THREE.MeshBasicMaterial({ color: T['eau-5'], transparent: true, opacity: .85, toneMapped: false });
    const figure = new THREE.Group(); figure.position.y = 2.85; g.add(figure);
    figure.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), holo), 0, .95, 0));
    figure.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, .6, 6), holo), 0, .5, 0));
    const bras = [-1, 1].map(s => {
      const epaule = new THREE.Group(); epaule.position.set(s * .22, .74, 0); figure.add(epaule);
      epaule.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .32, 5), holo), 0, -.16, 0));
      const coude = new THREE.Group(); coude.position.y = -.32; epaule.add(coude);
      coude.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .28, 5), holo), 0, -.14, 0));
      coude.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.09, .11, .04), holo), 0, -.32, 0));
      return { epaule, coude, s };
    });
    const faisceau = placer(new THREE.Mesh(new THREE.ConeGeometry(.6, .5, 16, 1, true), new THREE.MeshBasicMaterial({ color: T['eau-12'], transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false })), 0, 2.72, 0);
    g.add(faisceau);
    const anneaux = [0, 1, 2].map(i => { const a = new THREE.Mesh(new THREE.TorusGeometry(.4, .01, 3, 24), holo); a.rotation.x = Math.PI / 2; g.add(a); return a; });
    return {
      objet: g,
      animer(t) {
        bras.forEach(({ epaule, coude, s }, i) => {
          epaule.rotation.z = s * (.6 + Math.sin(t * 2.2 + i * 1.3) * .5); epaule.rotation.x = -.8 + Math.sin(t * 1.7 + i) * .5;
          coude.rotation.x = -1 - Math.sin(t * 3 + i * 2) * .6;
        });
        figure.rotation.y = Math.sin(t * .5) * .3;
        anneaux.forEach((a, i) => { const f = (t * .3 + i / 3) % 1; a.position.y = 2.85 + f * 1.2; a.material.opacity = .7 * (1 - f); });
      }
    };
  },

  // La Nuit de l'Info : des gradins d'ordinateurs allumés, l'horloge qui tourne, le soleil qui se lève
  'nuit-info'(THREE, P) {
    const g = new THREE.Group();
    const bois = mat(THREE, T['bois-6']), coque = metal(THREE, T['gris-5'], { metalness: .5 });
    const couleursEcran = [T['vegetal-11'], T['eau-12'], T['sable-14'], T['violet-2']];
    const ecrans = [];
    [[1.2, 0, 2.2], [1.75, -.45, 1.7], [2.3, -.9, 1.2]].forEach(([y, z, w], rang) => {
      g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(w + .4, y, .5), bois), 0, y / 2, z));
      const n = Math.round(w / .45);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * .45, pc = new THREE.Group(); pc.position.set(x, y, z);
        pc.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.32, .015, .22), coque), 0, .01, 0));
        const ecran = placer(new THREE.Mesh(new THREE.PlaneGeometry(.3, .2), new THREE.MeshBasicMaterial({ color: couleursEcran[(i + rang) % 4], toneMapped: false })), 0, .13, -.1);
        ecran.rotation.x = -.2; pc.add(ecran, placer(new THREE.Mesh(new THREE.BoxGeometry(.32, .21, .01), coque), 0, .13, -.11));
        if ((i + rang) % 3 === 0) pc.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.035, .03, .08, 8), mat(THREE, T['sable-29'])), .22, .05, .05));
        g.add(pc); ecrans.push(ecran);
      }
    });
    const lueur = new THREE.PointLight(T['bleu-19'], 6, 0, 2); lueur.userData.piece = true; lueur.position.set(0, 2.8, .6); g.add(lueur);
    // Horloge
    const horloge = new THREE.Group(); horloge.position.set(0, 3.55, -1.1); g.add(horloge);
    horloge.add(new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .06, 24).rotateX(Math.PI / 2), mat(THREE, T['clair-20'])));
    const cadre = new THREE.Mesh(new THREE.TorusGeometry(.45, .04, 4, 24), metal(THREE, P.or)); horloge.add(cadre);
    for (let i = 0; i < 12; i++) horloge.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.02, .07, .01), mat(THREE, T['bois-1'])), Math.sin(i * Math.PI / 6) * .37, Math.cos(i * Math.PI / 6) * .37, .035));
    const aiguilleH = new THREE.Group(), aiguilleM = new THREE.Group(); aiguilleH.position.z = aiguilleM.position.z = .045;
    aiguilleH.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.035, .22, .01), mat(THREE, T['bois-1'])), 0, .11, 0));
    aiguilleM.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.025, .33, .01), mat(THREE, T['bois-1'])), 0, .16, 0));
    horloge.add(aiguilleH, aiguilleM);
    // Lune qui se couche, soleil qui se lève
    const lune = placer(new THREE.Mesh(new THREE.SphereGeometry(.25, 12, 8, 0, Math.PI), new THREE.MeshBasicMaterial({ color: T['clair-15'], toneMapped: false })), -1.6, 0, -1.3);
    const soleil = placer(new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ color: T['sable-11'], toneMapped: false })), 1.5, 0, -1.4);
    const aube = new THREE.PointLight(T['sable-11'], 0, 0, 2); aube.userData.piece = true; aube.position.set(1.5, 3, 0);
    g.add(lune, soleil, aube);
    return {
      objet: g,
      animer(t) {
        const f = (t * .06) % 1;   // une nuit entière en ~16 s
        aiguilleM.rotation.z = -f * Math.PI * 2 * 8; aiguilleH.rotation.z = -f * Math.PI * 2 * 8 / 12 - Math.PI * 1.7;
        lune.position.y = 4.3 - f * 2; lune.visible = f < .7;
        soleil.position.y = 1.6 + Math.max(0, f - .45) / .55 * 2.6; soleil.material.color.setHSL(.08, 1, .5 + Math.max(0, f - .5) * .35);
        aube.intensity = Math.max(0, f - .55) * 30;
        ecrans.forEach((e, i) => { e.material.opacity = 1; e.scale.y = .9 + Math.sin(t * 4 + i) * .1; });
      }
    };
  }
};
