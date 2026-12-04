// Pièces maîtresses de la Salle du Cosmos : une par œuvre, posées derrière le pupitre.
import { T } from '../theme3d.js';
import { mat, metal, placer, socle, fibonacci } from '../commun.js';

export const PIECES = {
  // Ondes gravitationnelles : deux trous noirs en orbite déforment une grille d'espace-temps
  ondes(THREE, P) {
    const g = socle(THREE, P, 1.7, T['bleu-12']);
    const geo = new THREE.PlaneGeometry(4.2, 4.2, 34, 34);
    const grille = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: P.orClair, wireframe: true, transparent: true, opacity: .55, toneMapped: false }));
    grille.rotation.x = -Math.PI / 2 + .45; grille.position.y = 3.05; g.add(grille);
    const base = Float32Array.from(geo.attributes.position.array);
    const paire = new THREE.Group(); paire.position.y = 3.05; paire.rotation.x = .45; g.add(paire);
    const trous = [0, 1].map(() => {
      const t = new THREE.Group();
      t.add(new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: T['nuit-1'] })));
      const disque = new THREE.Mesh(new THREE.RingGeometry(.2, .36, 20), new THREE.MeshBasicMaterial({ color: T['sable-11'], side: THREE.DoubleSide, transparent: true, opacity: .85, toneMapped: false }));
      disque.rotation.x = -Math.PI / 2 + .3; t.add(disque);
      paire.add(t); return t;
    });
    const pos = geo.attributes.position;
    return {
      objet: g,
      animer(t) {
        const a = t * 1.6, r = .42;
        trous[0].position.set(Math.cos(a) * r, .25, Math.sin(a) * r);
        trous[1].position.set(-Math.cos(a) * r, .25, -Math.sin(a) * r);
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], d = Math.hypot(x, y);
          pos.setZ(i, Math.sin(d * 5 - t * 4 + Math.atan2(y, x) * 2) * .12 / (1 + d) - .35 / (1 + d * d * 4));
        }
        pos.needsUpdate = true;
      }
    };
  },

  // Télescope James Webb : miroir doré à 18 segments hexagonaux, pare-soleil en cinq couches
  jwst(THREE, P) {
    const g = socle(THREE, P, 1.8, T['bleu-12']);
    const webb = new THREE.Group(); webb.position.y = 2.35; g.add(webb);
    const voile = mat(THREE, T['violet-3'], { roughness: .4, metalness: .3, side: THREE.DoubleSide });
    for (let k = 0; k < 5; k++) {
      const c = placer(new THREE.Mesh(new THREE.CylinderGeometry(1.25 - k * .05, 1.25 - k * .05, .015, 4), voile), 0, k * .07, 0);
      c.scale.set(1, 1, .6); c.rotation.y = Math.PI / 4; webb.add(c);
    }
    const miroir = new THREE.Group(); miroir.position.set(0, 1.15, 0); miroir.rotation.x = -.35; webb.add(miroir);
    const or = metal(THREE, T['sable-9'], { metalness: .35, roughness: .35, emissive: T['bois-5'], emissiveIntensity: .6 }), hex = new THREE.CylinderGeometry(.17, .17, .04, 6).rotateX(Math.PI / 2);
    const R = .3;
    const centres = [];
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
      const s = -q - r; if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) > 2 || (q === 0 && r === 0)) continue;
      centres.push([R * (q + r / 2) * 1.0, R * r * .866]);
    }
    centres.slice(0, 18).forEach(([x, y]) => { const h = placer(new THREE.Mesh(hex, or), x, y, 0); h.rotation.z = Math.PI / 6; miroir.add(h); });
    const acier = metal(THREE, T['gris-7']);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, st = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.05, 4), acier);
      st.position.set(Math.cos(a) * .35, Math.sin(a) * .35, .48); st.rotation.set(Math.PI / 2 - Math.sin(a) * .3, 0, Math.cos(a) * .3); miroir.add(st);
    }
    miroir.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .03, 6).rotateX(Math.PI / 2), or), 0, 0, .95));
    webb.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.4, .25, .3), mat(THREE, P.marine2)), 0, -.15, 0));
    return { objet: g, animer(t) { webb.rotation.y = Math.sin(t * .25) * .6; } };
  },

  // Philae : un petit atterrisseur rebondit sur la comète, la sonde Rosetta tourne autour
  philae(THREE, P) {
    const g = socle(THREE, P, 1.7, T['bleu-12']);
    const comete = new THREE.Group(); comete.position.y = 3.05; g.add(comete);
    const roc = mat(THREE, T['gris-4']);
    const corps = placer(new THREE.Mesh(new THREE.DodecahedronGeometry(.55, 1), roc), -.25, -.1, 0); corps.scale.set(1.15, .9, 1); comete.add(corps);
    const tete = placer(new THREE.Mesh(new THREE.DodecahedronGeometry(.38, 1), roc), .45, .25, .05); tete.scale.set(1, .85, .9); comete.add(tete);
    const lander = new THREE.Group();
    lander.add(new THREE.Mesh(new THREE.BoxGeometry(.14, .1, .14), mat(THREE, T['bleu-20'])));
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .16, 3), metal(THREE, T['gris-7'])); const a = i * 2.1; l.position.set(Math.cos(a) * .08, -.1, Math.sin(a) * .08); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); lander.add(l); }
    lander.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.13, .01, .13), metal(THREE, T['bleu-15'], { metalness: .3 })), 0, .055, 0));
    comete.add(lander);
    const rosetta = new THREE.Group();
    rosetta.add(new THREE.Mesh(new THREE.BoxGeometry(.18, .16, .16), metal(THREE, P.or, { metalness: .5 })));
    for (const s of [-1, 1]) rosetta.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.75, .01, .16), metal(THREE, T['bleu-15'], { metalness: .3 })), s * .48, 0, 0));
    g.add(rosetta);
    const n = 90, coma = new Float32Array(n * 3);
    const geoC = new THREE.BufferGeometry(); geoC.setAttribute('position', new THREE.Float32BufferAttribute(coma, 3));
    const poussiere = new THREE.Points(geoC, new THREE.PointsMaterial({ color: T['clair-23'], size: .03, transparent: true, opacity: .7 }));
    comete.add(poussiere);
    return {
      objet: g,
      animer(t) {
        comete.rotation.y = t * .12;
        const f = (t * .35) % 1, rebond = Math.abs(Math.sin(f * Math.PI * 3)) * .45 * (1 - f);
        lander.position.set(-.25, .52 + rebond, .1); lander.rotation.z = rebond * .6;
        rosetta.position.set(Math.cos(t * .4) * 1.55, 3.4 + Math.sin(t * .4) * .25, Math.sin(t * .4) * 1.1); rosetta.rotation.y = -t * .4;
        for (let i = 0; i < n; i++) {
          const k = (i / n + t * .05) % 1, a = i * 2.4;
          coma[i * 3] = -.2 + Math.cos(a) * (.4 + k * .5) + k * 1.4; coma[i * 3 + 1] = Math.sin(a * 1.3) * (.3 + k * .4); coma[i * 3 + 2] = Math.sin(a) * (.4 + k * .5);
        }
        geoC.attributes.position.needsUpdate = true;
      }
    };
  },

  // Base lunaire internationale : diorama sur un sol lunaire, avec la Terre visible par la fente de la coupole
  lune(THREE, P) {
    const g = socle(THREE, P, 2.2, T['bleu-12'], .6);
    const sol = new THREE.Group(); sol.position.y = 2.32; sol.rotation.x = .38; sol.scale.setScalar(1.3); g.add(sol);
    const projecteur = new THREE.PointLight(T['clair-25'], 10, 0, 2); projecteur.userData.piece = true; projecteur.position.set(0, 4.3, 1.4); g.add(projecteur);
    const regolithe = mat(THREE, T['gris-6']);
    sol.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, .22, 14), regolithe), 0, .11, 0));
    [[-.9, .5, .22], [.95, .6, .16], [.3, -.95, .2], [-.4, -.6, .12]].forEach(([x, z, r]) => {
      const c = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 4, 10), mat(THREE, T['gris-3'])); c.rotation.x = Math.PI / 2; c.position.set(x, .23, z); sol.add(c);
    });
    const blanc = mat(THREE, T['gris-9']), or = metal(THREE, P.or, { metalness: .5 });
    // Dômes habitables reliés par des modules
    [[0, -.2, .42], [-.75, .05, .3], [.7, -.05, .3]].forEach(([x, z, r]) => {
      sol.add(placer(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), blanc), x, .22, z));
      const ceinture = new THREE.Mesh(new THREE.TorusGeometry(r, .025, 4, 16), or); ceinture.rotation.x = Math.PI / 2; ceinture.position.set(x, .26, z); sol.add(ceinture);
    });
    for (const s of [-1, 1]) {
      const m = placer(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .45, 8), blanc), s * .38, .32, -.12); m.rotation.z = Math.PI / 2; sol.add(m);
    }
    // Panneaux solaires
    const panneau = metal(THREE, T['bleu-15'], { metalness: .4, roughness: .3 });
    for (let i = 0; i < 4; i++) {
      const x = -.6 + i * .4;
      sol.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .35, 4), metal(THREE, T['gris-7'])), x, .4, .85));
      const p = placer(new THREE.Mesh(new THREE.BoxGeometry(.34, .015, .24), panneau), x, .58, .85); p.rotation.x = -.6; sol.add(p);
    }
    // Antenne parabolique
    const antenne = new THREE.Group(); antenne.position.set(1.1, .22, .25); sol.add(antenne);
    antenne.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.02, .03, .55, 5), metal(THREE, T['gris-7'])), 0, .27, 0));
    const parabole = placer(new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3), mat(THREE, T['gris-9'], { side: THREE.DoubleSide })), 0, .6, 0);
    parabole.rotation.x = -2.2; antenne.add(parabole);
    // Forage de glace d'eau (tour + lumière clignotante)
    const forage = new THREE.Group(); forage.position.set(-1.1, .22, -.45); sol.add(forage);
    forage.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.16, .7, 4, 1, true), mat(THREE, P.or, { wireframe: true })), 0, .35, 0));
    forage.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), mat(THREE, T['clair-5'])), 0, .04, 0));
    const balise = placer(new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: T['corail-5'], toneMapped: false })), 0, .72, 0); forage.add(balise);
    // Fanions des pays partenaires (couleurs génériques, aucun drapeau réel)
    [P.salles.vivant, P.salles.planete, P.salles.cosmos, P.salles.reseau, P.salles.commun, T['sable-30']].forEach((c, i) => {
      const a = -.9 + i * .36;
      sol.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .32, 3), metal(THREE, T['gris-7'])), Math.cos(a) * .55 - .1, .38, Math.sin(a) * .25 + .45));
      sol.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.1, .06, .005), mat(THREE, c)), Math.cos(a) * .55 - .05, .5, Math.sin(a) * .25 + .45));
    });
    // Rover qui fait sa ronde
    const rover = new THREE.Group(); sol.add(rover);
    rover.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.24, .08, .15), blanc), 0, .1, 0));
    rover.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.18, .01, .13), panneau), 0, .15, 0));
    for (const [x, z] of [[-.08, -.08], [.08, -.08], [-.08, .08], [.08, .08]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .03, 8), mat(THREE, T['bleu-13'])); r.rotation.x = Math.PI / 2; r.position.set(x, .05, z); rover.add(r); }
    // La Terre, visible en levant les yeux vers la fente de la coupole
    const terre = new THREE.Group(); terre.position.set(-.6, 8.6, -22);
    terre.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), mat(THREE, T['bleu-16'])));
    fibonacci(9).forEach((d, i) => terre.add(placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.45 + (i % 3) * .1, 0), mat(THREE, i % 2 ? T['vegetal-7'] : T['clair-32'])), d.x * 1.35, d.y * 1.35, d.z * 1.35)));
    const monde = new THREE.Group(); monde.add(terre);
    return {
      objet: g,
      decor: monde,   // ajouté à la scène hors du socle (position absolue)
      animer(t) {
        const a = t * .35; rover.position.set(Math.cos(a) * .95, .22, Math.sin(a) * .55 + .15); rover.rotation.y = -a;
        balise.visible = Math.sin(t * 5) > 0;
        parabole.rotation.z = Math.sin(t * .3) * .4;
        terre.rotation.y = t * .1;
      }
    };
  }
};
