/* =========================================================
   LA PANTALLA DE CARGA
   *(3 dic 2026, idea de Israel)*. Al entrar en la home, una
   ventana de render: menús, pestañas de AOV, barra de estado,
   HUD, log y una barra de 0 a 100. Dentro, el logo IB se
   renderiza en los cuatro pases del visor —wireframe, checker,
   normales y beauty, este por buckets como Arnold—. Al
   terminar, la ventana se apaga, queda el logo solo en negro,
   destella, y la web se abre DESDE EL LOGO HACIA FUERA.

   REGLAS:

   · CADA LÍNEA DEL LOG ES VERDAD. Horas, KB, tris, buckets y
     memoria se miden, no se escriben. La parte de red la
     escribe el script en línea de `index.html` desde el primer
     pintado; esta parte añade la escena y los pases.

   · LA BARRA AVANZA POR COSAS QUE PASAN. 0–60 son los archivos
     que llegan (en línea); 60–100 son los pases, aquí.

   · LO QUE NO ES REAL, DICHO CLARO: el ritmo de los pases. Una
     vez llega el logo ya no queda nada que esperar. Es puesta en
     escena, y por eso tiene dos duraciones: la LARGA la primera
     vez en la sesión —Israel quiso 2 s más para que dé tiempo a
     verlo— y la CORTA si se recarga en la misma pestaña, donde
     ya se ha visto.

   · EL LOGO DE LA CARGA ES EL DE LA INTRO. Los pases se dibujan
     en el lienzo de la sala (ver `sala.js`): no hay relevo que
     pueda saltar.

   · NO SE SALTA desde el 5 dic 2026 (Israel): la larga sale una vez
     por sesión y dura ~6 s; el resto de veces, la corta.

   No sale al volver de una página de proyecto ni con
   `prefers-reduced-motion`: lo decide la cabecera.
   ========================================================= */

/* Lo que dura cada tramo, en ms. */
/* La larga subió 1 s más el 3 dic (Israel: "va a toda hostia") y el 5 dic
   lo devolvió (Israel: que tarde 1 s menos). Aquel segundo era
   0,6 s al turntable —que así gira más despacio— y 0,4 s a los buckets. */
const LARGA = { wire:820, checker:700, normal:700, cubos:1500, posa:260 };
const CORTA = { wire:420, checker:340, normal:340, cubos:820,  posa:160 };
const APAGAR = 380;         // la ventana se va y queda el logo solo
const ABRIR  = 950;         // el hueco crece desde el logo hasta la ventana
const TOPE_LOGO = 9000;     // si el logo no llega, la carga no espera más
const HILOS = 4;            // buckets a la vez, como los hilos de un render
const VISTA = 'ib-carga';   // marca de sesión: ya se vio la larga

/* El barrido con que entra cada pase, en ms. */
const BARRER = { larga:420, corta:260 };
/* El arco de cámara del turntable, en radianes a cada lado (~26°). */
const ARCO = 0.45;

/* Los tramos de la barra que llenan los pases. */
const BARRA = { wire:[60,70], checker:[70,78], normal:[78,86], cubos:[86,100] };

export function crearCarga(){
  const raiz = document.documentElement;
  const el = document.getElementById('carga');
  const activa = !!el && raiz.classList.contains('cargando');
  const nada = { activa:false, alLogo(){}, conectar(){} };
  if(!activa){ if(el) el.remove(); return nada; }

  let vista = false;
  try{ vista = !!sessionStorage.getItem(VISTA); }catch(e){}
  const T = vista ? CORTA : LARGA;
  const T_BARRER = vista ? BARRER.corta : BARRER.larga;

  const consola = window.consola || { linea(){}, meta(){} };
  const $id = (id) => document.getElementById(id);
  const etiqueta = $id('carga-pase');
  const fase = $id('carga-fase');     // Loading → Rendering → Complete
  const aovs = [...el.querySelectorAll('#carga-aovs li')];
  const hud = { tris:$id('carga-tris'), verts:$id('carga-verts'), fps:$id('carga-fps') };
  const estado = { res:$id('carga-res'), n:$id('carga-n'), mem:$id('carga-mem') };
  const velo = $id('carga-velo');
  const lienzo = $id('carga-cubos');
  const ctx = lienzo.getContext('2d');

  let sala = null, info = null, terminado = false, prisa = false;
  let despertar = null;      // resuelve la espera en curso al saltar
  let cubosVivos = [];       // los que se están "renderizando" ahora
  let tramo = null;          // { de, a, t0, ms } — la barra durante un pase
  let giro = null;           // { t0, ms } — el turntable
  let barre = null;          // { desde, t0, ms, y0, y1, x0, x1 } — el barrido
  let asiento = null;        // { t0, ms, v0, v1, o0 } — vuelta a la pose al terminar

  /* ---- esperas que se pueden cortar ---- */
  function esperar(ms){
    return new Promise(res => {
      if(prisa) return res();
      const id = setTimeout(() => { despertar = null; res(); }, ms);
      despertar = () => { clearTimeout(id); despertar = null; res(); };
    });
  }

  /* ---- un solo bucle para lo que se mueve: fps, barra, buckets ---- */
  let cuadros = 0, desde = performance.now(), raf = 0;
  function bucle(now){
    cuadros++;
    if(now - desde >= 250){
      hud.fps.textContent = Math.round(cuadros * 1000 / (now - desde));
      cuadros = 0; desde = now;
      /* La memoria solo la da Chrome. Donde no, se calla. */
      if(performance.memory) estado.mem.textContent =
        'heap ' + (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB';
      const c = $id('sala-canvas');
      if(c && c.width) estado.res.textContent = `${c.width} × ${c.height}`;
    }
    if(tramo){
      const k = Math.min(1, (now - tramo.t0) / tramo.ms);
      consola.meta(tramo.de + (tramo.a - tramo.de) * k);
    }
    moverCamara(now);
    pintar(now);
    if(!terminado || asiento) raf = requestAnimationFrame(bucle);
  }
  raf = requestAnimationFrame(bucle);

  /* ---- el turntable ----
     El logo da una vuelta entera sobre su eje mientras la cámara hace un
     arco a un lado y al otro. Los dos acaban en su pose de partida —la
     vuelta en 2π, el arco en 0— ANTES de los buckets: un render por
     buckets es de un fotograma quieto, y la tijera necesita que el logo
     no se mueva de su sitio en pantalla. */
  const suave = (t) => t * t * (3 - 2 * t);
  function moverCamara(now){
    if(!sala || !sala.ok) return;
    if(asiento){
      const k = Math.min(1, (now - asiento.t0) / asiento.ms), e = suave(k);
      sala.vuelta(asiento.v0 + (asiento.v1 - asiento.v0) * e);
      sala.orbita(asiento.o0 * (1 - e));
      if(k >= 1){ sala.vuelta(0); sala.orbita(0); asiento = null; }
      return;
    }
    if(!giro) return;
    const t = Math.min(1, (now - giro.t0) / giro.ms);
    sala.vuelta(Math.PI * 2 * suave(t));
    sala.orbita(ARCO * Math.sin(Math.PI * 2 * t));
    giro.v = Math.PI * 2 * suave(t); giro.o = ARCO * Math.sin(Math.PI * 2 * t);
    if(t >= 1){ sala.vuelta(0); sala.orbita(0); giro = null; }
  }

  /* Al saltar a mitad de vuelta, el logo vuelve a su pose por el camino
     corto y suave, no de golpe: el logo sigue en pantalla mientras la
     ventana se apaga. */
  function asentar(ms){
    if(!giro) return;
    const v = giro.v || 0;
    asiento = { t0:performance.now(), ms,
                v0:v, v1: v > Math.PI ? Math.PI * 2 : 0, o0:giro.o || 0 };
    giro = null;
  }

  /* ---- el lienzo de los buckets ---- */
  function medirLienzo(){
    const d = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = innerWidth * d; lienzo.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  medirLienzo();
  addEventListener('resize', medirLienzo);

  /* Las esquinas de cada bucket activo, como en una ventana de render:
     cuatro escuadras, no un marco entero. */
  function pintar(now){
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if(terminado) return;
    pintarBarrido(now);
    pintarCubos();
    pintarEjes();
  }

  /* ---- el barrido ----
     La línea baja por la caja del logo acelerando y frenando; por encima
     de ella ya está el pase nuevo (lo dibuja la sala con tijera). */
  function barrer(desde){
    const caja = cajaEnVentana();
    const r = $id('sala-canvas').getBoundingClientRect();
    const m = caja.h * 0.08;
    barre = { desde, t0:performance.now(), ms:T_BARRER,
              y0:caja.y - m, y1:caja.y + caja.h + m,
              x0:caja.x - caja.w * 0.35, x1:caja.x + caja.w * 1.35, top:r.top };
    sala.barrido(desde, barre.y0 - r.top);
  }
  function pintarBarrido(now){
    if(!barre) return;
    const k = Math.min(1, (now - barre.t0) / barre.ms);
    const y = barre.y0 + (barre.y1 - barre.y0) * suave(k);
    if(k >= 1){ sala.barrido(null); barre = null; return; }
    sala.barrido(barre.desde, y - barre.top);
    /* La línea: un filo ámbar con su halo, que se apaga hacia los lados. */
    const g = ctx.createLinearGradient(barre.x0, 0, barre.x1, 0);
    g.addColorStop(0, 'rgba(255,138,43,0)');
    g.addColorStop(.2, 'rgba(255,170,100,.95)');
    g.addColorStop(.8, 'rgba(255,170,100,.95)');
    g.addColorStop(1, 'rgba(255,138,43,0)');
    ctx.save();
    ctx.shadowColor = 'rgba(255,138,43,.9)'; ctx.shadowBlur = 14;
    ctx.fillStyle = g;
    ctx.fillRect(barre.x0, Math.round(y) - 1, barre.x1 - barre.x0, 2);
    ctx.restore();
  }

  /* ---- el gizmo de ejes ----
     El de la esquina de cualquier viewport: los tres ejes del MUNDO
     vistos desde la cámara de verdad, así que gira cuando la cámara hace
     su arco. Colores de convención (X rojo, Y verde, Z azul), apagados
     para no gritar sobre la paleta. */
  const EJES = [['X', [1,0,0], '#D9645A'], ['Y', [0,1,0], '#79B86A'], ['Z', [0,0,1], '#5F8FD9']];
  let qInv = null, vTmp = null;
  function pintarEjes(){
    if(!sala || !sala.ok || !window.THREE) return;
    if(!qInv){ qInv = new THREE.Quaternion(); vTmp = new THREE.Vector3(); }
    const v = el.querySelector('.carga__vista').getBoundingClientRect();
    const ox = v.left + (innerWidth < 720 ? 44 : 58), oy = v.top + (innerWidth < 720 ? 44 : 58);
    const L = innerWidth < 720 ? 20 : 26;
    qInv.copy(sala.camara.quaternion).invert();
    const puntas = EJES.map(([n, d, c]) => {
      vTmp.set(d[0], d[1], d[2]).applyQuaternion(qInv);
      return { n, c, x: ox + vTmp.x * L, y: oy - vTmp.y * L, z: vTmp.z };
    }).sort((a, b) => a.z - b.z);   // de atrás hacia delante
    ctx.save();
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.font = `500 ${Math.round(10 * 1.1)}px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for(const p of puntas){
      ctx.strokeStyle = p.c; ctx.fillStyle = p.c;
      /* En espacio de cámara se mira hacia -z: el eje que se aleja, apagado. */
      ctx.globalAlpha = p.z < -0.3 ? .5 : 1;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p.x, p.y); ctx.stroke();
      const dx = p.x - ox, dy = p.y - oy, d = Math.hypot(dx, dy) || 1;
      ctx.fillText(p.n, p.x + dx / d * 9, p.y + dy / d * 9);
    }
    ctx.restore();
  }

  function pintarCubos(){
    if(!cubosVivos.length) return;
    ctx.strokeStyle = 'rgba(255,138,43,.95)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for(const c of cubosVivos){
      const b = Math.max(5, c.w * 0.22);
      const x0 = c.x + .5, y0 = c.y + .5, x1 = c.x + c.w - .5, y1 = c.y + c.h - .5;
      ctx.moveTo(x0, y0 + b); ctx.lineTo(x0, y0); ctx.lineTo(x0 + b, y0);
      ctx.moveTo(x1 - b, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + b);
      ctx.moveTo(x1, y1 - b); ctx.lineTo(x1, y1); ctx.lineTo(x1 - b, y1);
      ctx.moveTo(x0 + b, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - b);
    }
    ctx.stroke();
  }

  /* La caja del logo en coordenadas de la VENTANA. */
  function cajaEnVentana(){
    const caja = sala && sala.ok ? sala.cajaLogo() : null;
    const r = $id('sala-canvas').getBoundingClientRect();
    if(!caja) return { x:innerWidth/2 - 90, y:innerHeight/2 - 140, w:180, h:280 };
    return { x:caja.x + r.left, y:caja.y + r.top, w:caja.w, h:caja.h };
  }

  /* La caja del logo troceada en buckets y ordenada en espiral desde el
     centro. Unos seis buckets de alto, entre 24 y 64 px. */
  function trocear(){
    const r = $id('sala-canvas').getBoundingClientRect();
    const caja = cajaEnVentana();
    const m = 0.04;
    const x = caja.x - caja.w * m, y = caja.y - caja.h * m;
    const w = caja.w * (1 + 2*m), h = caja.h * (1 + 2*m);
    const lado = Math.round(Math.max(24, Math.min(64, h / 6)));
    const cols = Math.ceil(w / lado), filas = Math.ceil(h / lado);
    const x0 = Math.round(x + (w - cols * lado) / 2), y0 = Math.round(y + (h - filas * lado) / 2);
    const cx = cols / 2 - .5, cy = filas / 2 - .5;
    const lista = [];
    for(let j=0;j<filas;j++) for(let i=0;i<cols;i++){
      lista.push({
        x: x0 + i*lado, y: y0 + j*lado, w: lado, h: lado,
        anillo: Math.max(Math.abs(i - cx), Math.abs(j - cy)),
        angulo: Math.atan2(j - cy, i - cx),
        sx: r.left, sy: r.top
      });
    }
    lista.sort((a, b) => a.anillo - b.anillo || a.angulo - b.angulo);
    return { lista, lado };
  }

  /* Enciende la pestaña del pase, rotula y arranca su tramo de barra. */
  function entrar(nombre, rotulo, ms){
    aovs.forEach(li => li.classList.toggle('activo', li.dataset.pase === nombre));
    etiqueta.textContent = rotulo;
    const [de, a] = BARRA[nombre === 'beauty' ? 'cubos' : nombre];
    tramo = { de, a, t0:performance.now(), ms };
  }

  /* ---- la secuencia ---- */
  async function pases(){
    const t0 = performance.now();
    const linea = (txt) => consola.linea(txt);

    giro = { t0:performance.now(), ms:T.wire + T.checker + T.normal };
    sala.pase('wire');     entrar('wire', 'Pass 01/04 · Wireframe', T.wire);
    barrer('nada');
    linea(`[render] pass 01/04 · wireframe · ${info.tris} tris`);
    await esperar(T.wire);
    if(terminado) return;

    sala.pase('checker');  entrar('checker', 'Pass 02/04 · Checker', T.checker);
    barrer('wire');
    linea('[render] pass 02/04 · checker · uv texel density');
    await esperar(T.checker);
    if(terminado) return;

    /* `MeshNormalMaterial` pinta la normal en espacio de CÁMARA, no de
       objeto: por eso el lado que mira a la cámara sale lila. */
    sala.pase('normal');   entrar('normal', 'Pass 03/04 · Normals', T.normal);
    barrer('checker');
    linea('[render] pass 03/04 · normals · view space');
    await esperar(T.normal);
    if(terminado) return;

    /* El turntable ya ha vuelto a su pose; se clava por si el último
       fotograma se quedó a una centésima. */
    giro = null; sala.vuelta(0); sala.orbita(0);
    if(barre){ sala.barrido(null); barre = null; }
    const { lista, lado } = trocear();
    entrar('beauty', 'Pass 04/04 · Beauty', T.cubos);
    linea(`[render] pass 04/04 · beauty · ${lista.length} buckets · ${lado} px`);
    const hechos = [];
    const paso = lista.length ? T.cubos / Math.ceil(lista.length / HILOS) : 0;
    for(let i=0;i<lista.length && !prisa;i+=HILOS){
      cubosVivos = lista.slice(i, i + HILOS);
      estado.n.textContent = `buckets ${Math.min(i + HILOS, lista.length)}/${lista.length}`;
      await esperar(paso);
      if(terminado) return;
      /* La tijera va en coordenadas del LIENZO de la sala; las escuadras,
         en las de la ventana. Con la página arriba coinciden, pero se
         resta igual. */
      for(const c of cubosVivos) hechos.push({ x:c.x - c.sx, y:c.y - c.sy, w:c.w, h:c.h });
      sala.cubos(hechos.slice());
    }
    cubosVivos = [];
    tramo = null;
    consola.meta(100);
    fase.textContent = 'Complete';
    etiqueta.textContent = 'Beauty · 100%';
    linea(`[render] complete · ${((performance.now() - t0)/1000).toFixed(2)} s`);
    await esperar(T.posa);
    if(terminado) return;
    terminar();
  }

  /* =========================================================
     EL REVELADO
     1. La ventana se apaga y queda TODO NEGRO salvo el logo,
        ya en beauty.
     2. El logo destella —el metal sube de brillo y baja—.
     3. Un velo negro con un hueco ELÍPTICO del tamaño del logo
        se abre hacia fuera, acelerando, con el borde difuminado.
     4. Por dentro del hueco viaja un FRENTE invisible, y la sala
        enciende cada halo, luz y tramo de neón cuando el frente
        pasa por encima (ver la onda en sala.js). El frente se ve
        porque la nave se enciende, no porque se pinte nada.
     El velo nace con el hueco justo alrededor del logo y la sala
     todavía a oscuras, así que su aparición no se ve.
     ========================================================= */
  function terminar(){
    if(terminado) return;
    terminado = true;
    if(despertar) despertar();
    /* El bucle sigue vivo solo si hay que devolver el logo a su pose. */
    if(barre && sala && sala.ok){ sala.barrido(null); barre = null; }
    asentar(prisa ? 110 : APAGAR - 20);
    if(!asiento) cancelAnimationFrame(raf);
    cubosVivos = [];
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    soltarEscuchas();
    consola.meta(100);
    consola.linea('[ib] entering scene');
    try{ sessionStorage.setItem(VISTA, '1'); }catch(e){}

    if(sala && sala.ok) sala.pase(null);
    el.classList.add('carga--apagando');
    setTimeout(abrir, prisa ? 120 : APAGAR);
  }

  function abrir(){
    const caja = cajaEnVentana();
    const cx = caja.x + caja.w / 2, cy = caja.y + caja.h / 2;
    /* El hueco es transparente hasta el 55% de su radio y negro al 100%.
       Arranca con el logo entero dentro de la parte limpia, y acaba
       cuando esa parte cubre la esquina más lejana de la ventana. */
    const LIMPIO = 0.55;
    const rx0 = (caja.w / 2) / LIMPIO * 1.08, ry0 = (caja.h / 2) / LIMPIO * 1.08;
    /* EL FRENTE va por dentro de la parte limpia (45% contra 55%): el
       hueco descubre primero la nave A OSCURAS y el frente la enciende
       justo detrás. Por eso la escala final se calcula con el frente y no
       con el hueco: todo lo que hay en pantalla tiene que haberse
       encendido cuando el frente llega al final, o se vería saltar al
       quitar la onda. El 0,45 es el FRENTE de sala.js. */
    const FRENTE = 0.45;
    const lejos = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    const escala = lejos / (FRENTE * Math.min(rx0, ry0)) * 1.1;
    const ms = prisa ? ABRIR * 0.55 : ABRIR;
    const r = $id('sala-canvas').getBoundingClientRect();

    /* AQUÍ HUBO UN ANILLO ÁMBAR pintado encima, en el frente. Se quitó el
       mismo día: era un resplandor en CSS sobre la escena —una pegatina,
       justo lo que el brief prohíbe—, e Israel lo vio cutre. El frente
       lo marca la propia nave al encenderse, que es luz de verdad. */
    const ponerHueco = (s) => {
      const rx = rx0 * s, ry = ry0 * s;
      const m = `radial-gradient(ellipse ${rx}px ${ry}px at ${cx}px ${cy}px, transparent ${LIMPIO * 100}%, #000 100%)`;
      velo.style.webkitMaskImage = m;
      velo.style.maskImage = m;
      if(sala && sala.ok) sala.onda(cx - r.left, cy - r.top, rx, ry);
    };
    ponerHueco(1);
    el.classList.add('carga--abriendo');
    raiz.classList.remove('cargando');

    const ini = performance.now();
    const paso = (now) => {
      const t = Math.min(1, (now - ini) / ms);
      /* Acelera: sale despacio del logo y revienta hacia los bordes. */
      ponerHueco(1 + (escala - 1) * Math.pow(t, 2.2));
      if(sala && sala.ok){
        /* Lo que no tiene sitio —ambiente, retícula, polvo— sube a la par;
           el neón y las luces los enciende la onda. */
        sala.encender(Math.min(1, t / 0.5));
        /* El destello: sube rápido y se apaga a lo largo del revelado. */
        sala.destello(t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.6));
      }
      if(t < 1) requestAnimationFrame(paso);
      else{
        if(sala && sala.ok){ sala.encender(1); sala.destello(0); sala.onda(); }
        el.remove();
      }
    };
    requestAnimationFrame(paso);
  }

  /* ---- sin saltar *(5 dic 2026, decisión de Israel)* ----
     Ya no se salta: la larga sale una vez por sesión y la siguiente es
     la corta. Lo que se queda es anular la rueda, el toque y las teclas
     de desplazamiento mientras dura: si no, la página bajaría por debajo
     y el logo empezaría su vuelo a ciegas. */
  function saltar(e){
    if(e && (e.type === 'wheel' || e.type === 'touchmove')) e.preventDefault();
    if(e && e.type === 'keydown' && [' ','ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)) e.preventDefault();
  }
  const ESCUCHAS = ['keydown','wheel','touchmove'];
  ESCUCHAS.forEach(t => addEventListener(t, saltar, { passive:false }));
  function soltarEscuchas(){
    ESCUCHAS.forEach(t => removeEventListener(t, saltar, { passive:false }));
    removeEventListener('resize', medirLienzo);
  }

  /* El tope: si el logo no llega, no se le hace esperar a nadie. */
  const tope = setTimeout(() => {
    if(info || terminado) return;
    consola.linea('[net] logo.glb · timeout · continuing');
    terminar();
  }, TOPE_LOGO);

  function arrancar(){
    if(!sala || !info || terminado) return;
    clearTimeout(tope);
    consola.meta(60);
    hud.tris.textContent = info.tris.toLocaleString('en');
    hud.verts.textContent = info.verts.toLocaleString('en');
    fase.textContent = 'Rendering';
    etiqueta.textContent = 'Pass 00/04';
    consola.linea(`[scene] mesh IB · ${info.tris.toLocaleString('en')} tris · ${info.verts.toLocaleString('en')} verts`);
    pases().catch(err => { console.warn('carga:', err); terminar(); });
  }

  return {
    activa:true,

    /* Lo llama `sala.js` al montar el logo. Puede llegar antes que
       `conectar` —si el `.glb` no carga, el monograma de reserva se
       monta en el acto—, así que arranca quien llegue último. */
    alLogo(datos){ info = datos; arrancar(); },

    conectar(s){
      sala = s;
      if(!s || !s.ok){
        consola.linea('[gl] webgl unavailable · flat fallback');
        clearTimeout(tope);
        setTimeout(terminar, 400);
        return;
      }
      consola.linea(`[gl] ${s.webgl2 ? 'webgl2' : 'webgl'} context · dpr ${Math.min(devicePixelRatio || 1, 2)}`);
      arrancar();
    }
  };
}
