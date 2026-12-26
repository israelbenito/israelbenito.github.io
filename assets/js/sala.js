/* =========================================================
   LA SALA
   Capítulo 00 de la home. Construida en WebGL: la sala es
   fondo y el logo es sujeto. Ante la duda, quitar.

   montarSala(canvas) devuelve { pausar, reanudar }. La home
   la para cuando sale de pantalla — abajo no se ve y no
   tiene sentido pagar el frame.
   ========================================================= */

import { montarMarca, LOGO_FIT, MARGEN_MARCA, LOGO_Y, LOGO_Z, METAL } from './marca.js';
import { montarHangar } from './hangar.js';
import { montarLonas } from './lonas.js';

export function montarSala(canvas, opciones){
  opciones = opciones || {};
  var marcaCanvas = opciones.marcaCanvas || null;   // lienzo de la barra
  var marcaEl     = opciones.marcaEl || null;       // casilla donde aterriza
  var progreso    = opciones.progreso || null;      // 0..1 del vuelo del logo
  /* La pantalla de carga (carga.js) arranca la sala A OSCURAS y la
     enciende al terminar, y se entera de cuándo llega el logo para
     empezar sus pases. Sin pantalla de carga, la sala nace encendida. */
  var encendido   = opciones.encendido == null ? 1 : opciones.encendido;
  var alLogo      = opciones.alLogo || null;

  var AMBER = 0xFF8A2B;
  var coarse  = matchMedia('(pointer: coarse)').matches;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sin WebGL la página sigue viva: se marca el contenedor y el CSS
     enseña el fondo plano. Se comprueba montando el renderer de
     verdad — pedir un contexto de prueba en este mismo canvas se lo
     robaría a three. */
  var renderer;
  try{
    if(!window.THREE) throw new Error('three.js no cargó');
    renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:true});
  }catch(e){
    console.warn('sala: sin WebGL —', e.message);
    if(canvas.parentNode) canvas.parentNode.classList.add('sin-webgl');
    return { pausar:noop, reanudar:noop, ok:false };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060A);
  scene.fog = new THREE.FogExp2(0x070910, 0.034);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 3.2, 13);

  var world = new THREE.Group();

  function glowTex(soft){
    var c=document.createElement('canvas'); c.width=c.height=128;
    var g=c.getContext('2d'), rg=g.createRadialGradient(64,64,0,64,64,64);
    rg.addColorStop(0,'rgba(255,200,140,'+(soft?0.55:0.95)+')');
    rg.addColorStop(0.35,'rgba(255,140,50,'+(soft?0.14:0.3)+')');
    rg.addColorStop(1,'rgba(255,110,20,0)');
    g.fillStyle=rg; g.fillRect(0,0,128,128);
    return new THREE.CanvasTexture(c);
  }
  var GT = glowTex(true), GT_HOT = glowTex(false);

  /* =========================================================
     EL ENCENDIDO
     Todo lo que da luz a la sala —neón, halos, luces ámbar,
     ambiente, retícula y polvo— se gradúa con un solo número,
     0..1. Lo usa la pantalla de carga: la sala nace a oscuras,
     con solo el logo iluminado por su luz fría, y se enciende
     al terminar los pases.

     SE GRADÚA LA INTENSIDAD, NO LA VISIBILIDAD, y es a propósito:
     apagar una luz con `visible=false` cambia el número de luces
     de la escena, y eso RECOMPILA todos los shaders — un tirón
     justo en el momento del encendido. Con intensidad 0 la luz
     sigue contando y no se recompila nada.

     Las luces del reflejo son copias (el reflejo es la sala
     clonada), así que la lista se rehace al construirlo. Los
     materiales no hace falta: `clone()` los comparte. */
  var luzMats = [];    // { m, prop, base, pos } — color o opacidad
  var luces   = [];    // { l, base, pos }

  /* `pos` es dónde está en el mundo lo que da esa luz: con él, la onda
     del revelado lo enciende cuando pasa por encima (ver más abajo).
     Lo que no tiene sitio —ambiente, retícula, polvo— sigue al número
     global. 'shader' es el tubo, que se enciende píxel a píxel. Y
     `{ fila:k }` es una fila de lámparas, que lleva su propio reloj: lo
     cuenta `hangar.js`. */
  function apuntarMat(m, prop, pos){
    luzMats.push({ m:m, prop:prop, base: prop === 'color' ? m.color.clone() : m[prop], pos:pos || null });
  }
  function apuntarLuces(){
    luces = [];
    scene.traverse(function(o){
      if(o.isLight && o.userData.sala) luces.push({ l:o, base:o.userData.base, fila:o.userData.fila,
        pos: o.isPointLight ? o.getWorldPosition(new THREE.Vector3()) : null });
    });
  }
  function marcarLuz(l){ l.userData.sala = true; l.userData.base = l.intensity; return l; }

  /* =========================================================
     LA ONDA DEL REVELADO
     Al abrirse la web desde el logo, un frente de luz sale de él
     y ENCIENDE la nave a su paso: cada halo, cada luz y cada
     tramo del tubo de neón se encienden cuando el frente los
     alcanza EN PANTALLA —no en el mundo—, para que vaya clavado
     con el anillo ámbar que pinta carga.js encima.

     El frente es una elipse en px: centro y radios. Un punto
     vale e = su distancia normalizada a esa elipse; se enciende
     cuando e < FRENTE, con una sobrecarga al cruzarlo —el pico
     de un tubo que arranca—. El tubo hace la misma cuenta en el
     shader con gl_FragCoord. Mientras no hay onda, todo vale 1.
     ========================================================= */
  /* PICO subió de 0,9 a 1,6 al quitar el anillo pintado de carga.js:
     sin nada encima, el frente lo tiene que marcar el propio neón. */
  var FRENTE = 0.45, ANCHO_ONDA = 0.1, PICO = 1.6;
  var ondaOn = false, ondaC = { x:0, y:0, rx:1, ry:1 };
  var ondaU = {
    uOndaActiva: { value:0 },
    uOndaCentro: { value:new THREE.Vector2() },
    uOndaRadio:  { value:new THREE.Vector2(1, 1) }
  };
  var proy = new THREE.Vector3();

  function factorOnda(e){
    var k = (FRENTE - e) / ANCHO_ONDA;
    k = k < 0 ? 0 : (k > 1 ? 1 : k);
    var s = (e - FRENTE) / 0.07;
    return k + PICO * Math.exp(-s * s);
  }
  function eDe(pos){
    proy.copy(pos).project(camera);
    var px = (proy.x * 0.5 + 0.5) * canvas.clientWidth;
    var py = (-proy.y * 0.5 + 0.5) * canvas.clientHeight;
    return Math.hypot((px - ondaC.x) / ondaC.rx, (py - ondaC.y) / ondaC.ry);
  }

  var negro = new THREE.Color(0);
  function aplicarEncendido(){
    var v = encendido;
    for(var i=0;i<luzMats.length;i++){
      var e = luzMats[i];
      var k = (e.pos && e.pos.fila != null) ? hangar.factor(e.pos.fila, v)
            : (ondaOn && e.pos) ? (e.pos === 'shader' ? 1 : factorOnda(eDe(e.pos))) : v;
      if(e.prop === 'color') e.m.color.copy(negro).lerp(e.base, k);
      else e.m[e.prop] = e.base * k;
    }
    for(var j=0;j<luces.length;j++){
      var L = luces[j];
      L.l.intensity = L.base * (L.fila != null ? hangar.factor(L.fila, v) : (ondaOn && L.pos) ? factorOnda(eDe(L.pos)) : v);
    }
  }

  /* El tubo de neón: la misma cuenta, por píxel. */
  function tuboConOnda(m){
    m.onBeforeCompile = function(sh){
      Object.assign(sh.uniforms, ondaU);
      sh.fragmentShader = 'uniform float uOndaActiva;\nuniform vec2 uOndaCentro;\nuniform vec2 uOndaRadio;\n' +
        sh.fragmentShader.replace('#include <dithering_fragment>',
          '#include <dithering_fragment>\n' +
          '  if(uOndaActiva > 0.5){\n' +
          '    float eO = length((gl_FragCoord.xy - uOndaCentro) / uOndaRadio);\n' +
          '    float sO = (eO - ' + FRENTE.toFixed(3) + ') / 0.07;\n' +
          '    gl_FragColor.rgb *= clamp((' + FRENTE.toFixed(3) + ' - eO) / ' + ANCHO_ONDA.toFixed(3) + ', 0.0, 1.0) + ' + PICO.toFixed(2) + ' * exp(-sO * sO);\n' +
          '  }');
    };
  }

  function neon(foot, y, radius, tint, hs, ho, count){
    var g=new THREE.Group();
    var p3=new THREE.CatmullRomCurve3(foot.map(function(v){return new THREE.Vector3(v.x,y,v.z);}),false,'catmullrom',0.25);
    var tubo = new THREE.MeshBasicMaterial({color:tint, fog:true});
    tuboConOnda(tubo);
    apuntarMat(tubo, 'color', 'shader');
    g.add(new THREE.Mesh(new THREE.TubeGeometry(p3,140,radius,8,false), tubo));
    var h=p3.getSpacedPoints(count);
    for(var i=0;i<h.length;i++){
      var sm = new THREE.SpriteMaterial({map:GT,color:AMBER,
        blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:ho,fog:true});
      /* El grupo y el mundo están en el origen: la posición local del
         halo ya es la del mundo. */
      apuntarMat(sm, 'opacity', h[i].clone());
      var s=new THREE.Sprite(sm);
      s.position.copy(h[i]); s.scale.set(hs,hs,1); g.add(s);
    }
    return g;
  }
  /* La nave. La ventana puede no haber medido todavía: sin alto, se
     monta la de ordenador. */
  var hangar = montarHangar(world, {
    aspecto: canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1.6,
    halo: GT_HOT, apuntarMat: apuntarMat, marcarLuz: marcarLuz
  });
  hangar.zocalos.forEach(function(z){ world.add(neon(z, 0.14, 0.04, 0xFFC98F, 1.5, 0.34, 40)); });

  /* Lo que llega después que la nave se suma a ella y a su reflejo, que
     puede estar hecho ya (se construye al llegar el logo). */
  var espejo = null;
  function sumar(o){
    world.add(o);
    if(espejo){ var c = o.clone(true); alReflejo(c); espejo.add(c); }
    aplicarEncendido();
  }
  montarLonas({
    sumar: sumar, apuntarMat: apuntarMat, base: opciones.assets || 'assets/',
    luz: function(l){ marcarLuz(l); scene.add(l, l.target); }
  }, hangar.sitios);

  scene.add(marcarLuz(new THREE.AmbientLight(0x1A2333,0.4)));

  var grid=new THREE.GridHelper(140,20,AMBER,AMBER);
  grid.material.transparent=true; grid.material.opacity=0.055; grid.position.y=0.01;
  /* Sin escribir profundidad y la última: si no, el suelo no se pintaba
     debajo de sus líneas y el reflejo asomaba entero por ellas. */
  grid.material.depthWrite=false; grid.renderOrder=1;
  apuntarMat(grid.material, 'opacity');
  world.add(grid);

  /* ---- logo IB ----
     El .glb entra sin sus materiales: se le aplica el metal
     de la sala para que reciba la luz real.

     LA POSICIÓN, EL ENCAJE Y EL METAL VIENEN DE `marca.js` y no se
     declaran aquí: los comparten el logo de esta sala, el encuadre de
     la marca de la barra y el cálculo del tamaño de aterrizaje del
     vuelo. Declarados en dos sitios se separan, y cuando se separan el
     relevo salta — se ve el cambio de una pieza a otra al aterrizar. */
  var metal = new THREE.MeshStandardMaterial(METAL);

  var logo=new THREE.Group();
  logo.name='logo';
  logo.position.set(0, LOGO_Y, LOGO_Z);
  world.add(logo);

  var rim=new THREE.SpotLight(0xCFE0F5,8.0,17,0.42,0.75,1.15);
  rim.position.set(-4.5,8.5,4.5); rim.target=logo;

  /* Contraluz frío por el otro lado: los cantos biselados necesitan
     una segunda fuente o la mitad derecha se apaga. */
  var rim2=new THREE.PointLight(0xBFD4EE,2.6,8,1.4);
  rim2.position.set(4.2,4.6,1.6);
  world.add(rim, rim.target, rim2);

  scene.add(world);

  /* Centra el modelo en su propio origen y lo encaja en LOGO_FIT,
     venga con la escala y el pivote que venga de Maya. */
  function mountLogo(obj){
    obj.traverse(function(o){ if(o.isMesh){ o.material=metal; } });
    obj.updateMatrixWorld(true);
    var box=new THREE.Box3().setFromObject(obj);
    var size=box.getSize(new THREE.Vector3());
    var ctr=box.getCenter(new THREE.Vector3());
    obj.position.sub(ctr);
    var holder=new THREE.Group();
    holder.add(obj);
    holder.scale.setScalar(LOGO_FIT/Math.max(size.x,size.y));
    logo.add(holder);
    buildReflection();
    montarMarcaAqui(holder);

    /* Las cifras que enseña la pantalla de carga salen de aquí, de la
       geometría que se acaba de montar. No se escriben a mano. */
    var tris = 0, verts = 0;
    mallasLogo = [];
    obj.traverse(function(o){
      if(!o.isMesh) return;
      var g = o.geometry;
      verts += g.attributes.position.count;
      tris  += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    logo.traverse(function(o){ if(o.isMesh) mallasLogo.push(o); });
    if(mirrorLogo) mirrorLogo.traverse(function(o){ if(o.isMesh) mallasLogo.push(o); });
    apuntarLuces();
    aplicarEncendido();
    if(alLogo) alLogo({ tris:Math.round(tris), verts:verts });
  }

  /* =========================================================
     LOS PASES
     La pantalla de carga renderiza el logo en wireframe,
     checker, normales y beauty: los mismos cuatro pases del
     visor de las páginas de proyecto. Se hace AQUÍ, en el
     lienzo de la sala, con su cámara y su logo, y no en un
     lienzo aparte: así el último fotograma de la carga es la
     intro al píxel, porque es el mismo dibujo.

     El checker va sobre los UVs reales del `.glb`. El beauty es
     el metal de siempre. Los tres de servicio no llevan niebla:
     un pase técnico se ve plano y nítido, como en el viewport.
     ========================================================= */
  var mallasLogo = [];
  var pasesMat = null;
  var paseActual = null;      // null = beauty, sin pantalla de carga
  var cubosHechos = null;     // rectángulos ya en beauty, en px CSS

  function texturaChecker(){
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d'), n = 8, t = 256 / n;
    for(var y=0;y<n;y++) for(var x=0;x<n;x++){
      g.fillStyle = (x + y) % 2 ? '#2A2A2E' : '#8E8B84';
      g.fillRect(x*t, y*t, t, t);
    }
    /* Un filete ámbar cada cuatro casillas: la retícula que deja leer
       la densidad de texel de un vistazo. */
    g.strokeStyle = 'rgba(255,138,43,.85)'; g.lineWidth = 2;
    for(var k=0;k<=n;k+=4){
      g.beginPath(); g.moveTo(k*t,0); g.lineTo(k*t,256); g.stroke();
      g.beginPath(); g.moveTo(0,k*t); g.lineTo(256,k*t); g.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  function crearPases(){
    if(pasesMat) return pasesMat;
    pasesMat = {
      wire:    new THREE.MeshBasicMaterial({ color:0xC9CCD1, wireframe:true, fog:false }),
      checker: new THREE.MeshStandardMaterial({ map:texturaChecker(), roughness:0.62, metalness:0, fog:false }),
      normal:  new THREE.MeshNormalMaterial(),
      beauty:  metal
    };
    /* Se compilan ahora y no al estrenarse: si no, el primer fotograma
       de cada pase da un tirón mientras el driver compila. */
    ['wire','checker','normal'].forEach(function(k){
      ponerMaterial(pasesMat[k]);
      renderer.compile(scene, camera);
    });
    ponerMaterial(metal);
    return pasesMat;
  }

  function ponerMaterial(m){
    for(var i=0;i<mallasLogo.length;i++) mallasLogo[i].material = m;
  }

  /* La caja del logo en pantalla, en px CSS del lienzo. Es lo que la
     pantalla de carga trocea en buckets. */
  var cajaTmp = new THREE.Box3(), esquinaTmp = new THREE.Vector3();
  function cajaLogo(){
    if(!mallasLogo.length) return null;
    logo.updateMatrixWorld(true);
    cajaTmp.setFromObject(logo);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for(var i=0;i<8;i++){
      esquinaTmp.set(i&1 ? cajaTmp.max.x : cajaTmp.min.x,
                     i&2 ? cajaTmp.max.y : cajaTmp.min.y,
                     i&4 ? cajaTmp.max.z : cajaTmp.min.z).project(camera);
      var px = (esquinaTmp.x*0.5 + 0.5) * w, py = (-esquinaTmp.y*0.5 + 0.5) * h;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px);
      y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return { x:x0, y:y0, w:x1-x0, h:y1-y0 };
  }

  /* =========================================================
     LA MARCA
     El logo no puede quedarse en este canvas: el canvas se va
     con el capítulo 00. Así que el vuelo termina en un relevo —
     la pieza aterriza sobre la barra y un segundo lienzo, del
     tamaño de la marca, la recoge y se queda con ella.

     LO MONTA `marca.js`, que desde el 27 ago 2026 vive aparte
     porque la barra de las páginas de proyecto necesita la
     misma marca. Aquí se le pasa la pieza YA CARGADA: allí no
     hay vuelo y se carga sola, pero en la home sería descargar
     el `.glb` dos veces para el mismo objeto.

     Las constantes de encuadre —`LOGO_FIT`, `MARGEN_MARCA`— y
     la posición del logo en la sala vienen de ese módulo, no
     de aquí: las comparten el encuadre de la marca y el cálculo
     del tamaño de aterrizaje, y si se separan, el relevo salta.
     ========================================================= */
  var marca = null;

  function montarMarcaAqui(holder){
    if(!marcaCanvas) return;
    marca = montarMarca(marcaCanvas, { pieza:holder, viva:false });
  }

  function pintarMarca(){ if(marca) marca.pintar(); }
  function marcaActiva(v){ if(marca) marca.activar(v); }
  function medirMarca(){ if(marca) marca.medir(); }
  /* =========================================================
     EL VUELO
     El logo viaja desde el centro de la sala hasta la casilla de
     la marca. El destino se calcula desproyectando esa casilla
     sobre el plano donde vive el logo, así que sigue cuadrando
     aunque cambien la ventana, el margen o la tipografía.
     ========================================================= */
  var vuelo = 0;
  var REPOSO = new THREE.Vector3(0, LOGO_Y, LOGO_Z);
  var reposo = new THREE.Vector3(), origen = new THREE.Vector3();
  var proyectado = new THREE.Vector3();
  var destino = new THREE.Vector3(), destinoOk = false, escalaMarca = 1;

  /* El punto de pantalla desde el que despega: donde se ve el logo
     con la página sin scrollear. Es un punto fijo del viewport, no
     del documento, y se recalcula solo — así no se estropea si
     alguien entra a mitad del capítulo por un enlace.

     Anclarlo al centro de la sala era el error: la sala se va hacia
     arriba más deprisa de lo que el logo baja hacia la barra, y
     había un tramo en el que la pieza se salía por el borde de
     arriba. Despegando de un punto fijo se cuenta además lo que
     interesa — el logo se desengancha de la sala y se va solo. */
  var despegue = { x:0, y:0 };

  function puntoDespegue(){
    var c = canvas.getBoundingClientRect();
    proyectado.copy(REPOSO).project(camera);
    /* Sin sumar c.left/c.top a propósito: eso es la posición del
       logo con el lienzo pegado al borde superior, o sea, con la
       página arriba del todo. */
    despegue.x = ( proyectado.x*0.5 + 0.5) * c.width;
    despegue.y = (-proyectado.y*0.5 + 0.5) * c.height;
    return despegue;
  }
  var cajaMarca = null;
  var rayoM = new THREE.Raycaster(), ndcM = new THREE.Vector2();
  var planoM = new THREE.Plane(), normalM = new THREE.Vector3();
  var qFlote = new THREE.Quaternion(), eFlote = new THREE.Euler();
  var mirilla = new THREE.Object3D();

  /* Eje de la vuelta que da el logo mientras viaja a la barra.
     Y = voltereta de moneda: enseña el canto biselado y el metal
     pillando el contraluz. Tiene un pero — el modelo es una chapa
     de proporción 1:31, así que al pasar por los 90° y los 270°
     queda casi de perfil y por un par de frames desaparece. A la
     velocidad del vuelo se lee como destello; si algún día molesta,
     esta línea a (0,0,1) lo convierte en pirueta dentro del plano
     de la pantalla: siempre visible, pero menos 3D. */
  var GIRO_EJE = new THREE.Vector3(0, 1, 0);
  var qGiro = new THREE.Quaternion();

  /* La barra entra con un translateY y encima con transición, así
     que su rectángulo mientras está escondida no sirve: anular la
     transformación para medir tampoco vale, porque al anularla
     arranca la transición y getBoundingClientRect sigue devolviendo
     el valor viejo.

     Las medidas de maquetación no se enteran de las
     transformaciones. Se suman subiendo por la cadena de
     offsetParent hasta la barra, que al ser fija arranca en el
     origen del viewport: el resultado son coordenadas de pantalla
     limpias. */
  function medirCaja(){
    if(!marcaEl || !marcaEl.offsetParent){ cajaMarca = null; return; }
    var x = 0, y = 0;
    for(var n = marcaEl; n; n = n.offsetParent){
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    cajaMarca = {
      left:   x,
      top:    y,
      width:  marcaEl.offsetWidth,
      height: marcaEl.offsetHeight
    };
  }

  /* Traduce un punto de la pantalla al plano donde vive el logo.
     Como el lienzo se va con el scroll, un punto fijo de pantalla
     es un punto que se mueve en el mundo: por eso el cálculo se
     rehace cada frame. */
  function puntoEnPlano(px, py, salida){
    var c = canvas.getBoundingClientRect();
    if(c.width < 1 || c.height < 1) return false;
    camera.updateMatrixWorld();
    ndcM.set(((px - c.left)/c.width)*2 - 1, -((((py - c.top)/c.height)*2) - 1));
    rayoM.setFromCamera(ndcM, camera);
    camera.getWorldDirection(normalM);
    planoM.setFromNormalAndCoplanarPoint(normalM, REPOSO);
    return rayoM.ray.intersectPlane(planoM, salida) !== null;
  }

  function calcularDestino(){
    destinoOk = false;
    if(!cajaMarca) return;
    var c = canvas.getBoundingClientRect();
    if(c.width < 1 || c.height < 1) return;

    if(!puntoEnPlano(cajaMarca.left + cajaMarca.width/2,
                     cajaMarca.top  + cajaMarca.height/2, destino)) return;

    var d = camera.position.distanceTo(REPOSO);
    var altoMundo = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    var porPx = altoMundo / c.height;
    escalaMarca = (cajaMarca.height / MARGEN_MARCA) * porPx / LOGO_FIT;
    destinoOk = true;
  }

  /* Sale con velocidad desde el primer píxel de scroll y frena al
     llegar. La curva simétrica anterior tenía pendiente cero al
     principio: el logo se quedaba clavado mientras la sala se iba
     hacia arriba por debajo, y eso se leía como que no reaccionaba.
     Exponente 1.7: se mueve desde el arranque sin plantarse en la
     esquina a la primera de cambio. */
  function suave(x){
    if(x<=0) return 0;
    if(x>=1) return 1;
    return 1 - Math.pow(1-x, 1.7);
  }

  /* El progreso lo pregunta el bucle en cada frame; no se lo
     empuja nadie desde fuera. Con dos relojes distintos —el del
     scroll y el del render— el logo se dibuja con el dato del
     frame anterior, y en un salto de scroll se queda colgado
     donde estaba. */
  function leerVuelo(){
    if(reduced || !progreso) return 0;
    var p = progreso();
    return p > 0 ? (p < 1 ? p : 1) : 0;
  }

  /* Monograma de reserva: solo si el .glb no carga. */
  function fallbackLogo(){
    function shapeI(){var s=new THREE.Shape();s.moveTo(0,0);s.lineTo(22,0);s.lineTo(22,100);s.lineTo(0,100);s.closePath();return s;}
    function shapeB(){
      var s=new THREE.Shape();
      s.moveTo(0,0); s.lineTo(0,100); s.lineTo(45,100);
      s.bezierCurveTo(72,100,80,90,80,77); s.bezierCurveTo(80,64,72,56,60,53);
      s.bezierCurveTo(76,50,88,41,88,26); s.bezierCurveTo(88,10,74,0,46,0); s.closePath();
      var a=new THREE.Path(); a.moveTo(22,58); a.lineTo(42,58);
      a.bezierCurveTo(56,58,62,63,62,71); a.bezierCurveTo(62,79,56,84,42,84); a.lineTo(22,84); a.closePath();
      var b=new THREE.Path(); b.moveTo(22,16); b.lineTo(44,16);
      b.bezierCurveTo(60,16,68,20,68,29); b.bezierCurveTo(68,37,60,42,44,42); b.lineTo(22,42); b.closePath();
      s.holes.push(a,b); return s;
    }
    var ext={depth:16,bevelEnabled:true,bevelThickness:2.4,bevelSize:2.4,bevelSegments:4,curveSegments:14};
    var g=new THREE.Group();
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shapeI(),ext),metal));
    var mb=new THREE.Mesh(new THREE.ExtrudeGeometry(shapeB(),ext),metal);
    mb.position.x=36; g.add(mb);
    return g;
  }

  var RUTA_LOGO = opciones.logo || 'assets/logo.glb';
  if(THREE.GLTFLoader){
    new THREE.GLTFLoader().load(RUTA_LOGO,
      function(gltf){ mountLogo(gltf.scene); },
      undefined,
      function(){ console.warn('logo.glb no cargo - monograma de reserva'); mountLogo(fallbackLogo()); });
  }else{
    console.warn('GLTFLoader no disponible - monograma de reserva');
    mountLogo(fallbackLogo());
  }

  /* El reflejo es una copia volteada de la sala. Se construye cuando
     el logo ya está dentro, si no la sala se refleja sin él. */
  var mirrorLogo=null;
  function alReflejo(g){
    g.traverse(function(o){
      if(o.renderOrder > 0) o.renderOrder = -1;
      if(o.userData.sinReflejo) o.visible = false;
    });
  }
  function buildReflection(){
    var mirror=world.clone(true);
    mirror.scale.y=-1; mirror.position.y=-0.02;
    /* Lo que brilla y es transparente se pinta DESPUÉS del suelo, así que
       su copia de abajo no se veía. En el reflejo va antes: el suelo le
       pasa por encima y lo apaga. Los discos de las lámparas no se
       reflejan —parecían monedas—: queda su halo, que es lo que hace un
       hormigón pulido. */
    alReflejo(mirror);
    espejo = mirror;
    mirrorLogo=mirror.getObjectByName('logo');
    scene.add(mirror);
  }

  var floor=new THREE.Mesh(new THREE.PlaneGeometry(140,140),
    new THREE.MeshStandardMaterial({color:0x080A0F,roughness:0.5,metalness:0.4,
      transparent:true,opacity:0.80}));
  floor.rotation.x=-Math.PI/2; scene.add(floor);

  var DN=160,pos=new Float32Array(DN*3);
  for(var i=0;i<DN;i++){
    pos[i*3]=(Math.random()-0.5)*34; pos[i*3+1]=Math.random()*9;
    pos[i*3+2]=(Math.random()-0.5)*30-4;
  }
  var dustGeo=new THREE.BufferGeometry();
  dustGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var dustMat = new THREE.PointsMaterial({
    color:0xFFC58A,size:0.04,transparent:true,opacity:0.3,
    blending:THREE.AdditiveBlending,depthWrite:false});
  apuntarMat(dustMat, 'opacity');
  scene.add(new THREE.Points(dustGeo, dustMat));

  /* Hasta que llegue el logo y se haga el reflejo, la lista de luces
     es la de la sala sola. */
  apuntarLuces();
  aplicarEncendido();

  /* =========================================================
     EL CURSOR ES UNA LUZ
     Una luz puntual real que vive en la sala. Enciende los
     listones al pasar, se refleja en el suelo y hace brillar
     el logo al acercarse.
     ========================================================= */
  var CUR_Z = 1.2;
  var curPos = new THREE.Vector3(0, 3.5, CUR_Z);

  var curLight = new THREE.PointLight(0xFFB570, 0, 26, 2);
  scene.add(curLight);

  var core = new THREE.Sprite(new THREE.SpriteMaterial({
    map:GT_HOT, color:0xFFD3A0, blending:THREE.AdditiveBlending,
    transparent:true, depthWrite:false, opacity:0, fog:false}));
  core.scale.set(0.5,0.5,1);
  scene.add(core);

  var coreRef = new THREE.Sprite(core.material.clone());
  coreRef.scale.set(0.5,0.5,1); scene.add(coreRef);

  var ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
  var curPlane=new THREE.Plane(new THREE.Vector3(0,0,1), -CUR_Z);
  var target=new THREE.Vector3(0,3.5,CUR_Z);
  var pointerIn=false;
  /* LA LUZ ESTÁ ENCENDIDA DESDE EL PRIMER FOTOGRAMA *(4 dic 2026, lo vio
     Israel)*. El navegador no dice dónde está el puntero hasta que se
     mueve, así que antes la sala esperaba a oscuras al primer gesto.
     Ahora, mientras no se sabe, alumbra desde un punto SUPUESTO —abajo a
     la derecha del logo— y sin el punto brillante, que diría "tu cursor
     está aquí" sin serlo. En cuanto llega la posición de verdad —al
     moverse, al entrar el puntero en algo o con la rueda, que también la
     trae— la luz se desliza hasta él y el punto aparece. */
  var supuesto=!coarse, llegado=coarse;

  var tx=0,ty=0,cx=0,cy=0;
  if(!coarse){
    var alPuntero=function(e){
      var r=canvas.getBoundingClientRect();
      if(r.width<1 || r.height<1) return;
      supuesto=false;
      var u=(e.clientX-r.left)/r.width, v=(e.clientY-r.top)/r.height;
      if(u<0||u>1||v<0||v>1){ pointerIn=false; return; }
      tx=u-0.5; ty=v-0.5;
      ndc.set(u*2-1, -(v*2)+1);
      ray.setFromCamera(ndc,camera);
      if(ray.ray.intersectPlane(curPlane,target)) pointerIn=true;
    };
    addEventListener('pointermove',alPuntero,{passive:true});
    addEventListener('pointerover',alPuntero,{passive:true});
    addEventListener('wheel',alPuntero,{passive:true});
    addEventListener('pointerleave',function(){ pointerIn=false; },{passive:true});
  }

  function medir(){
    var w=canvas.clientWidth||1, h=canvas.clientHeight||1;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    medirCaja();
    medirMarca();
  }
  medir();
  addEventListener('resize', medir);

  aplicarEncendido();
  renderer.compile(scene, camera);   // ahora, y no al encenderse la nave

  if(supuesto){
    ndc.set(0.36, -0.30);
    ray.setFromCamera(ndc,camera);
    if(ray.ray.intersectPlane(curPlane,target)){ curPos.copy(target); pointerIn=true; }
  }

  var t0=performance.now(), last=t0, corriendo=false, rafId=0;

  function loop(now){
    if(!corriendo) return;
    rafId=requestAnimationFrame(loop);
    var t=(now-t0)/1000, dt=Math.min(0.05,(now-last)/1000); last=now;

    vuelo = leerVuelo();
    var e = suave(vuelo);

    /* El paralaje de cámara se apaga con el vuelo: si no, la marca
       ya aterrizada se bambolea con el ratón. */
    cx+=(tx-cx)*0.04; cy+=(ty-cy)*0.04;
    camera.position.x=cx*2.0*(1-e);
    camera.position.y=3.2-cy*0.8*(1-e);
    /* La Z se repone en cada fotograma porque el arco de la pantalla de
       carga la mueve: sin esto el arco se ACUMULA fotograma a fotograma
       en vez de partir de la pose base, y la cámara acaba dentro del logo. */
    camera.position.z=13;
    camera.lookAt(0,3.5,-4);

    /* El arco de cámara de la pantalla de carga: la cámara se desplaza
       alrededor del logo, girando sobre el eje vertical que pasa por él,
       y vuelve a 0 antes de los buckets. Con orbitaA a 0 no toca nada. */
    if(orbitaA){
      ejeOrbita.set(0, 0, LOGO_Z);
      camera.position.sub(ejeOrbita).applyAxisAngle(GIRO_EJE, orbitaA).add(ejeOrbita);
      miraOrbita.set(0, 3.5, -4).sub(ejeOrbita).applyAxisAngle(GIRO_EJE, orbitaA).add(ejeOrbita);
      camera.lookAt(miraOrbita);
    }

    var fy=Math.sin(t*0.55)*0.16+Math.sin(t*0.23)*0.07;
    reposo.set(0, LOGO_Y + (reduced?0:fy)*(1-e), LOGO_Z);

    if(e > 0){
      calcularDestino();
      var d0 = puntoDespegue();
      if(destinoOk && puntoEnPlano(d0.x, d0.y, origen)){
        origen.y += (reduced?0:fy)*(1-e);   // el vaivén se apaga al despegar
        logo.position.lerpVectors(origen, destino, e);
        logo.scale.setScalar(1 + (escalaMarca - 1) * e);
      }else{
        logo.position.copy(reposo);
      }
    }else{
      logo.position.copy(reposo);
      logo.scale.setScalar(1);
    }

    /* En el centro de la sala el logo flota y gira con el ratón.
       Al llegar a la esquina eso sobra, y además la perspectiva lo
       vería de canto: se gira hacia la cámara conforme viaja. */
    eFlote.set(
      cy*0.16 + Math.sin(t*0.22)*0.03,
      cx*0.42 + Math.sin(t*0.28)*0.07,
      Math.sin(t*0.19)*0.02
    );
    qFlote.setFromEuler(eFlote);
    if(e > 0){
      mirilla.position.copy(logo.position);
      mirilla.lookAt(camera.position);
      logo.quaternion.copy(qFlote).slerp(mirilla.quaternion, e);

      /* Una vuelta entera repartida por todo el vuelo. Termina en
         2π, que como rotación es la identidad: la pieza aterriza
         justo en la orientación que tendría sin girar, así que el
         relevo con el lienzo de la marca sigue cuadrando y no hay
         que tocar nada más.
         Va multiplicado DESPUÉS del slerp —rotación local— para que
         gire sobre su propio eje. Antes lo haría alrededor de la
         cámara, que es un barrido, no una vuelta.
         Se apoya en `e` y no en `vuelo`: la misma curva que lleva la
         posición, así que el giro frena a la vez que el viaje en vez
         de seguir rodando al llegar. */
      qGiro.setFromAxisAngle(GIRO_EJE, Math.PI * 2 * e);
      logo.quaternion.multiply(qGiro);
    }else{
      logo.quaternion.copy(qFlote);
      /* El turntable de la pantalla de carga: una vuelta sobre su eje,
         que acaba en 2π —la identidad—, así que el logo termina en la
         pose de la intro sin corregir nada. */
      if(vueltaA){
        qGiro.setFromAxisAngle(GIRO_EJE, vueltaA);
        logo.quaternion.multiply(qGiro);
      }
    }

    if(mirrorLogo){
      mirrorLogo.position.copy(logo.position);
      mirrorLogo.quaternion.copy(logo.quaternion);
      mirrorLogo.scale.copy(logo.scale);
    }

    if(!coarse && !reduced){
      curPos.lerp(target, 1-Math.pow(0.001, dt));

      var d = curPos.distanceTo(logo.position);
      var near = THREE.MathUtils.clamp(1 - (d-1.6)/5.5, 0, 1);
      var flick = 0.94 + Math.sin(t*7.3)*0.03 + Math.sin(t*3.1)*0.03;
      /* El cursor también es luz de la sala: a oscuras no alumbra. */
      curLight.intensity = (pointerIn?1:0) * (2.4 + near*5.0) * flick * encendido;
      curLight.position.copy(curPos);

      core.position.copy(curPos);
      /* El punto, solo cuando la luz ya ha llegado a tu cursor: mientras
         viaja desde el sitio supuesto no está debajo de nada tuyo. */
      if(!supuesto && !llegado && curPos.distanceTo(target) < 0.35) llegado = true;
      core.material.opacity = pointerIn && llegado ? (0.40+near*0.30) * encendido : 0;
      var cs = 0.30 + near*0.26;
      core.scale.set(cs,cs,1);

      coreRef.position.set(curPos.x, -curPos.y-0.04, curPos.z);
      coreRef.material.opacity = core.material.opacity*0.32;
      coreRef.scale.set(cs*0.9, cs*0.9, 1);
    }

    if(hangar.avanzar(dt)) aplicarEncendido();

    var a=dustGeo.attributes.position.array;
    for(var i=0;i<DN;i++){ a[i*3+1]+=0.0028; if(a[i*3+1]>9.2) a[i*3+1]=0; }
    dustGeo.attributes.position.needsUpdate=true;

    dibujar();
  }

  /* Con un pase puesto, el logo se dibuja con su material. Durante los
     buckets se dibuja dos veces: el pase de debajo entero, y encima, con
     tijera, el beauty en los cuadros ya terminados — igual que un render
     de Arnold va sustituyendo la imagen anterior cuadro a cuadro.
     La tijera de three va en px CSS y cuenta desde ABAJO. */
  /* EL BARRIDO entre pases: debajo el pase que se va, entero; encima,
     con tijera desde arriba hasta la línea, el que llega. La tijera
     ocupa todo el ancho: fuera del logo los dos pases son la misma sala
     a oscuras, así que no se nota. 'nada' es el logo todavía sin dibujar
     —se oculta con `visible`, que no recompila—. */
  function dibujar(){
    if(!paseActual || !pasesMat){
      renderer.render(scene, camera);
      return;
    }
    var h = canvas.clientHeight;
    if(barridoDesde){
      if(barridoDesde === 'nada') verLogo(false);
      else ponerMaterial(pasesMat[barridoDesde]);
      renderer.render(scene, camera);
      verLogo(true);
      ponerMaterial(pasesMat[paseActual]);
      var corte = Math.max(0, Math.min(h, barridoY));
      if(corte > 0){
        renderer.setScissorTest(true);
        renderer.setScissor(0, h - corte, canvas.clientWidth, corte);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      }
      ponerMaterial(metal);
      return;
    }
    ponerMaterial(pasesMat[paseActual]);
    renderer.render(scene, camera);
    if(cubosHechos && cubosHechos.length){
      ponerMaterial(metal);
      var h = canvas.clientHeight;
      renderer.setScissorTest(true);
      for(var i=0;i<cubosHechos.length;i++){
        var c = cubosHechos[i];
        renderer.setScissor(c.x, h - c.y - c.h, c.w, c.h);
        renderer.render(scene, camera);
      }
      renderer.setScissorTest(false);
    }
    ponerMaterial(metal);
  }

  function verLogo(v){
    for(var i=0;i<mallasLogo.length;i++) mallasLogo[i].visible = v;
  }

  /* ---- Lo que usa la pantalla de carga ---- */

  var orbitaA = 0, vueltaA = 0;
  var ejeOrbita = new THREE.Vector3(), miraOrbita = new THREE.Vector3();
  var barridoDesde = null, barridoY = 0;

  /* null vuelve al beauty y suelta los buckets y el barrido. */
  function pase(nombre){
    if(nombre && !mallasLogo.length) return;
    if(nombre) crearPases();
    paseActual = nombre && nombre !== 'beauty' ? nombre : null;
    if(!paseActual){ cubosHechos = null; barridoDesde = null; }
  }
  /* desde: el pase que se va ('nada' si el logo aún no se ha dibujado),
     o null para quitar el barrido. y: la línea, en px CSS del lienzo. */
  function barrido(desde, y){ barridoDesde = desde || null; barridoY = y || 0; }
  function orbita(a){ orbitaA = a || 0; }

  /* La onda del revelado, en px CSS del lienzo. Sin argumentos se quita
     y todo vuelve al número global. Se llama una vez por fotograma. */
  function onda(cx, cy, rx, ry){
    if(cx == null){
      ondaOn = false;
      ondaU.uOndaActiva.value = 0;
      aplicarEncendido();
      return;
    }
    ondaOn = true;
    hangar.arrancar();
    ondaC.x = cx; ondaC.y = cy; ondaC.rx = Math.max(1, rx); ondaC.ry = Math.max(1, ry);
    var d = renderer.getPixelRatio();
    ondaU.uOndaActiva.value = 1;
    ondaU.uOndaCentro.value.set(cx * d, (canvas.clientHeight - cy) * d);
    ondaU.uOndaRadio.value.set(ondaC.rx * d, ondaC.ry * d);
    aplicarEncendido();
  }
  function vuelta(a){ vueltaA = a || 0; }
  function cubos(lista){ cubosHechos = lista; }

  /* El destello del revelado: el metal sube de brillo con un blanco
     cálido y vuelve. Va en `emissive` porque lo comparte el reflejo, que
     destella a la vez; subir las luces del logo lo dejaría sin él. */
  var DESTELLO = new THREE.Color(0xFFE9D2);
  function destello(v){
    metal.emissive.copy(DESTELLO).multiplyScalar(0.55 * (v > 0 ? v : 0));
  }
  function encender(v){
    v = v < 0 ? 0 : (v > 1 ? 1 : v);
    if(v === encendido) return;
    encendido = v;
    aplicarEncendido();
  }

  function reanudar(){
    if(corriendo) return;
    corriendo=true; last=performance.now();
    rafId=requestAnimationFrame(loop);
  }
  function pausar(){
    corriendo=false;
    if(rafId) cancelAnimationFrame(rafId);
  }

  reanudar();
  return {
    pausar:pausar, reanudar:reanudar,
    marcaActiva:marcaActiva, medirCaja:medirCaja,
    pase:pase, cubos:cubos, encender:encender, cajaLogo:cajaLogo, destello:destello,
    barrido:barrido, orbita:orbita, vuelta:vuelta, camara:camera, onda:onda,
    webgl2:renderer.capabilities.isWebGL2,
    ok:true
  };
}

function noop(){}
