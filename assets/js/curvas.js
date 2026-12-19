/* ============================================================
   EL EDITOR DE CURVAS DEL RIG *(3 dic 2026, idea de Israel)*

   Al lado de cada clip del rig, sus curvas: lo que se anima y cómo
   responde el rig, con una línea de reproducción clavada al vídeo.
   Cuando el T-800 baja, la curva de cada rodilla sube en ese mismo
   fotograma.

   NINGÚN NÚMERO ES INVENTADO. Salen de `assets/datos/t800-rig.json`, que
   escribe `maya/curvas_rig_t800.py` leyendo la escena que rindió los
   clips, fotograma a fotograma. Un lead que sepa de rigging nota una
   curva dibujada a mano.

   Cada curva va NORMALIZADA a su propio rango, como el botón "Normalize"
   de un editor de curvas: grados y centímetros no comparten eje. Con
   un suelo de rango por unidad, para que el deslizamiento del pie
   —0,004 mm— se vea como lo que es, una línea plana, y no como ruido
   ampliado a toda la altura.

   La sincronía la lleva el vídeo: cada fotograma se lee su `currentTime`
   y de ahí sale el frame. No hay un segundo reloj que se separe.
   ============================================================ */

const COLORES = {
  /* El blanco es el del clip: el control animado sale en blanco de
     selección mientras se mueve. */
  papel:  '#F3F1EC',
  acento: '#FF8A2B',
  /* Izquierda azul y derecha roja, como los controles del rig en Maya
     —L_index01_CTL y R_index01_CTL—, que ya son los tonos claros que se
     leen sobre oscuro. */
  azul:   '#64DCFF',
  rojo:   '#FFB0B0',
  azul2:  '#64DCFF',
  rojo2:  '#FFB0B0',
  mute:   '#85837C'
};
const DISCONTINUA = new Set(['azul2', 'rojo2']);
const SUELO = { 'cm':1, 'mm':1, '°':5 };

const cache = new Map();
export function cargarCurvas(url){
  if(!cache.has(url)) cache.set(url, fetch(url).then(r => r.json()));
  return cache.get(url);
}

const fmt = (v, u) => {
  const d = u === 'mm' ? 3 : (u === 'cm' ? 2 : 1);
  const s = v.toFixed(d);
  return (s === '-0.0' || s === '-0.00' || s === '-0.000' ? s.slice(1) : s);
};

/* Pinta el panel y devuelve `{ fotograma(f) }`. */
export function montarCurvas(contenedor, clip, fps, video){
  const canales = clip.canales;
  const n = canales[0].datos.length;

  const rango = canales.map(c => {
    let lo = Math.min(...c.datos), hi = Math.max(...c.datos);
    const suelo = SUELO[c.unidad] || 1;
    if(hi - lo < suelo){ const m = (hi + lo) / 2; lo = Math.min(lo, m - suelo / 2); hi = lo + suelo; if(c.unidad === 'mm'){ lo = 0; hi = suelo; } }
    return [lo, hi];
  });

  const grupo = (tipo, titulo) => `
    <li class="curvas__grupo mono">${titulo}</li>
    ${canales.map((c, i) => c.tipo !== tipo ? '' : `
      <li class="curvas__canal" data-i="${i}" tabindex="0">
        <i class="curvas__muestra${DISCONTINUA.has(c.color) ? ' curvas__muestra--discontinua' : ''}" style="--c:${COLORES[c.color]}"></i>
        <span class="curvas__nombre mono">${c.nodo}<b>.${c.canal}</b></span>
        <span class="curvas__valor mono" data-v="${i}">0</span>
        <span class="curvas__unidad mono">${c.unidad}</span>
      </li>`).join('')}`;

  contenedor.innerHTML = `
    <div class="curvas__regla mono" aria-hidden="true">
      <span>Frame <b data-frame>${String(clip.desde).padStart(3, '0')}</b></span>
      <span>${clip.desde}–${clip.desde + n - 1} · ${fps} fps</span>
    </div>
    <canvas class="curvas__lienzo" aria-hidden="true"></canvas>
    <ul class="curvas__lista">
      ${grupo('control', 'Keyed')}
      ${grupo('respuesta', 'Rig response')}
    </ul>`;

  const lienzo = contenedor.querySelector('canvas');
  const ctx = lienzo.getContext('2d');
  const valores = [...contenedor.querySelectorAll('[data-v]')];
  const rotFrame = contenedor.querySelector('[data-frame]');
  let resaltado = -1, ultimo = -1, w = 0, h = 0, dpr = 1;

  /* Pasar por un canal lo resalta y apaga los demás. */
  contenedor.addEventListener('pointerover', e => {
    const li = e.target.closest('[data-i]');
    resaltado = li ? +li.dataset.i : -1; ultimo = -1;
  });
  contenedor.addEventListener('pointerleave', () => { resaltado = -1; ultimo = -1; });
  contenedor.addEventListener('focusin', e => {
    const li = e.target.closest('[data-i]'); if(li){ resaltado = +li.dataset.i; ultimo = -1; }
  });
  contenedor.addEventListener('focusout', () => { resaltado = -1; ultimo = -1; });

  function ajustar(){
    dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = lienzo.clientWidth, ch = lienzo.clientHeight;
    if(!cw || !ch) return false;
    if(cw !== w || ch !== h){
      w = cw; h = ch;
      lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
      ultimo = -1;
    }
    return true;
  }

  function pintar(f){
    if(!ajustar()) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 6, r: 6, t: 18, b: 8 };
    const gw = w - pad.l - pad.r, gh = h - pad.t - pad.b;
    const X = i => pad.l + gw * i / (n - 1);

    /* La regla: una marca cada 12 frames, medio segundo, con su número. */
    ctx.font = `${10 * 1.1}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    for(let i = 0; i < n; i += 12){
      const x = Math.round(X(i)) + .5;
      ctx.strokeStyle = 'rgba(243,241,236,.07)';
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
      ctx.fillStyle = 'rgba(133,131,124,.8)';
      if(x + 22 < w) ctx.fillText(String(clip.desde + i), x + 3, 3);
    }
    for(const y of [0, .5, 1]){
      const yy = Math.round(pad.t + gh * y) + .5;
      ctx.strokeStyle = y === .5 ? 'rgba(243,241,236,.05)' : 'rgba(243,241,236,.1)';
      ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(w - pad.r, yy); ctx.stroke();
    }

    /* Las curvas, el control encima de todo. */
    const orden = canales.map((_, i) => i).reverse();
    for(const i of orden){
      const c = canales[i], [lo, hi] = rango[i];
      const Y = v => pad.t + gh * (1 - (v - lo) / (hi - lo));
      const apagada = resaltado >= 0 && resaltado !== i;
      ctx.globalAlpha = apagada ? .14 : (c.tipo === 'control' ? 1 : .85);
      ctx.strokeStyle = COLORES[c.color];
      ctx.lineWidth = (resaltado === i ? 2.2 : (c.tipo === 'control' ? 1.8 : 1.3));
      ctx.setLineDash(DISCONTINUA.has(c.color) ? [4, 3] : []);
      ctx.beginPath();
      c.datos.forEach((v, k) => k ? ctx.lineTo(X(k), Y(v)) : ctx.moveTo(X(k), Y(v)));
      ctx.stroke();
      /* El punto de cada curva en el fotograma actual. */
      if(!apagada){
        ctx.setLineDash([]);
        ctx.fillStyle = COLORES[c.color];
        ctx.beginPath(); ctx.arc(X(f), Y(c.datos[f]), resaltado === i ? 3.2 : 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1; ctx.setLineDash([]);

    /* La línea de reproducción, ámbar como el timecode del corto. */
    const xp = Math.round(X(f)) + .5;
    ctx.strokeStyle = '#FF8A2B'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xp, pad.t - 4); ctx.lineTo(xp, h - pad.b); ctx.stroke();
    ctx.fillStyle = '#FF8A2B';
    ctx.beginPath(); ctx.moveTo(xp - 4, pad.t - 8); ctx.lineTo(xp + 4, pad.t - 8); ctx.lineTo(xp, pad.t - 3); ctx.fill();
  }

  function fotograma(f){
    f = Math.max(0, Math.min(n - 1, f));
    if(f === ultimo) return;
    ultimo = f;
    pintar(f);
    rotFrame.textContent = String(clip.desde + f).padStart(3, '0');
    valores.forEach(el => {
      const c = canales[+el.dataset.v];
      el.textContent = fmt(c.datos[f], c.unidad);
    });
  }

  /* Bucle propio, solo con el panel en pantalla. El fotograma sale del
     vídeo: `currentTime × fps`, redondeado hacia abajo. */
  let raf = 0, visible = false;
  const paso = () => {
    raf = 0;
    if(video && video.readyState >= 1) fotograma(Math.floor(video.currentTime * fps + 1e-3) % n);
    else fotograma(0);
    if(visible) raf = requestAnimationFrame(paso);
  };
  if('IntersectionObserver' in window){
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if(visible && !raf) raf = requestAnimationFrame(paso);
    }, { rootMargin:'10% 0px' }).observe(contenedor);
  }else{ visible = true; paso(); }
  addEventListener('resize', () => { ultimo = -1; if(!raf) raf = requestAnimationFrame(paso); });
  fotograma(0);
  return { fotograma };
}
