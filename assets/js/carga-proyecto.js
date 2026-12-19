/* =========================================================
   LA PANTALLA DE CARGA DE LAS PÁGINAS DE PROYECTO
   *(19 dic 2026, idea de Israel: "si paso directamente a la sección
   de estilizado, que cargue en loading screen siempre")*.

   La misma ventana de render que la home —menús, pestaña de AOV,
   HUD, log, barra de 0 a 100 y barra de estado, cuyo CSS vive en
   base.css—, pero aquí no hay sala ni logo: lo que se "renderiza"
   es LA PROPIA PÁGINA. Una tapa negra la cubre y los buckets, en
   espiral desde el centro, la van destapando. Así el último
   fotograma de la carga ES la portada, al píxel, y la ventana solo
   tiene que apagarse encima.

   SOLO SALE AL ENTRAR DIRECTAMENTE: un enlace compartido, la URL
   escrita, un marcador, un enlace desde ArtStation. NUNCA desde
   dentro de la web, y eso no es un gusto:
     · desde el carrusel, el despegue acaba en la portada a sangre y
       su último fotograma tiene que ser el primero de esta página
       (sección 5 del brief). Una carga en medio lo rompería;
     · "siguiente proyecto" es un paso dentro de la web, no una visita;
     · cambiar de idioma recarga sin carga (sección 2). Lo delata la
       marca `ib-vuelta` que deja `cambiarIdioma`, y aquí se CONSUME:
       si no, la home la encontraría después y se saltaría su carga.
   Recargar SÍ la enseña, la corta, igual que la home. Atrás y
   adelante, no. Con `prefers-reduced-motion`, nunca.

   Es un script CLÁSICO y SÍNCRONO al principio del <body>: tiene que
   estar en pantalla desde el primer fotograma, antes de que el
   módulo de la página llegue. Lo mismo que en la home hacen la
   cabecera y el script en línea, aquí en un solo archivo para no
   copiarlo en las cinco cáscaras.

   REGLAS, las de la home:
   · CADA LÍNEA DEL LOG ES VERDAD. Horas y KB del Resource Timing,
     resolución de la imagen descodificada, hilos de la máquina.
   · LA BARRA AVANZA POR COSAS QUE PASAN. 0–60 son los archivos y
     lo que la página pide esperar (`tarea`); 60–100, los buckets.
   · LO ÚNICO QUE NO ES REAL es el ritmo de los buckets: puesta en
     escena, larga la primera vez en la sesión y corta al recargar.
   · NO SE SALTA (5 dic 2026, Israel), pero tampoco espera a nadie
     más de TOPE ms: con la red lenta, sigue con lo que haya.

   La página le habla por `window.cargaProyecto` (ver proyecto.js):
     tarea(peso)        → { avance(0..1), hecho(línea) }
     esperarImagen(img) → la portada: espera a tenerla descodificada
     listo()            → ya no hay más tareas que registrar
     alTerminar(fn)     → al irse (o en el acto, si no salió)
   ========================================================= */
(function(){
  var raiz = document.documentElement;
  var NADA = {
    activa:false,
    tarea:function(){ return { avance:function(){}, hecho:function(){} }; },
    esperarImagen:function(){}, listo:function(){}, linea:function(){},
    alTerminar:function(fn){ fn(); }
  };
  window.cargaProyecto = NADA;

  /* ---- ¿Sale? ---- */
  var idioma = false;
  try{
    if(sessionStorage.getItem('ib-vuelta')){ idioma = true; sessionStorage.removeItem('ib-vuelta'); }
  }catch(e){}
  if(idioma) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var tipo = nav ? nav.type : 'navigate';
  var dentro = false;
  try{ dentro = !!document.referrer && new URL(document.referrer).origin === location.origin; }catch(e){}
  if(!(tipo === 'reload' || (tipo === 'navigate' && !dentro))) return;

  var id = (document.body && document.body.dataset.proyecto) || 'project';
  var VISTA = 'ib-carga:' + id;
  var vista = false;
  try{ vista = !!sessionStorage.getItem(VISTA); }catch(e){}

  /* Lo que dura cada tramo, en ms. Más corta que la de la home: allí la
     carga es la mitad del argumento; aquí el visitante vino a ver UNA
     pieza y ya está esperando por ella. */
  var T = vista ? { cubos:720, posa:160 } : { cubos:1350, posa:260 };
  var APAGAR = 380;     // la ventana se apaga encima de la página ya destapada
  var TOPE = 8000;      // la red no hace esperar más que esto
  var HILOS = Math.max(4, Math.min(16, navigator.hardwareConcurrency || 8));

  raiz.classList.add('cargando');

  /* ---- El marco. El mismo de la home, con un solo AOV: de la portada
     solo existe el beauty, y una pestaña de wireframe aquí sería
     mentira. ---- */
  var nombre = id.replace(/-/g, '_') + '_cover';
  document.body.insertAdjacentHTML('afterbegin',
    '<div class="carga" id="carga" aria-hidden="true">' +
      '<canvas class="carga__tapa" id="carga-tapa"></canvas>' +
      '<canvas class="carga__cubos" id="carga-cubos"></canvas>' +
      '<div class="carga__ventana mono">' +
        '<header class="carga__arriba">' +
          '<div class="carga__menu">' +
            '<span class="carga__titulo">Render View · ' + nombre + '</span>' +
            '<span>File</span><span>View</span><span>Render</span>' +
            '<span class="carga__ancho">Window</span><span class="carga__ancho">Help</span>' +
          '</div>' +
          '<div class="carga__herr">' +
            '<ol class="carga__aovs"><li data-pase="beauty">beauty</li></ol>' +
            '<span class="carga__cam carga__ancho">camera · ' + nombre + '</span>' +
          '</div>' +
        '</header>' +
        '<div class="carga__vista">' +
          '<span class="carga__esq carga__esq--tl"></span><span class="carga__esq carga__esq--tr"></span>' +
          '<span class="carga__esq carga__esq--bl"></span><span class="carga__esq carga__esq--br"></span>' +
          '<dl class="carga__hud">' +
            '<dt>Res</dt><dd id="carga-img">—</dd>' +
            '<dt>Buckets</dt><dd id="carga-nb">—</dd>' +
            '<dt>FPS</dt><dd id="carga-fps">—</dd>' +
          '</dl>' +
          '<div class="carga__progreso">' +
            '<p class="carga__rotulos">' +
              '<span class="carga__fase"><span id="carga-fase">Loading</span><span class="carga__cursor"></span></span>' +
              '<span class="carga__pase" id="carga-pase">Scene</span>' +
            '</p>' +
            '<div class="carga__fila">' +
              '<div class="carga__pista"><i id="carga-relleno"></i></div>' +
              '<p class="carga__cifra"><span id="carga-pct">000</span><small>%</small></p>' +
            '</div>' +
          '</div>' +
          '<ol class="carga__log" id="carga-log"></ol>' +
        '</div>' +
        '<footer class="carga__estado">' +
          '<span id="carga-reloj">00:00:00.00</span>' +
          '<span id="carga-res" class="carga__ancho"></span>' +
          '<span id="carga-n">buckets —</span>' +
          '<span id="carga-mem" class="carga__ancho"></span>' +
        '</footer>' +
      '</div>' +
    '</div>');

  var $ = function(i){ return document.getElementById(i); };
  var el = $('carga'), log = $('carga-log');
  var tapa = $('carga-tapa'), cubos = $('carga-cubos');
  var ctxT = tapa.getContext('2d'), ctxC = cubos.getContext('2d');
  var FONDO = getComputedStyle(raiz).getPropertyValue('--void').trim() || '#0A0A0C';
  var MAX = innerWidth < 640 ? 5 : 6;

  /* ---- El log y la barra (lo mismo que el script en línea de la home) ---- */
  var meta = 0, visto = 0, terminado = false;
  var tres = function(n){ return n < 10 ? '00' + n : (n < 100 ? '0' + n : '' + n); };
  var dos = function(n){ return (n < 10 ? '0' : '') + n; };
  function sello(ms){
    var s = ms / 1000, m = Math.floor(s / 60), r = (s - m * 60).toFixed(2);
    return '00:' + dos(m) + ':' + (r < 10 ? '0' : '') + r;
  }
  function linea(txt, ms){
    var li = document.createElement('li'), t = document.createElement('span');
    t.className = 'carga__t';
    t.textContent = sello(ms == null ? performance.now() : ms) + ' | ';
    li.appendChild(t); li.appendChild(document.createTextNode(txt));
    log.appendChild(li);
    while(log.children.length > MAX) log.removeChild(log.firstChild);
  }
  function subir(v){ if(v > meta) meta = v > 100 ? 100 : v; }

  /* ---- Lo que se espera: archivos (peso fijo) y tareas de la página ---- */
  var NOMBRES = {
    'base.css':['base.css',1], 'proyecto.css':['proyecto.css',1],
    'proyecto.js':['proyecto.js',1], 'datos.js':['datos.js',1]
  };
  var BASE = 5;               // los cuatro archivos y las fuentes
  var hechosBase = 0, tareas = [], listo = false, fuentes = false;
  function red(){
    var p = BASE, h = hechosBase;
    tareas.forEach(function(t){ p += t.peso; h += t.peso * t.f; });
    subir(60 * h / p);
    comprobar();
  }
  var vistos = {};
  try{
    new PerformanceObserver(function(l){
      l.getEntries().sort(function(a, b){ return a.responseEnd - b.responseEnd; }).forEach(function(e){
        var f = e.name.split('?')[0].split('/').pop();
        if(!NOMBRES[f] || vistos[f]) return;
        vistos[f] = 1;
        linea('[net] ' + NOMBRES[f][0] + kb(e), e.responseEnd);
        hechosBase += NOMBRES[f][1]; red();
      });
    }).observe({ type:'resource', buffered:true });
  }catch(e){}
  function kb(e){
    if(!e || !(e.encodedBodySize > 0)) return '';
    return e.transferSize === 0 ? ' · cache' : ' · ' + (e.encodedBodySize / 1024).toFixed(1) + ' KB';
  }
  if(document.fonts && document.fonts.ready)
    document.fonts.ready.then(function(){ linea('[net] fonts · jetbrains mono, inter'); fuentes = true; hechosBase += 1; red(); });
  else fuentes = true;

  linea('[ib] init viewport · ' + innerWidth + '×' + innerHeight);
  linea('[ib] project · ' + id + ' · direct entry');

  /* ---- Sin desplazarse mientras dura: debajo está la página de verdad
     y se destaparía otra cosa. Lenis lo para proyecto.js. ---- */
  function quieto(e){
    if(e.type === 'wheel' || e.type === 'touchmove') e.preventDefault();
    if(e.type === 'keydown' && [' ','ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].indexOf(e.key) >= 0) e.preventDefault();
  }
  var ESCUCHAS = ['keydown','wheel','touchmove'];
  ESCUCHAS.forEach(function(t){ addEventListener(t, quieto, { passive:false }); });

  /* ---- Lienzos ---- */
  var hechos = [], vivos = [];
  function medir(){
    var d = Math.min(devicePixelRatio || 1, 2);
    [tapa, cubos].forEach(function(c){ c.width = innerWidth * d; c.height = innerHeight * d; });
    ctxT.setTransform(d, 0, 0, d, 0, 0); ctxC.setTransform(d, 0, 0, d, 0, 0);
    ctxT.fillStyle = FONDO; ctxT.fillRect(0, 0, innerWidth, innerHeight);
    hechos.forEach(function(c){ ctxT.clearRect(c.x, c.y, c.w, c.h); });
  }
  medir();
  addEventListener('resize', medir);

  /* ---- Un solo bucle: barra, reloj, fps, escuadras ---- */
  var cuadros = 0, desde = performance.now();
  var pct = $('carga-pct'), relleno = $('carga-relleno'), reloj = $('carga-reloj');
  function bucle(now){
    if(terminado) return;
    /* Si el módulo no arranca, el guardián de la cabecera quita `js` y la
       carga deja de verse (`.js.cargando`): se retira del todo, también
       el bloqueo del scroll. */
    if(!raiz.classList.contains('js')){ retirar(); return; }
    visto += (meta - visto) * 0.09;
    if(meta - visto < 0.15) visto = meta;
    pct.textContent = tres(Math.floor(visto));
    relleno.style.transform = 'scaleX(' + (visto / 100) + ')';
    reloj.textContent = sello(now);
    cuadros++;
    if(now - desde >= 250){
      $('carga-fps').textContent = Math.round(cuadros * 1000 / (now - desde));
      cuadros = 0; desde = now;
      if(performance.memory) $('carga-mem').textContent =
        'heap ' + (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB';
      $('carga-res').textContent = tapa.width + ' × ' + tapa.height;
    }
    ctxC.clearRect(0, 0, innerWidth, innerHeight);
    if(vivos.length){
      ctxC.strokeStyle = 'rgba(255,138,43,.95)'; ctxC.lineWidth = 1; ctxC.beginPath();
      vivos.forEach(function(c){
        var b = Math.max(6, c.w * 0.2);
        var x0 = c.x + .5, y0 = c.y + .5, x1 = c.x + c.w - .5, y1 = c.y + c.h - .5;
        ctxC.moveTo(x0, y0 + b); ctxC.lineTo(x0, y0); ctxC.lineTo(x0 + b, y0);
        ctxC.moveTo(x1 - b, y0); ctxC.lineTo(x1, y0); ctxC.lineTo(x1, y0 + b);
        ctxC.moveTo(x1, y1 - b); ctxC.lineTo(x1, y1); ctxC.lineTo(x1 - b, y1);
        ctxC.moveTo(x0 + b, y1); ctxC.lineTo(x0, y1); ctxC.lineTo(x0, y1 - b);
      });
      ctxC.stroke();
    }
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);

  /* ---- Cuándo se renderiza ---- */
  var empezado = false, t0 = performance.now();
  function comprobar(){
    if(empezado || terminado || !listo || !fuentes) return;
    for(var i = 0; i < tareas.length; i++) if(tareas[i].f < 1) return;
    empezar();
  }
  var tope = setTimeout(function(){
    if(empezado || terminado) return;
    linea('[net] timeout · continuing with what arrived');
    empezar();
  }, TOPE);

  /* La VENTANA entera troceada en buckets, en espiral desde el centro.
     Entera y no el visor: lo que hay bajo los menús también tiene que
     estar destapado cuando la ventana se apague. */
  function trocear(){
    var lado = Math.round(Math.max(56, Math.min(160, innerHeight / 7)));
    var cols = Math.ceil(innerWidth / lado), filas = Math.ceil(innerHeight / lado);
    var x0 = Math.round((innerWidth - cols * lado) / 2), y0 = Math.round((innerHeight - filas * lado) / 2);
    var cx = cols / 2 - .5, cy = filas / 2 - .5, lista = [];
    for(var j = 0; j < filas; j++) for(var i = 0; i < cols; i++) lista.push({
      x:x0 + i * lado, y:y0 + j * lado, w:lado, h:lado,
      anillo:Math.max(Math.abs(i - cx), Math.abs(j - cy)),
      angulo:Math.atan2(j - cy, i - cx)
    });
    lista.sort(function(a, b){ return a.anillo - b.anillo || a.angulo - b.angulo; });
    return { lista:lista, lado:lado };
  }

  function esperar(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

  function empezar(){
    empezado = true;
    clearTimeout(tope);
    subir(60);
    var tr = trocear(), lista = tr.lista;
    $('carga-fase').textContent = 'Rendering';
    $('carga-pase').textContent = 'Beauty';
    el.querySelector('.carga__aovs li').classList.add('activo');
    $('carga-nb').textContent = lista.length;
    linea('[render] beauty · ' + lista.length + ' buckets · ' + tr.lado + ' px · ' + HILOS + ' threads');
    var r0 = performance.now();
    var pasos = Math.ceil(lista.length / HILOS), paso = T.cubos / pasos;
    var k = 0;
    (function siguiente(){
      if(terminado) return;
      /* Lo del paso anterior queda destapado; los nuevos, en marcha. */
      vivos.forEach(function(c){ ctxT.clearRect(c.x, c.y, c.w, c.h); hechos.push(c); });
      if(k >= lista.length){ vivos = []; return completar(r0); }
      vivos = lista.slice(k, k + HILOS);
      k += HILOS;
      $('carga-n').textContent = 'buckets ' + Math.min(k, lista.length) + '/' + lista.length;
      subir(60 + 40 * Math.min(k, lista.length) / lista.length);
      setTimeout(siguiente, paso);
    })();
  }

  function completar(r0){
    ctxT.clearRect(0, 0, innerWidth, innerHeight);
    subir(100);
    $('carga-fase').textContent = 'Complete';
    $('carga-pase').textContent = 'Beauty · 100%';
    linea('[render] complete · ' + ((performance.now() - r0) / 1000).toFixed(2) + ' s');
    esperar(T.posa).then(function(){
      linea('[ib] entering scene');
      try{ sessionStorage.setItem(VISTA, '1'); }catch(e){}
      el.classList.add('carga--apagando');
      return esperar(APAGAR);
    }).then(retirar);
  }

  var alFin = [];
  function retirar(){
    if(terminado) return;
    terminado = true;
    clearTimeout(tope);
    ESCUCHAS.forEach(function(t){ removeEventListener(t, quieto, { passive:false }); });
    removeEventListener('resize', medir);
    if(el.parentNode) el.remove();
    raiz.classList.remove('cargando');
    window.cargaProyecto.activa = false;
    alFin.splice(0).forEach(function(fn){ try{ fn(); }catch(e){ console.warn('carga:', e); } });
  }

  window.cargaProyecto = {
    activa:true,
    linea:linea,
    tarea:function(peso){
      var t = { peso:peso || 1, f:0 };
      tareas.push(t);
      red();
      return {
        /* El avance nunca la da por TERMINADA: eso es `hecho`, que
           escribe su línea antes. Si no, el render arrancaría antes de
           que el log dijera qué llegó. */
        avance:function(f){ f = Math.min(0.999, f); if(f > t.f){ t.f = f; red(); } },
        hecho:function(txt){ if(txt) linea(txt); t.f = 1; red(); }
      };
    },
    /* La portada: no basta con que llegue, tiene que estar DESCODIFICADA
       cuando los buckets la destapen, o se destaparía negro. */
    esperarImagen:function(img){
      if(!img) return;
      var t = this.tarea(3);
      /* Los píxeles DEL ARCHIVO se leen de una copia sin `srcset`: con
         srcset, `naturalWidth` viene corregido por densidad (decía
         2560×2399 de un archivo de 1400). Está en caché: no baja nada. */
      var fin = function(){
        var src = img.currentSrc || img.src;
        var e = performance.getEntriesByName(src)[0];
        if(!img.naturalWidth){ t.hecho('[net] cover · failed · continuing'); return; }
        var copia = new Image();
        copia.src = src;
        (copia.decode ? copia.decode() : Promise.resolve()).catch(function(){}).then(function(){
          var w = copia.naturalWidth, h = copia.naturalHeight;
          if(w) $('carga-img').textContent = w + '×' + h;
          t.hecho('[net] ' + src.split('/').pop() + kb(e) + (w ? ' · ' + w + '×' + h : ''));
        });
      };
      var decodificar = function(){
        (img.decode ? img.decode() : Promise.resolve()).catch(function(){}).then(fin);
      };
      if(img.complete) decodificar();
      else{ img.addEventListener('load', decodificar, { once:true }); img.addEventListener('error', fin, { once:true }); }
    },
    listo:function(){ listo = true; red(); },
    alTerminar:function(fn){ if(terminado) fn(); else alFin.push(fn); }
  };
})();
