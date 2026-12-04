// Pièces maîtresses de la Salle de la Planète : une par œuvre, posées derrière le pupitre.
import { T } from '../theme3d.js';
import { mat, metal, placer, socle, orienter, fibonacci } from '../commun.js';

// Ambiances propres à certaines œuvres (fusionnées avec celle de la salle)
export const AMBIANCES = {
  recifs: () => ({ fond: T['eau-2'], brouillard: [T['eau-3'], 2.5, 15], intensite: .55 }),
  ignition: () => ({ intensite: .7 })
};

export const PIECES = {
  // Première ignition de fusion : des faisceaux laser convergent vers une cible qui s'embrase
  ignition(THREE, P) {
    const g = socle(THREE, P, 1.9, T['bleu-13']);
    const chambre = new THREE.Group(); chambre.position.y = 3.15; g.add(chambre);
    const or = metal(THREE, P.or, { metalness: .6 });
    [[0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2]].forEach(([rx, ry]) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(1, .04, 4, 32), or); t.rotation.set(rx, ry, 0); chambre.add(t);
    });
    const faisceau = new THREE.CylinderGeometry(.018, .018, 1, 5).rotateX(Math.PI / 2).translate(0, 0, .5);
    const mFx = new THREE.MeshBasicMaterial({ color: T['eau-13'], transparent: true, opacity: .75, toneMapped: false });
    fibonacci(16).forEach(d => {
      const f = orienter(new THREE.Mesh(faisceau, mFx), { x: -d.x, y: -d.y, z: -d.z });
      f.position.set(d.x, d.y, d.z); chambre.add(f);
      chambre.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .12, 6), mat(THREE, T['bleu-13'])), d.x * 1.05, d.y * 1.05, d.z * 1.05));
    });
    const coeur = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 1), new THREE.MeshBasicMaterial({ color: T['clair-19'], toneMapped: false }));
    const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), new THREE.MeshBasicMaterial({ color: T['sable-12'], transparent: true, opacity: .35, toneMapped: false }));
    const lueur = new THREE.PointLight(T['sable-19'], 6, 0, 2); lueur.userData.piece = true;
    chambre.add(coeur, halo, lueur);
    return {
      objet: g,
      animer(t) {
        const p = Math.pow(Math.max(0, Math.sin(t * 2.2)), 6);
        halo.scale.setScalar(1 + p * 1.6); halo.material.opacity = .25 + p * .5; lueur.intensity = 4 + p * 14;
        chambre.rotation.y = t * .15;
      }
    };
  },

  // Enzymes mangeuses de plastique : une bouteille est grignotée, ses briques remontent et la reforment
  enzymes(THREE, P) {
    const g = socle(THREE, P, 1.95);
    const profil = [[0, 0], [.32, 0], [.34, .08], [.34, .78], [.2, 1], [.12, 1.12], [.12, 1.25], [0, 1.25]].map(([x, y]) => new THREE.Vector2(x, y));
    const bouteille = placer(new THREE.Mesh(new THREE.LatheGeometry(profil, 12), new THREE.MeshStandardMaterial({ color: T['eau-10'], transparent: true, opacity: .5, roughness: .15, flatShading: true })), 0, 2, 0);
    g.add(bouteille);
    const enzymes = [];
    for (let i = 0; i < 4; i++) {
      const e = new THREE.Group();
      e.add(new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6, .6, Math.PI * 2 - 1.2), mat(THREE, T['vegetal-7'], { side: THREE.DoubleSide })));
      e.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.03, 5, 4), mat(THREE, P.marine)), .06, .1, .08));
      g.add(e); enzymes.push(e);
    }
    const briques = [], mB = mat(THREE, P.orClair), geoB = new THREE.IcosahedronGeometry(.045, 0);
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(geoB, mB); g.add(b); briques.push(b); }
    return {
      objet: g,
      animer(t) {
        const cycle = (t * .1) % 1, k = cycle < .5 ? 1 - cycle * 1.3 : .35 + (cycle - .5) * 1.3;
        bouteille.scale.set(1, Math.min(1, k), 1);
        enzymes.forEach((e, i) => {
          const a = t * 1.2 + i * Math.PI / 2, y = 2.2 + ((i * .27 + t * .1) % 1) * Math.min(1, k) * 1.05;
          e.position.set(Math.cos(a) * .5, y, Math.sin(a) * .5); e.rotation.y = -a + Math.PI; e.rotation.z = Math.sin(t * 8 + i) * .3;
        });
        briques.forEach((b, i) => {
          const f = (i / briques.length + t * .15) % 1, a = f * Math.PI * 6 + i;
          b.position.set(Math.cos(a) * (.7 - f * .3), 2.1 + f * 1.8, Math.sin(a) * (.7 - f * .3));
        });
      }
    };
  },

  // Dessalement solaire : un alambic chauffé au soleil, des gouttes d'eau douce remplissent une jarre
  dessal(THREE, P) {
    const g = socle(THREE, P, 2.1, T['sable-17'], .7);
    const base = new THREE.Group(); base.position.y = 2.15; g.add(base);
    base.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1.2, .12, .7), mat(THREE, T['eau-4'], { roughness: .2, metalness: .2 })), 0, .06, 0));
    const toit = placer(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.2, 3, 1), new THREE.MeshStandardMaterial({ color: T['clair-16'], transparent: true, opacity: .35, roughness: .1, side: THREE.DoubleSide, flatShading: true })), 0, .32, 0);
    toit.rotation.set(0, 0, Math.PI / 2); toit.rotation.order = 'ZYX'; base.add(toit);
    const panneaux = new THREE.Group(); panneaux.position.set(-.1, 0, -.55); base.add(panneaux);
    for (const x of [-.4, .35]) {
      const pn = placer(new THREE.Mesh(new THREE.BoxGeometry(.7, .03, .55), metal(THREE, T['bleu-15'], { metalness: .4, roughness: .3 })), x, .65, 0);
      pn.rotation.x = .7; panneaux.add(pn, placer(new THREE.Mesh(new THREE.BoxGeometry(.04, .6, .04), metal(THREE, T['gris-7'])), x, .3, .05));
    }
    const jarre = placer(new THREE.Mesh(new THREE.CylinderGeometry(.14, .12, .32, 10, 1, true), new THREE.MeshStandardMaterial({ color: T['clair-26'], transparent: true, opacity: .45, side: THREE.DoubleSide })), .75, .16, .25);
    const eau = placer(new THREE.Mesh(new THREE.CylinderGeometry(.13, .115, 1, 10), mat(THREE, T['eau-7'])), .75, 0, .25);
    base.add(jarre, eau);
    const gouttes = [], mG = new THREE.MeshStandardMaterial({ color: T['eau-11'], roughness: .1 });
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), mG); base.add(d); gouttes.push(d); }
    const soleil = new THREE.Group(); soleil.position.set(1.2, 4.1, -.3); g.add(soleil);
    soleil.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), new THREE.MeshBasicMaterial({ color: T['sable-20'], toneMapped: false })));
    for (let i = 0; i < 10; i++) {
      const r = placer(new THREE.Mesh(new THREE.ConeGeometry(.05, .22, 4), new THREE.MeshBasicMaterial({ color: T['sable-25'], toneMapped: false })), Math.cos(i / 10 * Math.PI * 2) * .5, Math.sin(i / 10 * Math.PI * 2) * .5, 0);
      r.rotation.z = i / 10 * Math.PI * 2 - Math.PI / 2; soleil.add(r);
    }
    return {
      objet: g,
      animer(t) {
        soleil.rotation.z = t * .2;
        gouttes.forEach((d, i) => { const f = (t * .6 + i / 5) % 1; d.position.set(.62 + f * .13, .55 - f * .4, .25); });
        const niveau = .05 + ((t * .05) % 1) * .25; eau.scale.y = niveau; eau.position.y = niveau / 2 + .01;
      }
    };
  },

  // Renaissance des récifs : un récif de coraux colorés, des poissons, des bulles (ambiance sous-marine)
  recifs(THREE, P) {
    const g = new THREE.Group(); g.scale.setScalar(1.2);
    const roche = placer(new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), mat(THREE, T['sable-6'])), 0, 1.5, 0);
    roche.scale.set(1.3, 1.25, 1); g.add(roche);
    g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, .5, 9), mat(THREE, T['sable-18'])), 0, .25, 0));
    const couleurs = [T['corail-7'], T['sable-15'], T['violet-1'], T['sable-13'], T['corail-10'], T['vegetal-13']];
    const coraux = new THREE.Group(); coraux.position.y = 2.6; g.add(coraux);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = .2 + (i % 4) * .2, c = mat(THREE, couleurs[i % couleurs.length]);
      const pied = new THREE.Group(); pied.position.set(Math.cos(a) * r, -Math.abs(r) * .4, Math.sin(a) * r * .7);
      if (i % 3 === 0) pied.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 1), c), 0, .12, 0));
      else if (i % 3 === 1) {
        const ev = new THREE.Mesh(new THREE.CircleGeometry(.32, 7, 0, Math.PI), mat(THREE, couleurs[i % couleurs.length], { side: THREE.DoubleSide }));
        ev.rotation.y = a; pied.add(ev);
      } else for (let b = 0; b < 4; b++) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .5, 5), c);
        br.position.set(Math.cos(b * 1.6) * .08, .25, Math.sin(b * 1.6) * .08); br.rotation.set(Math.cos(b * 1.6) * .4, 0, Math.sin(b * 1.6) * .4);
        pied.add(br, placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 0), c), br.position.x * 2.4, .5, br.position.z * 2.4));
      }
      coraux.add(pied);
    }
    const poissons = [];
    [T['sable-5'], T['sable-16'], T['eau-6'], T['sable-5'], T['gris-10'], T['sable-16']].forEach((c, i) => {
      const p = new THREE.Group();
      p.add(new THREE.Mesh(new THREE.ConeGeometry(.08, .28, 5).rotateZ(-Math.PI / 2), mat(THREE, c)));
      p.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.07, .12, 3).rotateZ(Math.PI / 2), mat(THREE, c)), -.18, 0, 0));
      p.userData = { r: 1.3 + (i % 3) * .3, y: 2.7 + (i % 4) * .3, v: .5 + (i % 3) * .2, ph: i };
      g.add(p); poissons.push(p);
    });
    const bulles = [], mBu = new THREE.MeshStandardMaterial({ color: T['clair-28'], transparent: true, opacity: .55 });
    for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.03 + (i % 3) * .015, 6, 4), mBu); g.add(b); bulles.push(b); }
    const eclat = new THREE.PointLight(T['eau-16'], 9, 0, 2); eclat.userData.piece = true; eclat.position.set(0, 4.2, 1); g.add(eclat);
    // Lumière bleutée diffuse « sous l'eau » et rais de lumière depuis la surface
    const eau = new THREE.HemisphereLight(T['eau-8'], T['eau-2'], 1.1); eau.userData.piece = true; g.add(eau);
    const mRai = new THREE.MeshBasicMaterial({ color: T['eau-17'], transparent: true, opacity: .08, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) { const r = placer(new THREE.Mesh(new THREE.CylinderGeometry(.15, .5, 6, 6, 1, true), mRai), -1.5 + i, 4, -.5 + (i % 2)); r.rotation.z = .15 - i * .1; g.add(r); }
    return {
      objet: g,
      animer(t) {
        poissons.forEach(p => {
          const { r, y, v, ph } = p.userData, a = t * v + ph;
          p.position.set(Math.cos(a) * r, y + Math.sin(t * 1.5 + ph) * .08, Math.sin(a) * r * .7);
          p.rotation.y = -a - Math.PI / 2;
        });
        bulles.forEach((b, i) => { const f = (t * .18 + i / 14) % 1; b.position.set(Math.sin(i * 3.3) * .8 + Math.sin(t + i) * .05, 2.4 + f * 2.2, Math.cos(i * 2.1) * .5); });
        coraux.children.forEach((c, i) => { c.rotation.z = Math.sin(t * .8 + i) * .05; });
      }
    };
  }
};
