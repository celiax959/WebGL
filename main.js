// TP 5 · Textures et sprites
import { getContext, createProgram, loadImage, showError } from "./lib/gl-utils.js";
import * as m3 from "./m3.js";

async function main() {
  const canvas = document.getElementById("canvas");
  const gl = getContext(canvas);
  const L = canvas.width, H = canvas.height;   // 800 × 600

  // ---------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------
  const vertexSource = `#version 300 es
in vec2 a_position;
// TODO 1.1 : attribut a_uv (vec2) et varying de sortie v_uv
in vec2 a_uv;
uniform mat3 u_matrice;
// TODO 3.1 : uniforms u_uvEchelle et u_uvDecalage (vec2)
uniform vec2 u_uvEchelle;
uniform vec2 u_uvDecalage;
out vec2 v_uv;

void main() {
  // TODO 1.1 : v_uv = a_uv;   (étape 3 : v_uv = a_uv * u_uvEchelle + u_uvDecalage;)
   v_uv = a_uv * u_uvEchelle + u_uvDecalage;
  gl_Position = vec4((u_matrice * vec3(a_position, 1.0)).xy, 0.0, 1.0);
}`;

  const fragmentSource = `#version 300 es
precision highp float;
// TODO 1.2 : entrée v_uv et uniform sampler2D u_image
in vec2 v_uv;
uniform sampler2D u_image;
uniform vec4 u_teinte;
out vec4 couleur;

void main() {
  couleur = texture(u_image, v_uv)*u_teinte;   // TODO 1.2 : texture(u_image, v_uv) * u_teinte
}`;

  const program = createProgram(gl, vertexSource, fragmentSource);
  const loc = {
    matrice: gl.getUniformLocation(program, "u_matrice"),
    uvEchelle: gl.getUniformLocation(program, "u_uvEchelle"),
    uvDecalage: gl.getUniformLocation(program, "u_uvDecalage"),
    teinte: gl.getUniformLocation(program, "u_teinte"),
  };

  // Un rectangle unité de (0, 0) à (1, 1), en pixels : (0, 0) est le coin HAUT gauche.
  // Chaque sommet : x, y, u, v.
  const sommets = new Float32Array([
    0, 0, 0, 0,
    1, 0, 1, 0,
    1, 1, 1, 1,
    0, 0, 0, 0,
    1, 1, 1, 1,
    0, 1, 0, 1,
  ]);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, sommets, gl.STATIC_DRAW);
  const F = 4;
  const locPosition = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(locPosition);
  gl.vertexAttribPointer(locPosition, 2, gl.FLOAT, false, 4 * F, 0);
  // TODO 1.3 : décrire l'attribut a_uv (2 flottants, mêmes sommets entrelacés)
    const locUV = gl.getAttribLocation(program, "a_uv");
    gl.enableVertexAttribArray(locUV);
    gl.vertexAttribPointer(locUV, 2, gl.FLOAT, false, 4 * F, 2*F);
  // ---------------------------------------------------------------
  // Créer des textures
  // ---------------------------------------------------------------
  /**
   * Crée une texture à partir d'une image, ou d'un Uint8Array si largeur et hauteur sont donnés.
   */
  function creerTexture(source, { repetition = gl.CLAMP_TO_EDGE, largeur, hauteur } = {}) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (source instanceof Uint8Array) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, largeur, hauteur, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } else {
      // TODO 2.1 : copier l'image dans la texture (texImage2D, version à 6 paramètres)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    }
    // TODO 1.4 : filtrage NEAREST (MIN et MAG) et répétition (WRAP_S et WRAP_T) = repetition
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);   // filtrage
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repetition); // répétition en u
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repetition);
    return tex;
  }
  // Étape 1 : damier de N × N texels, 4 octets (R, G, B, A) par texel, de 0 à 255
  const N = 8;
  const damier = new Uint8Array(N * N * 4);
  // TODO 1.5 : remplir le damier : deux couleurs qui alternent selon (x + y) % 2, alpha = 255
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const i=(y*N+x)*4;
            const clair = (x+y)%2 ===0;
            damier[i] = clair ? 60:38;
            damier[i+1] = clair ? 70 :44;
            damier[i+2] = clair ? 110 :72;
            damier[i+3] = 255;
        }
    }
  const texDamier = creerTexture(damier, { largeur: N, hauteur: N, repetition: gl.REPEAT });

  // TODO 2.2 : charger img/caisse.png avec await loadImage(...) et créer texCaisse
    const imgCaisse = await loadImage("img/caisse.png");
    const texCaisse = creerTexture(imgCaisse);
  // TODO 3.2 : texDalle (img/dalle.png), en REPEAT
    const imgDalle = await loadImage("img/dalle.png");
    const texDalle = creerTexture(imgDalle, { repetition: gl.REPEAT });

    // TODO 4.1 : texSlime (img/slime.png)  ·  TODO 5.1 : texPiece (img/piece.png)
    const imgSlime = await loadImage("img/slime.png");
    const imgProf = await loadImage("img/MrBazin.jpg");
    const texSlime = creerTexture(imgSlime);
    const texProf = creerTexture(imgProf);
    const texBulle = creerTexture(await loadImage("img/bulle.png"));
    const texMultipleProf = creerTexture(await loadImage("img/MrBazin.jpg"), {repetition: gl.MIRRORED_REPEAT});
    // ---------------------------------------------------------------
  // Dessin d'un sprite
  // ---------------------------------------------------------------
  const P = m3.projection(L, H);
  /** Dessine la texture tex dans le rectangle (x, y, largeur, hauteur), en pixels. */
  function sprite(tex, x, y, largeur, hauteur, { uvEchelle = [1, 1], uvDecalage = [0, 0], teinte = [1, 1, 1, 1] } = {}) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniformMatrix3fv(loc.matrice, false, m3.mul(P, m3.translation(x, y), m3.scaling(largeur, hauteur)));
    // TODO 3.3 : envoyer uvEchelle et uvDecalage (gl.uniform2fv)
      gl.uniform2fv(loc.uvEchelle,uvEchelle);
      gl.uniform2fv(loc.uvDecalage,uvDecalage);
    gl.uniform4fv(loc.teinte, teinte);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /** Étape 5 : options { uvEchelle, uvDecalage } pour afficher l'image i d'une planche de n images. */
  function image(i, n, miroir = false, renverse = false) {
    // TODO 5.2 (puis 6.2 pour le miroir)
  return miroir
      ? { uvEchelle: [-1 / n, renverse ? -1 : 1], uvDecalage: [(i + 1) / n, renverse ? 1 : 0] }
      : { uvEchelle: [1 / n, renverse ? -1 : 1], uvDecalage: [i / n, renverse ? 1 : 0] };
  }

  // ---------------------------------------------------------------
  // État du jeu
  // ---------------------------------------------------------------
  const SOL = H - 128;   // le haut du sol, en pixels
  const etat = {
    slime: { x: 100, y: SOL - 64,vy:0, vitesse: 260, versGauche: false },
    prof: { x: L - 48, y: H - 48, phase: 0, cliquer: false},
    score: 0,
    temps: 0,
  };

  const touches = new Set();
  canvas.addEventListener("click", (e)=> {
      const r = canvas.getBoundingClientRect();         // où est le canvas dans la page
      const mx = (e.clientX - r.left) * (L / r.width);  // x de la souris dans le canvas
      const my = (e.clientY - r.top) * (H / r.height); // y de la souris dans le canvas
      if(mx>=etat.prof.x && mx<=etat.prof.x+48 && my>=etat.prof.y&& my<=etat.prof.y+48 ){
        etat.prof.cliquer = true;
      }
  });
  window.addEventListener("keydown", (e) => {
    touches.add(e.code);
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  });
  window.addEventListener("keyup", (e) => touches.delete(e.code));

  function update(dt) {
    etat.temps += dt;
    // TODO 6.1 : déplacer le slime à gauche / à droite, retenir sa direction dans versGauche
      const s = etat.slime;
      let dx = 0;
      if (touches.has("ArrowLeft") || touches.has("KeyA")) dx -= 1;
      if (touches.has("ArrowRight") || touches.has("KeyD")) dx += 1;
      if (dx !== 0) s.versGauche = dx < 0;
      s.x = Math.max(0, Math.min(L - 64, s.x + dx * s.vitesse * dt));
      // bonus : saut et gravité (en pixels, y vers le bas)
      const auSol = s.y >= SOL - 64;
      if (auSol && (touches.has("ArrowUp") || touches.has("Space"))) s.vy = -520;
      s.vy += 1400 * dt;
      s.y = Math.min(SOL - 64, s.y + s.vy * dt);
      if (s.y >= SOL - 64) s.vy = 0;
  }

  function render() {
    gl.viewport(0, 0, L, H);
    gl.clearColor(0.08, 0.1, 0.2, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindVertexArray(vao);

    // Étape 1 : le damier (puis, étape 3 : en fond sur toute la largeur, au-dessus du sol)
    sprite(texDamier, 0, 0,L,SOL,  { uvEchelle: [L / 320, SOL / 320] });

    // TODO 3.4 : le sol en dalles de 64 px répétées, de y = SOL jusqu'en bas
      sprite(texDalle,0,SOL,L, 128, { uvEchelle: [L / 64, 128 / 64] });
    // TODO 2.3 : une caisse de 96 × 96 posée sur le sol
      sprite(texCaisse, 600, SOL - 96, 96, 96);
    // TODO 4.2 : le slime (puis 5.3 : animé), avec le mélange activé
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      sprite(texSlime,etat.slime.x,etat.slime.y, 64,64, image(Math.floor(etat.temps * 8) % 4, 4, etat.slime.versGauche));
      const c = Math.cos((etat.temps) * 4);   // 4 = vitesse de rotation
      const l = 48 * Math.abs(c);                       // largeur visible
      sprite(texProf, etat.prof.x + (48 - l) / 2, etat.prof.y, l, 48,   // centré sur la pièce
          image(0, 1, c < 0));                        // image 0 sur 1, miroir si "de dos"
      sprite(texBulle, etat.prof.x - 91, etat.prof.y - 64, 128, 64);
      const pas = 48+8;
      if(etat.prof.cliquer){
          for (let x = 0; x < Math.ceil(L/pas); x++) {
              for (let y = 0; y < Math.ceil(H/pas); y++) {
                  sprite(texMultipleProf, x*pas+ (48 - l) / 2, y*pas,l,48,image(0, 1, (c < 0) !== (x % 2 === 1), y % 2 === 1));
              }
          }
      }
      gl.disable(gl.BLEND);
  }

  let tPrecedent = performance.now();
  function boucle(t) {
    const dt = Math.min((t - tPrecedent) / 1000, 0.1);
    tPrecedent = t;
    update(dt);
    render();
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);
}

main().catch(showError);
