import { getContext, createProgram, loadImage, showError } from "./lib/gl-utils.js";
import * as m3 from "./m3.js";

async function main() {
    const canvas = document.getElementById("canvas");
    const gl = getContext(canvas);
    const L = canvas.width, H = canvas.height;
    const E = L / 800;

    let hud = document.getElementById("hud");
    if (!hud) {
        hud = document.createElement("div");
        hud.id = "hud";
        hud.className = "hud";
        canvas.before(hud);
    }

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
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repetition);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repetition);
        return tex;
    }

    const imgProf = await loadImage("img/MrBazin.jpg");
    const texProf = creerTexture(imgProf);
    const texBulle = creerTexture(await loadImage("img/bulle.png"));

    const BW = 16, BH = 8;
    const pixBrique = new Uint8Array(BW * BH * 4);
    for (let y = 0; y < BH; y++) {
        for (let x = 0; x < BW; x++) {
            let g = 200;
            if (y === 0 || x === 0) g = 255;
            if (y === BH - 1 || x === BW - 1) g = 90;
            const i = (y * BW + x) * 4;
            pixBrique[i] = g; pixBrique[i + 1] = g; pixBrique[i + 2] = g; pixBrique[i + 3] = 255;
        }
    }
    const texBrique = creerTexture(pixBrique, { largeur: BW, hauteur: BH });

    const gris = [150, 230, 255, 220, 180, 140, 100, 60];   // du haut vers le bas
    const pixRaquette = new Uint8Array(gris.length * 4);
    for (let y = 0; y < gris.length; y++) {
        const i = y * 4;
        pixRaquette[i] = gris[y]; pixRaquette[i + 1] = gris[y]; pixRaquette[i + 2] = gris[y]; pixRaquette[i + 3] = 255;
    }
    const texRaquette = creerTexture(pixRaquette, { largeur: 1, hauteur: gris.length });

    // texture de balle : un disque avec un reflet, fond transparent
    const BT = 16;
    const pixBalle = new Uint8Array(BT * BT * 4);
    for (let y = 0; y < BT; y++) {
        for (let x = 0; x < BT; x++) {
            const i = (y * BT + x) * 4;
            const d = Math.hypot(x + 0.5 - BT / 2, y + 0.5 - BT / 2);
            if (d <= BT / 2 - 0.5) {
                const reflet = Math.hypot(x + 0.5 - 5, y + 0.5 - 5);
                const g = Math.max(140, 255 - reflet * 12);
                pixBalle[i] = g; pixBalle[i + 1] = g; pixBalle[i + 2] = g; pixBalle[i + 3] = 255;
            }
        }
    }
    const texBalle = creerTexture(pixBalle, { largeur: BT, hauteur: BT });
    // ---------------------------------------------------------------
    // Dessin d'un sprite
    // ---------------------------------------------------------------
    const P = m3.projection(L, H);
    /** Dessine la texture tex dans le rectangle (x, y, largeur, hauteur), en pixels. */
    function sprite(tex, x, y, largeur, hauteur, { uvEchelle = [1, 1], uvDecalage = [0, 0], teinte = [1, 1, 1, 1] } = {}) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniformMatrix3fv(loc.matrice, false, m3.mul(P, m3.translation(x, y), m3.scaling(largeur, hauteur)));
        gl.uniform2fv(loc.uvEchelle,uvEchelle);
        gl.uniform2fv(loc.uvDecalage,uvDecalage);
        gl.uniform4fv(loc.teinte, teinte);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    function image(i, n, miroir = false, renverse = false) {
        return miroir
            ? { uvEchelle: [-1 / n, renverse ? -1 : 1], uvDecalage: [(i + 1) / n, renverse ? 1 : 0] }
            : { uvEchelle: [1 / n, renverse ? -1 : 1], uvDecalage: [i / n, renverse ? 1 : 0] };
    }

    function arcEnCiel(h) {
        const r = Math.abs(h * 6 - 3) - 1;
        const g = 2 - Math.abs(h * 6 - 2);
        const b = 2 - Math.abs(h * 6 - 4);
        return [r, g, b].map((v) => Math.min(1, Math.max(0, v)));
    }

    // ---------------------------------------------------------------
    // État du jeu
    // ---------------------------------------------------------------
    const etat = {
        raquette: { x: (L - 120 * E) / 2, y: H - 50 * E, l: 120 * E, h: 16 * E, vitesse: 500 * E },
        prof: { x: L - 48 * E, y: H - 48 * E, t: 48 * E, phase: 0, cliquer: false },
        balle: { x: 0, y: 0, l: 16 * E, h: 16 * E, vx: 0, vy: 0, vitesse: 450 * E, lancee: false },
        briques: [],
        vies: 3,
        score: 0,
        temps: 0,
    };

    const NB_LIG = 8;
    function placerBriques() {
        etat.briques = [];
        const nbCol = 14, espace = 4 * E;
        const l = (L - espace * (nbCol + 1)) / nbCol, h = 18 * E;
        const marge = espace;
        for (let lig = 0; lig < NB_LIG; lig++) {
            for (let col = 0; col < nbCol; col++) {
                etat.briques.push({
                    x: marge + col * (l + espace),
                    y: 60 * E + lig * (h + espace),
                    l: l, h: h,
                    lig: lig,
                });
            }
        }
    }
    placerBriques();

    function chevauche(a, b) {
        return a.x < b.x + b.l && a.x + a.l > b.x &&
            a.y < b.y + b.h && a.y + a.h > b.y;
    }

    const touches = new Set();
    canvas.addEventListener("click", (e)=> {
        const r = canvas.getBoundingClientRect();
        const mx = (e.clientX - r.left) * (L / r.width);
        const my = (e.clientY - r.top) * (H / r.height);
        if (mx >= etat.prof.x && mx <= etat.prof.x + etat.prof.t && my >= etat.prof.y && my <= etat.prof.y + etat.prof.t) {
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
        const s = etat.raquette;
        let dx = 0;
        if (touches.has("ArrowLeft") || touches.has("KeyA")) dx -= 1;
        if (touches.has("ArrowRight") || touches.has("KeyD")) dx += 1;
        s.x = Math.max(0, Math.min(L - s.l, s.x + dx * s.vitesse * dt));

        const b = etat.balle;
        if (!b.lancee) {
            b.x = s.x + s.l / 2 - b.l / 2;
            b.y = s.y - b.h;
            if (touches.has("Space") || touches.has("ArrowUp")) {
                b.lancee = true;
                const a = (Math.random() - 0.5) * Math.PI / 3;
                b.vx = b.vitesse * Math.sin(a);
                b.vy = -b.vitesse * Math.cos(a);
            }
            return;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x < 0){
            b.x = 0;
            b.vx =  Math.abs(b.vx);
        }
        if (b.x + b.l > L){
            b.x = L - b.l;
            b.vx = -Math.abs(b.vx);
        }
        if (b.y < 0){
            b.y = 0;
            b.vy =  Math.abs(b.vy);
        }

        if (b.y > H) {
            b.lancee = false;
            etat.vies--;
            if (etat.vies <= 0){
                etat.vies = 3;
                etat.score = 0;
                placerBriques();
            }
            return;
        }

        if (b.vy > 0 && chevauche(b, s)) {
            b.y = s.y - b.h;
            const t = ((b.x + b.l / 2) - (s.x + s.l / 2)) / (s.l / 2);
            const a = Math.max(-1, Math.min(1, t)) * Math.PI / 3;
            b.vx = b.vitesse * Math.sin(a);
            b.vy = -b.vitesse * Math.cos(a);
        }

        for (let k = 0; k < etat.briques.length; k++) {
            const br = etat.briques[k];
            if (chevauche(b, br)) {
                const recouvreX = Math.min(b.x + b.l, br.x + br.l) - Math.max(b.x, br.x);
                const recouvreY = Math.min(b.y + b.h, br.y + br.h) - Math.max(b.y, br.y);
                if (recouvreX < recouvreY){
                    b.vx = -b.vx;
                }else{
                    b.vy = -b.vy;
                }
                etat.briques.splice(k, 1);
                etat.score++;
                break;
            }

        }
        if (etat.briques.length === 0) { placerBriques(); b.lancee = false; }
    }

    function render() {
        gl.viewport(0, 0, L, H);
        gl.clearColor(0.08, 0.1, 0.2, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(vao);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        const T = etat.prof.t;
        const c = Math.cos((etat.temps) * 4);
        const l = T * Math.abs(c);
        const pas = T + 8 * E;
        // easter egg
        if (etat.prof.cliquer) {
            for (let x = 0; x < Math.ceil(L / pas); x++) {
                for (let y = 0; y < Math.ceil(H / pas); y++) {
                    sprite(texProf, x * pas + (T - l) / 2, y * pas, l, T,
                        image(0, 1, (c < 0) !== (x % 2 === 1), y % 2 === 1));
                }
            }
        }
        for (const b of etat.briques) {
            sprite(texBrique, b.x, b.y, b.l, b.h, { teinte: [...arcEnCiel(b.lig / NB_LIG), 1] });
        }
        // le prof qui tourne + sa bulle
        sprite(texProf, etat.prof.x + (T - l) / 2, etat.prof.y, l, T, image(0, 1, c < 0));
        sprite(texBulle, etat.prof.x - 91 * E, etat.prof.y - 64 * E, 128 * E, 64 * E);
        // la raquette
        sprite(texRaquette, etat.raquette.x, etat.raquette.y, etat.raquette.l, etat.raquette.h,  { teinte: [0.8, 0.3, 1, 1] });
        // la balle
        sprite(texBalle, etat.balle.x, etat.balle.y, etat.balle.l, etat.balle.h);

        // les vies : une petite balle par vie, en haut à gauche
        for (let i = 0; i < etat.vies; i++) {
            sprite(texBalle, (12 + i * 22) * E, 20 * E, 16 * E, 16 * E);
        }

        // le score
        hud.textContent = `Score : ${etat.score}   ·   Vies : ${etat.vies}`
            + (etat.balle.lancee ? "" : "   ·   Espace ou flèche du haut pour lancer");
        gl.disable(gl.BLEND);
    }

    let tPrecedent = performance.now();
    function boucle(t) {
        const dt = Math.min((t - tPrecedent) / 1000, 0.03);
        tPrecedent = t;
        update(dt);
        render();
        requestAnimationFrame(boucle);
    }
    requestAnimationFrame(boucle);
}

main().catch(showError);