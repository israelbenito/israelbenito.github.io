/* =========================================================
   EL RECORRIDO CONDUCIDO POR EL SCROLL *(18 dic 2026, idea de Israel)*
   El vuelo de cámara de La casa del herrero a pantalla completa: la
   sección se queda clavada y, mientras bajas, la cámara avanza. Subes, y
   vuelve.

   CHOCA CON UNA REGLA DEL BRIEF, y se hizo con el aviso delante: dos veces
   se retiró un gesto así —el tren y la portada que encogía— porque "el
   scroll no bajaba la página, alimentaba una animación". Aquí es
   exactamente eso, por decisión de Israel. Lo que lo hace soportable: es
   corto (lo que dura `--pista`), y la barra y el contador dicen en todo
   momento cuánto falta.

   NO ES UN <video>. Un vídeo saltando a cada evento de scroll llega tarde
   a cada salto —se aprendió con el turntable del T-800—, y aquí el scroll
   va y viene sin parar. Son 144 imágenes pintadas en un lienzo.

   SE DESCARGAN AL ACERCARSE y ESCALONADAS: primero una de cada ocho,
   luego una de cada cuatro, de cada dos, y el resto. Con la primera
   pasada (18 imágenes) ya se puede recorrer entero; mientras faltan, se
   pinta la más cercana que haya llegado. Talla de 960 en pantallas
   pequeñas y de 1920 en las grandes.

   LO QUE LO HACE FLUIDO *(18 dic 2026, segunda vuelta: Israel, "va a
   tirones y al parar salta uno o dos frames")*. Dos cosas, medidas:

   1. UNA <img> SE DESCODIFICA OTRA VEZ CADA VEZ QUE SE PINTA. Medido a
      2560: 20 ms por fotograma, y una pantalla da 16,7. De ahí los
      tirones, y el salto al parar era ese retraso poniéndose al día.
      Con `createImageBitmap` la imagen queda descodificada (7,5 ms
      medidos, lectura del lienzo incluida). Pero descodificadas pesan
      8 MB cada una a 1920 —1,2 GB las 144—, así que solo se guardan las
      de una VENTANA alrededor de la actual, más larga hacia donde vas,
      y las que salen se liberan con `close()`.
   2. EL FOTOGRAMA QUE SE VE NO SALTA AL QUE PIDE EL SCROLL: se acerca
      a él cada pantalla, recorriendo los de en medio, con una frenada
      exponencial que nunca se pasa. Un giro brusco de rueda se ve como
      un movimiento de cámara y no como un corte, y al soltar se posa.

   Y AL SCROLLEAR RÁPIDO SE PETABA *(tercera vuelta, mismo día)*: el
   scroll dejaba atrás la ventana de descodificadas, no había imagen
   para el fotograma pedido y se quedaba uno viejo hasta que saltaba.
   Dos arreglos más:
   3. UNA COPIA PEQUEÑA DE LOS 144, DESCODIFICADA (768 de ancho, 480 en
      estrecho; ~190 MB y ~75 MB). Sale de las mismas imágenes, sin
      descargar nada. Rápido se pinta la pequeña —en movimiento no se
      nota— y siempre es EL fotograma pedido; al frenar entra la nítida.
   4. UN TOPE DE VELOCIDAD: el fotograma visto avanza como mucho 3 por
      pantalla. Un golpe fuerte de rueda acelera la cámara, no corta.
   ========================================================= */

/* Desde el x2 con RIFE (287 fotogramas, uno inventado entre cada dos del
   render) el TOPE va a 6: la misma velocidad de cámara que los 3 de antes.
   `PASO_ORIGINAL` = 2: los originales son los pares (0, 2, 4…). */
const DELANTE = 14, DETRAS = 6, SEGUIR = 0.28, TOPE = 6, PASO_ORIGINAL = 2;

/* LOS DOS REMANSOS *(18 dic 2026, Israel: "aunque scrollee como un loco,
   que no vaya rápido")*. No se frena el scroll —eso se lee como una
   página rota y no alcanza al dedo ni al teclado—: la pista pasó de 3 a
   4,5 pantallas, y luego a 8 (Israel, al ritmo de la referencia de
   diegogil3d: 326 fotogramas en ~9,8), así que el mismo gesto mueve menos la cámara, y la
   cámara recorre los 144 fotogramas entre el 5 y el 88% de la pista. En
   el 12% del final la sección sigue clavada en el último: con el tope de
   3 fotogramas por pantalla, la animación puede ir por detrás del
   scroll, y ese tramo es lo que le da tiempo a llegar antes de que la
   sección se suelte. El 5% del principio, lo mismo al subir. */
const INICIO = 0.05, FIN = 0.88;

/* EL VISOR ENMARCADO Y LAS ZONAS *(18 dic 2026, Israel, con la
   referencia de diegogil3d.com/trabajo/disaster-day, "Interiores de la
   nave")*. Antes iba a sangre; ahora la caja fija se clava DEBAJO de la
   barra (`--arriba`, medido) y dentro va un marco con filete y escuadras,
   con los datos encima y la barra de tiempo debajo, fuera de la imagen.
   Abajo a la izquierda, sobre la obra, el índice de zonas: la que se ve
   va en ámbar, las pasadas en claro y las que faltan apagadas, y cada una
   es un botón que lleva a su fotograma. El marco es lo que se mide: el
   lienzo y la talla de descarga salen de él, no de la ventana. */
export function montarRecorrido(raiz, { base, fotogramas, fps = 24, sinInventar = [], zonas = [], desplazar = (y) => window.scrollTo({ top: y, behavior: 'smooth' }) }){
  /* Tramos donde RIFE falla (pared que se deforma, 131-141 y 207-229):
     ahí los inventados no se pintan, se usa el original de al lado. */
  const malo = (i) => i % 2 === 1 && sinInventar.some(([a, b]) => i >= a && i <= b);
  const pista = raiz.querySelector('.recorrido__pista');
  const fija = raiz.querySelector('.recorrido__marco') || raiz.querySelector('.recorrido__fija');
  const caja = raiz.querySelector('.recorrido__fija');
  const lis = [...raiz.querySelectorAll('.recorrido__zonas li')];
  const lienzo = raiz.querySelector('.recorrido__lienzo');

  /* Lo que mide la barra de navegación: ahí se clava la caja. */
  let arriba = 0;
  const medirArriba = () => {
    const nav = document.querySelector('.nav');
    arriba = nav ? Math.round(nav.getBoundingClientRect().height) : 0;
    caja.style.setProperty('--arriba', `${arriba}px`);
  };
  medirArriba();
  window.addEventListener('resize', medirArriba);
  /* Lo que se recorre clavado: desde que la pista llega a la barra hasta
     que su final llega al pie de la ventana. */
  const largo = () => pista.offsetHeight - window.innerHeight + arriba;
  lis.forEach(li => li.querySelector('button').addEventListener('click', (e) => {
    const f = +e.currentTarget.dataset.ir;
    const bruto = INICIO + f / (fotogramas - 1) * (FIN - INICIO);
    const y = pista.getBoundingClientRect().top + window.scrollY - arriba + bruto * largo();
    desplazar(Math.round(y));
  }));
  const barra = raiz.querySelector('.recorrido__progreso i');
  const contador = raiz.querySelector('.recorrido__contador b');
  const tiempo = raiz.querySelector('.recorrido__tiempo');
  const ctx = lienzo.getContext('2d', { alpha: false });

  const imgs = new Array(fotogramas).fill(null);   // comprimidas: todas
  const listos = new Map();                         // descodificadas: la ventana
  const pidiendo = new Set();
  const chicas = new Array(fotogramas).fill(null); // descodificadas pequeñas: todas
  const colaChica = [];
  let haciendoChica = 0;
  let talla = 0, objetivo = 0, mostrado = 0, pintado = -1, pintadoNitido = false, sentido = 1, pedido = false, raf = 0;
  let anchoChica = 768, rapido = false;
  /* La pantalla de carga de la entrada directa espera a los gruesos. */
  let avisoGrueso = null, resolverGruesos;
  const promesaGruesos = new Promise(r => { resolverGruesos = r; });

  /* La copia pequeña: dos a la vez, para no quitarle sitio a la nítida. */
  const hacerChicas = () => {
    while(haciendoChica < 2 && colaChica.length){
      const i = colaChica.shift();
      haciendoChica++;
      createImageBitmap(imgs[i], { resizeWidth: anchoChica, resizeQuality: 'medium' })
        .then(bm => { chicas[i] = bm; if(!pintadoNitido || pintado < 0) pedir(); })
        .catch(() => {})
        .finally(() => { haciendoChica--; hacerChicas(); });
    }
  };

  const nombre = (i) => `${base}/${talla}/f${String(i + 1).padStart(3, '0')}.webp`;

  /* ---- Descarga ---- */
  const orden = () => {
    const visto = new Set(), lista = [];
    [8, 4, 2, 1].forEach(paso => {
      for(let i = 0; i < fotogramas; i += paso) if(!visto.has(i)){ visto.add(i); lista.push(i); }
    });
    if(!visto.has(fotogramas - 1)) lista.splice(1, 0, fotogramas - 1);
    return lista;
  };
  const descargar = () => {
    if(pedido) return;
    pedido = true;
    const ancho = fija.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
    talla = ancho > 1100 ? 1920 : 960;
    /* La copia pequeña es SOLO de los originales (los pares): a 576 px de
       los 287 se leía borrosa (Israel). Rápido, los inventados no se ven
       de todas formas. 144 a 768 = ~190 MB, lo mismo que antes de RIFE. */
    anchoChica = talla > 960 ? 768 : 480;
    const cola = orden();
    /* LOS GRUESOS: el primer tramo de la cola —uno de cada 8 y el
       último—, que ya cubre el recorrido entero a saltos. Es lo que
       espera la pantalla de carga al entrar directo (`precargar`). */
    const gruesos = new Set(cola.slice(0, Math.ceil(fotogramas / 8) + ((fotogramas - 1) % 8 ? 1 : 0)));
    const totalGruesos = gruesos.size;
    let bytes = 0;
    const contarGrueso = (i, b) => {
      if(!gruesos.delete(i)) return;
      if(b) bytes += b.size;
      avisoGrueso?.(totalGruesos - gruesos.size, totalGruesos);
      if(!gruesos.size) resolverGruesos({ n: totalGruesos, total: fotogramas, bytes, talla });
    };
    /* LLEGAN COMO ARCHIVO (`blob`), NO COMO <img> *(18 dic 2026, Israel:
       "al fragmentarse la portada se peta un poquito")*. Con <img>, cada
       `createImageBitmap` descodificaba en el HILO PRINCIPAL: 15–30 ms por
       fotograma, y como la descarga arranca al entrar en la página, la
       portada deshaciéndose iba a tirones de ~100 ms cada décima de
       segundo (medido con long-animation-frame). Desde un blob, el
       navegador descodifica fuera del hilo. */
    const siguiente = () => {
      const i = cola.shift();
      if(i === undefined) return;
      let llegado = null;
      fetch(nombre(i)).then(r => r.ok ? r.blob() : Promise.reject())
        .then(b => { llegado = b; imgs[i] = b; if(i % PASO_ORIGINAL === 0) colaChica.push(i); hacerChicas(); ventana(); pedir(); })
        .catch(() => {})
        .finally(() => { contarGrueso(i, llegado); siguiente(); });
    };
    for(let k = 0; k < 6; k++) siguiente();
  };

  /* ---- La ventana de descodificadas ---- */
  const MAXV = Math.max(DELANTE, DETRAS);
  const ventana = () => {
    const c = Math.round(objetivo);
    const desde = Math.max(0, c - (sentido > 0 ? DETRAS : DELANTE));
    const hasta = Math.min(fotogramas - 1, c + (sentido > 0 ? DELANTE : DETRAS));
    for(const [i, bm] of listos) if(i < desde || i > hasta){ bm.close?.(); listos.delete(i); }
    /* RÁPIDO NO SE DESCODIFICA NADA NÍTIDO. Medido con el scroll a tope:
       281 descodificaciones en ~40 pantallas, cada una tirada al salto
       siguiente, y la página a 15 fps. Mientras corre, la copia pequeña;
       al frenar, paso() vuelve a llamar aquí. */
    if(rapido) return;
    /* Primero las más cercanas, en el sentido de la marcha. Cuatro a la
       vez: la descodificación va fuera del hilo principal. */
    const cola = [];
    for(let d = 0; d <= MAXV && cola.length < 4; d++){
      [c + d * sentido, c - d * sentido].forEach(i => {
        if(i >= desde && i <= hasta && imgs[i] && !listos.has(i) && !pidiendo.has(i) && !cola.includes(i)) cola.push(i);
      });
    }
    cola.slice(0, 4 - Math.min(4, pidiendo.size)).forEach(i => {
      pidiendo.add(i);
      createImageBitmap(imgs[i]).then(bm => {
        pidiendo.delete(i);
        if(Math.abs(i - Math.round(objetivo)) > MAXV) bm.close?.();
        else listos.set(i, bm);
        pedir(); ventana();
      }).catch(() => pidiendo.delete(i));
    });
  };

  /* ---- Pintar ---- */
  const medir = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(fija.clientWidth * dpr), h = Math.round(fija.clientHeight * dpr);
    if(w && h && (lienzo.width !== w || lienzo.height !== h)){ lienzo.width = w; lienzo.height = h; pintado = -1; firma = ''; }
    pedir();
  };

  /* El mejor disponible para el fotograma `i`, en este orden: el nítido;
     la copia pequeña del MISMO fotograma; el nítido o la pequeña más
     cercanos; y solo con el lienzo vacío, la imagen comprimida —que
     cuesta descodificar, pero es mejor que no enseñar nada—. El tercer
     valor dice si es nítido: una pequeña se repinta al llegar la buena. */
  const fuente = (i) => {
    if(listos.has(i)) return [i, listos.get(i), true];
    if(chicas[i]) return [i, chicas[i], false];
    for(let d = 1; d < 8; d++){
      for(const j of [i - d, i + d]){
        if(listos.has(j)) return [j, listos.get(j), true];
        if(chicas[j]) return [j, chicas[j], false];
      }
    }
    /* Con el lienzo vacío, la pequeña o la nítida más cercana que haya
       (ya no hay <img> que pintar a pelo: son blobs). */
    if(pintado >= 0) return null;
    for(let d = 0; d < fotogramas; d++){
      for(const j of [i - d, i + d]){
        if(chicas[j]) return [j, chicas[j], false];
        if(listos.has(j)) return [j, listos.get(j), true];
      }
    }
    return null;
  };

  /* LLENA LA PANTALLA (`cover`) en apaisado, que es para lo que se
     recortó a 16:9. En vertical eso dejaría una franja del centro, así
     que ahí cabe entera (`contain`) sobre el oscuro de la página. */
  /* EL FUNDIDO ENTRE FOTOGRAMAS *(18 dic 2026, Israel eligió esto antes
     que inventar fotogramas con RIFE)*. Hay un fotograma cada ~33 px de
     scroll, así que bajando despacio la imagen se quedaba quieta y luego
     cambiaba de golpe. Ahora `f` es fraccionario: se pinta el fotograma
     de abajo y encima el siguiente con la opacidad de lo que falta. No
     es movimiento de verdad —es una mezcla—, pero con esta cámara, que
     va lenta, se lee como un poco de desenfoque de movimiento y el
     escalón desaparece. Si el siguiente no está disponible, se pinta
     solo el de abajo, sin mezclar con otro que no toca. */
  let firma = '';
  const encaje = (im) => {
    const W = lienzo.width, H = lienzo.height;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const k = W / H >= 1 ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
    return [(W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k];
  };
  /* RETIRADO EL MISMO DÍA: en movimiento la imagen doble "hasta marea"
     (Israel). Se queda el código, apagado con MEZCLAR, porque el
     argumento vale para la próxima vez que alguien lo proponga: con una
     cámara que se mueve mucho entre fotogramas, mezclar no es fluidez.
     La fluidez la dan fotogramas de verdad (ver derivados.ps1). */
  const MEZCLAR = false;
  const dibujar = (f) => {
    if(!MEZCLAR){ f = Math.round(f); if(malo(f)) f -= 1; }
    const a = Math.floor(f), b = Math.min(a + 1, fotogramas - 1);
    /* Cuantizado a 1/48: por debajo no se distingue y así no se repinta
       el mismo cuadro una y otra vez. */
    let w = Math.round((f - a) * 48) / 48;
    const A = fuente(a);
    if(!A) return;
    let B = w > 0 && b !== a ? fuente(b) : null;
    if(B && B[0] !== b) B = null;
    if(!B) w = 0;
    if(w >= 1){ w = 0; }
    const nueva = `${A[0]}${A[2] ? 'n' : 'c'}|${B ? B[0] + (B[2] ? 'n' : 'c') : ''}|${w}`;
    if(nueva === firma) return;
    const W = lienzo.width, H = lienzo.height;
    if(W / H < 1){ ctx.fillStyle = '#0A0A0C'; ctx.fillRect(0, 0, W, H); }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingQuality = A[2] ? 'medium' : 'high';
    ctx.drawImage(A[1], ...encaje(A[1]));
    if(B && w > 0){
      ctx.globalAlpha = w;
      ctx.imageSmoothingQuality = B[2] ? 'medium' : 'high';
      ctx.drawImage(B[1], ...encaje(B[1]));
      ctx.globalAlpha = 1;
    }
    firma = nueva;
    pintado = A[0];
    pintadoNitido = !!A[2] && (!B || !!B[2]);
  };

  /* Cada pantalla, el fotograma mostrado se acerca al pedido, con tope. */
  const paso = () => {
    raf = 0;
    const d = objetivo - mostrado;
    mostrado = Math.abs(d) < .02 ? objetivo : mostrado + Math.max(-TOPE, Math.min(TOPE, d * SEGUIR));
    /* Frenando: ya se puede preparar la nítida de donde se va a parar. */
    if(rapido && Math.abs(objetivo - mostrado) < 1.5){ rapido = false; ventana(); }
    dibujar(mostrado);
    /* Si lo pintado es la copia pequeña, no hace falta dar vueltas: al
       llegar la nítida, ventana() vuelve a pedir pantalla. */
    if(mostrado !== objetivo) pedir();
  };
  function pedir(){ if(!raf) raf = requestAnimationFrame(paso); }

  /* ---- El scroll ---- */
  const leer = () => {
    const r = pista.getBoundingClientRect();
    const recorrido = largo();
    const bruto = recorrido > 0 ? (arriba - r.top) / recorrido : 0;
    const p = Math.min(1, Math.max(0, (bruto - INICIO) / (FIN - INICIO)));
    const nuevo = p * (fotogramas - 1);
    if(nuevo !== objetivo){
      sentido = nuevo > objetivo ? 1 : -1;
      /* Más de tres fotogramas por lectura (uno y medio del render), o el
         visto muy por detrás del pedido, es ir rápido. */
      rapido = Math.abs(nuevo - objetivo) > 3 || Math.abs(nuevo - mostrado) > 8;
      objetivo = nuevo;
      ventana();
    }
    const i = Math.round(objetivo);
    barra.style.transform = `scaleX(${p.toFixed(4)})`;
    contador.textContent = String(i + 1).padStart(3, '0');
    tiempo.textContent = `00:00:${String(Math.floor(i / fps)).padStart(2, '0')}:${String(i % fps).padStart(2, '0')}`;
    lis.forEach((li, k) => {
      const z = zonas[k];
      const estado = i >= z.desde && i <= z.hasta ? 'dentro' : i > z.hasta ? 'visto' : 'antes';
      if(li.dataset.estado !== estado) li.dataset.estado = estado;
    });
    pedir();
  };

  /* PARADO, NUNCA A MEDIAS: la mezcla de dos fotogramas solo vale en
     movimiento. Visto a mitad (60,5, junto a la fragua, donde la cámara
     va pegada), parado es una imagen doble que se lee como un fallo. A
     los 140 ms sin scroll, el objetivo se redondea al fotograma entero
     más cercano y la imagen se posa en él. */
  let quieto = 0;
  const posar = () => {
    clearTimeout(quieto);
    quieto = setTimeout(() => {
      /* Y SIEMPRE EN UN ORIGINAL: los inventados por RIFE tienen fallos
         donde la cámara corre (dos piedras medio transparentes junto a la
         fragua). En movimiento duran 1/120 s; parado, no se enseñan. */
      const entero = Math.round(objetivo / PASO_ORIGINAL) * PASO_ORIGINAL;
      if(entero !== objetivo){ objetivo = entero; ventana(); pedir(); }
    }, 140);
  };

  let leyendo = 0;
  const alScroll = () => { if(!leyendo) leyendo = requestAnimationFrame(() => { leyendo = 0; leer(); posar(); }); };

  new IntersectionObserver((es) => es.forEach(e => {
    if(e.isIntersecting){
      descargar();
      window.addEventListener('scroll', alScroll, { passive: true });
      leer(); mostrado = objetivo;
    } else {
      window.removeEventListener('scroll', alScroll);
      /* Fuera de pantalla no se guarda nada descodificado. */
      for(const bm of listos.values()) bm.close?.();
      listos.clear();
    }
  }), { rootMargin: '150% 0px' }).observe(pista);
  new ResizeObserver(medir).observe(fija);
  medir();
  leer();

  /* Para la pantalla de carga: arranca la descarga YA, sin esperar al
     observador, y avisa de cada grueso que llega. Resuelve con lo que
     se bajó, medido: { n, total, bytes, talla }. */
  return {
    precargar(aviso){
      avisoGrueso = aviso;
      descargar();
      return promesaGruesos;
    }
  };
}
