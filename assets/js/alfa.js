/* =========================================================
   VÍDEO CON ALFA APILADO
   *(3 dic 2026)* Los vídeos del T-800 —turntable y rig— traen la
   transparencia en el propio fotograma: la mitad de ARRIBA es el
   color y la de ABAJO el alfa en gris. H.264 no tiene canal alfa, y
   el WebM que sí lo tiene no lo reproduce Safari; esto va en todos,
   iPhone incluido, con un solo MP4. Lo explica el LEEME de los
   masters, y la receta que los genera está en `derivados.ps1`.

   El `<video>` no se ve: se reproduce escondido y cada fotograma se
   sube a una textura y se pinta en un lienzo WebGL, que junta las dos
   mitades. El color NO viene premultiplicado, así que el shader lo
   multiplica y el contexto va con `premultipliedAlpha:true`.

   UN LIENZO POR BLOQUE, NO POR VÍDEO. El turntable son tres vídeos —
   beauty, wireframe y checker— y se pintan en el mismo lienzo
   cambiando de textura: un móvil se queda sin contextos WebGL mucho
   antes que sin vídeos, y así además el cambio de pase es un fundido
   dentro del shader, sin dos capas encima que se descuadren.

   EL BEAUTY ES EL RELOJ. Los demás pases se piden en cuanto el beauty
   puede reproducirse, y giran con él desde ese momento, arrimándose
   por velocidad (ver `sincronizar`). Al pulsar un botón el robot sigue
   girando y solo cambia la piel: un fundido entre dos texturas que ya
   están en el mismo fotograma.

   Sin WebGL devuelve `null` y quien lo llama esconde el bloque: la
   página sigue entera, solo sin ese acto.
   ========================================================= */

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

/* `uv.y` va de 0 arriba a 1 abajo, y la textura se sube sin voltear: la
   fila 0 es la de arriba del vídeo. El color está en [0, .5] y su alfa
   justo media textura más abajo. */
const FRAG = `
precision mediump float;
varying vec2 uv;
uniform sampler2D a, b;
uniform float mezcla;
vec4 leer(sampler2D t){
  vec3 c = texture2D(t, vec2(uv.x, uv.y * .5)).rgb;
  float al = texture2D(t, vec2(uv.x, uv.y * .5 + .5)).r;
  return vec4(c * al, al);
}
void main(){ gl_FragColor = mix(leer(a), leer(b), mezcla); }`;

const FUNDIDO = 320;   // ms, el mismo .32s del visor de imágenes

/* fuentes: { clave: url, ... } — la primera es el reloj y la que se ve
   al empezar. */
export function montarAlfa(lienzo, fuentes, { quieto = false, alEntrar = null, cache = 0 } = {}){
  const gl = lienzo.getContext('webgl', { alpha:true, premultipliedAlpha:true, antialias:false });
  if(!gl) return null;

  const prog = gl.createProgram();
  for(const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]){
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src); gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const locP = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(locP);
  gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'a'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'b'), 1);
  const locMezcla = gl.getUniformLocation(prog, 'mezcla');
  gl.clearColor(0, 0, 0, 0);

  /* ---- Los vídeos ----
     Escondidos pero EN EL DOCUMENTO: fuera de él, algunos navegadores
     móviles no decodifican. Mudos y `playsinline`, que es lo único que
     deja reproducir sin que el visitante pulse nada. */
  const claves = Object.keys(fuentes);
  const pistas = {};
  for(const k of claves){
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'none';
    v.className = 'alfa__fuente';
    v.setAttribute('aria-hidden', 'true');
    lienzo.after(v);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    pistas[k] = { v, tex, url:fuentes[k], lista:false };
  }
  const reloj = pistas[claves[0]];

  let visible = false;
  /* Pausado por el visitante, con el botón de la barra del visor. */
  let parado = false;
  let actual = reloj, saliente = null, t0 = 0;
  let raf = 0;

  const cargar = (p) => {
    if(p.v.src) return;
    p.v.preload = 'auto';
    p.v.src = p.url;
  };
  const listo = (p) => p.v.readyState >= 2;

  const reproducir = (p) => {
    if(quieto || !visible || parado) return;
    const r = p.v.play();
    if(r && r.catch) r.catch(() => {});
  };

  /* LA DISTANCIA AL RELOJ, con signo y por el lado corto del bucle: en la
     costura, 5,98 y 0,01 están a 0,03 s y no a 5,97. Positiva si el pase
     va por delante. */
  const desfase = (p) => {
    const dur = reloj.v.duration || 0;
    let d = p.v.currentTime - reloj.v.currentTime;
    if(dur){ d = ((d % dur) + dur * 1.5) % dur - dur / 2; }
    return d;
  };

  /* *(3 dic 2026, revisado tras verlo Israel)* LOS PASES NO SE SINCRONIZAN
     SALTANDO. La primera versión recolocaba el pase con `currentTime` cada
     vez que se separaba dos fotogramas, y en un Chrome de verdad eso era
     un bucle: el salto tardaba —el vídeo tenía un solo fotograma clave—,
     el beauty seguía girando, había que saltar otra vez... y el pase se
     quedaba buscando, quieto o sin cargar. En la prueba automática iba
     rápido y no se vio.

     Ahora los TRES GIRAN A LA VEZ desde que la sección está en pantalla,
     y cada pase se arrima al reloj cambiando un pelo su velocidad, como
     dos músicos que se escuchan: 0,85× si va por delante, 1,15× si va por
     detrás. Solo si se han ido de verdad —un cuarto de segundo, al llegar
     o al volver de una pestaña— se salta, y una sola vez: el vídeo lleva
     ahora un fotograma clave cada medio segundo (`g=12` en
     derivados.ps1), así que el salto es inmediato.

     Así cambiar de pase NO ESPERA A NADA: el pase ya está girando en el
     mismo sitio, y el botón solo cruza las dos texturas. */
  function sincronizar(){
    if(quieto || !listo(reloj)) return;
    for(const k of claves){
      const p = pistas[k];
      if(p === reloj || !listo(p) || p.v.seeking) continue;
      /* En pausa no hay velocidad que ajustar: el pase se planta en el
         fotograma del reloj. */
      if(parado){
        if(Math.abs(desfase(p)) > 1 / 96) p.v.currentTime = reloj.v.currentTime;
        continue;
      }
      const d = desfase(p);
      if(Math.abs(d) > 0.25){
        p.v.currentTime = (reloj.v.currentTime + 0.03) % (p.v.duration || 1);
        p.v.playbackRate = 1;
      }else{
        p.v.playbackRate = Math.min(1.15, Math.max(0.85, 1 - d * 3));
      }
    }
  }

  /* Un pase está listo para enseñarse cuando tiene fotograma y va a menos
     de dos fotogramas del reloj. */
  const enSitio = (p) => p === reloj || quieto || parado
    ? listo(p) && !p.v.seeking
    : listo(p) && !p.v.seeking && Math.abs(desfase(p)) < 2 / 24;

  function subir(p, unidad){
    gl.activeTexture(unidad === 0 ? gl.TEXTURE0 : gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, p.tex);
    if(p === reloj && fija){
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fija);
      p.lista = true;
    }else if(listo(p)){
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p.v);
      p.lista = true;
    }
  }

  /* El lienzo mide lo que su caja en píxeles de pantalla. */
  function ajustar(){
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(lienzo.clientWidth * dpr), h = Math.round(lienzo.clientHeight * dpr);
    if(w && h && (lienzo.width !== w || lienzo.height !== h)){
      lienzo.width = w; lienzo.height = h;
    }
  }

  /* El pase pedido que todavía no ha llegado. Se queda aquí hasta que
     esté en sitio, y entonces entra: el botón ya está marcado y el
     fundido arranca solo, sin que nadie tenga que volver a pulsar. */
  let pendiente = null;

  function entrar(p){
    pendiente = null;
    const k = claves.find(c => pistas[c] === p);
    if(alEntrar) alEntrar(k);
    if(p === actual) return;
    saliente = actual;
    actual = p;
    t0 = performance.now();
  }

  function pintar(now){
    raf = 0;
    sincronizar();
    if(pendiente && enSitio(pendiente)) entrar(pendiente);

    ajustar();
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    let m = 1;
    if(saliente){
      m = Math.min(1, (now - t0) / FUNDIDO);
      if(m >= 1) saliente = null;
    }
    /* Fuera de un fundido solo se sube UNA textura: la unidad 0 se
       queda con lo que tuviera, y con mezcla 1 no pesa nada. */
    if(saliente) subir(saliente, 0);
    subir(actual, 1);
    if(actual.lista || (saliente && saliente.lista)){
      gl.uniform1f(locMezcla, saliente ? m : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if((visible && !quieto) || saliente || pendiente) raf = requestAnimationFrame(pintar);
  }
  const pedir = () => { if(!raf) raf = requestAnimationFrame(pintar); };

  for(const k of claves){
    const v = pistas[k].v;
    v.addEventListener('loadeddata', pedir);
    v.addEventListener('seeked', pedir);
  }

  /* LA PRECARGA: en cuanto el beauty puede reproducirse, se piden los
     otros pases, para que estén girando ANTES de que alguien pulse. Se
     espera al beauty para no quitarle ancho de banda a lo que se ve. */
  reloj.v.addEventListener('canplay', () => {
    for(const k of claves){
      const p = pistas[k];
      if(p === reloj) continue;
      cargar(p);
      reproducir(p);
    }
  }, { once:true });

  /* Con el vídeo quieto (reduced-motion) un pase recién cargado se coloca
     en el fotograma del reloj, que no se mueve. */
  if(quieto){
    for(const k of claves){
      const p = pistas[k];
      if(p === reloj) continue;
      p.v.addEventListener('loadeddata', () => { p.v.currentTime = reloj.v.currentTime; }, { once:true });
    }
  }

  function pase(k){
    const p = pistas[k];
    if(!p) return;
    cargar(p);
    reproducir(p);
    if(enSitio(p)) entrar(p);
    else pendiente = p;
    pedir();
  }

  /* Se carga al acercarse y se para al salir de pantalla. Al volver, la
     sincronía recoloca lo que se haya separado. */
  function mirar(si){
    visible = si;
    if(si){
      cargar(reloj);
      for(const k of claves) if(pistas[k].v.src) reproducir(pistas[k]);
      pedir();
    }else{
      for(const k of claves) pistas[k].v.pause();
    }
  }

  if('IntersectionObserver' in window){
    new IntersectionObserver(([e]) => mirar(e.isIntersecting),
      { rootMargin:'25% 0px' }).observe(lienzo);
  }else{
    mirar(true);
  }

  /* LA CACHÉ PARA ARRASTRAR *(3 dic 2026, lo vio Israel: "no sale la
     animación en el momento")*. Un vídeo parado tarda entre 100 y 540 ms
     en colocarse en un fotograma —medido: arrastrando 2,6 s se pintaban
     13—, así que la línea de tiempo no puede pedírselo al vídeo cada vez.

     Mientras el clip suena la primera vuelta, cada fotograma se guarda
     como un JPEG pequeño (≤720 px de ancho, el par color+alfa entero: el
     shader lo lee igual). Arrastrando se pinta de ahí, que tarda unos ms;
     a la vez se coloca el vídeo, y cuando llega al fotograma pedido su
     imagen buena sustituye a la copia. Solo con `cache: fps`. */
  const almacen = new Map();
  let fija = null, buscado = -1;
  if(cache && 'requestVideoFrameCallback' in HTMLVideoElement.prototype){
    const lc = document.createElement('canvas');
    const cx = lc.getContext('2d');
    const guardar = (now, md) => {
      const v = reloj.v;
      if(!v.paused && v.videoWidth){
        const f = Math.floor(md.mediaTime * cache + 1e-3);
        if(!almacen.has(f)){
          const w = Math.min(v.videoWidth, 720);
          lc.width = w; lc.height = Math.round(v.videoHeight * w / v.videoWidth);
          cx.drawImage(v, 0, 0, lc.width, lc.height);
          almacen.set(f, null);
          lc.toBlob(b => { if(b) almacen.set(f, b); else almacen.delete(f); }, 'image/jpeg', .86);
        }
      }
      v.requestVideoFrameCallback(guardar);
    };
    reloj.v.requestVideoFrameCallback(guardar);
  }
  const soltarFija = () => { if(fija){ if(fija.close) fija.close(); fija = null; } };
  reloj.v.addEventListener('seeked', () => {
    if(buscado < 0 || !cache) return;
    const f = Math.floor(reloj.v.currentTime * cache + 1e-3);
    if(f !== buscado) reloj.v.currentTime = (buscado + .5) / cache;
    else{ soltarFija(); pedir(); }
  });
  function ver(f){
    buscado = f;
    const b = almacen.get(f);
    if(b) createImageBitmap(b).then(bm => {
      if(buscado !== f){ bm.close(); return; }
      soltarFija(); fija = bm; pedir();
    }).catch(() => {});
    if(!reloj.v.seeking) ir((f + .5) / cache);
  }

  /* La barra del visor *(3 dic 2026)*: pausa y salto a un segundo.
     Mueven el reloj; los pases lo siguen solos por `sincronizar`. */
  function pausar(si){
    parado = si;
    if(!si){ buscado = -1; soltarFija(); }
    for(const k of claves){
      const p = pistas[k];
      if(si) p.v.pause();
      else if(p.v.src) reproducir(p);
    }
    pedir();
  }
  function ir(t){
    if(!reloj.v.duration) return;
    reloj.v.currentTime = Math.max(0, Math.min(reloj.v.duration - 1e-3, t));
    pedir();
  }

  return { pase, pausar, ir, ver: cache ? ver : null, reloj: reloj.v, get parado(){ return parado; } };
}
