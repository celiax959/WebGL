// m3.js : matrices 3 × 3 pour la 2D
// Une matrice est un tableau de 9 nombres rangés PAR COLONNES (comme le GPU les attend) :
//
//   | a  d  g |
//   | b  e  h |   <=>   [a, b, c,  d, e, f,  g, h, i]
//   | c  f  i |
//
// Toutes les fonctions renvoient un NOUVEAU tableau.

/** Matrice identité : ne transforme rien. */
export function identity() {
  return [
    1, 0, 0,
    0, 1, 0,
    0, 0, 1,
  ];
}

/** Translation de (tx, ty). */
export function translation(tx, ty) {
  return [
    1, 0, 0,
    0, 1, 0,
    tx, ty, 1,
  ];
}

/** Rotation d'un angle en radians, sens trigonométrique (anti-horaire quand l'axe y monte). */
export function rotation(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    c, s, 0,
    -s, c, 0,
    0, 0, 1,
  ];
}

/** Mise à l'échelle de facteurs (sx, sy). */
export function scaling(sx, sy) {
  return [
    sx, 0, 0,
    0, sy, 0,
    0, 0, 1,
  ];
}

/**
 * Projection : pixels (origine en haut à gauche, y vers le bas) -> espace de découpage [-1, 1].
 * x' = 2x/largeur - 1      y' = -2y/hauteur + 1
 */
export function projection(largeur, hauteur) {
  return [
    2 / largeur, 0, 0,
    0, -2 / hauteur, 0,
    -1, 1, 1,
  ];
}

/** Produit matriciel a · b (b s'applique en premier au point). */
export function multiply(a, b) {
  const r = new Array(9);
  for (let col = 0; col < 3; col++) {
    for (let lig = 0; lig < 3; lig++) {
      // élément (lig, col) = ligne lig de a · colonne col de b
      r[col * 3 + lig] =
        a[0 * 3 + lig] * b[col * 3 + 0] +
        a[1 * 3 + lig] * b[col * 3 + 1] +
        a[2 * 3 + lig] * b[col * 3 + 2];
    }
  }
  return r;
}

/** Produit de plusieurs matrices : mul(A, B, C) = A · B · C. */
export function mul(...matrices) {
  return matrices.reduce((acc, m) => multiply(acc, m));
}

/** Applique la matrice m au point [x, y] et renvoie [x', y'] (utile pour les tests et les collisions). */
export function transformPoint(m, [x, y]) {
  return [m[0] * x + m[3] * y + m[6], m[1] * x + m[4] * y + m[7]];
}
