// TP 3 · Mini-jeu « Esquive »
import { getContext, createProgram, showError } from "./lib/gl-utils.js";

try {
  const canvas = document.getElementById("canvas");
  const gl = getContext(canvas);
  const hud = document.getElementById("hud");
  const caseLent = document.getElementById("lent");

  // ---------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------
  const vertexSource = `#version 300 es
in vec2 a_position;
// TODO 1.1 : uniforms u_deplacement (vec2) et u_taille (float)
uniform vec2 u_deplacement;
uniform float u_taille;

void main() {
  // TODO 1.1 : mettre le carré à l'échelle (u_taille) puis le déplacer (u_deplacement)
  gl_Position = vec4(a_position * u_taille + u_deplacement, 0.0, 1.0);
}`;

  const fragmentSource = `#version 300 es
precision highp float;
uniform vec3 u_couleur;
out vec4 couleur;

void main() {
  couleur = vec4(u_couleur, 1.0);
}`;

  const program = createProgram(gl, vertexSource, fragmentSource);
  // TODO 1.2 : emplacements des uniforms u_deplacement et u_taille
  const locCouleur = gl.getUniformLocation(program, "u_couleur");
    const locDeplacement = gl.getUniformLocation(program, "u_deplacement");
    const locTaille= gl.getUniformLocation(program, "u_taille");

  // Un carré de -1 à 1 (2 triangles), envoyé une seule fois au GPU. Rien à modifier ici.
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  const locPosition = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(locPosition);
  gl.vertexAttribPointer(locPosition, 2, gl.FLOAT, false, 0, 0);

  /** Dessine le carré centré en (x, y), de demi-côté taille, de couleur [r, g, b]. */
  function dessinerCarre(x, y, taille, couleur) {
    // TODO 1.3 : donner leur valeur aux trois uniforms, puis dessiner les 6 sommets
      gl.uniform2f(locDeplacement, x, y);
      gl.uniform1f(locTaille, taille);
      gl.uniform3fv(locCouleur, couleur);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // ---------------------------------------------------------------
  // État du jeu
  // ---------------------------------------------------------------
  const etat = {
    joueur: { x: 0, y: -0.75, taille: 0.06, vitesse: 1.3 },   // vitesse en unités par seconde
    balles: [],
    temps: 0,
    enJeu: true,
      prochaineBalle: 5,
  };

  /** Crée une balle en haut de l'écran, avec une vitesse aléatoire vers le bas (unités par seconde). */
  function nouvelleBalle() {
    const angle = Math.PI * (0.15 + 0.7 * Math.random());
    const vitesse = 0.6 + 0.4 * Math.random();
    return {
      x: -0.8 + 1.6 * Math.random(), y: 0.85, taille: 0.04,
      vx: Math.cos(angle) * vitesse, vy: -Math.sin(angle) * vitesse,
    };
  }

  function reinitialiser() {
    etat.joueur.x = 0;
    etat.joueur.y = -0.75;
    etat.balles = [nouvelleBalle()];
    etat.temps = 0;
    etat.enJeu = true;
      etat.prochaineBalle = 5;
  }

  // TODO 4.1 : fonction collision(a, b) : true si les deux carrés se touchent
    function collision(a, b) {
        return Math.abs(a.x - b.x) < a.taille + b.taille
            && Math.abs(a.y - b.y) < a.taille + b.taille;
    }

  // ---------------------------------------------------------------
  // Clavier
  // ---------------------------------------------------------------
  // TODO 3.1 : un Set des touches enfoncées, mis à jour par keydown et keyup (utilisez e.code)
    const touches = new Set();
    window.addEventListener("keydown", (e) => {
        touches.add(e.code);
        if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();});
    window.addEventListener("keyup",   (e) => touches.delete(e.code));
  // ---------------------------------------------------------------
  // Mise à jour : uniquement les règles du jeu, aucun appel WebGL
  // ---------------------------------------------------------------
  function update(dt) {
      if(!etat.enJeu){
          if (touches.has("Space")) reinitialiser();
          return;
      }
      etat.temps += dt;
    // TODO 2.2 : déplacer chaque balle selon sa vitesse et dt, et la faire rebondir sur les bords
      for (const b of etat.balles){
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (Math.abs(b.x) > 1 - b.taille) b.vx = -b.vx;
          if (Math.abs(b.y) > 1 - b.taille) b.vy = -b.vy;

          if(collision(etat.joueur, b)){
              etat.enJeu = false
          }
      }
      // TODO 3.2 : déplacer le joueur selon les touches enfoncées, sans sortir du cadre
      const j = etat.joueur;
      let dx = 0;
      let dy = 0;
      if (touches.has("ArrowLeft")  || touches.has("KeyA")) dx -= 1;  // Q en AZERTY
      if (touches.has("ArrowRight") || touches.has("KeyD")) dx += 1;  // D
      if (touches.has("ArrowUp")    || touches.has("KeyW")) dy += 1;  // Z
      if (touches.has("ArrowDown")  || touches.has("KeyS")) dy -= 1;  // S

      j.x += dx * j.vitesse * dt;
      j.y += dy * j.vitesse * dt;

      j.x = Math.max(-1 + j.taille, Math.min(1 - j.taille, j.x));
      j.y = Math.max(-1 + j.taille, Math.min(1 - j.taille, j.y));
      // TODO 4.2 : collision joueur / balle -> etat.enJeu = false ; si la partie est finie, Espace relance

      // TODO 4.3 : faire apparaître une nouvelle balle toutes les 5 secondes
      etat.prochaineBalle -= dt;
      if (etat.prochaineBalle <= 0) {
          etat.balles.push(nouvelleBalle());
          etat.prochaineBalle += 5;
      }
  }

  // ---------------------------------------------------------------
  // Rendu : uniquement le dessin de l'état
  // ---------------------------------------------------------------
  function render() {
    gl.viewport(0, 0, canvas.width, canvas.height);
      if (etat.enJeu) gl.clearColor(0.08, 0.1, 0.2, 1);
      else gl.clearColor(0.4, 0.05, 0.05, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    for (const b of etat.balles) dessinerCarre(b.x, b.y, b.taille, [1.0, 0.5, 0.2]);
    const j = etat.joueur;
    dessinerCarre(j.x, j.y, j.taille, [0.35, 0.75, 1.0]);

      const temps = etat.temps.toFixed(1);
      hud.textContent = etat.enJeu
          ? `Temps : ${temps} s · ${fps} FPS · ${ups} UPS`
          : `Perdu ! Survie : ${temps} s · Espace pour rejouer`;

    if (caseLent.checked) {           // simule un ordinateur lent : 40 ms de calcul inutile
      const fin = performance.now() + 40;
      while (performance.now() < fin) { /* attente active */ }
    }
  }

  // ---------------------------------------------------------------
  // Boucle
  // ---------------------------------------------------------------
  // TODO 2.1 : fonction image(t) appelée par requestAnimationFrame :
  //            calcule dt (en secondes), appelle update(dt) puis render(), compte les FPS,
  //            met à jour hud.textContent, et redemande l'image suivante.
    const DT = 1 / 60;                 // durée d'une mise à jour : toujours la même
    let reserve = 0;                   // temps réel pas encore simulé
    let tPrecedent = performance.now();

    let nbImages = 0, nbMaj = 0, debutSeconde = performance.now();
    let fps = 0, ups = 0;

    function image(t) {
        reserve += Math.min((t - tPrecedent) / 1000, 0.25);   // plafond
        tPrecedent = t;

        while (reserve >= DT) {          // autant de mises à jour que nécessaire
            update(DT);
            reserve -= DT;
            nbMaj++;                       // une mise à jour de plus
        }
        render();                        // le dessin, une fois par image
        nbImages++;

        if (t - debutSeconde >= 1000) {
            fps = nbImages;
            ups = nbMaj;
            nbImages = 0;
            nbMaj = 0;
            debutSeconde = t;
        }
        requestAnimationFrame(image);
    }
    // TODO 5   : la transformer en boucle à pas de temps fixe et afficher aussi les UPS.

  reinitialiser();
    requestAnimationFrame(image);  // TODO 2.1 : remplacer par le lancement de la boucle
} catch (e) {
  showError(e);
}
