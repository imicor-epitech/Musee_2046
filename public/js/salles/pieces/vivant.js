// Pièces maîtresses de la Salle du Vivant : une par œuvre, posées derrière le pupitre.
import { T } from '../theme3d.js';
import { mat, metal, placer, socle, orienter, fibonacci, lisser } from '../commun.js';

// Double hélice d'ADN (avec une coupure optionnelle entre deux barreaux)
function helice(THREE, P, { n = 26, coupure = null } = {}) {
  const g = new THREE.Group();
  const brinA = mat(THREE, P.marine2), brinB = mat(THREE, P.salle), barreau = metal(THREE, P.or, { metalness: .4 });
  const perle = new THREE.IcosahedronGeometry(.09, 0), barre = new THREE.CylinderGeometry(.025, .025, .9, 5).rotateZ(Math.PI / 2);
  for (let i = 0; i < n; i++) {
    if (coupure && i >= coupure[0] && i <= coupure[1]) continue;
    const a = i * .48, y = i * .11, r = .45;
    g.add(placer(new THREE.Mesh(perle, brinA), Math.cos(a) * r, y, Math.sin(a) * r));
    g.add(placer(new THREE.Mesh(perle, brinB), -Math.cos(a) * r, y, -Math.sin(a) * r));
    if (i % 2 === 0) { const b = new THREE.Mesh(barre, barreau); b.position.y = y; b.rotation.y = -a; g.add(b); }
  }
  return g;
}

export const PIECES = {
  // CRISPR-Cas9 : des ciseaux d'or coupent l'ADN, la protéine Cas9 brille à l'endroit de la coupure
  crispr(THREE, P) {
    const g = socle(THREE, P, 1.6);
    const adn = helice(THREE, P, { coupure: [12, 13] }); adn.position.y = 1.75; g.add(adn);
    const yCoupe = 1.75 + 12.5 * .11;
    const cas9 = placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), new THREE.MeshStandardMaterial({ color: P.salle, emissive: P.salle, emissiveIntensity: .5, transparent: true, opacity: .55, flatShading: true })), 0, yCoupe, 0);
    g.add(cas9);
    const ciseaux = new THREE.Group(); ciseaux.position.set(0, yCoupe, .75);
    const or = metal(THREE, P.or, { metalness: .7, roughness: .3 });
    const lames = [-1, 1].map(s => {
      const pivot = new THREE.Group();
      pivot.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1, .07, .025), or), -.5, 0, s * .015));
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(.12, .03, 4, 12), or); anneau.position.set(.3, s * -.1, s * .015);
      pivot.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .025), or), .14, s * -.05, s * .015), anneau);
      ciseaux.add(pivot); return { pivot, s };
    });
    ciseaux.add(new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), or));
    g.add(ciseaux);
    return {
      objet: g,
      animer(t) {
        adn.rotation.y = t * .35;
        const o = .12 + .28 * Math.abs(Math.sin(t * 1.6));
        lames.forEach(({ pivot, s }) => { pivot.rotation.z = s * o; });
        cas9.scale.setScalar(1 + Math.sin(t * 3) * .08);
      }
    };
  },

  // ARN messager : un virus à spicules, entouré d'un brin d'ARN aux quatre bases colorées
  arnm(THREE, P) {
    const g = socle(THREE, P, 1.9);
    const flacon = new THREE.Group(); flacon.position.set(.32, 1.94, .1);
    flacon.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .26, 8), new THREE.MeshStandardMaterial({ color: T['clair-3'], transparent: true, opacity: .6 })), 0, .13, 0));
    flacon.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .06, 8), mat(THREE, P.salle)), 0, .29, 0));
    g.add(flacon);
    const virus = new THREE.Group(); virus.position.y = 3.15;
    virus.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), mat(THREE, T['corail-9'])));
    const spicule = new THREE.ConeGeometry(.06, .22, 5).rotateX(Math.PI / 2), mSpi = mat(THREE, P.or);
    fibonacci(26).forEach(d => {
      const s = orienter(new THREE.Mesh(spicule, mSpi), d); s.position.set(d.x * .5, d.y * .5, d.z * .5); virus.add(s);
      const tete = placer(new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 0), mSpi), d.x * .62, d.y * .62, d.z * .62); virus.add(tete);
    });
    g.add(virus);
    const brin = new THREE.Group(); brin.position.y = 3.15;
    const bases = [T['corail-6'], P.salle, P.marine2, P.orClair].map(c => mat(THREE, c));
    const perle = new THREE.IcosahedronGeometry(.055, 0);
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 1.7;
      brin.add(placer(new THREE.Mesh(perle, bases[i % 4]), Math.cos(a) * 1.05, Math.sin(a * 3) * .18, Math.sin(a) * 1.05));
    }
    g.add(brin);
    return { objet: g, animer(t) { virus.rotation.y = t * .3; virus.rotation.x = Math.sin(t * .4) * .2; brin.rotation.y = -t * .5; } };
  },

  // AlphaFold : une chaîne d'acides aminés qui se replie, se déplie, se replie…
  alphafold(THREE, P) {
    const g = socle(THREE, P, 1.9);
    const chaine = new THREE.Group(); chaine.position.y = 3.2; g.add(chaine);
    const N = 40, ca = new THREE.Color(P.marine2), cb = new THREE.Color(P.salle), cc = new THREE.Color(P.or);
    const plie = [], droit = [], perles = [];
    for (let i = 0; i < N; i++) {
      const u = i / N * Math.PI * 2;   // nœud de trèfle : repliement compact
      plie.push(new THREE.Vector3((Math.sin(u) + 2 * Math.sin(2 * u)) * .22, (Math.cos(u) - 2 * Math.cos(2 * u)) * .22, -Math.sin(3 * u) * .3));
      droit.push(new THREE.Vector3((i / (N - 1) - .5) * 3.2, Math.sin(i * .9) * .05, 0));
      const c = i < N / 2 ? ca.clone().lerp(cb, i / (N / 2)) : cb.clone().lerp(cc, (i - N / 2) / (N / 2));
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 0), mat(THREE, c));
      chaine.add(p); perles.push(p);
    }
    return {
      objet: g,
      animer(t) {
        const ph = (t * .12) % 1, k = ph < .45 ? lisser(ph / .45) : ph < .85 ? 1 : 1 - lisser((ph - .85) / .15);
        perles.forEach((p, i) => p.position.lerpVectors(droit[i], plie[i], k));
        chaine.rotation.y = t * .25 * k;
      }
    };
  },

  // Organes imprimés : une bio-imprimante dépose couche après couche un rein
  organes(THREE, P) {
    const g = new THREE.Group();
    const blanc = mat(THREE, P.marbre), acier = metal(THREE, T['gris-7'], { metalness: .5 });
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1), blanc), 0, 1.15, 0));
    g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1.2, .04, .8), mat(THREE, P.salle)), 0, 2.32, 0));
    for (const [x, z] of [[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]]) g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.05, 1.5, .05), acier), x, 3.05, z));
    for (const z of [-.4, .4]) g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(1.25, .05, .05), acier), 0, 3.8, z));
    const portique = placer(new THREE.Mesh(new THREE.BoxGeometry(1.25, .06, .06), acier), 0, 3.1, 0); g.add(portique);
    const tete = new THREE.Group();
    tete.add(new THREE.Mesh(new THREE.BoxGeometry(.18, .16, .14), mat(THREE, P.marine)));
    tete.add(placer(new THREE.Mesh(new THREE.ConeGeometry(.04, .12, 6).rotateX(Math.PI), acier), 0, -.13, 0));
    const jet = placer(new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .2, 4), new THREE.MeshBasicMaterial({ color: T['corail-11'] })), 0, -.28, 0);
    tete.add(jet); g.add(tete);
    const croissance = new THREE.Group(); croissance.position.y = 2.34; g.add(croissance);
    const tissu = mat(THREE, T['corail-8']);
    const rein = new THREE.Group(); rein.position.y = .3;
    rein.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), tissu), -.1, 0, 0));
    rein.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.26, 10, 8), tissu), .14, 0, 0));
    rein.children.forEach(m => m.scale.set(.9, 1.15, .7));
    croissance.add(rein);
    const tubes = [P.salle, T['corail-11'], P.orClair].map((c, i) => placer(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .3, 6), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: .7 })), -.45 + i * .14, 2.5, .3));
    g.add(...tubes);
    return {
      objet: g,
      animer(t) {
        const k = Math.min(1, ((t * .12) % 1.2));
        croissance.scale.y = Math.max(.02, k);
        const y = 2.34 + .6 * k + .32;
        tete.position.set(Math.sin(t * 3.1) * .3, y, Math.cos(t * 2.3) * .2);
        portique.position.y = y; jet.visible = k < 1;
      }
    };
  }
};
