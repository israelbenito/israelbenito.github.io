import { reducido } from './comun.js';
import { montarBichos } from './bichos.js';

/* =========================================================
   LA PANDILLA DEL ABOUT
   Los muñecos de `bichos.js` andando al pie del capítulo, y su
   lazo con la lista de programas: al pasar por "Maya" en la
   lista, el suyo salta y saluda; al señalar un muñeco, se
   enciende su nombre. Ese lazo es lo que hace que estén aquí
   por algo y no sean un adorno suelto.

   LLEVA SU PROPIO CONTEXTO WebGL, y por eso se crea tarde —al
   acercarse al capítulo, no al cargar la home— y no dibuja nada
   si no se ve.

   Con `prefers-reduced-motion` se pinta UN fotograma, despiertos
   y quietos. En táctil no hay cursor: un toque cerca de uno hace
   que salude.
   ========================================================= */

/* Lo que cabe a lo alto, en unidades de los muñecos. En estrecho cabe más
   —o sea, salen más pequeños—: con 1,62 no tenían sitio y uno llegaba a
   pasarse 78 s casi en el mismo sitio (medido simulando 10 min). */
const ALTO = 1.62, ALTO_ESTRECHO = 2.02;
const SUELO = 0.10;           // aire entre los pies y la línea
const LEJOS = 26, PICADO = 0.09;

export function montarPandilla(lienzo, lista){
  if(!lienzo) return;
  const no = () => lienzo.classList.add('pandilla--no');
  if(!window.THREE || !('IntersectionObserver' in window)) return no();

  /* Dos vigilantes: uno lejano que construye y otro que pone en marcha. */
  const o = new IntersectionObserver(([e]) => {
    if(!e.isIntersecting) return;
    o.disconnect();
    try{ construir(lienzo, lista); }
    catch(err){ console.warn('los muñecos no se montan —', err.message); no(); }
  }, { rootMargin:'700px 0px' });
  o.observe(lienzo);
}

function construir(lienzo, lista){
  const T = THREE;
  const r = new T.WebGLRenderer({ canvas:lienzo, alpha:true, antialias:true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(4, 10, 1, 60);
  escena.add(new T.AmbientLight(0xC9D2E0, 0.35));
  const sol = new T.DirectionalLight(0xFFD2A0, 0.7); sol.position.set(-3, 5, 6); escena.add(sol);

  let w = 0, h = 0, alto = ALTO;
  function medir(){
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    if(!W || !H || (W === w && H === h)) return false;
    w = W; h = H;
    r.setSize(w, h, false);
    alto = w / h < 4 ? ALTO_ESTRECHO : ALTO;
    const y = alto / 2 - SUELO;
    camara.aspect = w / h;
    camara.fov = 2 * Math.atan(alto / 2 / LEJOS) * 180 / Math.PI;
    camara.position.set(0, y + LEJOS * PICADO, LEJOS);
    camara.lookAt(0, y, 0);
    camara.updateProjectionMatrix(); camara.updateMatrixWorld();
    return true;
  }
  medir();

  /* El puntero, en px de la ventana; la caja del lienzo se lee una vez por
     fotograma y solo mientras se ve. */
  let raton = null, caja = null, toque = 0;
  addEventListener('pointermove', (e) => { if(e.pointerType !== 'touch') raton = [e.clientX, e.clientY]; }, { passive:true });
  addEventListener('pointerdown', (e) => { if(e.pointerType === 'touch'){ raton = [e.clientX, e.clientY]; toque = 1.6; } }, { passive:true });
  document.documentElement.addEventListener('pointerleave', (e) => { if(e.pointerType !== 'touch') raton = null; });

  /* Se despiertan del centro hacia fuera, al verse la franja. */
  let vivo = -1;
  const mats = [];
  const luzEn = (p) => reducido ? 1 : vivo < 0 ? 0 : Math.max(0, Math.min(1, (vivo - 0.2 - Math.abs(p.x) * 0.09) / 0.35));

  const medio = alto / 2 * camara.aspect;
  const pandilla = montarBichos(escena, {
    camara, luzEn, quieto:reducido, espejo:false,
    cuantos: medio < 4 ? 3 : 5, ancho:medio, fondo:0.36, tramo:4.5, cerca:64, orilla:0.5,
    registrar(m, pos){ mats.push({ m, pos, base:m.emissiveIntensity }); },
    cursor(){ return raton && caja ? { x:raton[0] - caja.left, y:raton[1] - caja.top } : null; },
    tamano(){ return { w, h }; }
  });

  function encender(){ for(const x of mats) x.m.emissiveIntensity = x.base * (0.12 + 0.36 * luzEn(x.pos)); }

  if(reducido){
    const pintar = () => { r.render(escena, camara); };
    encender();
    for(let i=0;i<40;i++) pandilla.mover(0.03, true);
    pintar();
    new ResizeObserver(() => { if(medir()) pintar(); }).observe(lienzo);
    return;
  }

  /* ---- el lazo con la lista ---- */
  const nombres = {};
  for(const li of lista.querySelectorAll('[data-bicho]')){
    const n = li.dataset.bicho;
    if(!pandilla.nombres.includes(n)) continue;
    nombres[n] = li;
    li.addEventListener('pointerenter', () => { li.classList.add('vivo'); pandilla.llamar(n); });
    li.addEventListener('pointerleave', () => { li.classList.remove('vivo'); pandilla.soltar(n); });
  }
  let senalado = null;
  function senalar(n){
    if(n === senalado) return;
    if(senalado && nombres[senalado]) nombres[senalado].classList.remove('vivo');
    if(n && nombres[n]) nombres[n].classList.add('vivo');
    senalado = n;
  }

  let id = 0, antes = 0;
  function fotograma(ahora){
    id = requestAnimationFrame(fotograma);
    /* Nunca negativo: la hora del fotograma puede ir unas milésimas por
       detrás de `performance.now()`, y el contador no arrancaba. */
    const dt = Math.max(0, Math.min(0.05, (ahora - antes) / 1000)); antes = ahora;
    if(vivo >= 0) vivo += dt;
    if(toque > 0 && (toque -= dt) <= 0) raton = null;
    caja = lienzo.getBoundingClientRect();
    encender();
    pandilla.mover(dt, true);
    senalar(pandilla.senalado());
    r.render(escena, camara);
  }
  new ResizeObserver(medir).observe(lienzo);
  new IntersectionObserver(([e]) => {
    if(e.isIntersecting && !id){ antes = performance.now(); id = requestAnimationFrame(fotograma); }
    else if(!e.isIntersecting && id){ cancelAnimationFrame(id); id = 0; senalar(null); }
    if(e.intersectionRatio > 0.6 && vivo < 0) vivo = 0;
  }, { threshold:[0, 0.65] }).observe(lienzo);
}
