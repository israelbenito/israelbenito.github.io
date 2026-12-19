import { t } from './idioma.js';
/* =========================================================
   PÁGINA DE PROYECTO
   Un solo módulo para las cuatro. Cada página es una cáscara
   de HTML que dice qué ficha le toca —`<body data-proyecto>`—
   y todo lo demás se pinta desde `datos.js`.

   Es la regla del modelo de datos: añadir un proyecto tiene
   que ser rellenar una ficha, no rediseñar. Si alguna vez hay
   una quinta pieza, su página son veinte líneas de HTML y
   ni una de este archivo.

   ORDEN DE LA PÁGINA, y no es el intuitivo: la ficha técnica
   va ANTES de la galería. El lead ya vio el render en el
   índice; lo que quiere saber al entrar aquí es si esto es
   serio. Está en la sección 5 del brief y no es negociable
   por gusto.
   ========================================================= */

import { PROYECTOS, CONTACTO, SOFTWARE } from './datos.js';
import { montarMalla } from './malla.js';
import { montarAlfa } from './alfa.js';
import { montarCurvas, cargarCurvas } from './curvas.js';
import { montarPolvo } from './polvo.js';
import { montarCv } from './cv.js';
import { montarCiclo } from './ciclo.js';
import { montarRecorrido } from './recorrido.js';
import { reducido, $, $$, activarRevelados, marcarVuelta, medirVentana } from './comun.js';

/* Las fichas declaran las rutas desde la raíz del sitio —`assets/…`—
   porque es donde vive la home. Estas páginas cuelgan de `projects/`,
   así que hay que subir un nivel.

   Se hace aquí y no con `<base href="../">`, que sería una línea: con
   `base`, un enlace de solo fragmento como `#galeria` deja de apuntar
   dentro de la página y se convierte en una navegación al directorio
   padre. Es un fallo silencioso y desagradable de encontrar. */
const RAIZ = '../';
const ruta = u => (u && !/^(https?:|data:|\/)/.test(u)) ? RAIZ + u : u;

const ficha = PROYECTOS.find(p => p.id === document.body.dataset.proyecto);

/* LA PANTALLA DE CARGA DE LA ENTRADA DIRECTA *(19 dic 2026)*. La monta
   assets/js/carga-proyecto.js, síncrono al principio del <body>, y solo
   sale al entrar en la página desde fuera de la web —nunca desde el
   carrusel, que entrega la pantalla a la portada—. Aquí solo se le dice
   qué esperar: la portada descodificada y, en el herrero, los gruesos
   del recorrido. Si el script no está, este objeto no hace nada. */
const carga = window.cargaProyecto ?? {
  activa: false, esperarImagen(){}, listo(){}, alTerminar(fn){ fn(); },
  tarea(){ return { avance(){}, hecho(){} }; }
};

/* Sin ficha no hay página. Puede pasar de verdad: alguien duplica una
   cáscara para una pieza nueva y se olvida de crear el objeto en
   datos.js. Mejor decirlo que pintar una página vacía. */
if(!ficha){
  document.body.innerHTML =
    '<p style="padding:80px;font-family:monospace">No project entry with the id ' +
    `"${document.body.dataset.proyecto}" in datos.js.</p>`;
  throw new Error('Project entry not found');
}

/* ---- La cáscara adaptativa ------------------------------
   El tema cambia por proyecto y sale de los propios renders. Los tokens
   ya estaban declarados en base.css esperando a esto.

   EL FONDO DE LA PÁGINA NO ENTRA *(6 sep 2026, decisión de Israel)*. Aquí
   se escribía también `--fondo` con `paleta.fondo`, y en el Cottage eso
   deja la página entera de un verde bosque saturado: se ve como una
   página teñida, no como una pieza con temperatura. El comentario que
   había aquí ya avisaba de que "es donde esto se pone interesante" y
   listaba el rectángulo negro de los derivados; visto en pantalla, el
   verde se cae por sí solo antes de llegar a ese problema.

   `paleta.fondo` NO se toca y no es un campo muerto: sigue siendo la
   temperatura de la niebla del suelo de puntos, aquí y en la home —línea
   `malla.tema(...)` al final del archivo—. Y ahí sí funciona por lo que
   la sección 6 del brief ya tenía medido: la niebla tiene ÁREA y
   degradado, así que un color se lee como aire; un relleno plano al 100%
   de la página se lee como un tinte.

   Efecto de lado que hay que saber: con el fondo otra vez en `--void`,
   el rectángulo negro que los derivados JPEG dibujan alrededor de la
   obra deja de verse. **No está arreglado**, está tapado — sigue en la
   sección 8, y la primera superficie de color que se monte lo devuelve. */
function pintarTema(){
  const p = ficha.paleta;
  if(!p) return;
  const r = document.documentElement.style;
  if(p.texto)  r.setProperty('--texto', p.texto);
  if(p.acento) r.setProperty('--acento', p.acento);
}

/* ---- Cabecera y hero ------------------------------------ */

/* EL TRABAJO DENTRO DE UNA SECCIÓN *(18 dic 2026, Israel)*. Cuando la
   ficha es una sección —Stylized— la portada dice solo el nombre de la
   sección, y el trabajo se presenta al bajar: su nombre en grande abre el
   primer capítulo, por encima de "Specs". Va DENTRO de ese capítulo y no
   como uno propio para no robarle un número al contador ni romper el
   solape `.portada + .seccion`. Sin `obra`, no pinta nada. */
function pintarObra(){
  if(!ficha.obra) return;
  const primero = $('#portada').nextElementSibling;
  if(!primero) return;
  const caja = document.createElement('div');
  caja.className = 'obra';
  caja.innerHTML = `
    ${ficha.obra.rotulo ? `<p class="obra__rotulo mono">${ficha.obra.rotulo}</p>` : ''}
    <h2 class="seccion__titulo obra__titulo">${ficha.obra.titulo}</h2>
    <div class="seccion__filete"></div>`;
  primero.prepend(caja);
  /* El dial va DESPUÉS de la ficha técnica, al final de su capítulo
     (Israel, 18 dic: "la ficha técnica tendría que salir arriba"). */
  if(ficha.ciclo){
    const c = ficha.ciclo;
    primero.insertAdjacentHTML('beforeend', cicloHTML(c));
    montarCiclo($('.ciclo', primero), {
      dia: c.dia.map(ruta), noche: c.noche.map(ruta), encuadre: c.encuadre, reducido
    });
  }
}

/* EL DIAL DÍA / NOCHE *(18 dic 2026, Israel)*: la obra en grande con el
   aro del cielo alrededor. El sol se arrastra; el porqué de cada capa está
   en ciclo.js. Las marcas del aro son las horas: 06 a la izquierda, 12
   arriba, 18 a la derecha y 00 abajo. */
function cicloHTML(c){
  const marcas = Array.from({ length: 24 }, (_, h) => {
    const a = Math.PI / 2 - (h - 12) * Math.PI / 12;   // misma cuenta que ciclo.js
    const x = Math.cos(a), y = -Math.sin(a), r0 = h % 6 ? 47.2 : 45.4;
    return `<line x1="${(x * r0).toFixed(2)}" y1="${(y * r0).toFixed(2)}" x2="${(x * 49).toFixed(2)}" y2="${(y * 49).toFixed(2)}"${h % 6 ? '' : ' class="ciclo__marca--larga"'}/>`;
  }).join('');
  const rotulos = [[6, 'L'], [12, 'T'], [18, 'R'], [0, 'B']].map(([h, k]) =>
    `<span class="ciclo__rotulo ciclo__rotulo--${k} mono">${String(h).padStart(2, '0')}</span>`).join('');
  return `
    <div class="ciclo" role="group" aria-label="Day and night">
      <div class="ciclo__escena">
        <div class="ciclo__cielo" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="ciclo__traza" aria-hidden="true">
          <svg viewBox="-50 -50 100 100">
            <path class="ciclo__arco ciclo__arco--dia" d="M -49 0 A 49 49 0 0 1 49 0"/>
            <path class="ciclo__arco ciclo__arco--noche" d="M 49 0 A 49 49 0 0 1 -49 0"/>
            <line class="ciclo__horizonte" x1="-49" y1="0" x2="49" y2="0"/>
            ${marcas}
            ${flechas()}
          </svg>
          ${rotulos}
        </div>
        <div class="ciclo__obra">
          <img class="ciclo__capa ciclo__capa--noche" src="${ruta(c.noche[1])}"
               srcset="${ruta(c.noche[0])} 1000w, ${ruta(c.noche[1])} 2000w" sizes="(max-width:900px) 92vw, 1000px"
               alt="${c.alt}" decoding="async" draggable="false">
          <img class="ciclo__capa ciclo__capa--dia" data-src="${ruta(c.dia[1])}" alt="" aria-hidden="true" draggable="false">
          <canvas class="ciclo__lienzo" aria-hidden="true"></canvas>
        </div>
        <div class="ciclo__aro">
          <button type="button" class="ciclo__sol" role="slider" aria-label="Sun position"
                  aria-valuemin="0" aria-valuemax="24"><b class="ciclo__astro ciclo__astro--sol"></b><b class="ciclo__astro ciclo__astro--luna"></b><i></i></button>
        </div>
      </div>
      <p class="ciclo__lectura mono" aria-hidden="true">
        <span class="ciclo__hora">05:00</span><span class="ciclo__fase">Night</span>
        <span class="ciclo__pista">Drag the sun</span>
      </p>
    </div>`;
}

/* LAS FLECHAS DEL ASTRO *(18 dic 2026, Israel: "que el usuario se dé
   cuenta del mecanismo")*. Dos arcos con punta, sobre el propio aro, uno
   a cada lado del astro: dicen "esto gira por aquí" sin texto. Se dibujan
   alrededor del punto (r, 0) y ciclo.js gira el grupo hasta el astro.
   Empiezan a 5° —fuera del astro— y acaban a 13°. */
function flechas(){
  const r = 49.5, rad = g => g * Math.PI / 180;
  const p = g => [(r * Math.cos(rad(g))).toFixed(2), (r * Math.sin(rad(g))).toFixed(2)];
  const lado = (s) => {
    const [x0, y0] = p(5 * s), [x1, y1] = p(13 * s);
    /* La punta: dos trazos cortos que salen del final hacia atrás. */
    const [xa, ya] = p(10.6 * s).map(Number);
    const n = [Math.cos(rad(13 * s)), Math.sin(rad(13 * s))];
    const ala = (k) => `${(xa + n[0] * k).toFixed(2)},${(ya + n[1] * k).toFixed(2)}`;
    return `<path class="ciclo__flecha" d="M ${x0} ${y0} A ${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${x1} ${y1}"/>
      <path class="ciclo__flecha ciclo__flecha--punta" d="M ${ala(-1.6)} L ${x1} ${y1} L ${ala(1.6)}"/>`;
  };
  return `<g class="ciclo__flechas" aria-hidden="true">${lado(1)}${lado(-1)}</g>`;
}

/* EL RECORRIDO POR SCROLL *(18 dic 2026, Israel)*: un capítulo propio
   detrás de la ficha técnica. El porqué y el aviso, en recorrido.js. */
function pintarRecorrido(){
  const r = ficha.recorrido;
  if(!r) return;
  const sec = document.createElement('section');
  sec.className = 'seccion recorrido';
  sec.id = 'recorrido';
  sec.setAttribute('aria-labelledby', 't-recorrido');
  sec.innerHTML = `
    <div class="seccion__rotulo">
      <span class="seccion__numero mono" aria-hidden="true"></span>
      <h2 class="seccion__titulo" id="t-recorrido">${r.titulo || 'Walkthrough'}</h2>
    </div>
    <div class="seccion__filete"></div>
    <div class="recorrido__pista" style="--pista:${r.pista || 300}svh">
      <div class="recorrido__fija">
        <div class="recorrido__datos mono" aria-hidden="true">
          <span>${ficha.obra?.titulo || ficha.titulo} · ${r.fps || 24} fps</span>
          <span class="recorrido__contador"><b>001</b> / ${r.fotogramas}</span>
        </div>
        <div class="recorrido__marco">
          <canvas class="recorrido__lienzo" role="img" aria-label="${r.alt}"></canvas>
          <i class="recorrido__esq recorrido__esq--ni"></i><i class="recorrido__esq recorrido__esq--nd"></i>
          <i class="recorrido__esq recorrido__esq--si"></i><i class="recorrido__esq recorrido__esq--sd"></i>
          ${(r.zonas || []).length ? `<ol class="recorrido__zonas mono" aria-label="Zones">${r.zonas.map(z =>
            `<li data-estado="antes"><button type="button" data-ir="${z.ir ?? z.desde}">${z.nombre}</button></li>`).join('')}</ol>` : ''}
        </div>
        <div class="recorrido__pie mono" aria-hidden="true">
          <span class="recorrido__tiempo">00:00:00:00</span>
          <span class="recorrido__progreso"><i></i></span>
          <span class="recorrido__aviso">Scroll</span>
        </div>
      </div>
    </div>`;
  const ficha_ = $('#datos').closest('.seccion');
  ficha_.after(sec);
  /* Los botones de zona van con el peso de Lenis si está; si no, el
     suave del navegador. `peso` se lee al pulsar: se monta más tarde. */
  const desplazar = (y) => peso ? peso.scrollTo(y) : window.scrollTo({ top: y, behavior: reducido ? 'auto' : 'smooth' });
  const recorrido = montarRecorrido(sec, { base: ruta(r.base), fotogramas: r.fotogramas, fps: r.fps || 24, sinInventar: r.sinInventar || [], zonas: r.zonas || [], desplazar });
  /* Con la carga delante (entrada directa), espera a los GRUESOS —uno de
     cada 8 fotogramas y el último, ~2 MB a 1920—: el recorrido entero a
     saltos antes de poder llegar a él. El resto sigue bajando detrás. */
  if(carga.activa){
    const tarea = carga.tarea(6);
    recorrido.precargar((h, n) => tarea.avance(h / n)).then(({ n, total, bytes, talla }) =>
      tarea.hecho(`[net] walkthrough · ${n}/${total} frames @${talla} · ${(bytes / 1048576).toFixed(1)} MB`));
  }
}

function pintarCabecera(){
  document.title = `${ficha.titulo} — Israel Benito`;

  $('#titulo').textContent = ficha.titulo;
  pintarObra();
  $('#volver').href = RAIZ + 'index.html#work';
  $('#volver').dataset.aHome = '#work';

  /* Las categorías son las mismas con las que filtra el índice. Aquí no
     filtran nada: dicen de qué va la pieza. */
  $('#categorias').innerHTML = (ficha.categorias || [])
    .map(c => `<li>${c === 'entorno' ? 'Environment' : 'Props'}</li>`).join('');

  const lienzo = $('#portada-lienzo');
  if(!ficha.hero){ $('#portada').classList.add('portada--sin-render'); return; }

  const [chico, grande] = ficha.hero.anchos ?? [700, 1400];

  /* TRES CAMPOS DE ENCUADRE Y NO SON REDUNDANTES, que es lo primero que
     parece al verlos juntos en la ficha:

       `foco`     — el punto del recorte CUADRADO de la tarjeta del
                    carrusel. No pinta nada en esta página.
       `anclaje`  — el punto del recorte de la portada a sangre, que
                    tiene la forma de la VENTANA y por tanto cambia con
                    ella. En el Terminator va al 0% de altura para que
                    lo que se corte salga siempre de abajo.
       `encuadre` — la proporción del render. Aquí solo manda en
                    estrecho, donde la portada deja de recortar y vuelve
                    a enseñar la imagen entera; ver proyecto.css.

     Los tres dicen algo distinto sobre la misma imagen y por eso son
     tres. Ver la sección 6 del brief. */
  lienzo.style.setProperty('--anclaje',  ficha.hero.anclaje  || '50% 50%');
  lienzo.style.setProperty('--encuadre', ficha.hero.encuadre || '16 / 9');

  /* `sizes="100vw"` porque va a sangre: el navegador tiene que elegir
     pensando en el ancho de la ventana, no en el de una columna. */
  lienzo.innerHTML = `
    <img src="${ruta(ficha.hero.web)}"
         srcset="${ruta(ficha.hero.chico)} ${chico}w, ${ruta(ficha.hero.web)} ${grande}w"
         sizes="100vw"
         alt="${ficha.hero.alt || ficha.titulo}"
         fetchpriority="high" decoding="async">`;
  carga.esperarImagen(lienzo.querySelector('img'));
}

/* ---- La portada -----------------------------------------
   *(4 dic 2026)* SE ACABÓ LA PISTA PEGADA. Durante meses la portada vivió
   en una pista de 2,45 pantallas: el render encogía, se iba al fondo de
   la malla y, mientras tanto, el scroll no bajaba la página — alimentaba
   una animación. Es lo mismo que se le reprochó al tren del desglose, y
   se retira por lo mismo (Israel: "el efecto de scrollear hacia abajo no
   mola, hay que hacer algo nuevo"). Con ella se van `FASE_A`, el margen
   negativo del capítulo y la cuenta que los ataba: ya no hay nada que
   cuadrar.

   Ahora la portada mide una pantalla y se va con el scroll como
   cualquier sección, y MIENTRAS SE VA se deshace en la malla: ver
   `polvo.js`. Aquí solo se le pasa la caja de la portada y se apagan a
   la vez la imagen de verdad (en el primer 8%, cuando el mosaico de
   partículas ya la tapa) y el título. */
function activarPortada(){
  const portada = $('#portada');
  if(!portada) return;
  const cue = $('#portada-cue');
  const escena = $('.portada__fija');
  const img = $('#portada-lienzo img');

  addEventListener('scroll', () => {
    /* El aviso de bajar se retira siempre, también con movimiento
       reducido: eso no es una animación, es que ya no hace falta. */
    if(cue) cue.style.setProperty('--cue', String(1 - Math.min(1, scrollY / 140)));
  }, { passive:true });

  /* Solo en ancho: en estrecho la portada enseña la imagen entera con su
     proporción y el título debajo (ver proyecto.css), y ahí no hay
     pantalla que llenar de polvo. */
  if(reducido || !img || !escena || matchMedia('(max-width:700px)').matches) return;
  montarPolvo({
    img,
    /* La caja de la ESCENA y no la del lienzo: el lienzo hace su revelado
       de entrada escalando, y medido a mitad salía más pequeño y
       desplazado. La escena no se transforma nunca y ocupa lo mismo. */
    caja: () => {
      const r = escena.getBoundingClientRect();
      return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
    },
    alAvanzar: (p) => {
      escena.style.setProperty('--obra', (1 - Math.min(1, p / 0.08)).toFixed(3));
      escena.style.setProperty('--titulo', (1 - Math.min(1, p / 0.3)).toFixed(3));
    }
  });
}

/* ---- El tren del desglose, RETIRADO ---------------------
   *(10 sep 2026, lo pidió Israel)* Aquí vivían el tren, el abanico de
   cartas, el vuelo de la carta elegida y el papel que se comba: unas
   ochocientas líneas que convertían el desglose en una pista pegada
   donde el scroll no bajaba la página, sino que alimentaba una
   animación —cada pieza viajaba al centro, APARCABA mientras se le
   daban los cuatro pases, y se iba al seguir bajando—.

   Se quita entero y de las CUATRO páginas, el Terminator incluido, que
   era la única que lo tenía de verdad y la única cuya puesta en escena
   estaba aprobada. La razón es de lectura, no de código: el visitante
   baja para leer la página, y ahí la página dejaba de bajar. «Que fluya
   sin más.»

   LO QUE QUEDA ES LA LISTA APILADA, y no es un plan B: es la
   composición de la carta aparcada —rótulo arriba, obra grande en medio,
   los cuatro pases en fila debajo—, que el 7 sep 2026 se sacó de
   `.pases--tren` justo para que valiera en los dos sitios. O sea que
   cada pieza sigue siendo un acto; lo único que se va es que crucen la
   pantalla.

   Con esto se van también, y conviene saberlo antes de echarlas de
   menos: la pista pegada y su repliegue, `partirEnTiras`, el despeje
   del mazo, el encuadre común de todas las cartas, `visor--frente` y
   el desborde de 8 px del `100vw` de `.pases__fija`, que era una
   casilla abierta de la sección 8 y se cierra sola al no haber pista.

   Si algún día se quiere recuperar, está entero en el historial —commit
   anterior a este— y el argumento en `docs/pagina-de-proyecto.md`. No
   se vuelve a montar sin releer por qué se quitó. */
/* ---- La lupa de la galería ------------------------------
   *(10 sep 2026, lo pidió Israel)* Al pulsar un render de la galería se
   abre a tamaño de pantalla, con el archivo grande. El porqué del gesto
   —y por qué el botón es la imagen entera y no un icono— está en
   `pintarGaleria`.

   LO QUE HACE QUE ESTO VALGA LA PENA NO ES EL MODAL, ES EL ARCHIVO. La
   galería ya enseña sus renders a 1.178 px con archivos de 1.400, así
   que una lupa montada sobre ESOS archivos habría enseñado lo mismo
   estirado — que es justo lo contrario de lo que promete. Por eso entró
   antes la tercera talla en `derivados.ps1`: 2.560 px en las apaisadas y
   lo que dé el master en las verticales.

   LA IMAGEN CABE ENTERA EN LA PANTALLA *(11 sep 2026, lo pidió Israel)*.
   La primera versión la enseñaba a tamaño natural y dejaba que la capa
   hiciera scroll, con el argumento de que así una vertical se veía más
   grande. En la práctica lo que se veía era un render recortado por los
   bordes, y una obra no se enseña a trozos. Ahora se ajusta a lo que
   quepa —94vw y 94svh— y se ve completa.

   LO QUE ESO CUESTA, dicho claro: en las verticales, más pequeña que en
   la propia galería. El render de día del Cottage sale a unos 646 px de
   ancho contra los 1.178 de la página. Es el precio de verla entera y se
   pagó a sabiendas. En las apaisadas no se paga nada: siguen ganando el
   doble.

   Y SIGUE SIN AMPLIARSE NUNCA. `--ancho` son los píxeles reales del
   archivo, así que el tope es el menor de tres: 94vw, lo que deje el alto
   y el propio archivo. Si la pantalla da para más, sobra fondo.

   LA ANIMACIÓN SALE DE LA MINIATURA, no del centro de la nada: se mide
   la caja del render en la galería y la caja final, y la imagen viaja de
   una a otra. Es lo que hace que se lea como "esto se amplía" y no como
   "ha aparecido una ventana".

   Y ARRANCA CON LA MINIATURA PUESTA, que es el detalle que la hace
   inmediata: el archivo grande tarda en llegar y esperarlo dejaría el
   gesto colgado. La miniatura ya está descodificada, así que se pinta al
   instante, se anima, y el grande la sustituye cuando llega. Como los dos
   tienen la misma proporción, al cambiar no se mueve nada: solo se pone
   nítida. */
function activarLupa(){
  const disparos = $$('.galeria__ampliar');
  if(!disparos.length) return;

  const capa = document.createElement('div');
  capa.className = 'lupa';
  capa.hidden = true;
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.innerHTML =
    `<button class="lupa__cerrar mono" type="button" aria-label="Close">ESC ✕</button>
     <div class="lupa__pista"><img class="lupa__img" alt=""></div>`;
  document.body.append(capa);

  const img    = $('.lupa__img', capa);
  const cerrar = $('.lupa__cerrar', capa);
  let abridor  = null;

  const abrir = (boton) => {
    abridor = boton;
    const mini = boton.closest('.galeria__pieza')?.querySelector('img');
    img.alt = mini ? mini.alt : '';
    /* La miniatura primero: ya está descodificada, así que la capa se
       pinta en el mismo fotograma del clic. El grande entra detrás. */
    img.src = mini ? mini.currentSrc : boton.dataset.grande;
    capa.style.setProperty('--ancho', boton.dataset.ancho + 'px');
    capa.hidden = false;
    /* EL SCROLL DE FONDO SE PARA POR LOS DOS SITIOS, y hace falta:
       `peso.stop()` corta la rueda y el táctil que pasan por Lenis, pero
       no la barra de scroll ni las flechas del teclado, que siguen siendo
       del navegador. La clase se encarga de esos. Al cerrar se deshacen
       las dos, en el orden inverso.

       Y SE COMPENSA EL ANCHO DE LA BARRA, que si no la página da un salto
       lateral. Al quitarle el scroll al documento desaparece su barra, y
       eso son 15 px de ancho que aparecen de golpe: medido, `clientWidth`
       pasa de 2545 a 2560, así que todo lo centrado se corre 7 px y al
       cerrar vuelve. Detrás de la capa casi no se ve; el salto de vuelta,
       sí. El relleno ocupa exactamente lo que ocupaba la barra. */
    const barra = innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add('sin-scroll');
    if(barra > 0) document.documentElement.style.paddingRight = barra + 'px';
    peso?.stop();
    cerrar.focus();

    crecer(mini);
    /* El archivo grande, por detrás. Se pide DESPUÉS de pintar y animar,
       así que el gesto no espera a la red. Al llegar solo cambia la
       nitidez: misma proporción, misma caja. */
    if(boton.dataset.grande && boton.dataset.grande !== img.src){
      const grande = new Image();
      grande.decoding = 'async';
      grande.onload = () => { if(!capa.hidden && abridor === boton) img.src = grande.src; };
      grande.src = boton.dataset.grande;
    }
  };

  /* LA AMPLIACIÓN, de la miniatura a su sitio. Se mide dónde está el
     render en la página y dónde acaba de quedar la imagen en la capa, y
     se recorre la diferencia — la técnica de siempre: primero se le pone
     la transformación que la devuelve al origen, y después se le quita.

     Se anima `transform` y nada más, que es lo único que no cuesta
     maquetación. Y sin rebote, que la sección 5 lo prohíbe: sale con
     velocidad y frena, como todo lo demás de esta web.

     Con movimiento reducido no ocurre: la imagen aparece puesta. */
  const crecer = (mini) => {
    if(reducido || !mini || !img.getAnimations) return;
    const desde = mini.getBoundingClientRect();
    const hasta = img.getBoundingClientRect();
    if(!desde.width || !hasta.width) return;

    const escala = desde.width / hasta.width;
    const dx = (desde.left + desde.width  / 2) - (hasta.left + hasta.width  / 2);
    const dy = (desde.top  + desde.height / 2) - (hasta.top  + hasta.height / 2);

    img.animate(
      [{ transform:`translate(${dx}px, ${dy}px) scale(${escala})`, opacity:.6 },
       { transform:'none', opacity:1 }],
      { duration:420, easing:'cubic-bezier(.22,.61,.24,1)' }
    );
    capa.animate([{ opacity:0 }, { opacity:1 }], { duration:260, easing:'ease-out' });
  };

  const cerrarLupa = () => {
    if(capa.hidden) return;
    capa.hidden = true;
    document.documentElement.classList.remove('sin-scroll');
    document.documentElement.style.paddingRight = '';
    peso?.start();
    /* Se suelta el archivo grande: son entre 238 KB y 1,2 MB
       descodificados en memoria, y volver a abrir lo saca de la caché
       del navegador sin pedir red. */
    img.removeAttribute('src');
    capa.scrollTop = 0;
    abridor?.focus();
    abridor = null;
  };

  disparos.forEach(b => b.addEventListener('click', () => abrir(b)));

  /* Se cierra pulsando el fondo, no la imagen. Con una vertical la capa
     hace scroll, y ahí un clic en la obra mientras se recorre sería
     cerrarla sin querer. */
  capa.addEventListener('click', e => {
    if(e.target === capa || e.target.closest('.lupa__cerrar')) cerrarLupa();
  });

  /* El foco no se sale: dentro solo hay una cosa que pulsar, así que el
     tabulador vuelve siempre a ella. Y al cerrar, el foco regresa al
     render desde el que se abrió — sin eso, quien navega con teclado
     acaba al principio de la página. */
  addEventListener('keydown', e => {
    if(capa.hidden) return;
    if(e.key === 'Escape'){ cerrarLupa(); }
    else if(e.key === 'Tab'){ e.preventDefault(); cerrar.focus(); }
  });
}

/* ---- El monograma de la barra ---------------------------
   *(27 ago 2026)* El mismo logo en metal que aterriza en la barra de la
   home, con las mismas luces. Lo monta `marca.js`, que es UN SOLO
   módulo para los dos sitios — ver su cabecera.

   Aquí se carga solo desde el `.glb`, porque en estas páginas no hay
   vuelo del que recogerlo.

   SE CARGA APARTE Y AL FINAL, y esa es la decisión que hay detrás:
   Three y el cargador de glb son unos 240 KB para un logo de 26 px que
   se dibuja UNA VEZ y no se mueve. Se aceptan por dos razones —van con
   `defer`, así que no bloquean nada, y quien llega por el carrusel de
   la home ya los tiene en caché, que es por donde llega casi todo el
   mundo—. Quien caiga aquí desde un enlace compartido los paga, y por
   eso van los últimos y por eso la página entera funciona sin ellos.

   Si algún día pesan de más, la salida es sacar una imagen del propio
   render con alfa: la marca es estática, así que un WebP de 2 KB da
   exactamente el mismo píxel. No se hizo ahora porque una imagen
   horneada se queda vieja en silencio el día que el logo cambie,
   mientras que esto sigue al `.glb` solo. */
async function activarMarca(){
  const lienzo = $('#marca-canvas');
  if(!lienzo) return;

  /* Los `<script defer>` de Three van antes que este módulo en el HTML y
     el navegador los ejecuta en orden, así que a estas alturas THREE
     debería estar. El `if` no es paranoia: basta con que alguien mueva
     una etiqueta de sitio, o que el CDN tarde, para que no lo esté — y
     entonces la marca se perdería en silencio en vez de esperar un
     momento. Si al terminar de cargar la página sigue sin haber THREE,
     `montarMarca` devuelve un objeto vacío y la barra se queda con su
     texto. */
  if(!window.THREE){
    await new Promise(r => addEventListener('load', r, { once:true }));
    if(!window.THREE) return;
  }

  const { montarMarca } = await import('./marca.js');
  montarMarca(lienzo, {
    logo: RAIZ + 'assets/logo.glb',
    /* La clase enciende el lienzo con un fundido cuando ya hay algo
       dibujado. Sin esto se ve el hueco vacío mientras carga. */
    alEstar: () => lienzo.closest('.nav__marca')?.classList.add('puesta')
  });
}

/* ---- El peso del scroll ---------------------------------
   *(27 ago 2026, tarde)* Lenis. La rueda deja de saltar de golpe y la
   posición persigue al destino con interpolación. Es buena parte de por
   qué las webs de referencia se sienten como se sienten, y no se puede
   conseguir con CSS: `scroll-behavior: smooth` solo suaviza los saltos
   a un ancla, no la rueda.

   Va copiada en `vendor/` y no enlazada a un CDN — el porqué está en su
   LEEME. Y lo que hace que se pueda meter aquí sin romper nada es que
   hace SCROLL NATIVO DE VERDAD: `position: sticky`,
   `animation-timeline: view()` y `scrollY` siguen valiendo. Una
   librería de scroll que moviera el contenido con un `transform`
   rompería las tres cosas a la vez.

   POR AHORA SOLO EN LAS PÁGINAS DE PROYECTO. La home no lo lleva, y no
   por olvido: allí hay un carrusel que ya interpola su propia posición
   con un muelle, el vuelo del logo atado al scroll y la deriva de la
   malla. Meter un segundo interpolador debajo de todo eso hay que
   probarlo pieza por pieza, y hoy toca el Terminator.

   Con movimiento reducido no se monta. Alguien que ha pedido que no le
   muevan la pantalla no quiere que además el scroll tenga inercia. */
let peso = null;

async function activarPeso(){
  if(reducido) return;
  try{
    const { default: Lenis } = await import('./vendor/lenis.mjs');
    peso = new Lenis({
      /* Interpolación por amortiguación en vez de duración fija: así el
         peso no depende de lo largo que sea el gesto. 0,1 da una inercia
         que se nota sin llegar a sentirse pastosa — más bajo y el scroll
         parece que va con retraso, que es la queja de siempre con estas
         librerías. */
      lerp: 0.1,
      /* El táctil se queda como está. El scroll con inercia de un móvil
         ya lo hace el sistema, y suavizarlo por encima da el efecto de
         goma que hace que la gente crea que la web va lenta. */
      smoothWheel: true,
      syncTouch: false
    });
    const paso = (t) => { peso.raf(t); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    /* Con la carga delante, quieto: la rueda pasa por aquí y no por el
       bloqueo de carga-proyecto.js. */
    if(carga.activa){ peso.stop(); carga.alTerminar(() => peso.start()); }
  }catch(e){
    /* Si el módulo no carga, la página se queda con el scroll del
       navegador. Se pierde el peso y no se pierde nada más. */
    console.warn('Lenis no se ha podido cargar; scroll normal.', e);
  }
}

/* ---- Ficha técnica --------------------------------------
   Lo que hace que esta página valga para un lead. Las filas cuyo dato
   sea `null` NO se pintan: están a null a propósito porque Israel
   todavía no ha dado las cifras, y un lead las lee en serio — inventarse
   un número de tris es la forma más rápida de perder una entrevista.

   Cuando lleguen los datos, esta sección se llena sola. */
function pintarDatos(){
  const filas = [
    /* Sin fecha desde el 18 dic 2026 (decisión de Israel): la obra no
       caduca y la fecha sí. Se fue de la ficha y de los datos. */
    ['Role',         ficha.rol],
    ['Software',     (ficha.software || []).join(' · ') || null],
    ['Triangles',    ficha.tris],
    ['Textures',     ficha.texturas],
    ['Materials',    ficha.materiales],
    ['Trim sheet',   ficha.trimSheet]
  ].filter(([, v]) => v !== null && v !== undefined && v !== '');

  /* Cada fila se revela por su cuenta y con retardo creciente, no el
     bloque entero de golpe. Es la diferencia entre que la ficha aparezca
     y que la ficha SE LEA: escalonadas, el ojo las recorre en el orden en
     que están escritas.

     El retardo se corta a la quinta para que la última fila no se haga
     esperar medio segundo. Escalonar no es hacer cola. */
  $('#datos').innerHTML = filas.map(([k, v], i) => `
    <div class="dato" style="--i:${Math.min(i, 4)}">
      <dt class="mono mute">${k}</dt>
      <dd>${v}</dd>
    </div>`).join('');

  /* El crédito del trabajo en equipo va aquí, a tamaño de lectura y no
     en letra pequeña. En el Terminator el T-800 no es suyo, y desde que
     la portada la preside el robot esto dejó de ser una nota para pasar
     a ser imprescindible. */
  const credito = $('#credito');
  if(ficha.equipo && ficha.credito){
    credito.textContent = ficha.credito;
  }else{
    credito.hidden = true;
  }

  /* Aquí hubo un aviso de "los datos de recuento, texturas y materiales
     todavía no están publicados", que se quitó el 27 ago 2026 por
     decisión de Israel. La idea era que un lead entendiera que faltan en
     vez de creer que se olvidaron; en la página, lo que hacía era
     SEÑALAR EL HUECO. Una ficha con rol, fecha y software se lee entera;
     la misma ficha con un cartel debajo diciendo lo que no hay se lee
     como incompleta.

     Que las filas a `null` no se pinten sigue en pie, y eso es lo que
     importaba: no se inventan cifras. Cuando lleguen, la ficha se llena
     sola. */
}

/* ---- Galería --------------------------------------------
   Beauty shots y vídeo. El vídeo va SILENCIADO, en bucle y sin
   controles, con una pausa discreta; en móvil, solo el fotograma de
   portada, que es lo que pide la sección 7. */
function pintarGaleria(){
  const seccion = $('#galeria');
  const lista = $('#galeria-lista');
  const imagenes = ficha.galeria || [];

  if(!imagenes.length && !ficha.video){ seccion.hidden = true; return; }

  /* Sin `data-revelar`: la cortina de la galería la conduce el scroll,
     como todo lo que hay por debajo de la portada. Ver el bloque de la
     escena en proyecto.css. Una imagen que se descubre se lee como que
     la enseñan; la misma apareciendo por opacidad se lee como que
     estaba cargando. */
  /* EL BOTÓN DE AMPLIAR, ARRIBA A LA DERECHA DE CADA RENDER *(11 sep
     2026, decisión de Israel)*. La primera versión no tenía botón: se
     pulsaba el render entero y lo anunciaba el cursor. Se avisó de que un
     control encima de la obra choca con la sección 4 —los efectos viven
     donde no hay obra— y Israel lo pidió igual, con el aviso delante.

     Y una cosa que el botón hace mejor que el cursor, que conviene tener
     escrita: **en táctil no hay cursor**, así que aquella versión no
     anunciaba nada en un teléfono. El botón sí.

     VA VISIBLE DESDE EL PRINCIPIO, no al pasar el ratón: un control que
     aparece al acercarse no existe para quien no tiene ratón, y la regla
     del 7 sep dice que un botón tiene que estar entero desde que se ve.
     Lo discreto lo pone el tamaño y el color, no el esconderlo.

     SIN `grande` NO HAY BOTÓN, y no hay ningún caso especial escrito en
     el resto del código: la imagen se queda como estaba. Una ficha vieja
     no se rompe, y un render al que todavía no se le haya sacado la talla
     grande simplemente no amplía. */
  lista.innerHTML = imagenes.map(figuraGaleria).join('');
  pintarCorto();
}

/* Un render de galería con su botón de ampliar. Lo usan la galería y el
   capítulo del final —`masRenders`—: la misma pieza en dos sitios. */
function figuraGaleria(g){
    const [chico, grande] = g.anchos ?? [700, 1400];
    const alt = g.alt || '';
    const ampliar = g.grande
      ? `<button class="galeria__ampliar" type="button"
                 data-grande="${ruta(g.grande.web)}" data-ancho="${g.grande.ancho}"
                 aria-label="View larger: ${alt}">
           <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
             <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>
           </svg>
         </button>`
      : '';
    return `<figure class="galeria__pieza">
              <img src="${ruta(g.web)}"
                   srcset="${ruta(g.chico)} ${chico}w, ${ruta(g.web)} ${grande}w"
                   sizes="(max-width:900px) 92vw, 1180px"
                   alt="${alt}" loading="lazy" decoding="async">
              ${ampliar}
            </figure>`;
}

/* ---- Más renders ----------------------------------------
   *(3 dic 2026, lo pidió Israel)* Un capítulo al FINAL de la página, tras
   el desglose, para los renders que acompañan pero no abren: en el
   Terminator, la chatarra y el columpio, que iban debajo del corto y
   dejaron sitio al T-800. Sin el campo, el capítulo no existe y no
   cuenta en la numeración. */
function pintarMas(){
  const seccion = $('#mas');
  const imagenes = ficha.masRenders || [];
  if(!imagenes.length){ seccion.hidden = true; return; }
  seccion.hidden = false;
  $('#mas-lista').innerHTML = imagenes.map(figuraGaleria).join('');
}

/* ---- El corto, con su marco -----------------------------
   EL MARCO *(3 dic 2026, Israel eligió entre tres)*: cuatro escuadras
   ámbar en las esquinas —las mismas de la ventana de render de la
   pantalla de carga— y una línea de datos arriba y otra abajo, en mono:
   título, proporción y fotogramas por segundo; y un timecode que corre
   con el vídeo contra su duración. Es lo que vería un lead en una sala
   de montaje, y ata el corto con la entrada a la web.

   NADA DE ESTO VA ENCIMA DE LA IMAGEN: las escuadras y los datos viven
   en el aire que el marco deja alrededor del vídeo. La sección 4 lo
   pide —los efectos viven donde no hay obra—, y además la barra nativa
   se dibuja en el borde de abajo del vídeo y no se puede tapar.

   La proporción no se escribe: sale de `videoEncuadre`. Los fps sí,
   `videoFps`, porque el navegador no los expone. */
function pintarCorto(){
  const cajaVideo = $('#video');
  if(!ficha.video){ cajaVideo.hidden = true; return; }

  /* CON SONIDO, CON BARRA DE REPRODUCCIÓN Y SIN ARRANCAR SOLO. Esto
     revisa lo que la sección 7 del brief decía del vídeo —"silenciado, en
     bucle, sin controles, con pausa discreta"—, y el motivo es que aquella
     regla se escribió para un vídeo que hacía de ambiente. Aquí no lo es:
     es un corto de veintisiete segundos con banda sonora, en la página de
     su propio proyecto, y quien ha bajado hasta aquí ha venido a verlo.

     Las tres cosas van juntas y no se pueden separar: un vídeo con sonido
     NO puede arrancar solo —todos los navegadores lo bloquean, y con
     razón—, así que hace falta que el visitante le dé al play, y para eso
     hace falta un control visible. Quitar el `muted` sin quitar el
     autoplay habría dado un vídeo que no arranca y nadie sabe por qué.

     `controls` nativo y no el botón discreto de antes: una barra de
     verdad trae posición, volumen y pantalla completa, y en un corto con
     sonido eso no es adorno, es poder mirarlo.

     El clip de la tarjeta del carrusel sigue mudo, en bucle y sin
     controles. Ahí la regla original sigue siendo la buena: es ambiente. */
  /* EL RECORTE DE LAS BANDAS NEGRAS. El corto del Terminator son
     1280×720 de archivo pero 1280×604 de imagen, a partir de y=58:
     el master traía las barras QUEMADAS y el derivado las heredó. Sin
     esto, el vídeo se ve con un pilarón negro arriba y otro abajo
     dentro de su marco, y eso no se lee como formato, se lee como
     error.

     Medido con `cropdetect` sobre el propio derivado, no supuesto —es
     la misma regla que ya se aplicó al recortar el clip de la tarjeta:
     "Se mide con cropdetect, no se supone".

     Va en la ficha y no aquí porque es un dato del archivo, y el
     siguiente vídeo que entre no tiene por qué traer barras. Sin el
     campo se asume 16/9, que es no recortar nada. */
  cajaVideo.style.setProperty('--video-encuadre', ficha.videoEncuadre || '16 / 9');

  const [ew, eh] = String(ficha.videoEncuadre || '16 / 9').split('/').map(parseFloat);
  const proporcion = (ew / eh).toFixed(2).replace(/\.?0+$/, '');
  /* UN VÍDEO CASI CUADRADO NO VA A SANGRE *(18 dic 2026, el recorrido de
     La casa del herrero, 1:1)*: a lo ancho de la ventana mediría ~1.900 px
     de alto. Con la clase, el ancho se limita a lo que cabe de alto en la
     pantalla. Solo por debajo de 1,4:1, así que el corto del Terminator
     (2,11:1) no cambia en nada. */
  if(ew / eh < 1.4){
    cajaVideo.classList.add('video--alto');
    cajaVideo.style.setProperty('--video-prop', String(ew / eh));
  }
  const fps = ficha.videoFps || 24;
  const datosArriba = [`${proporcion} : 1`, `${fps} fps`, ficha.videoAudio ? 'stereo' : null]
    .filter(Boolean).join(' · ');

  cajaVideo.innerHTML = `
    <div class="video__marco">
      <p class="video__datos mono" aria-hidden="true">
        <span>${ficha.obra?.titulo || ficha.titulo}</span><span>${datosArriba}</span>
      </p>
      <div class="video__lienzo">
        <video id="video-el" controls playsinline preload="none"
               ${ficha.videoPortada ? `poster="${ruta(ficha.videoPortada)}"` : ''}
               aria-label="${ficha.titulo} project video"></video>
        <i class="video__esq video__esq--ni" aria-hidden="true"></i>
        <i class="video__esq video__esq--nd" aria-hidden="true"></i>
        <i class="video__esq video__esq--si" aria-hidden="true"></i>
        <i class="video__esq video__esq--sd" aria-hidden="true"></i>
      </div>
      <p class="video__datos mono" aria-hidden="true">
        <span class="video__tc" id="video-tc">00:00:00:00</span><span id="video-dur"></span>
      </p>
    </div>`;

  const v = $('#video-el');

  /* EL TIMECODE, horas:minutos:segundos:fotogramas. Corre con el vídeo
     fotograma a fotograma mientras suena —`timeupdate` solo llega cuatro
     veces por segundo, y un contador de fotogramas que salta de seis en
     seis se lee roto— y se queda quieto en pausa. */
  const tc = $('#video-tc'), dur = $('#video-dur');
  const formato = (t) => {
    const f = Math.floor(t * fps + 1e-6);
    const p = n => String(n).padStart(2, '0');
    return `${p(Math.floor(f / (3600 * fps)))}:${p(Math.floor(f / (60 * fps)) % 60)}:${p(Math.floor(f / fps) % 60)}:${p(f % fps)}`;
  };
  const marcar = () => { tc.textContent = formato(v.currentTime); };
  let corriendo = 0;
  const correr = () => {
    marcar();
    corriendo = v.paused ? 0 : requestAnimationFrame(correr);
  };
  v.addEventListener('play', () => { if(!corriendo) correr(); });
  v.addEventListener('seeked', marcar);
  v.addEventListener('loadedmetadata', () => { dur.textContent = formato(v.duration); });

  /* La fuente se pone al acercarse, no al cargar la página: son casi 4 MB
     y no los paga quien no baja hasta la galería. `metadata` y no `auto`
     porque con eso ya salen la duración y la barra, que son unos pocos KB
     —el archivo lleva el índice al principio, `+faststart`—, y el resto
     no se descarga hasta que se pulsa play. */
  const ponerFuente = () => {
    if(v.src) return;
    v.preload = 'metadata';
    v.src = ruta(ficha.video);
  };

  if('IntersectionObserver' in window){
    new IntersectionObserver(([e]) => {
      if(e.isIntersecting){ ponerFuente(); return; }
      /* Fuera de pantalla se pausa. Con sonido esto deja de ser una
         optimización y pasa a ser educación: un corto sonando en una
         sección que ya no estás mirando es exactamente lo que hace que se
         cierre la pestaña. */
      if(!v.paused) v.pause();
    }, { threshold:0.15 }).observe(cajaVideo);
  }else{
    ponerFuente();
  }
}

/* ---- Visor de pases -------------------------------------
   Cuatro botones por asset: beauty, wireframe, normales y checker de
   texel density. Si un asset solo trae beauty, los botones NO aparecen:
   un visor con un solo pase es una imagen con adornos.

   LAS CUATRO IMÁGENES VAN APILADAS, no se sustituye el `src`. Dos
   razones y las dos son el mismo requisito del brief —"si saltan al
   cambiar de pase, el efecto se rompe"—: cambiando el `src` hay un
   parpadeo mientras el navegador decodifica, y la caja se recalcula.
   Apiladas en el mismo cuadro y cruzando la opacidad, el cambio es
   exactamente lo que promete: la misma cámara, otra información.

   Comprobado el 27 ago 2026 que los pases encajan de verdad: sobre el
   master de 4096, la caja del alfa de beauty, normales y checker es
   idéntica al píxel, y el wireframe se sale entre 4 y 8 px porque su
   trazo monta sobre el borde de la silueta. A los 900 px a los que se
   ven, píxel y medio. */

/* `rig` entra el 3 dic 2026 con el busto del T-800: los controles del rig
   pintados sobre el render. Es opcional como todos — una pieza sin él
   enseña sus cuatro botones de siempre. */
/* `basecolor` entra el 18 dic 2026 con La casa del herrero (Stylized): en
   estilizado el color base es lo que enseña la mano pintada, y esas piezas
   lo traen en lugar de las normales. Va justo detrás del beauty. */
const NOMBRES = { beauty:'Beauty', basecolor:'Base color', wireframe:'Wireframe', normal:'Normals', checker:'Checker', rig:'Rig' };
const ORDEN = ['beauty', 'basecolor', 'wireframe', 'normal', 'checker', 'rig'];

/* Los ayudantes del visor viven fuera de pintarVisor desde el 3 dic
   2026: los usa también el busto del T-800, en su propio capítulo. */

  /* LA FORMA DEL MARCO, en píxeles reales del derivado. El marco toma la
     forma de la obra desde el 10 sep 2026 —ver proyecto.css—, y la
     proporción se DECLARA porque el cuadro tiene que medir antes de que
     sus capas carguen: van con `loading="lazy"` y encima llevan la
     cortina conducida por el scroll. Es el caso de `videoEncuadre`.

     Sin el campo cae en 1 / 1, que es lo que había hasta hoy y lo que le
     va bien a una pieza cuadrada. Así una ficha vieja no se rompe: se
     comporta como antes. */
  const encuadre = (a) => {
    const [w, h] = String(a.encuadre || '1 / 1').split('/').map(n => parseFloat(n));
    return (w > 0 && h > 0) ? `--enc-w:${w};--enc-h:${h}` : '';
  };

  /* LAS CIFRAS DE CADA PIEZA *(11 sep 2026, las dio Israel)*. Van pegadas
     a la pieza que describen y no en la ficha técnica de arriba, y el
     motivo es que serían FALSAS ahí: el Terminator tiene dos piezas y el
     Ekko tres, así que una cifra de proyecto obligaría a sumar o a
     promediar, y eso es inventar un dato. Aquí cada número es de la pieza
     que se está mirando y no hay nada que interpretar.

     El Hard surface es la excepción y la lleva a nivel de proyecto: no
     tiene desglose donde colgarla. Ver su ficha.

     El `high poly` NO ES DECORACIÓN. Israel lo escribió solo en tres de
     las seis piezas —rifle, calavera y Formentor—, así que en esas el
     recuento es el del modelo denso y en las otras no. Borrarlo sería
     hacer pasar por lo mismo dos cifras que no lo son, y es exactamente
     el tipo de dato que un lead lee en serio.

     Cada línea lleva su icono, dibujado con MÁSCARA CSS igual que los del
     listado de programas: el archivo pone la silueta y el color lo pone
     `--mute`. Los genera `derivados.ps1`. */
  const CIFRAS = [
    ['tris',        'tris.png',        c => `${c.tris} tris${c.altaPoly ? ' · high poly' : ''}`],
    ['sets',        'texture-set.png', c => `${c.sets} texture set${c.sets === 1 ? '' : 's'}`],
    ['resolucion',  'texture-res.png', c => c.resolucion]
  ];

  const cifras = (a) => {
    const c = a.cifras;
    if(!c) return '';
    /* Cada dato se pinta solo si existe: una pieza a la que le falte el
       recuento enseña los otros dos en vez de un hueco o un "null". */
    const filas = CIFRAS.filter(([k]) => c[k] !== null && c[k] !== undefined && c[k] !== '')
      .map(([, icono, texto]) => `
        <li class="cifra">
          <i class="cifra__icono" aria-hidden="true"
             style="-webkit-mask-image:url('${ruta('assets/iconos/' + icono)}');mask-image:url('${ruta('assets/iconos/' + icono)}')"></i>
          <span>${texto(c)}</span>
        </li>`).join('');
    return filas ? `<ul class="cifras mono">${filas}</ul>` : '';
  };

function visorHTML(a, i, total){
    const disponibles = ORDEN.filter(k => a.pases && a.pases[k]);
    /* El primero de la pila —el beauty— lleva además `--fondo`, que lo
       deja encendido siempre. Es lo que evita que se vea el fondo de la
       página por el hueco que deja un fundido cruzado; el porqué, con
       la cuenta, está en proyecto.css. */
    const capas = disponibles.map((k, j) => `
      <img class="visor__capa${j === 0 ? ' visor__capa--activa visor__capa--fondo' : ''}"
           data-pase="${k}" src="${ruta(a.pases[k])}"
           alt="${a.nombre}, ${NOMBRES[k].toLowerCase()} pass"
           loading="lazy" decoding="async" draggable="false">`).join('');

    /* Un solo pase: sin botonera.

       Los botones llevaban un `--i` con su posición, que era lo que
       escalonaba su entrada. Se fue con la animación *(7 sep 2026, lo
       paró Israel)*: la botonera se ve entera desde el primer momento.
       Ver el bloque de la escena en proyecto.css. */
    const mando = disponibles.length < 2 ? '' : `
      <div class="visor__mando mono" role="group" aria-label="${a.nombre} passes">
        ${disponibles.map((k, j) => `
          <button type="button" data-pase="${k}"
                  aria-pressed="${j === 0}"><span>${NOMBRES[k]}</span></button>`).join('')}
      </div>`;

    /* EL ORDEN DEL ACTO, y es lo que hace que un asset se lea como una
       pieza y no como una celda de una tabla: primero la PIEZA, que se
       descubre con la cortina y se asienta, y a media cortina entra su
       nombre.

       LA BOTONERA NO ENTRA: está entera desde que se ve *(7 sep 2026,
       lo paró Israel)*. Llegaba la última y escalonada, con el
       argumento de que así se leía como "aquí viene la pieza... y ahora
       puedes darle la vuelta". Mirado en la página, lo que se veía era
       una botonera a medio montar — y un control a medias no invita a
       pulsarlo, parece que no ha cargado.

       El escalonado NO son retardos en milisegundos: son tramos distintos
       del recorrido del scroll, y quién va antes lo decide la geometría.
       El cuadro mide 900 px y el panel unos 200, y los dos van centrados
       en la misma fila, así que el borde de arriba del cuadro asoma por
       la pantalla mucho antes que el del panel y empieza a descubrirse
       solo. Ver el bloque de la escena en proyecto.css. */
    /* `.visor__pieza` era lo que GIRABA dentro del tren, y por eso
       existía: la perspectiva tiene que vivir un solo nivel por encima
       de lo que rota. Retirado el tren *(10 sep 2026)* ya no gira nada,
       pero el div se queda porque es lo que centra la columna —rótulo,
       obra y botonera— y quitarlo movería la composición aprobada para
       ahorrar un elemento. Ver proyecto.css. */
    /* EL RÓTULO ARRIBA, LA OBRA EN MEDIO Y LA BOTONERA DEBAJO *(7 sep
       2026, lo pidió Israel)*. El nombre estaba pegado a los botones,
       en un solo bloque bajo la imagen, y ahí pasaban dos cosas: se
       leía después de la pieza que nombra, y se leía como parte del
       control.

       Ahora el orden del DOM ES el orden en pantalla —se fue el
       `order:-1` que tenía el cuadro—, así que lo que se lee, lo que se
       tabula y lo que se ve van en el mismo orden. */
    return `<article class="visor" data-visor="${i}" data-nombre="${a.nombre}">
              <div class="visor__pieza">
                <div class="visor__panel">
                  <span class="visor__indice mono"
                        aria-hidden="true">${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>
                  <h3 class="visor__nombre">${a.nombre}</h3>
                  ${cifras(a)}
                </div>
                <div class="visor__cuadro${a.fundido ? ' visor__cuadro--fundido' : ''}" style="${encuadre(a)}">
                  <div class="visor__pila">${capas}</div>
                </div>
                ${mando}
              </div>
            </article>`;
}

/* Un solo escuchador por contenedor en vez de uno por botón. Lo montan
   el desglose y el capítulo del T-800. */
function activarMandos(contenedor){
  contenedor.addEventListener('click', e => {
    const b = e.target.closest('.visor__mando button');
    if(!b) return;
    const visor = b.closest('.visor');
    /* Solo los botones de SU grupo: el diorama del herrero lleva una
       botonera por prop dentro del mismo visor *(18 dic 2026)*. */
    $$('button', b.closest('.visor__mando')).forEach(o =>
      o.setAttribute('aria-pressed', String(o === b)));
    $$('.visor__capa', visor).forEach(c =>
      c.classList.toggle('visor__capa--activa', c.dataset.pase === b.dataset.pase));
  });
}

/* LA LUPA DE LOS PROPS *(4 dic 2026, lo pidió Israel)*. Un círculo que
   amplía lo que hay bajo el ratón, en el pase que se esté mirando —en
   wireframe o checker es donde más enseña: la topología de cerca—.

   - Se abre al DEJAR QUIETO el ratón sobre la obra un instante (260 ms),
     no al pasar: quien solo cruza la pieza o va a los pases no se la
     encuentra encima. Abierta, sigue al ratón sin espera. Se cierra al
     salir de la obra, con un clic, con Escape o al hacer scroll.
   - Amplía a PÍXEL REAL de la talla grande (`lupa` en la ficha), entre 2×
     y 3,5×. Mientras esa talla llega, enseña el archivo que ya está en
     pantalla, y la cambia al llegar: la lupa no espera a la red.
   - Solo con ratón: en táctil no hay "encima" y no existe. */
function montarLupa(contenedor, assets){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const lupa = document.createElement('div');
  lupa.className = 'lupa-circulo';
  lupa.setAttribute('aria-hidden', 'true');
  lupa.innerHTML = '<span class="lupa-circulo__x mono"></span>';
  document.body.append(lupa);
  const cifra = lupa.firstChild;
  const grandes = new Map();            // url → Image ya cargada (o cargando)
  /* `bloqueada`: cerrada con un clic o Escape, no se reabre SOLA hasta
     salir de la obra —si no, volvería enseguida y el clic no serviría—;
     otro clic sí la reabre. */
  let pila = null, abierta = false, espera = 0, ultimo = null, bloqueada = false, salida = -Infinity;

  $$('[data-prop]', contenedor).forEach((v, i) => {
    const a = assets[i];
    if(!a || !a.lupa) return;
    const p = $('.visor__pila', v);
    p.classList.add('con-lupa');
    p.dataset.lupaAncho = a.lupa.ancho;
    $$('.visor__capa', p).forEach(c => { if(a.lupa[c.dataset.pase]) c.dataset.lupa = ruta(a.lupa[c.dataset.pase]); });
  });

  /* La caja de la imagen DENTRO del <img>: va con `contain`. */
  const caja = (img) => {
    const r = img.getBoundingClientRect();
    const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w, h };
  };
  const activa = (p) => $('.visor__capa--activa', p) || $('.visor__capa', p);
  const cerrar = () => {
    clearTimeout(espera);
    if(!abierta) return;
    abierta = false;
    salida = performance.now();     // para reabrir al momento si vuelve
    lupa.classList.remove('lupa-circulo--abierta');
    if(pila) pila.classList.remove('lupa-activa');
  };
  const pintar = (e) => {
    const img = activa(pila);
    if(!img || !img.naturalWidth) return cerrar();
    const c = caja(img);
    const u = (e.clientX - c.x) / c.w, v = (e.clientY - c.y) / c.h;
    if(u < 0 || u > 1 || v < 0 || v > 1) return cerrar();
    const z = Math.min(3.5, Math.max(2, (+pila.dataset.lupaAncho || img.naturalWidth) / c.w));
    const url = img.dataset.lupa;
    let fuente = img.currentSrc || img.src;
    if(url){
      let g = grandes.get(url);
      if(!g){ g = new Image(); g.decoding = 'async'; g.src = url; grandes.set(url, g); g.onload = () => { if(abierta && ultimo) pintar(ultimo); }; }
      if(g.complete && g.naturalWidth) fuente = url;
    }
    const R = lupa.offsetWidth / 2, W = c.w * z, H = c.h * z;
    lupa.style.backgroundImage = `url("${fuente}")`;
    lupa.style.backgroundSize = `${W}px ${H}px`;
    lupa.style.backgroundPosition = `${R - u * W}px ${R - v * H}px`;
    lupa.style.translate = `${e.clientX - R}px ${e.clientY - R}px`;
    cifra.textContent = `×${z.toFixed(1)}`;
    if(!abierta){
      abierta = true;
      lupa.classList.add('lupa-circulo--abierta');
      pila.classList.add('lupa-activa');
    }
  };

  /* REABRIR SIN COSTE *(4 dic 2026, lo vio Israel: "le cuesta volver a
     activarse")*. Eran dos cosas:
     - "Quieto" era quieto AL PÍXEL: cada movimiento reiniciaba la espera,
       y el pulso de la mano la reiniciaba siempre. Ahora cuenta como
       quieto todo lo que no se aleje 10 px del punto donde empezó.
     - Cerrada con clic, solo se desbloqueaba saliendo del CUADRO entero,
       que es mucho más grande que la pieza. Ahora basta con salir de la
       obra, y otro clic sobre ella la reabre al momento.
     Y si se cerró por salir de la obra, al volver en el primer segundo y
     medio se abre sin esperar: ya sabías que estaba ahí. */
  const dentro = (e) => {
    const img = pila && activa(pila);
    if(!img || !img.naturalWidth) return false;
    const c = caja(img);
    return e.clientX >= c.x && e.clientX <= c.x + c.w && e.clientY >= c.y && e.clientY <= c.y + c.h;
  };
  let ancla = null;
  const armar = (e) => {
    ancla = [e.clientX, e.clientY];
    clearTimeout(espera);
    espera = setTimeout(() => { if(pila && ultimo && !bloqueada && dentro(ultimo)) pintar(ultimo); }, 220);
  };

  contenedor.addEventListener('pointermove', (e) => {
    if(e.pointerType !== 'mouse') return;
    const p = e.target.closest('.visor__pila.con-lupa');
    if(p !== pila){ cerrar(); pila = p; bloqueada = false; ancla = null; }
    if(!pila) return;
    ultimo = e;
    if(abierta) return pintar(e);
    if(!dentro(e)){ bloqueada = false; ancla = null; clearTimeout(espera); return; }
    if(bloqueada) return;
    if(performance.now() - salida < 1500) return pintar(e);
    if(!ancla || Math.hypot(e.clientX - ancla[0], e.clientY - ancla[1]) > 10) armar(e);
  });
  contenedor.addEventListener('pointerleave', () => { cerrar(); pila = null; ancla = null; });
  contenedor.addEventListener('click', (e) => {
    if(!e.target.closest('.visor__pila')) return;
    if(abierta){ cerrar(); bloqueada = true; salida = -Infinity; return; }
    if(pila && dentro(e)){ bloqueada = false; ultimo = e; pintar(e); }
  });
  addEventListener('keydown', (e) => { if(e.key === 'Escape' && abierta){ cerrar(); bloqueada = true; salida = -Infinity; } });
  addEventListener('scroll', () => { if(abierta){ cerrar(); salida = -Infinity; } ancla = null; }, { passive: true });
}

function pintarVisor(){
  const seccion = $('#pases');
  const assets = ficha.assets || [];
  if(!assets.length){ seccion.hidden = true; return; }
  /* Con `desglose.visor` las piezas ya las pintó pintarPieza como
     visores. */
  if(ficha.desglose && ficha.desglose.visor && ficha.destacada) return;

  /* La entrada del capítulo promete los cuatro pases, y va escrita en las
     cuatro cáscaras porque es la misma frase en todas. Si algún día entra
     un asset con beauty y nada más, esa frase pasaría a ser mentira: aquí
     no habría desglose, habría una imagen. Se retira sola.

     Hoy no se dispara —el rifle, la calavera, el reloj y las sillas
     tienen los cuatro—, y ese es justo el motivo de dejarlo escrito: el
     caso que no ocurre es el que nadie comprueba. */
  const hayDesglose = assets.some(a => ORDEN.filter(k => a.pases && a.pases[k]).length > 1);
  if(!hayDesglose) $('#pases .seccion__entrada').hidden = true;

  $('#pases-lista').innerHTML = assets.map((a, i) => visorHTML(a, i, assets.length)).join('');
  activarMandos($('#pases-lista'));
}

/* ---- La pieza destacada ---------------------------------
   *(3 dic 2026, lo pidió Israel)* Un capítulo entero para UNA pieza,
   entre la galería y el desglose. En el Terminator es el T-800:

     01 FULL BODY         la presentación, con sus cinco pases y la hoja;
                          pulsando el busto, su render en detalle
     02 MODEL INSPECTION  el turntable, con sus pases en movimiento
     03 RIG · BODY        el COG, con el editor de curvas
     04 RIG · FACE        la mandíbula, con el editor de curvas
     05 CLOSE-UP          el busto, SOLO si no puede ir dentro de la 01

   CADA ACTO ES UN VISOR *(sexta vuelta: Israel dibujó la referencia,
   `Portfolio-masters/terminator/REF_Visor`)*. Encima, el rótulo
   "02 / MODEL INSPECTION" y el título. Debajo, UN MARCO con escuadras
   ámbar y todo dentro: los pases apilados a la izquierda, la obra en
   el centro, a la derecha lo que cuenta cómo está hecha —la hoja, el
   dial del giro, las curvas del rig— y abajo una barra de reproducción
   con pausa, línea de progreso que se puede arrastrar, contador de
   fotogramas y pantalla completa.

   Antes de llegar aquí se probaron, el mismo día: actos centrados (se
   desperdiciaba media pantalla), una ventana con barra de título
   (Israel: "un cuadro flotando"), una sala a sangre sin caja ("queda
   vacío") y la composición de diegogil3d.com. La de ahora es la suya.

   TODAS LAS CIFRAS ESTÁN MEDIDAS en la escena de Maya: las de la hoja en
   `destacada.hoja`, las curvas en `assets/datos/` (maya/curvas_rig_t800.py).

   Cada acto es opcional: una ficha sin `giro` o sin `rig` enseña los
   demás, y sin `destacada` el capítulo no existe ni cuenta. */
const NOMBRES_GIRO = { beauty:'Beauty', wireframe:'Wireframe', checker:'Checker' };

function pintarPieza(){
  const seccion = $('#pieza');
  const d = ficha.destacada;
  if(!d){ seccion.hidden = true; return; }
  seccion.hidden = false;
  $('#t-pieza').textContent = d.titulo;

  let numero = 0;
  /* Las capas de vida del visor *(4 dic 2026, lo pidió Israel)*: el barrido,
     los dos LED de los cantos y las esquinas que respiran. Todo en CSS. */
  const esquinas = ['ni', 'nd', 'si', 'sd'].map(k => `<i class="vis__esq vis__esq--${k}" aria-hidden="true"></i>`).join('')
    + '<i class="vis__scan" aria-hidden="true"></i><i class="vis__led" aria-hidden="true">'
    + ['o', 'n', 'e', 's'].map(k => `<i class="vis__tira vis__tira--${k}"><b></b><b></b></i>`).join('') + '</i>';
  const PANTALLA = `<button type="button" class="vis__pantalla" aria-label="Full screen">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg></button>`;

  /* DOS COLUMNAS *(3 dic 2026, séptima vuelta, lo pidió Israel)*: la obra a
     la izquierda y todo lo demás a la derecha —pases, su nota y lo que
     cuenta cómo está hecha—. Solo los clips del rig llevan barra de
     reproducción, porque ahí arrastrar sirve: paras en un fotograma y ves
     qué hace cada curva. El resto lleva la pantalla completa al pie de
     la columna. */
  const visor = ({ rotulo, nombre, escena, der = '', barra = false, frames = 0, atributos = '' }) => {
    numero++;
    const controles = barra ? `
      <div class="vis__barra">
        <button type="button" class="vis__play" aria-label="Pause"><i></i><i></i></button>
        <div class="vis__linea" role="slider" tabindex="0" aria-label="Frame">
          <div class="vis__reglas mono" aria-hidden="true"></div>
          <span class="vis__cursor" aria-hidden="true"><b class="mono">1</b></span>
        </div>
        <span class="vis__contador mono"><b>001</b> / ${frames}</span>
        ${PANTALLA}
      </div>` : '';
    return `
    <article class="visor acto vis${barra ? ' vis--barra' : ''}" ${atributos}>
      <header class="vis__cabecera">
        <p class="vis__rotulo mono">${String(numero).padStart(2, '0')} / ${rotulo}</p>
        <h3 class="visor__nombre vis__titulo">${nombre}</h3>
      </header>
      <div class="vis__marco" style="--fase:${numero}">
        ${esquinas}
        <div class="vis__escena">${escena}</div>
        <div class="vis__der">${der}${barra ? '' : `<div class="vis__pie">${PANTALLA}</div>`}</div>
        ${controles}
      </div>
      <i class="vis__costura" aria-hidden="true"><b></b><b></b></i>
    </article>`;
  };
  const marco = (encuadre, dentro, clase = '') => {
    const [w, h] = String(encuadre).split('/').map(parseFloat);
    return `<div class="visor__cuadro visor__cuadro--libre ${clase}" style="--enc-w:${w};--enc-h:${h}">
              <div class="visor__pila">${dentro}</div>
            </div>`;
  };
  const titulo = (t) => `<p class="vis__titulillo mono">${t}</p>`;
  const mando = (aria, atributo, claves, nombres, notas = {}) => `
    <div class="visor__mando vis__pases mono" role="group" aria-label="${aria}">
      ${claves.map((k, j) => `<button type="button" ${atributo}="${k}" aria-pressed="${j === 0}"
          ${notas[k] ? `data-nota="${notas[k]}"` : ''}><span>${nombres[k] || k}</span></button>`).join('')}
    </div>
    <p class="vis__pase-nota mono" aria-live="polite"></p>`;
  const capasDe = (pases, alt, primero) => ORDEN.filter(k => pases[k]).map((k, j) =>
    j === 0 && primero ? primero : `<img class="visor__capa${j === 0 ? ' visor__capa--activa visor__capa--fondo' : ''}"
         data-pase="${k}" src="${ruta(pases[k])}" alt="${alt}, ${NOMBRES[k].toLowerCase()} pass"
         loading="lazy" decoding="async" draggable="false">`).join('');

  const actos = [];

  /* LA REGLA DE ALTURA *(4 dic 2026, lo pidió Israel)*: llena el hueco a
     la izquierda del robot y da la escala, que es lo primero que no sabe
     quien mira un render recortado. Vive DENTRO de la imagen —en % de sus
     píxeles—, así que escala con ella y se va con ella al entrar al
     busto.

     Segunda versión, el mismo día (Israel: "más a la izquierda, al revés
     y más chula"): sale de la imagen al hueco —`x` es NEGATIVA, en
     píxeles del render; en estrecho vuelve a `xEstrecho`, dentro—, y va
     espejada: eje a la izquierda y marcas y cifras hacia la obra. Marca
     cada 5 cm, más larga cada 10, con cifra cada 50; una barra de nivel
     junto al eje, la guía a la coronilla con su punto y otra tenue al
     suelo, hasta los pies (`pie`). */
  function regla(p){
    const a = p && p.altura;
    if(!a) return '';
    const [W, H] = String(p.encuadre).split('/').map(parseFloat);
    const pc = (v, t) => `${(v / t * 100).toFixed(3)}%`;
    const total = Math.round(a.m * 100);
    let marcas = '';
    for(let cm = 0; cm <= total; cm += 5){
      const tipo = cm === 0 || cm === total ? 'punta' : cm % 50 === 0 ? 'media' : cm % 10 === 0 ? 'diez' : 'cinco';
      const num = tipo === 'media' ? `<span>${(cm / 100).toFixed(1)}</span>` : '';
      marcas += `<i class="vis__altura-marca vis__altura-marca--${tipo}" style="bottom:${(cm / total * 100).toFixed(3)}%">${num}</i>`;
    }
    const caja = (x, s) => `--x${s}:${pc(x, W)};--ancho${s}:${pc(a.hasta - x, W)};--pie${s}:${(((a.pie ?? a.hasta) - x) / (a.hasta - x) * 100).toFixed(2)}%`;
    return `<div class="vis__altura mono" role="img" aria-label="Height: ${a.m.toFixed(2)} m"
               style="${caja(a.x, '')};${caja(a.xEstrecho ?? a.x, '-e')};top:${pc(a.cabeza, H)};height:${pc(a.suelo - a.cabeza, H)}">
              <i class="vis__altura-nivel"></i>
              <i class="vis__altura-eje"></i>${marcas}
              <i class="vis__altura-guia"></i>
              <i class="vis__altura-suelo"></i>
              <span class="vis__altura-total"><small>Height</small>${a.m.toFixed(2)}<em>m</em></span>
            </div>`;
  }

  /* EL DETALLE DEL BUSTO *(4 dic 2026, lo pidió Israel)*. La geometría
     del acercamiento, en % de la pila, sacada de los OJOS medidos en los
     dos renders: el punto entre los ojos de la presentación viaja hasta
     donde queda en el busto, y crece lo que crece la distancia entre ojos.
     Los dos planos hacen el mismo movimiento —uno hacia delante, el otro
     al revés—, así que la cabeza de uno cae encima de la del otro mientras
     se funden. Son dos cámaras, y no hay zoom continuo que las una: el
     fundido en pleno movimiento es lo que lo tapa. */
  /* GENERALIZADO *(4 dic 2026)* al entrar mano, piernas y pies: los ojos
     pasan a ser DOS PUNTOS cualesquiera que se vean en los dos renders
     —`en` sobre la presentación, `marcas` sobre el detalle—. El busto
     sigue dando los suyos con `ojos`. `bordes` devuelve también dónde cae
     la imagen del detalle dentro del cuadro, para fundir sus cuatro
     bordes: los primeros planos tocan los cuatro. */
  function detalle(p, x){
    if(!p || !x || !x.en || !x.marcas || !x.zona) return null;
    const [Wp, Hp] = String(p.encuadre).split('/').map(parseFloat);
    const [Wb, Hb] = String(x.encuadre).split('/').map(parseFloat);
    const k = Math.min(Wp / Wb, Hp / Hb), ox = (Wp - Wb * k) / 2, oy = (Hp - Hb * k) / 2;
    const medio = (o) => [(o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2];
    const sep = (o) => Math.hypot(o[1][0] - o[0][0], o[1][1] - o[0][1]);
    const P = medio(x.en), mb = medio(x.marcas), B = [ox + mb[0] * k, oy + mb[1] * k];
    /* `zoomMax` *(18 dic 2026)*: en el diorama del herrero un prop mide 15 px
       y su render 1.400, así que el viaje exacto sería de ×98 —el plano se
       desharía en píxeles antes del fundido—. Con tope, el detalle arranca
       algo más grande de lo que mide allí; el fundido lo tapa igual. */
    const Z = Math.min(sep(x.marcas) * k / sep(x.en), x.zoomMax || Infinity);
    const pc = (v, t) => `${(v / t * 100).toFixed(3)}%`;
    const dx = pc(B[0] - P[0], Wp), dy = pc(B[1] - P[1], Hp);
    const [x0, y0, x1, y1] = x.zona;
    return {
      plano:   `--o:${pc(P[0], Wp)} ${pc(P[1], Hp)};--t:translate(${dx}, ${dy}) scale(${Z.toFixed(4)})`,
      detalle: `--o:${pc(B[0], Wp)} ${pc(B[1], Hp)};--t:translate(calc(${dx} * -1), calc(${dy} * -1)) scale(${(1 / Z).toFixed(4)})`,
      punto:   `left:${pc(x0, Wp)};top:${pc(y0, Hp)};width:${pc(x1 - x0, Wp)};height:${pc(y1 - y0, Hp)}`,
      bordes:  `--m-l:${pc(ox, Wp)};--m-r:${pc(Wp - ox, Wp)};--m-t:${pc(oy, Hp)};--m-b:${pc(Hp - oy, Hp)}`
    };
  }
  /* La lista: el busto primero (con sus ojos y la `zona` de la
     presentación, como se escribió) y detrás `destacada.detalles`. */
  const p0 = d.presentacion;
  const detalles = [
    ...(d.busto && p0 && p0.ojos && d.busto.ojos
        ? [{ ...d.busto, nombre: 'Bust', en: p0.ojos, marcas: d.busto.ojos, zona: p0.zona, fundido: true }] : []),
    ...(d.detalles || []).map(x => ({ ...x, bordes: true }))
  ].map(x => ({ x, g: detalle(p0, x) })).filter(o => o.g);
  const bustoDentro = detalles.some(o => o.x.nombre === 'Bust');

  if(d.presentacion){
    const p = d.presentacion;
    const [chico, grande] = p.anchos;
    const pases = { beauty: p.web, ...(p.pases || {}) };
    /* EL `sizes` LO MIDE EL NAVEGADOR (`auto`, que vale porque la capa va
       con `loading="lazy"`) *(18 dic 2026, Israel: "para ser un 4K lo veo
       con baja resolución")*. Decía 640px, cifra de cuando el visor era
       pequeño: el diorama se pinta a 1091 px en 2560 y el navegador cogía
       el de 700 y lo ampliaba 1,7×. Donde no haya `auto`, 50vw. Y
       `extra{web, ancho}` añade una talla mayor al srcset (el herrero
       reutiliza la de 2000 del dial: mismo master y misma caja). */
    const tallas = [`${ruta(p.chico)} ${chico}w`, `${ruta(p.web)} ${grande}w`]
      .concat(p.extra ? [`${ruta(p.extra.web)} ${p.extra.ancho}w`] : []).join(', ');
    const beauty = `<img class="visor__capa visor__capa--activa visor__capa--fondo" data-pase="beauty"
              src="${ruta(p.web)}" srcset="${tallas}"
              sizes="auto, (max-width:960px) 86vw, 50vw"
              alt="${p.alt}" loading="lazy" decoding="async" draggable="false">`;
    const claves = ORDEN.filter(k => pases[k]);
    const hoja = (d.hoja || []).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const det = detalles.length > 0;
    /* EL PANEL DE CADA DETALLE *(18 dic 2026, el herrero)*. En el T-800 el
       detalle usa los pases de la presentación, porque son los mismos. Los
       props del herrero traen Base color y el diorama no: con `panel`, cada
       detalle lleva en la columna derecha SU botonera, sus notas y sus
       cifras, y se cambian al entrar y al salir. */
    /* LA FILA DE PALETA *(18 dic 2026, Israel)*: los colores dominantes
       del render, MEDIDOS con `paleta.mjs` (base color de cada prop; del
       diorama, el render de día). Una barra con la proporción de cada uno
       y debajo las muestras con su hex. En estilizado la paleta es la
       mitad del trabajo, y a un lead de estilizado le dice más que los
       tris. Sin `colores` en la ficha, no se pinta. */
    const paletaDe = (cs) => cs?.length ? `${titulo('Palette')}
        <div class="muestras">
          <div class="muestras__barra" aria-hidden="true">${cs.map(([h, p]) => `<i style="background:${h};flex-grow:${p}"></i>`).join('')}</div>
          <ul class="muestras__lista mono">${cs.map(([h, p]) => `<li><i style="background:${h}"></i>${h}<b>${p}%</b></li>`).join('')}</ul>
        </div>` : '';
    const panelDet = ({ x }, i) => {
      if(!x.panel) return '';
      const cl = ORDEN.filter(k => x.pases[k]);
      const c = x.cifras || {};
      /* `render: true` *(18 dic 2026)*: el recuento es de la MALLA DE
         RENDER, no de un asset de juego. Sin la marca, 19K en una jarra se
         lee como falta de optimización. Misma idea que `altaPoly`. */
      const tris = c.tris ? `${c.tris}${c.render ? ' · render mesh' : c.altaPoly ? ' · high poly' : ''}` : null;
      const filas = [['Triangles', tris], ['Texture sets', c.sets], ['Resolution', c.resolucion]]
        .filter(([, v]) => v !== null && v !== undefined && v !== '');
      return `<div class="vis__der-det" data-det="${i}" hidden>
          ${mando(`${x.nombre} passes`, 'data-pase', cl, NOMBRES, x.notas)}
          ${filas.length ? `${titulo(x.nombre)}<dl class="hoja mono">${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
          ${paletaDe(x.colores)}
        </div>`;
    };
    /* Las capas de los detalles NO se descargan con la página: son cinco
       pases por detalle, ~6 MB los cuatro. Van en `data-src` y se piden
       al acercarse a su zona —ratón encima o foco— o al pulsarla. */
    const diferidas = (pases, alt) => capasDe(pases, alt).replace(/ src="/g, ' data-src="');
    const plano = det
      ? `<div class="vis__plano">${capasDe(pases, d.titulo, beauty)}${regla(p)}
           ${detalles.map(({ x, g }, i) => `
           <button type="button" class="vis__punto${x.lado === 'izq' ? ' vis__punto--izq' : ''}" data-det="${i}" style="${g.punto}"
                   aria-label="View the ${x.nombre.toLowerCase()} in detail">
             <i class="vis__punto-mira" aria-hidden="true"></i><i class="vis__punto-pulso" aria-hidden="true"></i>
             <span class="vis__punto-txt mono" aria-hidden="true">${x.nombre}${x.panel ? '' : ' · detail'}</span>
           </button>`).join('')}
         </div>
         ${detalles.map(({ x, g }, i) => `<div class="vis__detalle${x.bordes ? ' vis__detalle--bordes' : ''}" data-det="${i}" data-nombre="${x.nombre}"
              data-plano="${g.plano}" style="${g.detalle};${g.bordes}" inert>${diferidas(x.pases, `${d.titulo} ${x.nombre.toLowerCase()}`)}</div>`).join('')}`
      : capasDe(pases, d.titulo, beauty) + regla(p);
    actos.push(visor({
      rotulo: p.rotulo || 'Full body', nombre: p.nombre || 'Presentation', atributos: `data-presentacion${det ? ' data-detalle' : ''}`,
      escena: marco(p.encuadre, plano)
        + (det ? `<button type="button" class="vis__volver mono" hidden>← ${p.volver || 'Full body'}</button>` : ''),
      der: (() => {
        const base = `${claves.length > 1 ? mando(`${d.titulo} presentation passes`, 'data-pase', claves, NOMBRES, p.notas) : ''}
            ${hoja ? `${titulo(d.hojaTitulo || 'Asset')}<dl class="hoja mono">${hoja}</dl>` : ''}
            ${paletaDe(p.colores)}
            ${d.mapas ? `${titulo('Texture maps')}<ul class="vis__lista mono">${d.mapas.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}
            ${p.pista ? `<p class="vis__nota mono">${p.pista}</p>` : ''}`;
        /* Solo con paneles de detalle se envuelve: así la columna del T-800
           queda exactamente como estaba. */
        return detalles.some(o => o.x.panel)
          ? `<div class="vis__der-base">${base}</div>${detalles.map(panelDet).join('')}` : base;
      })()
    }));
  }

  if(d.giro){
    const g = d.giro;
    const claves = Object.keys(g.pases);
    actos.push(visor({
      rotulo: 'Model inspection', nombre: 'Turntable', atributos: 'data-giro', barra: true, frames: g.frames,
      escena: marco(g.encuadre, `<canvas class="alfa" aria-label="${d.titulo} turntable" role="img"></canvas>`),
      der: `${mando(`${d.titulo} turntable passes`, 'data-giro-pase', claves, NOMBRES_GIRO, g.notas)}
            ${titulo('Orbit')}
            <div class="orbita mono" aria-hidden="true">
              <svg class="orbita__dial" viewBox="-50 -50 100 100">
                <circle class="orbita__aro" r="44"/><circle r="30"/>
                <line class="orbita__aguja" x1="0" y1="0" x2="0" y2="-44"/>
              </svg>
              <dl class="hoja mono">
                <div><dt>Rotate Y</dt><dd data-giro-angulo>0.0°</dd></div>
                <div><dt>Frame</dt><dd class="vis__contador"><b>001</b> / ${g.frames}</dd></div>
              </dl>
            </div>`
    }));
  }

  (d.rig || []).forEach((r) => {
    actos.push(visor({
      rotulo: r.rotulo || 'Rig', nombre: r.nombre, barra: true, frames: r.frames || 0,
      atributos: `data-rig="${ruta(r.video)}" data-curvas="${r.curvas || ''}"`,
      escena: marco(r.encuadre, `<canvas class="alfa" aria-label="${d.titulo}: ${r.nombre}" role="img"></canvas>`,
                    r.fundido ? 'visor__cuadro--fundido' : ''),
      der: `${titulo('Graph editor · normalized')}
            <div class="curvas"></div>
            <p class="vis__nota mono" data-curvas-nota></p>`
    }));
  });

  /* El busto va AL FINAL, debajo del rig *(3 dic 2026, lo pidió Israel)*
     — salvo que viva DENTRO de la presentación, como detalle del busto
     *(4 dic 2026)*. Entonces su acto sobra. */
  if(d.busto && !bustoDentro){
    const b = d.busto;
    const claves = ORDEN.filter(k => b.pases && b.pases[k]);
    actos.push(visor({
      rotulo: 'Close-up', nombre: b.nombre,
      escena: marco(b.encuadre, capasDe(b.pases, `${d.titulo} bust`), b.fundido ? 'visor__cuadro--fundido' : ''),
      der: mando(`${b.nombre} passes`, 'data-pase', claves, NOMBRES, b.notas)
    }));
  }

  const lista = $('#pieza-actos');
  lista.innerHTML = actos.join('');

  /* PROPS *(4 dic 2026, lo pidió Israel)*: con `desglose.visor` en la
     ficha, el desglose deja de ser "Pass breakdown" y cada pieza de
     `assets[]` entra en un visor como los del T-800 —obra a la izquierda;
     pases, nota y cifras a la derecha—, numerados desde 01. Van ABIERTOS:
     el despliegue es solo del primer visor de la página. Toda la
     maquinaria de abajo recorre las dos listas. */
  let props = null;
  const ds = ficha.desglose;
  if(ds && ds.visor && (ficha.assets || []).length){
    numero = 0;
    props = $('#pases-lista');
    props.innerHTML = ficha.assets.map(a => {
      const c = a.cifras || {};
      const filas = [
        ['Triangles', c.tris ? `${c.tris}${c.altaPoly ? ' · high poly' : ''}` : null],
        ['Texture sets', c.sets != null && c.udims ? `${c.sets} UDIMs` : c.sets],
        ['Resolution', c.resolucion]
      ].filter(([, v]) => v !== null && v !== undefined && v !== '');
      const claves = ORDEN.filter(k => a.pases && a.pases[k]);
      return visor({
        rotulo: 'Prop', nombre: a.nombre, atributos: 'data-prop',
        escena: marco(a.encuadre || '1 / 1', capasDe(a.pases, a.nombre), a.fundido ? 'visor__cuadro--fundido' : ''),
        der: `${claves.length > 1 ? mando(`${a.nombre} passes`, 'data-pase', claves, NOMBRES, a.notas) : ''}
              ${filas.length ? `${titulo('Asset')}<dl class="hoja mono">${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}`
      });
    }).join('');
    $('#t-pases').textContent = ds.titulo || 'Props';
    $('#pases').classList.add('pases--vis');
    const entrada = $('#pases .seccion__entrada');
    if(entrada) entrada.hidden = true;
  }
  const listas = [lista, props].filter(Boolean);
  listas.forEach(activarMandos);
  if(props) montarLupa(props, ficha.assets);

  /* Entrar y salir del detalle. Se vuelve con el botón, con Escape o
     pulsando la escena FUERA de la obra —pulsar la obra no cierra, que se
     cerraría sin querer—. El pase activo no se toca: las capas de los dos
     planos son del mismo visor y cambian juntas. */
  /* Con varios detalles *(4 dic 2026)*: el plano toma el viaje (`--o`,
     `--t`) del detalle que se abre, ANTES de poner la clase —con el plano
     quieto, cambiar el origen no se ve—, y se lo queda al salir, para
     volver por el mismo camino. Solo una capa de detalle va encendida. */
  $$('[data-detalle]', lista).forEach(acto => {
    const plano = $('.vis__plano', acto), dets = $$('.vis__detalle', acto);
    const volver = $('.vis__volver', acto);
    const rotulo = $('.vis__rotulo', acto), base = rotulo.textContent;
    let actual = null, pidiendo = 0;
    const cargar = (det) => $$('img[data-src]', det).forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
    const baseDer = $('.vis__der-base', acto);
    /* Con paneles: al entrar, la botonera del prop arranca en el pase que se
       estaba mirando si lo tiene, o en Beauty; al salir, la de la
       presentación vuelve a mandar con el suyo. */
    const aplicar = (cont) => {
      const b = cont && ($('.visor__mando button[aria-pressed="true"]', cont));
      if(b) b.click();
    };
    const poner = (dentro, i) => {
      if(dentro){
        actual = dets[i];
        plano.setAttribute('style', actual.dataset.plano);
        dets.forEach(o => o.classList.toggle('vis__detalle--activo', o === actual));
      }
      if(baseDer){
        const panel = dentro ? $(`.vis__der-det[data-det="${actual.dataset.det}"]`, acto) : null;
        if(panel){
          const pase = $('.visor__mando button[aria-pressed="true"]', baseDer)?.dataset.pase;
          const igual = pase && $(`.visor__mando button[data-pase="${pase}"]`, panel);
          (igual || $('.visor__mando button', panel))?.click();
        }
        baseDer.hidden = !!panel;
        $$('.vis__der-det', acto).forEach(o => { o.hidden = o !== panel; });
        if(!dentro) aplicar(baseDer);
      }
      acto.classList.toggle('vis--detalle', dentro);
      plano.inert = dentro;
      dets.forEach(o => { o.inert = !(dentro && o === actual); });
      volver.hidden = !dentro;
      rotulo.textContent = dentro ? `${base} › ${actual.dataset.nombre}` : base;
      (dentro ? volver : $(`.vis__punto[data-det="${actual.dataset.det}"]`, acto)).focus({ preventScroll: true });
    };
    $$('.vis__punto', acto).forEach(punto => {
      const i = +punto.dataset.det;
      ['pointerenter', 'focus'].forEach(ev => punto.addEventListener(ev, () => cargar(dets[i])));
      /* Entra cuando el pase que está a la vista ya está descodificado,
         o a los 1,2 s como mucho: un viaje hacia una capa vacía sería
         peor que esperar un instante. */
      punto.addEventListener('click', async () => {
        const n = ++pidiendo;
        cargar(dets[i]);
        const pase = acto.querySelector('.visor__mando button[aria-pressed="true"]')?.dataset.pase || 'beauty';
        const im = $(`.visor__capa[data-pase="${pase}"]`, dets[i]);
        if(im) await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
        if(n === pidiendo) poner(true, i);
      });
    });
    volver.addEventListener('click', () => poner(false));
    $('.vis__escena', acto).addEventListener('click', e => {
      if(acto.classList.contains('vis--detalle') && !e.target.closest('.visor__cuadro')) poner(false);
    });
    document.addEventListener('keydown', e => {
      if(e.key === 'Escape' && acto.classList.contains('vis--detalle') && !document.fullscreenElement) poner(false);
    });
  });

  /* Las animaciones del visor solo corren con él en pantalla. */
  const enVista = new IntersectionObserver(es => es.forEach(e =>
    e.target.classList.toggle("vis__marco--vivo", e.isIntersecting)));
  listas.forEach(l => $$(".vis__marco", l).forEach(m => enVista.observe(m)));

  /* LOS LED DAN LA VUELTA ENTERA *(4 dic 2026, lo pidió Israel)*. La luz
     recorre el perímetro a velocidad CONSTANTE —en un lado corto tarda
     menos que en uno largo—, así que el tiempo de cada canto sale de lo
     que mide el marco, y por eso esto es JS y no un fotograma clave fijo.
     Cada canto es una tira con una banda por LED; la banda de una tira
     entra cuando la de la anterior todavía no ha salido, y la esquina se
     dobla sin salto. Dos LED a media vuelta: uno sale de abajo a la
     izquierda subiendo y el otro de arriba a la derecha bajando, en el
     sentido de las agujas del reloj. Y cada esquina destella cuando pasa
     uno, con el destello de antes: sube en 0,2 s y cae en 0,4.

     La velocidad es la de antes: un lateral en lo que tardaba el LED
     vertical (el 120% del alto en 4,97 s). Se rehace si el marco cambia
     de tamaño, y se para fuera de pantalla. */
  if(!reducido){
    const SEG = 90;
    const vueltaLed = (marco) => {
      let anims = [], vivo = false, medida = '';
      const montar = () => {
        const W = marco.offsetWidth, H = marco.offsetHeight;
        if(W < 10 || H < 10 || `${W}x${H}` === medida) return;
        medida = `${W}x${H}`;
        anims.forEach(a => a.cancel()); anims = [];
        const P = 2 * (W + H), v = H * 1.2 / 4.97, T = P / v * 1000;
        const mod = (a, n) => ((a % n) + n) % n;
        /* Los cantos, en el orden de la vuelta: de dónde arranca cada uno
           en el perímetro, cuánto mide, y cómo se pasa de la distancia
           recorrida dentro del canto a una posición en su tira (las tiras
           llevan 2 px de más por cada lado). */
        const cantos = [
          { k:'o', a:0,         L:H, pos:x => `translateY(${H + 2 - x - SEG / 2}px)` },
          { k:'n', a:H,         L:W, pos:x => `translateX(${x + 2 - SEG / 2}px)` },
          { k:'e', a:H + W,     L:H, pos:x => `translateY(${x + 2 - SEG / 2}px)` },
          { k:'s', a:2 * H + W, L:W, pos:x => `translateX(${W + 2 - x - SEG / 2}px)` }
        ];
        const fases = [0, P / 2];
        cantos.forEach(c => {
          const bandas = $$(`.vis__tira--${c.k} b`, marco);
          fases.forEach((f, i) => {
            /* Dónde está la banda al empezar, entre −SEG/2 y P − SEG/2:
               el salto de vuelta cae siempre lejos del canto, sin verse. */
            const x0 = mod(f - c.a + SEG / 2, P) - SEG / 2;
            const k = (P - SEG / 2 - x0) / P;
            anims.push(bandas[i].animate([
              { transform:c.pos(x0), offset:0 },
              { transform:c.pos(P - SEG / 2), offset:k },
              { transform:c.pos(-SEG / 2), offset:k },
              { transform:c.pos(x0), offset:1 }
            ], { duration:T, iterations:Infinity, easing:'linear' }));
          });
        });
        /* Los destellos: cuándo pasa cada LED por cada esquina. */
        const esquinas = { si:0, ni:H, nd:H + W, sd:2 * H + W };
        Object.entries(esquinas).forEach(([k, s]) => {
          const picos = fases.map(f => mod(s - f, P) / v * 1000);
          const kf = [], N = 400;
          for(let j = 0; j <= N; j++){
            const t = j / N * T;
            let o = 0;
            picos.forEach(p => {
              const d = mod(t - p + T / 2, T) - T / 2;
              if(d > -200 && d <= 0) o = Math.max(o, .8 * (1 + d / 200));
              else if(d > 0 && d < 400) o = Math.max(o, .8 * (1 - d / 400));
            });
            kf.push({ opacity:o.toFixed(3) });
          }
          const e = $(`.vis__esq--${k}`, marco);
          if(e) anims.push(e.animate(kf, { duration:T, iterations:Infinity, pseudoElement:'::after' }));
        });
        marco.style.setProperty('--seg', `${SEG}px`);
        anims.forEach(a => { if(!vivo) a.pause(); });
      };
      montar();
      new ResizeObserver(montar).observe(marco);
      new IntersectionObserver(es => es.forEach(e => {
        vivo = e.isIntersecting;
        anims.forEach(a => vivo ? a.play() : a.pause());
      })).observe(marco);
    };
    listas.forEach(l => $$('.vis__marco', l).forEach(vueltaLed));
  }

  /* EL DESPLIEGUE *(4 dic 2026, Israel)*. Cada visor se abre UNA vez, en
     dos tiempos y por los lados:

     1. COSTURA — en cuanto el marco asoma, una línea LED vertical crece
        en su centro y se queda latiendo. Es el visor cerrado, esperando:
        se ve venir mientras bajas.
     2. APERTURA — con el marco casi entero a la vista (70%, o el 60% del
        alto de la ventana si el marco es más alto que ella, como en el
        móvil), la costura se parte en dos y cada mitad viaja con su borde
        hasta el canto; el cristal se abre detrás, las esquinas llegan y
        destellan, y el contenido se enciende.

     Antes se disparaba al asomar un 30% del acto, con el visor todavía en
     la mitad de abajo de la pantalla: al llegar a él ya había terminado.
     Gesto disparado y no conducido por el scroll: un visor a medio abrir
     no es un estado que tenga sentido ver parado. El estado cerrado lo
     pone el JS, así que sin él —o con `prefers-reduced-motion`— el visor
     está abierto desde el principio. */
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
    const medir = (v) => {
      const m = $('.vis__marco', v), c = $('.vis__costura', v);
      m.style.setProperty('--mw', `${m.offsetWidth}px`);
      m.style.setProperty('--mh', `${m.offsetHeight}px`);
      c.style.cssText = `left:${m.offsetLeft}px;top:${m.offsetTop}px;width:${m.offsetWidth}px;height:${m.offsetHeight}px;--mw:${m.offsetWidth}px`;
    };
    /* Las cifras del panel se DESCODIFICAN al encenderse: solo cambian los
       dígitos, unos 350 ms, y acaban SIEMPRE en el texto original —el
       medido—. Las que se actualizan en vivo (ángulo, fotograma, curvas)
       no se tocan. */
    const descodificar = (v) => {
      $$('.vis__der dd:not([data-giro-angulo]):not(.vis__contador)', v).forEach(dd => {
        const real = dd.textContent;
        if(!/d/.test(real)) return;
        const t0 = performance.now(), dura = 350;
        const paso = (t) => {
          const k = Math.min(1, (t - t0) / dura), fijos = Math.floor(real.length * k);
          dd.textContent = k >= 1 ? real : [...real].map((ch, i) =>
            i < fijos || !/d/.test(ch) ? ch : String(Math.floor(Math.random() * 10))).join('');
          if(k < 1) requestAnimationFrame(paso);
        };
        setTimeout(() => requestAnimationFrame(paso), 480);
      });
    };
    const COSTURA = 350;
    const abrir = (v) => {
      medir(v);
      v.classList.replace('vis--costura', 'vis--abre');
      descodificar(v);
      setTimeout(() => v.classList.replace('vis--abre', 'vis--abierto'), 1600);
    };
    const vigia = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target.closest('.vis');
      if(!e.isIntersecting) return;
      if(v.classList.contains('vis--cerrado')){
        medir(v);
        v.classList.replace('vis--cerrado', 'vis--costura');
        v.dataset.costura = performance.now();
      }
      const casi = e.intersectionRatio >= .7 || e.intersectionRect.height >= innerHeight * .6;
      if(casi && v.classList.contains('vis--costura') && !v.dataset.abriendo){
        v.dataset.abriendo = '1';
        vigia.unobserve(e.target);
        setTimeout(() => abrir(v), Math.max(0, COSTURA - (performance.now() - v.dataset.costura)));
      }
    }), { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    /* Solo el PRIMERO (Israel, 4 dic): cinco despliegues seguidos pesan.
       Los demás están abiertos desde el principio, como sin JS. Y el
       primero de Props también (mismo día, lo pidió Israel): marca la
       llegada a la sección. */
    listas.map(l => $('.vis', l)).filter(Boolean).forEach(v => {
      medir(v);
      v.classList.add('vis--cerrado');
      vigia.observe($('.vis__costura', v));
    });
  }


  /* La nota del pase, en la barra de los visores de imagen. */
  /* La nota va con SU botonera: en el diorama del herrero hay una por
     prop *(18 dic 2026)*, así que se busca la que sigue al grupo. */
  const notar = (acto, boton) => {
    const grupo = boton && boton.closest('.visor__mando');
    const n = (grupo && grupo.nextElementSibling?.classList.contains('vis__pase-nota') && grupo.nextElementSibling)
           || $('.vis__pase-nota', acto);
    if(n) n.textContent = (boton && boton.dataset.nota) || '';
  };
  listas.forEach(l => $$('.vis', l).forEach(acto =>
    $$('.vis__pases', acto).forEach(g => notar(acto, $('[aria-pressed="true"]', g)))));
  listas.forEach(l => l.addEventListener('click', e => {
    const b = e.target.closest('.vis__pases button');
    if(b) notar(b.closest('.vis'), b);
    const pc = e.target.closest('.vis__pantalla');
    if(pc){
      const m = pc.closest('.vis__marco');
      if(document.fullscreenElement) document.exitFullscreen();
      else if(m.requestFullscreen) m.requestFullscreen().catch(() => {});
    }
  }));

  /* LA LÍNEA DE TIEMPO DEL RIG *(3 dic 2026, lo pidió Israel)*: en vez de
     una barra de reproducción, una regla de fotogramas como la de Maya,
     con sus números, que se ARRASTRA para ver la animación. Al cogerla el
     clip se para y sigue a la mano; las curvas van detrás solas, porque
     leen el mismo vídeo. El play de la izquierda lo vuelve a soltar.

     El fotograma sale del vídeo, siempre: la línea no lleva un reloj
     propio que se pueda separar. Arrastrando se pide UN salto a la vez:
     el siguiente espera al `seeked` del anterior, o se amontonan y el
     vídeo llega tarde a todos. Los clips del rig llevan un fotograma
     clave cada 4 (`derivados.ps1`) para que cada salto sea inmediato. */
  const barra = (acto, rep, frames, fps, alFotograma, desde = 1) => {
    const play = $('.vis__play', acto), linea = $('.vis__linea', acto);
    const cont = $$('.vis__contador b', acto);
    let arrastrando = false, objetivo = -1, visible = false, raf = 0, previo = -1;
    const marcarPlay = (parado) => {
      if(!play) return;
      play.classList.toggle('vis__play--parado', parado);
      play.setAttribute('aria-label', parado ? 'Play' : 'Pause');
    };
    const mostrar = (f) => {
      previo = f;
      const txt = String(f + desde).padStart(3, '0');
      cont.forEach(c => { c.textContent = txt; });
      if(linea){
        linea.style.setProperty('--x', (f / (frames - 1)).toFixed(4));
        $('.vis__cursor b', linea).textContent = f + desde;
        linea.setAttribute('aria-valuenow', f + desde);
      }
      if(alFotograma) alFotograma(f);
    };
    if(play) play.addEventListener('click', () => {
      const parar = !rep.parado;
      if(!parar) objetivo = -1;
      rep.pausar(parar);
      marcarPlay(parar);
    });
    if(linea){
      linea.style.setProperty('--n', frames);
      linea.setAttribute('aria-valuemin', desde);
      linea.setAttribute('aria-valuemax', desde + frames - 1);
      let marcas = '';
      for(let i = 0; i < frames; i++){
        const fr = i + desde;
        if(i === 0 || i === frames - 1 || (fr % 10 === 0 && i > 3 && i < frames - 7)){
          marcas += `<span style="--x:${(i / (frames - 1)).toFixed(4)}">${fr}</span>`;
        }
      }
      $('.vis__reglas', linea).innerHTML = marcas;
      const saltar = (f) => {
        objetivo = (f + frames) % frames;
        /* Con caché, `ver` pinta la copia al instante y coloca el vídeo
           detrás; sin ella, un salto a la vez. */
        if(rep.ver) rep.ver(objetivo);
        else if(!rep.reloj.seeking) rep.ir((objetivo + .5) / fps);
        mostrar(objetivo);
      };
      rep.reloj.addEventListener('seeked', () => {
        if(objetivo < 0 || rep.ver) return;
        const f = Math.floor(rep.reloj.currentTime * fps + 1e-3);
        if(f !== objetivo) rep.ir((objetivo + .5) / fps);
      });
      const enX = (e) => {
        const r = linea.getBoundingClientRect();
        return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (frames - 1));
      };
      const parar = () => { if(!rep.parado){ rep.pausar(true); marcarPlay(true); } };
      linea.addEventListener('pointerdown', e => {
        arrastrando = true;
        linea.setPointerCapture(e.pointerId);
        linea.classList.add('vis__linea--cogida');
        parar();
        saltar(enX(e));
        e.preventDefault();
      });
      linea.addEventListener('pointermove', e => { if(arrastrando) saltar(enX(e)); });
      const soltar = () => { arrastrando = false; linea.classList.remove('vis__linea--cogida'); };
      linea.addEventListener('pointerup', soltar);
      linea.addEventListener('pointercancel', soltar);
      linea.addEventListener('keydown', e => {
        const paso = { ArrowLeft:-1, ArrowRight:1, PageDown:-10, PageUp:10 }[e.key];
        const actual = objetivo >= 0 ? objetivo : previo;
        if(paso){ parar(); saltar(Math.min(frames - 1, Math.max(0, actual + paso))); }
        else if(e.key === 'Home'){ parar(); saltar(0); }
        else if(e.key === 'End'){ parar(); saltar(frames - 1); }
        else return;
        e.preventDefault();
      });
    }
    const paso = () => {
      raf = 0;
      const f = objetivo >= 0 && rep.parado ? objetivo
              : Math.floor(rep.reloj.currentTime * fps + 1e-3) % frames;
      if(f !== previo) mostrar(f);
      if(visible) raf = requestAnimationFrame(paso);
    };
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if(visible && !raf) raf = requestAnimationFrame(paso);
    }).observe(acto);
  };

  /* ---- El turntable ---- */
  const giro = $('[data-giro]', lista);
  if(giro){
    const fuentes = Object.fromEntries(Object.entries(d.giro.pases).map(([k, u]) => [k, ruta(u)]));
    /* Mientras el pase pedido llega —la primera vez, en una red lenta,
       pueden ser segundos— su botón lo dice parpadeando. */
    const reproductor = montarAlfa($('canvas', giro), fuentes, {
      quieto:reducido, cache:24,
      alEntrar: () => $$('[data-giro-pase]', giro).forEach(o => o.removeAttribute('data-cargando'))
    });
    if(!reproductor){ giro.hidden = true; }
    else{
      giro.addEventListener('click', e => {
        const b = e.target.closest('[data-giro-pase]');
        if(!b) return;
        $$('[data-giro-pase]', giro).forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        $$('[data-giro-pase]', giro).forEach(o => o.removeAttribute('data-cargando'));
        b.setAttribute('data-cargando', '');
        reproductor.pase(b.dataset.giroPase);
      });
      /* El dial: el turntable da UNA vuelta lineal en `frames` fotogramas
         (t800_turntable.py: 0 a -360 en 1-144, el 145 repite el 1), así
         que el ángulo es exacto. */
      const { frames, fps } = d.giro;
      const aguja = $('.orbita__aguja', giro), ang = $('[data-giro-angulo]', giro);
      barra(giro, reproductor, frames, fps, f => {
        const a = f / frames * 360;
        aguja.setAttribute('transform', `rotate(${a.toFixed(2)})`);
        ang.textContent = `${a.toFixed(1)}°`;
      });
    }
  }

  /* ---- Los clips del rig y sus curvas ---- */
  $$('[data-rig]', lista).forEach(acto => {
    const rep = montarAlfa($('canvas', acto), { beauty:acto.dataset.rig }, { quieto:reducido, cache:24 });
    if(!rep){ acto.hidden = true; return; }
    const clave = acto.dataset.curvas;
    const der = $('.vis__der', acto);
    if(!clave || !d.curvas){ der.hidden = true; return; }
    cargarCurvas(ruta(d.curvas)).then(datos => {
      const clip = datos.clips[clave];
      if(!clip){ der.hidden = true; return; }
      const n = clip.canales[0].datos.length;
      /* El contador cuenta como la gráfica: en fotogramas de la escena. */
      const desde = clip.desde || 1;
      $('.vis__contador', acto).innerHTML = `<b>${String(desde).padStart(3, '0')}</b> / ${desde + n - 1}`;
      barra(acto, rep, n, datos.fps, null, desde);
      montarCurvas($('.curvas', acto), clip, datos.fps, rep.reloj);
      /* La nota se calcula de los mismos datos: no hay una cifra escrita
         a mano que se pueda separar de la curva. */
      const nota = $('[data-curvas-nota]', acto);
      const ctl = clip.canales.filter(c => c.tipo === 'control').length;
      const res = clip.canales.length - ctl;
      const slip = clip.canales.filter(c => c.canal === 'slip');
      const piston = clip.canales.find(c => c.nodo.includes('piston'));
      let dato = '';
      if(slip.length){
        dato = `Feet pinned by the IK: max slip ${Math.max(...slip.flatMap(c => c.datos)).toFixed(3)} mm.`;
      }else if(piston){
        dato = `Cheek pistons stretch ${(Math.max(...piston.datos) - Math.min(...piston.datos)).toFixed(2)} cm, rigged, not keyed.`;
      }
      nota.textContent = `${ctl} keyed ${ctl === 1 ? 'channel drives' : 'channels drive'} ${res} measured responses. ${dato}`;
    }).catch(() => { der.hidden = true; });
  });
}

/* ---- Siguiente proyecto ---------------------------------
   Encadenado EN BUCLE, no vuelve al índice. La idea es que se pueda
   recorrer la obra entera sin volver atrás nunca; devolver al índice
   entre pieza y pieza rompe eso y obliga a elegir otra vez.

   El orden y la vuelta salen del mazo, como en el carrusel: en ninguna
   parte de este archivo hay un 4 escrito. */
function pintarSiguiente(){
  const i = PROYECTOS.indexOf(ficha);
  const sig = PROYECTOS[(i + 1) % PROYECTOS.length];
  if(!sig || sig === ficha){ $('#siguiente').hidden = true; return; }

  const a = $('#siguiente-enlace');
  a.href = `${sig.id}.html`;     // hermana suya, en esta misma carpeta
  $('#siguiente-titulo').textContent = sig.titulo;

  if(sig.hero){
    const [chico, grande] = sig.hero.anchos ?? [700, 1400];
    /* Ahora es una banda a sangre y del alto de media pantalla, no una
       miniatura de 620 px al lado del título: `sizes` va a `100vw` y el
       recorte lo lleva `foco`, que es el mismo punto de enfoque que usa
       el carrusel de la home. Aquí sí vale reutilizarlo —los dos son un
       recorte de la pieza reducida a portada— y por eso no hace falta
       un campo nuevo. */
    $('#siguiente-img').outerHTML = `
      <img id="siguiente-img" class="siguiente__img"
           src="${ruta(sig.hero.web)}"
           srcset="${ruta(sig.hero.chico)} ${chico}w, ${ruta(sig.hero.web)} ${grande}w"
           sizes="100vw"
           style="--foco:${sig.hero.foco ?? '50% 50%'}"
           alt="${sig.hero.alt || sig.titulo}" loading="lazy" decoding="async">`;
  }
}

/* ---- Pie y navegación ----------------------------------- */

function pintarPie(){
  $('#anio').textContent = new Date().getFullYear();
  $('#pie-mail').textContent = CONTACTO.email;
  $('#pie-mail').href = 'mailto:' + CONTACTO.email;

  /* Todo lo que vuelve a la home: los enlaces de la barra y el botón de
     volver a trabajos. Desde aquí son una navegación de verdad y no un
     salto dentro de la página.

     El ancla se pone igual —hace falta para que el enlace signifique algo
     sin JavaScript y para el menú contextual del navegador—, pero al
     pulsar se deja además una MARCA DE SESIÓN, porque el ancla sola no
     basta: la home la retira en su cabecera antes de que el destino
     exista. Sin esto, pulsar "volver a trabajos" te devolvía a la intro,
     que es exactamente perder el sitio. Ver `comun.js`. */
  $$('[data-a-home]').forEach(a => {
    if(!a.getAttribute('href') || a.getAttribute('href') === '#'){
      a.href = RAIZ + 'index.html' + a.dataset.aHome;
    }
    a.addEventListener('click', () => marcarVuelta(a.dataset.aHome));
  });
  /* EL LOGO TAMBIÉN ES VOLVER *(4 dic 2026, lo vio Israel)*: no dejaba
     marca, así que la home lo tomaba por una visita y repetía la pantalla
     de carga. Vuelve a la intro —el logo es "inicio"—, pero sin carga. */
  $$('.nav__marca').forEach(a => a.addEventListener('click', () => marcarVuelta('#intro')));

  const cv = CONTACTO.enlaces.find(e => e.descarga && e.principal)
          ?? CONTACTO.enlaces.find(e => e.descarga);
  const navCv = $('#nav-cv');
  if(cv && cv.disponible){
    navCv.href = ruta(cv.url);
    navCv.setAttribute('download', cv.descarga);
    navCv.dataset.cv = '';
  }else{
    navCv.removeAttribute('href');
    navCv.setAttribute('aria-disabled', 'true');
  }
}

/* ---- La escena ------------------------------------------
   Los títulos entran PALABRA A PALABRA desde debajo de una máscara, no
   como un bloque que se desvanece. Para eso hace falta una caja por
   palabra —la que recorta— y otra dentro —la que se mueve—: un solo
   elemento no puede recortarse a sí mismo y desplazarse a la vez.

   Se parte aquí y no en el HTML por lo de siempre: el HTML de estas
   páginas son cuatro cáscaras iguales y el texto de los rótulos no
   puede venir troceado a mano en cada una. Y el título del siguiente
   proyecto ni siquiera existe en el HTML, lo pinta la ficha.

   El texto sigue siendo texto: hay un espacio de verdad entre palabra
   y palabra, así que un lector de pantalla lee la frase entera y se
   puede seleccionar y copiar con el ratón.

   `--i` es el número de palabra, y de él sale el escalonado: cada una
   entra un tramo de scroll después que la anterior. Ver el bloque de
   la escena en proyecto.css. */
function partirEnLetras(el){
  if(!el || el.dataset.partido) return;
  /* Traducido aquí y no por el observador de idioma.js: el observador
     llega en la siguiente microtarea, con las letras ya partidas. */
  const texto = t(el.textContent.trim());
  if(!texto) return;

  el.textContent = '';

  /* EL TEXTO DE VERDAD, para lectores de pantalla, y las letras aparte
     marcadas como decoración. Partir una frase en letras y dejarlas
     desnudas hace que algunos lectores la deletreen —"de, e, ese,
     ge…"—, que es peor que no animar nada. Con esta pareja, el lector
     oye la frase entera y el ojo ve las letras. */
  const paraLeer = document.createElement('span');
  paraLeer.className = 'sr';
  paraLeer.textContent = texto;
  el.append(paraLeer);

  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');

  /* El escalonado corre por TODA la frase, no por palabra: si se
     reiniciara en cada una, las tres primeras letras de cada palabra
     entrarían a la vez y se vería la costura. Corrido, la onda cruza el
     título de lado a lado. */
  let n = 0;
  texto.split(/\s+/).forEach((palabra, w) => {
    if(w) visual.append(' ');
    /* La caja de la palabra es la que RECORTA, y va por palabra y no
       por letra para que el título siga partiendo por donde parte una
       frase cuando no cabe. */
    const caja = document.createElement('span');
    caja.className = 'palabra';
    for(const ch of palabra){
      const letra = document.createElement('span');
      letra.className = 'letra';
      letra.style.setProperty('--i', n++);
      letra.textContent = ch;
      caja.append(letra);
    }
    visual.append(caja);
  });

  el.append(visual);
  el.dataset.partido = '1';
}

/* Va DESPUÉS de pintarlo todo: parte lo que ya está escrito, incluido
   el título del siguiente proyecto, que lo acaba de poner la ficha. */
function activarEscena(){
  $$(".seccion__titulo").forEach(partirEnLetras);
  partirEnLetras($("#siguiente-titulo"));
}

/* ---- El suelo de puntos ---------------------------------
   El mismo módulo que la home. Aquí hace dos cosas: que la página se lea
   como el mismo espacio que el índice del que vienes, y llevar el color
   de la pieza en la niebla —que es donde la cáscara adaptativa se ve de
   verdad, porque la niebla tiene área y los puntos no—.

   Va a presencia fija y sin deriva por scroll: en la home la deriva
   existe porque el carrusel se queda quieto mientras bajas y el suelo
   tiene que moverse a otra velocidad. Aquí baja toda la página, y mover
   además la cámara del suelo es movimiento sobre movimiento. */
let malla = null;
function activarMalla(){
  const lienzo = $('#malla');
  if(!lienzo) return;
  malla = montarMalla(lienzo);
  malla.tema(ficha.paleta?.fondo || null);
  malla.presencia(0.55);

  /* La portada entera, y no solo su texto: es una imagen a sangre que
     tapa la pantalla, así que ahí debajo no hay malla que iluminar. */
  /* EL DESGLOSE SIGUE SIN ENTRAR EN LA MÁSCARA, y desde el 10 sep 2026
     ya no por el motivo que decía aquí. El motivo era el tren: las
     piezas estaban absolutas y cruzando la pantalla, así que cualquier
     caja que se guardara de ellas era mentira dos segundos después.
     Retirado el tren, las piezas están quietas y se podrían medir.

     No se meten, y es una decisión pendiente de mirar con ojos y no de
     medir: los derivados llevan alfa desde esa misma mañana, o sea que
     las piezas YA NO SON OPACAS —entre el 60 y el 75% de su área es
     transparencia— y por ahí se ve la malla. Meterlas en la máscara
     apagaría el fondo en todo el rectángulo de la obra, transparencia
     incluida, que es un recorte cuadrado alrededor de una pieza que
     flota. Dejarlas fuera hace que el cursor ilumine por los huecos de
     la pieza, que es lo contrario de la regla de la sección 4.
     Ninguna de las dos es obviamente la buena; se decide viéndolo. */
  const remedir = () => malla.medir([
    ...$$('.datos'),
    ...$$('.galeria__pieza'), ...$$('.video'),
    ...$$('.siguiente__caja'), ...$$('.pie')
  ]);
  requestAnimationFrame(() => requestAnimationFrame(remedir));
  addEventListener('resize', remedir);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(remedir);

  let pendiente = false;
  const alScroll = () => {
    if(pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; malla.desplazar(scrollY); });
  };
  addEventListener('scroll', alScroll, { passive:true });
  addEventListener('resize', alScroll);
  alScroll();
}

/* ---- Arranque ------------------------------------------- */

/* Lo PRIMERO: publica `--vw` para que nada se maquete con el ancho
   equivocado ni un fotograma. Ver `medirVentana` en comun.js. */
medirVentana();
pintarTema();
pintarCabecera();
pintarDatos();
pintarRecorrido();
pintarGaleria();
pintarPieza();
pintarVisor();
pintarMas();
pintarSiguiente();
pintarPie();
activarMalla();
activarPeso();
montarCv({ ruta, peso });
activarMarca();
activarPortada();
activarEscena();
activarLupa();
/* La portada es lo ÚNICO que sigue con revelado de disparo, y es a
   propósito: está en pantalla desde que carga la página, así que no hay
   scroll que pueda conducirla. Todo lo que viene por debajo va atado al
   scroll — ver proyecto.css.

   CON LA PANTALLA DE CARGA DELANTE, el render se pone entero ya (los
   buckets lo destapan terminado) y el título y la vuelta esperan a que
   la ventana se vaya: su entrada es la apertura de la página. */
if(carga.activa){
  $('#portada-lienzo')?.classList.add('visible');
  carga.alTerminar(() => activarRevelados());
} else activarRevelados();
carga.listo();

document.documentElement.classList.add('listo');
