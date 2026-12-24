// TP 2 · Couleurs et formes
// Les fonctions écrites au TP 1 sont maintenant dans lib/gl-utils.js.
import { getContext, createProgram, showError } from "./lib/gl-utils.js";

try {
  const canvas = document.getElementById("canvas");
  const gl = getContext(canvas);

  // ---------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------
  const vertexSource = `#version 300 es
in vec2 a_position;
// TODO 1.1 : ajouter l'attribut a_couleur (vec3) et le varying de sortie v_couleur (vec3)
in vec3 a_couleur;
out vec3 v_couleur;
void main() {
  // TODO 1.1 : recopier a_couleur dans v_couleur
  v_couleur=a_couleur;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

  const fragmentSource = `#version 300 es
precision highp float;
// TODO 1.2 : déclarer l'entrée v_couleur (même nom, même type que dans le vertex shader)
in vec3 v_couleur;
// TODO 3.1 : déclarer l'uniform u_teinte (vec3)
uniform vec3 u_teinte;
out vec4 couleur;

void main() {
  couleur = vec4(v_couleur * u_teinte, 1.0);
  // TODO 1.2 puis 3.1 : utiliser v_couleur, puis v_couleur * u_teinte
}`;

  const program = createProgram(gl, vertexSource, fragmentSource);
  const locPosition = gl.getAttribLocation(program, "a_position");
  // TODO 1.3 : récupérer l'emplacement de l'attribut "a_couleur"
    const locCouleur  = gl.getAttribLocation(program, "a_couleur");
    // TODO 3.2 : récupérer l'emplacement de l'uniform "u_teinte" (gl.getUniformLocation)
  const F = Float32Array.BYTES_PER_ELEMENT; // taille d'un float en octets : 4
    const locTeinte = gl.getUniformLocation(program, "u_teinte");
  // ---------------------------------------------------------------
  // Étape 1 : triangle multicolore, un buffer par attribut
  // ---------------------------------------------------------------
  const triPositions = new Float32Array([
    -0.9, 0.15,
    -0.15, 0.15,
    -0.525, 0.85,
  ]);
  // TODO 1.4 : un Float32Array triCouleurs avec une couleur (r, g, b) par sommet : rouge, vert, bleu
    const couleurs  = new Float32Array([1, 0, 0,   0, 1, 0,   0, 0, 1]);
  const vaoTriangle = gl.createVertexArray();
  gl.bindVertexArray(vaoTriangle);

  const bufTriPos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufTriPos);
  gl.bufferData(gl.ARRAY_BUFFER, triPositions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(locPosition);
  gl.vertexAttribPointer(locPosition, 2, gl.FLOAT, false, 0, 0);

  // TODO 1.5 : second buffer pour les couleurs (même principe, 3 flottants par sommet)

    const bufferCouleurs = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferCouleurs);
    gl.bufferData(gl.ARRAY_BUFFER, couleurs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(locCouleur);
    gl.vertexAttribPointer(locCouleur, 3, gl.FLOAT, false, 0, 0);
  // ---------------------------------------------------------------
  // Étape 2 : rectangle, un seul buffer entrelacé (x, y, r, g, b)
  // ---------------------------------------------------------------
  // TODO 2.1 : rectSommets, 6 sommets (2 triangles) de 5 flottants chacun.
  //            Le rectangle va de (0.15, 0.15) à (0.9, 0.85).
    const rectSommets = new Float32Array([
        0.15,0.15,  1.0, 0.0, 0.0,
        0.9, 0.15,  0.0, 1.0, 0.0,
        0.9,0.85 ,  0.0, 0.0, 1.0,
        0.15, 0.85,  1.0, 1.0, 0.0,
    ])
  // TODO 2.2 : vaoRect, un buffer, et DEUX appels à vertexAttribPointer avec stride et offset.
  const vaoRect = gl.createVertexArray();
    gl.bindVertexArray(vaoRect);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, rectSommets, gl.STATIC_DRAW);

    gl.enableVertexAttribArray(locPosition);
    gl.vertexAttribPointer(locPosition, 2, gl.FLOAT, false, 5 * F, 0);
    gl.enableVertexAttribArray(locCouleur);
    gl.vertexAttribPointer(locCouleur,  3, gl.FLOAT, false, 5 * F, 2 * F);
    // TODO 4   : passer à 4 sommets + un tableau d'indices (gl.ELEMENT_ARRAY_BUFFER)
    const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    // ---------------------------------------------------------------
  // Étape 5 : disque généré par programme
  // ---------------------------------------------------------------
  /** Convertit une teinte h (de 0 à 1) en couleur [r, g, b] saturée : 0 = rouge, 1/3 = vert, 2/3 = bleu. */
  function teinte(h) {
    const r = Math.abs(h * 6 - 3) - 1;
    const g = 2 - Math.abs(h * 6 - 2);
    const b = 2 - Math.abs(h * 6 - 4);
    return [r, g, b].map((v) => Math.min(1, Math.max(0, v)));
  }

  /**
   * Renvoie les sommets entrelacés (x, y, r, g, b) d'un disque à dessiner en TRIANGLE_FAN :
   * le centre (blanc), puis n + 1 points sur le cercle (le dernier égal au premier).
   */
  function disque(cx, cy, rayon, n) {
    const d = [cx, cy, 1, 1, 1];
    for (let i = 0; i <= n; i++) {
        const a=2*Math.PI *i/n;
        d.push(cx + rayon * Math.cos(a), cy + rayon * Math.sin(a), ...teinte(i/n));
    }
    // TODO 5.1 : ajouter les n + 1 points du bord, de couleur teinte(i / n)
    return new Float32Array(d);
  }

  // TODO 5.2 : vaoDisque + bufDisque (mêmes réglages d'attributs que le rectangle)
    const vaoDisque = gl.createVertexArray();
    gl.bindVertexArray(vaoDisque);

    const bufDisque = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufDisque);

    gl.enableVertexAttribArray(locPosition);
    gl.vertexAttribPointer(locPosition, 2, gl.FLOAT, false, 5 * F, 0);
    gl.enableVertexAttribArray(locCouleur);
    gl.vertexAttribPointer(locCouleur,  3, gl.FLOAT, false, 5 * F, 2 * F);
    // TODO 5.3 : fonction majDisque(n) qui recalcule les sommets et les recopie dans bufDisque
    let nbSommetsDisque = 0;
    function majDisque(n){
        const sommets=disque(0, -0.45, 0.42, n);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufDisque);                  // 2. lier le buffer
        gl.bufferData(gl.ARRAY_BUFFER, sommets, gl.DYNAMIC_DRAW);
        nbSommetsDisque = n + 2;
    }
  gl.bindVertexArray(null);

  // ---------------------------------------------------------------
  // Interface
  // ---------------------------------------------------------------
  const inputTeinte = document.getElementById("teinte");
  const inputCotes = document.getElementById("cotes");
  const sortieCotes = document.getElementById("cotes-valeur");

  /** "#ff8000" -> [1, 0.5, 0] */
  function couleurHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  // TODO 3.3 : redessiner quand la teinte change (évènement "input")
    inputTeinte.addEventListener("input", dessiner);
    // TODO 5.4 : quand le nombre de côtés change, appeler majDisque puis redessiner
    inputCotes.addEventListener("input", () => {
        majDisque(Number(inputCotes.value));
        dessiner();
    });

  // ---------------------------------------------------------------
  // Dessin
  // ---------------------------------------------------------------
  function dessiner() {
    sortieCotes.textContent = inputCotes.value;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.08, 0.1, 0.2, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    // TODO 3.4 : envoyer la teinte choisie dans u_teinte (gl.uniform3fv)
      gl.uniform3fv(locTeinte, couleurHex(inputTeinte.value));

    gl.bindVertexArray(vaoTriangle);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // TODO 2.3 : dessiner le rectangle (puis, étape 4, avec gl.drawElements)
      gl.bindVertexArray(vaoRect);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
      // TODO 5.5 : dessiner le disque (gl.TRIANGLE_FAN)
      gl.bindVertexArray(vaoDisque);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, nbSommetsDisque);
  }
  majDisque(Number(inputCotes.value));
  dessiner();
} catch (e) {
  showError(e);
}
