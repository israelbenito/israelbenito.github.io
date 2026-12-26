/* =========================================================
   EL DIAL DÍA / NOCHE *(18 dic 2026, idea de Israel)*
   La casa del herrero en grande, con un aro alrededor que es el cielo:
   se arrastra el SOL por el aro y la escena pasa de la noche al día.

   NO ES UN FUNDIDO de una imagen sobre otra. Son los dos renders de la
   misma cámara —medido: sus bordes caen en la misma línea— mezclados en
   un shader, y la mezcla la manda la posición del sol:

   - LA LUZ ENTRA POR EL LADO DEL SOL. Un frente blando cruza el diorama
     en la dirección del sol: lo que el frente ha pasado ya es de día.
     Con el sol saliendo por la izquierda, el día entra por la izquierda.
   - EL FRENTE BRILLA en cálido mientras cruza, como la primera luz.
   - LUZ DORADA cerca del horizonte: el día se tiñe de naranja con el sol
     bajo y se blanquea al subir.
   - LAS LUCES DE LA CASA —ventanas, farol, hoguera— no se funden: se
     sacan comparando los dos renders (lo que brilla de noche y no de
     día) y se APAGAN más tarde que el resto, con un parpadeo, igual que
     se encienden al caer la tarde.

   Lo que NO hace, y está dicho: las sombras no se mueven. Para eso
   harían falta renders del sol en cada posición, y se decidió que no
   (Israel, 18 dic). Es un relevo de dos renders muy bien hecho, no un
   sol de verdad.

   Sin WebGL, las dos imágenes apiladas con su opacidad: el dial funciona
   igual y la noche sigue siendo lo primero que se ve.
   ========================================================= */

import { t } from './idioma.js';

const VERT = `
attribute vec2 p; varying vec2 v;
void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `
precision mediump float;
uniform sampler2D uD, uN;
uniform vec2 uSol;
uniform float uT, uCalido, uLuces, uReloj, uAsp;
varying vec2 v;
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){
  vec4 n = texture2D(uN, v);
  vec4 d = texture2D(uD, v);
  vec2 p = (v - .5) * vec2(uAsp, 1.);
  float s = dot(p, uSol);
  float borde = mix(.9, -.9, uT);
  float w = .2;
  float r = smoothstep(borde - w, borde + w, s);
  vec3 dia = d.rgb * mix(vec3(1.), vec3(1.2, .86, .6), uCalido);
  vec3 c = mix(n.rgb, dia, r);
  float banda = exp(-pow((s - borde) / (w * .8), 2.)) * 4. * uT * (1. - uT);
  c += vec3(1., .62, .3) * banda * .32 * (.3 + lum(d.rgb));
  float e = clamp((lum(n.rgb) - lum(d.rgb) * .55) * 2.4, 0., 1.);
  float parpadeo = .9 + .1 * sin(uReloj * 13. + v.x * 37.) * sin(uReloj * 7.1 + v.y * 29.);
  c += n.rgb * e * uLuces * r * parpadeo;
  gl_FragColor = vec4(c * n.a, n.a);
}`;

const TAU = Math.PI * 2;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* El reloj sale del ángulo del sol en el aro: a la izquierda amanece
   (06:00), arriba es mediodía, a la derecha anochece (18:00) y abajo es
   medianoche. `a` en radianes, 0 a la derecha y creciendo hacia arriba. */
const hora = (a) => (((12 - (a - Math.PI / 2) * 12 / Math.PI) % 24) + 24) % 24;
const texto = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
/* El momento sale de la HORA, no de la altura del sol: con la altura, las
   09:21 ya decían "Midday". */
const momento = (h) => h < 5 ? 'Night' : h < 7.5 ? 'Dawn' : h < 11 ? 'Morning' : h < 13 ? 'Midday'
  : h < 16.5 ? 'Afternoon' : h < 19 ? 'Dusk' : 'Night';

export function montarCiclo(raiz, { dia, noche, encuadre, reducido }){
  const [W, H] = String(encuadre).split('/').map(parseFloat);
  raiz.style.setProperty('--enc-w', W);
  raiz.style.setProperty('--enc-h', H);

  const escena = raiz.querySelector('.ciclo__escena');
  const lienzo = raiz.querySelector('.ciclo__lienzo');
  const sol = raiz.querySelector('.ciclo__sol');
  const aro = raiz.querySelector('.ciclo__aro');
  const flechas = raiz.querySelector('.ciclo__flechas');
  const lectura = raiz.querySelector('.ciclo__hora');
  const fase = raiz.querySelector('.ciclo__fase');
  const capaDia = raiz.querySelector('.ciclo__capa--dia');

  /* Empieza de NOCHE, que es lo que Israel pidió ver primero: el sol justo
     por debajo del horizonte de la izquierda, a punto de salir. */
  let a = Math.PI + .42;
  let gl = null, prog = null, u = {}, listo = false, vivo = false, raf = 0, t0 = performance.now();

  const estado = () => {
    const e = Math.sin(a);
    const t = suave(-.14, .32, e);
    return {
      e, t,
      calido: (1 - suave(.06, .6, e)) * suave(-.2, .08, e),
      luces: 1 - suave(.42, .85, t)
    };
  };

  /* ---- WebGL ---- */
  const cargar = (src) => new Promise((ok, mal) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => ok(im); im.onerror = mal;
    im.src = src;
  });
  const textura = (im, unidad) => {
    const tx = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  const shader = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const iniciarGL = async () => {
    gl = lienzo.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if(!gl) throw new Error('sin webgl');
    /* La noche es la <img> que ya está en la página —la que se ve mientras
       esto arranca—, así que no se descarga dos veces. El día se pide en
       la MISMA talla que el navegador eligió para ella. */
    const imN = raiz.querySelector('.ciclo__capa--noche');
    if(!imN.complete || !imN.naturalWidth) await new Promise((ok, mal) => { imN.onload = ok; imN.onerror = mal; });
    const grande = /-2000\./.test(imN.currentSrc || imN.src);
    const imD = await cargar(grande ? dia[1] : dia[0]);
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uD', 'uN', 'uSol', 'uT', 'uCalido', 'uLuces', 'uReloj', 'uAsp'].forEach(k => u[k] = gl.getUniformLocation(prog, k));
    textura(imD, 0); textura(imN, 1);
    gl.uniform1i(u.uD, 0); gl.uniform1i(u.uN, 1);
    gl.uniform1f(u.uAsp, W / H);
    gl.clearColor(0, 0, 0, 0);
    listo = true;
    raiz.classList.add('ciclo--gl');
    medir();
  };
  const medir = () => {
    if(!gl) return;
    const r = lienzo.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if(w && h && (lienzo.width !== w || lienzo.height !== h)){ lienzo.width = w; lienzo.height = h; gl.viewport(0, 0, w, h); }
    pintar();
  };

  /* ---- Pintar ---- */
  const pintar = () => {
    const s = estado();
    /* El aro y el cielo de detrás, en CSS: van con el estado aunque no
       haya WebGL. El cielo es un halo detrás de la pieza que cambia de
       azul noche a naranja de amanecer y a azul claro de día. */
    const pos = (ang) => `translate(${(Math.cos(ang) * 50).toFixed(3)}cqw, ${(-Math.sin(ang) * 50).toFixed(3)}cqw)`;
    sol.style.transform = pos(a);
    /* Las flechas van con el astro: el grupo gira alrededor del centro del
       aro. En SVG el ángulo crece hacia abajo, al revés que `a`. */
    if(flechas) flechas.setAttribute('transform', `rotate(${(-a * 180 / Math.PI).toFixed(2)})`);
    /* UN SOLO ASTRO *(18 dic 2026, Israel)*: por encima del horizonte es
       sol y por debajo, luna. Cambia fundido en una franja estrecha
       alrededor del horizonte —el que dibuja el aro—, no de golpe. */
    raiz.style.setProperty('--es-sol', suave(-.07, .07, s.e).toFixed(3));
    raiz.style.setProperty('--dia', s.t.toFixed(3));
    raiz.style.setProperty('--calido', s.calido.toFixed(3));
    raiz.style.setProperty('--noche', (1 - s.t).toFixed(3));
    const h = hora(a);
    lectura.textContent = texto(h);
    /* `t` aquí y no el observador de idioma.js: un atributo que cambia
       sesenta veces por segundo no lo vigila nadie. */
    const m = t(momento(h));
    if(fase.textContent !== m) fase.textContent = m;
    sol.setAttribute('aria-valuenow', h.toFixed(2));
    sol.setAttribute('aria-valuetext', `${texto(h)}, ${m}`);
    if(capaDia) capaDia.style.opacity = s.t.toFixed(3);
    if(!listo) return;
    gl.uniform2f(u.uSol, Math.cos(a), -Math.sin(a));
    gl.uniform1f(u.uT, s.t);
    gl.uniform1f(u.uCalido, s.calido);
    gl.uniform1f(u.uLuces, s.luces);
    gl.uniform1f(u.uReloj, (performance.now() - t0) / 1000);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* Mientras haya luces encendidas parpadean: solo entonces se pinta en
     bucle, y solo con el dial en pantalla. */
  const bucle = () => {
    raf = 0;
    if(!vivo) return;
    pintar();
    if(!reducido && estado().luces > .01) raf = requestAnimationFrame(bucle);
  };
  const pedir = () => { if(!raf) raf = requestAnimationFrame(bucle); };

  /* ---- Arrastrar el sol ---- */
  const angulo = (ev) => {
    const r = aro.getBoundingClientRect();
    return Math.atan2(-(ev.clientY - (r.top + r.height / 2)), ev.clientX - (r.left + r.width / 2));
  };
  let cogido = false, demo = 0;
  const parar = () => { if(demo){ cancelAnimationFrame(demo); demo = 0; } raiz.classList.remove('ciclo--pista'); };
  const empezar = (ev) => {
    parar();
    cogido = true;
    raiz.classList.add('ciclo--cogido');
    sol.setPointerCapture?.(ev.pointerId);
    a = angulo(ev); pedir(); pintar();
    ev.preventDefault();
  };
  sol.addEventListener('pointerdown', empezar);
  raiz.querySelector('.ciclo__traza').addEventListener('pointerdown', empezar);
  window.addEventListener('pointermove', (ev) => { if(!cogido) return; a = angulo(ev); pintar(); pedir(); });
  const soltar = () => { cogido = false; raiz.classList.remove('ciclo--cogido'); };
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  /* Teclado: el sol es un deslizador. Cada flecha mueve un cuarto de hora. */
  sol.addEventListener('keydown', (ev) => {
    const paso = TAU / 96;
    const k = { ArrowRight: -paso, ArrowUp: -paso, ArrowLeft: paso, ArrowDown: paso, PageUp: -paso * 4, PageDown: paso * 4 }[ev.key];
    if(k === undefined) return;
    parar(); a += k; pintar(); pedir(); ev.preventDefault();
  });

  /* ---- La primera vez que se ve: amanece solo ---- */
  /* Una sola vez, de la noche a media mañana en 3,2 s, y luego el aro
     invita a coger el sol. Sin movimiento reducido. Lo para cualquier
     gesto del visitante. */
  let visto = false;
  const amanecer = () => {
    if(visto) return;
    visto = true;
    /* Sin movimiento no hay amanecer de muestra: las flechas y el texto
       aparecen ya, quietos, y son el único aviso. */
    if(reducido){ raiz.classList.add('ciclo--pista'); return; }
    const desde = a, hasta = Math.PI * .72, dur = 3200, ini = performance.now() + 500;
    const paso = (now) => {
      const k = Math.min(1, Math.max(0, (now - ini) / dur));
      const f = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      a = desde + (hasta - desde) * f;
      pintar();
      if(k < 1) demo = requestAnimationFrame(paso);
      else { demo = 0; raiz.classList.add('ciclo--pista'); pedir(); }
    };
    demo = requestAnimationFrame(paso);
  };

  new IntersectionObserver((es) => es.forEach(en => {
    vivo = en.isIntersecting;
    if(vivo){ pedir(); if(en.intersectionRatio > .55) amanecer(); }
  }), { threshold: [0, .55] }).observe(escena);
  new ResizeObserver(medir).observe(lienzo);

  pintar();
  iniciarGL().catch(() => {
    raiz.classList.add('ciclo--plano');
    if(capaDia && capaDia.dataset.src){ capaDia.src = capaDia.dataset.src; capaDia.removeAttribute('data-src'); }
  });
}
