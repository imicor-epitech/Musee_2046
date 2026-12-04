// Couleurs des salles 3D : toutes définies dans css/theme.css (variables --3d-*), lues ici à la demande.
// Exemple : T['bois-3'] renvoie la valeur de --3d-bois-3.
const lire = n => getComputedStyle(document.documentElement).getPropertyValue('--3d-' + n).trim();
export const T = new Proxy({}, {
  get(cache, nom) {
    if (typeof nom !== 'string') return undefined;
    if (!(nom in cache)) {
      cache[nom] = lire(nom);
      if (!cache[nom]) console.warn(`[theme 3D] variable --3d-${nom} absente de theme.css`);
    }
    return cache[nom];
  }
});

// Couleur du thème avec transparence (pour les dessins au canvas 2D)
export function alpha(couleur, a) {
  const h = couleur.replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16);
  return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})`;
}
