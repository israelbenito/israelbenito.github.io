/* =========================================================
   LA PORTADA SE DESHACE EN LA MALLA *(4 dic 2026, Israel eligió la 1
   de tres)*. Sustituye a la pista pegada —la portada que encogía y se
   iba al fondo mientras el scroll no bajaba la página—: aquí la página
   baja desde el primer píxel, y mientras baja, el render se desintegra
   en puntos con su color que caen sobre el suelo de puntos y se apagan
   en él. Al subir, se recomponen. Lo conduce el scroll, sin tiempo.

   CÓMO. La imagen visible de la portada —con su mismo recorte `cover` y
   su mismo `anclaje`— se reduce a una rejilla de ~8 px por celda, y cada
   celda es UNA partícula: un punto de WebGL con el color de su celda.
   Todo el movimiento lo calcula la GPU en el vertex shader a partir de
   un solo número, el avance `p`; el JS no toca las partículas por
   fotograma. Sin librerías: Three.js no se carga en estas páginas y no
   iba a entrar por esto.

   EL VIAJE DE CADA PUNTO. Sale de su sitio en la imagen —que sube con
   la página—, da un pequeño salto y cae TUMBÁNDOSE sobre el suelo: las
   filas de abajo de la imagen caen cerca y abiertas, las de arriba lejos
   y apretadas hacia el centro, que es lo que hace un plano que se tumba
   en perspectiva. Por el camino pasa de cuadrado a círculo, encoge al
   tamaño de un punto de la malla, toma su gris y se apaga: no "se
   borra", se convierte en suelo. Se van primero las de abajo, con
   ruido, así que la imagen se vacía de abajo arriba, como si se
   escurriera.

   LO QUE NO SE TOCA: con el scroll a cero no hay nada dibujado y la
   imagen está entera: es el último fotograma del despegue del carrusel.
   La imagen de verdad se apaga en el primer 8% del recorrido, cuando las
   partículas —que hasta entonces forman un mosaico encima de ella— ya
   la sustituyen.

   Sin WebGL, sin la imagen o con movimiento reducido, no se monta y la
   portada se va con el scroll como cualquier sección. */

const VS = `
attribute vec2 a_uv;
attribute vec4 a_col;
attribute float a_r;
uniform vec2 u_res;      // ventana, px CSS
uniform vec4 u_caja;     // x, y (documento), ancho, alto de la portada
uniform float u_scroll;
uniform float u_p;
uniform float u_celda;
uniform float u_dpr;
varying vec4 v_col;
varying float v_t;
void main(){
  /* De abajo arriba y con ruido: la fila de abajo arranca la primera. */
  float s = 0.5 * (1.0 - a_uv.y) + 0.3 * a_r;
  float t = clamp((u_p * 1.4 - s) / 0.6, 0.0, 1.0);
  float e = t * t * (3.0 - 2.0 * t);

  vec2 p0 = vec2(u_caja.x + a_uv.x * u_caja.z, u_caja.y + a_uv.y * u_caja.w - u_scroll);
  /* El suelo: la imagen tumbada en perspectiva. */
  float cx = u_res.x * 0.5;
  vec2 pT = vec2(cx + (p0.x - cx) * (0.5 + 0.7 * a_uv.y) + (a_r - 0.5) * 70.0,
                 u_res.y * (0.56 + 0.42 * pow(a_uv.y, 0.8)) + (a_r - 0.5) * 30.0);
  vec2 pos = mix(p0, pT, e);
  pos.y -= sin(3.14159 * t) * u_res.y * 0.06 * (0.4 + a_r);
  pos.x += sin(a_r * 50.0 + t * 5.0) * 16.0 * t;

  gl_Position = vec4(pos.x / u_res.x * 2.0 - 1.0, 1.0 - pos.y / u_res.y * 2.0, 0.0, 1.0);
  gl_PointSize = mix(u_celda * 1.1, 2.0, pow(t, 0.55)) * u_dpr;

  vec3 suelo = vec3(0.62, 0.61, 0.58);
  v_col = vec4(mix(a_col.rgb, suelo, smoothstep(0.25, 0.95, t)),
               a_col.a * (1.0 - smoothstep(0.72, 1.0, t)));
  v_t = t;
}`;

const FS = `
precision mediump float;
varying vec4 v_col;
varying float v_t;
void main(){
  /* Cuadrado en su sitio (radio > 0,707: no recorta), círculo en vuelo. */
  vec2 d = gl_PointCoord - 0.5;
  if(length(d) > mix(0.75, 0.5, smoothstep(0.02, 0.3, v_t))) discard;
  gl_FragColor = vec4(v_col.rgb * v_col.a, v_col.a);
}`;

export function montarPolvo({ img, caja, alAvanzar }){
  const lienzo = document.createElement('canvas');
  lienzo.className = 'polvo';
  lienzo.setAttribute('aria-hidden', 'true');
  const gl = lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if(!gl) return null;

  const programa = (() => {
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
  })();
  if(!programa) return null;
  /* Justo encima de la malla y por debajo del contenido (main va a z 1). */
  const malla = document.querySelector('.malla');
  if(malla) malla.after(lienzo); else document.body.prepend(lienzo);

  const U = n => gl.getUniformLocation(programa, n);
  const u = { res: U('u_res'), caja: U('u_caja'), scroll: U('u_scroll'), p: U('u_p'), celda: U('u_celda'), dpr: U('u_dpr') };
  const buf = gl.createBuffer();
  let n = 0, celda = 8, C = { x: 0, y: 0, w: 1, h: 1 }, dpr = 1, listo = false, ultimoP = -1;

  /* La rejilla: la imagen con el MISMO recorte que la portada, reducida
     a una celda por partícula. Se rehace al cambiar el tamaño. */
  /* Los píxeles se leen de una copia SIN `srcset`: con srcset,
     `naturalWidth` viene corregido por la densidad elegida —en una
     ventana de 2560 el archivo de 1392 dice medir ~2545— y el recorte
     salía con las coordenadas mal (solo cubría el 54% izquierdo). */
  let fuente = null;
  const construir = () => {
    if(!fuente || !fuente.naturalWidth) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    lienzo.width = Math.round(innerWidth * dpr);
    lienzo.height = Math.round(innerHeight * dpr);
    C = caja();
    const cols = Math.max(110, Math.min(260, Math.round(C.w / 8)));
    const filas = Math.max(1, Math.round(cols * C.h / C.w));
    celda = C.w / cols;

    const nw = fuente.naturalWidth, nh = fuente.naturalHeight;
    const k = Math.max(C.w / nw, C.h / nh), sw = C.w / k, sh = C.h / k;
    const [ax, ay] = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map(v => parseFloat(v) / 100);
    const c = document.createElement('canvas'); c.width = cols; c.height = filas;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(fuente, (nw - sw) * (isNaN(ax) ? .5 : ax), (nh - sh) * (isNaN(ay) ? .5 : ay), sw, sh, 0, 0, cols, filas);
    const px = x.getImageData(0, 0, cols, filas).data;

    const datos = [];
    for(let j = 0; j < filas; j++) for(let i = 0; i < cols; i++){
      const o = (j * cols + i) * 4, a = px[o + 3] / 255;
      if(a < .08) continue;           // lo transparente no es obra
      datos.push((i + .5) / cols, (j + .5) / filas, px[o] / 255, px[o + 1] / 255, px[o + 2] / 255, a, Math.random());
    }
    n = datos.length / 7;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(datos), gl.STATIC_DRAW);
    listo = true; ultimoP = -1;
  };

  const pintar = () => {
    if(!listo) return;
    const alto = innerHeight;
    const p = Math.min(1, Math.max(0, scrollY / (alto * 0.85)));
    alAvanzar(p);
    if(p === ultimoP) return;
    ultimoP = p;
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    lienzo.style.visibility = p <= 0 || p >= 1 ? 'hidden' : 'visible';
    if(p <= 0 || p >= 1) return;
    gl.useProgram(programa);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const at = (nombre, tam, off) => { const l = gl.getAttribLocation(programa, nombre); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, tam, gl.FLOAT, false, 28, off); };
    at('a_uv', 2, 0); at('a_col', 4, 8); at('a_r', 1, 24);
    gl.uniform2f(u.res, innerWidth, alto);
    gl.uniform4f(u.caja, C.x, C.y, C.w, C.h);
    gl.uniform1f(u.scroll, scrollY);
    gl.uniform1f(u.p, p);
    gl.uniform1f(u.celda, celda);
    gl.uniform1f(u.dpr, dpr);
    gl.drawArrays(gl.POINTS, 0, n);
  };

  let pendiente = false;
  const pedir = () => { if(pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; pintar(); }); };
  const arrancar = () => {
    fuente = new Image();
    fuente.onload = () => { construir(); pintar(); };
    fuente.src = img.currentSrc || img.src;   // ya está en caché
  };
  if(img.complete && img.naturalWidth) arrancar(); else img.addEventListener('load', arrancar, { once: true });
  addEventListener('scroll', pedir, { passive: true });
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { construir(); pintar(); }, 150); });
  return lienzo;
}
