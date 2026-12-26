/* =========================================================
   LOS BICHOS
   Los programas que uso, hechos muñecos de bloques, andando:
   Maya, Clawd (la mascota de Claude Code), SpeedTree, Substance
   Painter y ZBrush. Viven al pie del About; los monta y los
   ata a la lista de programas `pandilla.js`. (Nacieron en la
   intro y de ahí salieron: chocaban de tono con la nave.)

   Duermen hasta que se les ve. Entonces dan un bote del susto
   y echan a andar, del centro hacia fuera. Con el cursor cerca,
   se paran, lo miran y saludan. Si se cruzan dos, se saludan
   entre ellos.

   CADA UNO ES UNA FICHA de `ESPECIES`, dibujada en píxeles: cada
   letra de `dibujo` es un color de `capas`. Añadir otro programa
   es escribir otra ficha y ponerla en `PANDILLA`.

   LOS PIES NO PATINAN. La fase del paso avanza con la DISTANCIA
   recorrida y no con el tiempo, y el pie apoyado retrocede
   exactamente lo que avanza el cuerpo: queda clavado en el suelo.

   NO LLEVAN LUCES PROPIAS. La luz que los modela va dentro de su
   material, y la gradúa quien los monta.
   ========================================================= */

const U = 0.060;              // un píxel del dibujo, en unidades de la nave: EL TAMAÑO

/* Medidas en píxeles del dibujo, con el 0,0 en el centro del cuerpo.
   u: tamaño relativo · capas: color y grosor · ojos: x, y, ancho, alto
   brazos: hombros · patas: x de cada una · paso: lo que avanza por ciclo
   vel: unidades por segundo · bote: cuánto sube al andar · yaw: cuánto
   se gira hacia donde va (0 = siempre de frente). */
const ESPECIES = {
  /* La cinta de la M, con sus tres tonos. */
  maya: {
    u: 0.92,
    dibujo: ['aaaa.....bbbb',
             'aaaaa...bbbbb',
             'aaaaaa.bbbbbb',
             'daaaaaabbbbbd',
             'ddaaaaabbbbdd',
             'dddaaaabbbddd',
             'ddd.aaabb.ddd',
             'ddd..aab..ddd',
             'ddd.......ddd'],
    capas: { a:[0x7FC6CB, 5.4], b:[0x1DB0B0, 5], d:[0x0C858C, 4.6] },
    ojos: [[-3, 1, 1, 2], [3, 1, 1, 2]], ojoColor: 0x08080A, ojoZ: 2.75,
    brazos: { x:6.2, y:0, l:2.6, g:1.8, color:'d' },
    patas: [-5, 5], pata: { l:2.2, g:1.7, color:'d' },
    paso: 7, vel: 0.50, bote: 0.7, yaw: 0.42
  },
  /* Las proporciones son las de su dibujo en la terminal: cuerpo de
     12 × 8, ojos de 1 × 2, brazos de 2 × 2, cuatro patas de 1 × 2. Es un
     cangrejo: anda de lado y casi de frente. */
  claude: {
    u: 1,
    dibujo: Array(8).fill('cccccccccccc'),
    capas: { c:[0xD97757, 6.5] },
    ojos: [[-3.5, 1, 1, 2], [3.5, 1, 1, 2]], ojoColor: 0x08080A, ojoZ: 3.27,
    brazos: { x:5.7, y:-1, l:2.6, g:2, color:'c' },
    patas: [-4.5, -2.5, 2.5, 4.5], pata: { l:2, g:1.05, color:'c' },
    paso: 5.6, vel: 0.52, bote: 0.5, yaw: 0.3
  },
  /* FUERA DE LA PANDILLA desde el 26 dic 2026: lo cambió Israel por el
     árbol. Se queda la ficha; volver a meterlo es ponerlo en `PANDILLA`.
     Un cíclope: el logo ya es un ojo. El brazo de su derecha es la punta
     del medio; las otras dos van en el dibujo. */
  blender: {
    u: 0.92,
    dibujo: ['..oo.........',
             '...oooooooo..',
             '...ooooooooo.',
             '..ooowwwwwooo',
             '..oowwwwwwwoo',
             '..oowwwwwwwoo',
             '.ooowwwwwwwoo',
             'ooooowwwwwooo',
             'oo.ooooooooo.',
             '....ooooooo..'],
    capas: { o:[0xF47A22, 5], w:[0xD8D5CE, 4.2] },
    ojos: [[1, -0.5, 3, 3]], ojoColor: 0x1C5F9E, ojoBrilla: true, ojoZ: 2.15, mirada: 1.6,
    brazos: { x:5.2, y:2, l:3.4, g:1.5, color:'o', cx:0.6 },
    patas: [-1.6, 3.6], pata: { l:2.4, g:1.5, color:'o' },
    paso: 6.4, vel: 0.46, bote: 1.3, yaw: 0.4
  },
  /* Un árbol con patas: la vegetación de Spring Cottage. `copa` son las
     capas que se mecen aparte del tronco, y con ellas los ojos y los
     brazos; `cuello`, la altura por la que doblan. `hojas`: las que
     suelta con el susto, desde dónde (x, y) y de qué color. */
  speedtree: {
    u: 0.86,
    dibujo: ['....hhhh.....',
             '..hhhhhhggg..',
             '.hhhhhgggggg.',
             'hhhhgggggggg.',
             'hhggggggggggg',
             'ggggggggggggd',
             '.ggggggggggdd',
             '.dddggggdddd.',
             '...ddd.ddd...',
             '.....ttt.....',
             '.....ttt.....',
             '....ttttt....'],
    capas: { h:[0x6C8A4C, 5.6], g:[0x44693C, 6.2], d:[0x2D4F31, 5.2], t:[0x64452F, 3] },
    copa: 'hgd', cuello: -2.5,
    hojas: [[-4.5, 1, 'h'], [3.5, 2.5, 'g'], [5.5, -0.5, 'd'], [-1.5, 4, 'h']],
    ojos: [[-2.5, 0.5, 1, 2], [2.5, 0.5, 1, 2]], ojoColor: 0x08080A, ojoZ: 3.15,
    brazos: { x:6.1, y:-0.5, l:3, g:1.1, color:'t' },
    patas: [-1.6, 1.6], pata: { l:2.4, g:1.4, color:'t' },
    paso: 5.8, vel: 0.44, bote: 0.9, yaw: 0.4
  },
  /* El disco rojo con la S, y sus tres bolas donde las lleva el logo:
     distancia, tamaño y ángulo de cada una. */
  painter: {
    u: 0.84,
    dibujo: ['....rrrrr....',
             '..rrrrrrrrr..',
             '.rrrrrrrrrrr.',
             '.rrrrrrrrrrr.',
             'rrrrrrrrrrrrr',
             'rrrrsssssrrrr',
             'rrrrsrrrrrrrr',
             'rrrrsssssrrrr',
             'rrrrrrrrsrrrr',
             '.rrrsssssrrr.',
             '..rrrrrrrrr..',
             '....rrrrr....'],
    capas: { r:[0xE0262E, 5], s:[0xD8D5CE, 5.5] },
    ojos: [[-2.5, 3, 1, 2], [2.5, 3, 1, 2]], ojoColor: 0x08080A, ojoZ: 2.55,
    brazos: { x:6.1, y:0, l:2.4, g:1.6, color:'r' },
    patas: [-2.4, 2.4], pata: { l:2.4, g:1.5, color:'r' },
    bolas: [[8.6, 1.9, 1.571], [9.2, 1.4, 3.65], [9.4, 2.5, -0.55]], bolaColor: 'r',
    paso: 5.6, vel: 0.42, bote: 0.9, yaw: 0.4
  },
  /* El corredor: la Z y la cabeza suelta. El logo es negro y aquí no se
     vería, así que va en acero. Es el que más corre. */
  zbrush: {
    u: 0.80,
    dibujo: ['...zzzzz...',
             '...zzzzz...',
             '...zzzzz...',
             '...zzzzz...',
             '...........',
             '.zzzzzzzzz.',
             '.zzzzzzzzz.',
             '.....zzzz..',
             '...zzzz....',
             '..zzzz.....',
             '.zzzzzzzzz.',
             '.zzzzzzzzz.'],
    capas: { z:[0x7C8596, 3.6] }, brillo: true,
    ojos: [[-1.2, 4, 1, 1.8], [1.2, 4, 1, 1.8]], ojoColor: 0xF3F1EC, ojoBrilla: true, ojoZ: 1.85,
    brazos: { x:4.3, y:0, l:3.6, g:1.4, color:'z' },
    patas: [-3, 3], pata: { l:3.6, g:1.5, color:'z' },
    paso: 11, vel: 1.05, bote: 1.2, yaw: 0.6
  }
};

/* Por orden de entrada: en una ventana estrecha salen solo los primeros. */
const PANDILLA = ['maya', 'claude', 'speedtree', 'painter', 'zbrush'];
/* Dónde duerme cada uno, de -1 a 1 del ancho útil, y a qué profundidad. */
const CAMAS = { 5:[-0.38, -0.80, 0.40, 0.82, 0.02], 3:[-0.75, 0.05, 0.75], 2:[-0.75, 0.75] };
const HONDO = [0.1, 0.8, 0.8, 0, 1.1];

const APOYO = 0.56;           // parte del ciclo con el pie en el suelo
const CERCA = 120;            // px a los que hacen caso al cursor
const LUZ   = 1.35;           // lo que se iluminan solos

const mezcla = (a, b, k) => a + (b - a) * k;
const tope   = (x, a, b) => x < a ? a : (x > b ? b : x);
const suave  = (x) => { x = tope(x, 0, 1); return x * x * (3 - 2 * x); };
const hacia  = (dt, k) => 1 - Math.exp(-dt * k);

/* `sala` trae lo que hace falta de fuera: { camara, luzEn(pos), registrar(mat, pos),
   cursor() → {x,y} en px del lienzo o null, tamano() → {w,h}, quieto }. Y
   opcionales: cuantos, ancho (tope de paseo a cada lado), fondo (cuánto se
   mueven en profundidad, 1 = lo de la nave), tramo (lo más largo que andan
   de una vez), cerca (px), orilla (aire en los bordes) y espejo:false para no dibujar el reflejo. */
export function montarBichos(escena, sala){
  const T = THREE, Y = new T.Vector3(0, 1, 0), v = new T.Vector3();

  const real = new T.Group(), espejo = new T.Group();
  /* El mismo reflejo que la sala: todo repetido y volteado bajo el suelo. */
  espejo.scale.y = -1; espejo.position.y = -0.02;
  escena.add(real); if(sala.espejo !== false) escena.add(espejo);
  const ANCHO = sala.ancho || 8, FONDO = sala.fondo == null ? 1 : sala.fondo, TRAMO = sala.tramo || 99, CERCANO = sala.cerca || CERCA,
    ORILLA = sala.orilla || 0.9;

  /* Con el canto matado: sin bisel, la luz no dibuja la arista. */
  function extruir(formas, d, u){
    const b = 0.22 * u;
    const g = new T.ExtrudeGeometry(formas, { depth:d * u - 2 * b, bevelEnabled:true, bevelThickness:b, bevelSize:b, bevelOffset:-b, bevelSegments:2 });
    g.translate(0, 0, -d * u / 2 + b);
    return g;
  }
  function bloque(w, h, d, u){
    const x = w * u / 2, y = h * u / 2, s = new T.Shape();
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
    return extruir(s, d, u);
  }
  /* El contorno de los píxeles de una letra: se juntan los bordes sueltos
     de cada píxel y se encadenan. Los agujeros salen solos. */
  function silueta(dibujo, letra, d, u){
    const H = dibujo.length, W = dibujo[0].length, sig = new Map();
    const hay = (x, y) => !!dibujo[y] && dibujo[y][x] === letra;
    const lado = (a, b, c, e) => sig.set(a + ',' + b, [c, e]);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(hay(x, y)){
      if(!hay(x, y+1)) lado(x, y+1, x+1, y+1);
      if(!hay(x+1, y)) lado(x+1, y+1, x+1, y);
      if(!hay(x, y-1)) lado(x+1, y, x, y);
      if(!hay(x-1, y)) lado(x, y, x, y+1);
    }
    const llenas = [], huecos = [];
    while(sig.size){
      let k = sig.keys().next().value; const pts = [];
      while(sig.has(k)){ const p = sig.get(k); sig.delete(k); pts.push(p); k = p[0] + ',' + p[1]; }
      const n = pts.length;
      const lim = pts.filter((p, i) => { const a = pts[(i+n-1)%n], c = pts[(i+1)%n]; return (p[0]-a[0])*(c[1]-p[1]) !== (p[1]-a[1])*(c[0]-p[0]); })
        .map(p => new T.Vector2((p[0] - W/2) * u, (H/2 - p[1]) * u));
      (T.ShapeUtils.area(lim) > 0 ? llenas : huecos).push(lim);
    }
    const formas = llenas.map(l => new T.Shape(l));
    /* Cada hueco, a la forma que lo contiene. */
    for(const h of huecos){
      const f = formas.find((_, i) => { const l = llenas[i], p = h[0]; let d = false;
        for(let a=0,b=l.length-1;a<l.length;b=a++) if((l[a].y > p.y) !== (l[b].y > p.y) && p.x < (l[b].x-l[a].x)*(p.y-l[a].y)/(l[b].y-l[a].y) + l[a].x) d = !d;
        return d; }) || formas[0];
      f.holes.push(new T.Path(h));
    }
    return extruir(formas, d, u);
  }

  function materia(color, pos, brillo){
    const m = new T.MeshStandardMaterial({ color:new T.Color(color).multiplyScalar(0.8), roughness:brillo ? 0.32 : 0.7, metalness:brillo ? 0.35 : 0,
      emissive:color, emissiveIntensity:LUZ });
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader
        /* Su luz: un foco suave desde arriba a la izquierda de la cámara. */
        .replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n' +
          '  totalEmissiveRadiance *= 0.22 + 0.78 * max(dot(normal, normalize(vec3(-0.35, 0.55, 0.76))), 0.0);')
        /* Con la luz del cursor encima, el rojo se topaba antes que el verde
           y se ponían crema. Se comprime por el canal más alto, los tres a
           la vez: aclara sin cambiar de color. */
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          'float pico = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));\n' +
          '  outgoingLight *= 2.3 / (1.0 + 1.15 * pico);\n' +
          '  gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
    };
    sala.registrar(m, pos);
    return m;
  }

  /* Hasta dónde se puede andar a esa profundidad sin salirse de la ventana. */
  function lateral(z){
    const c = sala.camara, d = c.position.z - z;
    return Math.max(0.5, Math.min(ANCHO, Math.tan(c.fov * Math.PI / 360) * c.aspect * d - ORILLA));
  }

  function crear(nombre, x, z){
    const e = ESPECIES[nombre], u = U * e.u, H = e.dibujo.length;
    const medio = (e.pata.l + H / 2) * u;
    const pos = new T.Vector3(x, medio, z), mats = {};
    for(const k in e.capas) mats[k] = materia(e.capas[k][0], pos, e.brillo);
    const mOjo = e.ojoBrilla ? materia(e.ojoColor, pos) : new T.MeshStandardMaterial({ color:e.ojoColor, roughness:0.35 });

    const capas = Object.keys(e.capas).map(k => [silueta(e.dibujo, k, e.capas[k][1], u), mats[k], !!e.copa && e.copa.includes(k)]);
    const gBrazo = bloque(e.brazos.l, e.brazos.g, e.brazos.g, u);
    gBrazo.translate((e.brazos.l / 2 - 0.6) * u, 0, 0);          // gira por el hombro
    const gPata = new T.BoxGeometry(e.pata.g * u, 1, e.pata.g * u);
    const gOjos = e.ojos.map(o => new T.BoxGeometry(o[2] * u, o[3] * u, 0.3 * u));
    const gHoja = e.hojas && new T.BoxGeometry(1.7 * u, 1.2 * u, 0.4 * u);
    const gBolas = (e.bolas || []).map(o => bloque(o[1], o[1], o[1], u));

    /* Una copia dibujable: la de verdad y la del reflejo comparten geometría
       y material, y reciben la misma pose. */
    const figs = (sala.espejo === false ? [real] : [real, espejo]).map(padre => {
      const g = new T.Group(), cuerpo = new T.Group();
      g.add(cuerpo); padre.add(g);
      /* Sin `copa`, todo cuelga del cuerpo. */
      const copa = e.copa ? new T.Group() : cuerpo;
      if(e.copa) cuerpo.add(copa);
      capas.forEach(c => (c[2] ? copa : cuerpo).add(new T.Mesh(c[0], c[1])));
      const poner = (geo, mat, en) => { const m = new T.Mesh(geo, mat); en.add(m); return m; };
      return { g, cuerpo, copa,
        hojas: (e.hojas || []).map(o => { const m = poner(gHoja, mats[o[2]], g); m.visible = false; return m; }),
        ojos: gOjos.map(o => poner(o, mOjo, copa)),
        brazos: [-1, 1].map(l => {
          const h = new T.Group(), m = poner(gBrazo, mats[e.brazos.color], h);
          if(l < 0) m.rotation.y = Math.PI;
          copa.add(h); return h;
        }),
        patas: e.patas.map(() => poner(gPata, mats[e.pata.color], g)),
        bolas: gBolas.map(o => poner(o, mats[e.bolaColor], cuerpo)) };
    });

    return { nombre, llamado:false, e, u, H, medio, pos, figs, estado:'duerme', t:Math.random(), reloj:Math.random() * 9, x, z, rumbo:0, vel:0, fase:0, giro:0,
      meta:null, despierto:0, saludo:0, parpadeo:1 + Math.random() * 3, descanso:0, ojosX:0, pausa:1.5, con:null,
      caida:9, meneo:0, meneoV:0 };
  }

  const n = sala.cuantos ? sala.cuantos : sala.camara.aspect < 0.8 ? 2 : (sala.camara.aspect < 1.3 ? 3 : PANDILLA.length);
  const bichos = PANDILLA.slice(0, n).map((k, i) => {
    const z = (HONDO[i] - 0.5) * FONDO + 0.5 * (FONDO === 1);
    return crear(k, CAMAS[n][i] * Math.min(sala.ancho ? 99 : 6.2, lateral(z)), z);
  });

  /* Un sitio lejos de donde está y que no obligue a atravesar a nadie. */
  function nuevaMeta(b){
    for(let i=0;i<12;i++){
      const z = mezcla(-1.0, 1.1, Math.random()) * FONDO, l = lateral(z), x = mezcla(Math.max(-l, b.x - TRAMO), Math.min(l, b.x + TRAMO), Math.random());
      const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
      b.meta = { x, z };
      if(d < Math.min(1.6, l * 0.6)) continue;
      if(bichos.every(o => o === b || !estorba(b, o, dx / d, dz / d, 1.5))) return;
    }
  }
  function estorba(b, o, sx, sz, largo){
    const ox = o.x - b.x, oz = o.z - b.z, ade = ox * sx + oz * sz;
    return ade > 0 && ade < largo && Math.abs(ox * sz - oz * sx) < 0.75;
  }
  function pasar(b, e){ b.estado = e; b.t = 0; if(e === 'susto') b.caida = 0; }
  function saludar(b, con){ b.con = con || null; pasar(b, 'saluda'); }

  function enPantalla(b){
    const s = sala.tamano();
    v.set(b.x, b.medio, b.z).project(sala.camara);
    return { x:(v.x * 0.5 + 0.5) * s.w, y:(-v.y * 0.5 + 0.5) * s.h };
  }

  function pensar(b, dt){
    const vel = b.e.vel;
    b.t += dt; b.reloj += dt;
    let quiere = 0, rumbo = b.rumbo;
    const c = sala.cursor(), p = c && enPantalla(b);
    const cerca = !!c && Math.hypot(c.x - p.x, c.y - p.y) < CERCANO;
    b.descanso = Math.max(0, b.descanso - dt);

    if(b.estado === 'duerme'){
      if(sala.luzEn(b.pos) > 0.85) pasar(b, sala.quieto ? 'para' : 'susto');
    }else if(b.estado === 'susto'){
      if(b.llamado){ if(b.t > 0.75) saludar(b); }
      else if(b.t > 1.3 + b.pausa * 0.3){ nuevaMeta(b); pasar(b, 'anda'); }
    }else if(b.estado === 'anda'){
      const dx = b.meta.x - b.x, dz = b.meta.z - b.z, d = Math.hypot(dx, dz) || 1e-4;
      rumbo = Math.atan2(dx, dz);
      /* No arranca hasta haberse girado, y frena al llegar. */
      quiere = vel * tope(1.2 - Math.abs(rumbo - b.rumbo) * 1.1, 0, 1) * tope(d / 0.35, 0.25, 1);
      if(d < 0.07) pasar(b, 'para');
      else if(cerca && !b.descanso) saludar(b);
      else{
        const o = bichos.find(o => o !== b && estorba(b, o, dx / d, dz / d, 1.05));
        if(o){
          /* Se cruzan: si ninguno acaba de saludar, se saludan. */
          if(!b.descanso && !o.descanso && (o.estado === 'anda' || o.estado === 'para')){ saludar(b, o); saludar(o, b); }
          else nuevaMeta(b);
        }
      }
    }else if(b.estado === 'para'){
      rumbo *= 0.4;
      if(cerca && !b.descanso) saludar(b);
      else if(b.t > b.pausa && !sala.quieto){ nuevaMeta(b); b.pausa = 0.7 + Math.random() * 2.4; pasar(b, 'anda'); }
    }else if(b.estado === 'saluda'){
      rumbo = b.con ? tope(Math.atan2(b.con.x - b.x, 0.6), -1, 1) : 0;
      if(b.con ? b.t > 1.7 : (!b.llamado && (b.t > 3.2 || (!cerca && b.t > 1.4)))){ b.descanso = 6; b.con = null; pasar(b, 'para'); }
    }

    b.vel = mezcla(b.vel, quiere, hacia(dt, 8));
    const g = tope(rumbo - b.rumbo, -dt * 4.5, dt * 4.5);
    b.rumbo += g; b.giro = mezcla(b.giro, Math.abs(g) / dt, hacia(dt, 10));
    b.x += Math.sin(b.rumbo) * b.vel * dt;
    b.z += Math.cos(b.rumbo) * b.vel * dt;
    /* Girando en el sitio también levanta los pies, a pasitos. */
    b.fase += b.vel * dt / (b.e.paso * b.u) + (b.vel < 0.1 ? b.giro * dt * 0.3 : 0);
    b.pos.set(b.x, b.medio, b.z);

    /* La copa va detrás del cuerpo: un muelle blando que se queda atrás al
       arrancar, se pasa al frenar y se menea con cada paso. */
    b.caida += dt;
    if(b.e.copa){
      const k = tope(b.vel / vel, 0, 1), tira = Math.sin(b.rumbo) * k * 0.09 + Math.sin(b.fase * Math.PI * 2 - 1.1) * 0.07 * k
        + Math.sin(b.reloj * 1.3) * 0.018 + (b.estado === 'susto' ? Math.sin(b.t * 17) * 0.16 * Math.exp(-b.t * 2.2) : 0);
      b.meneoV += ((tira - b.meneo) * 90 - b.meneoV * 9) * dt;
      b.meneo += b.meneoV * dt;
    }

    b.despierto = mezcla(b.despierto, b.estado === 'duerme' ? 0 : 1, hacia(dt, 14));
    b.saludo = mezcla(b.saludo, b.estado === 'saluda' ? 1 : 0, hacia(dt, 10));
    b.parpadeo -= dt; if(b.parpadeo < -0.12) b.parpadeo = 1.6 + Math.random() * 3.2;
    const mira = b.con ? Math.sign(b.con.x - b.x) : (cerca ? tope((c.x - p.x) / 100, -1, 1) : tope(Math.sin(b.rumbo) * b.vel / vel, -1, 1));
    b.ojosX = mezcla(b.ojosX, mira, hacia(dt, 9));
  }

  const cad = new T.Vector3(), pie = new T.Vector3(), eje = new T.Vector3();
  function posar(b){
    const e = b.e, u = b.u, dor = 1 - b.despierto, and = tope(b.vel / e.vel, 0, 1);
    const pasitos = Math.max(and, tope(b.giro / 2.5, 0, 1)), f = b.fase * Math.PI * 2;

    /* El susto: salta estirándose y al caer se aplasta. */
    let salto = 0, est = 0, sus = 0;
    if(b.estado === 'susto'){
      const k = b.t / 0.5;
      if(k < 1){ salto = 4 * k * (1 - k) * 0.36; est = 0.16 * Math.sin(Math.PI * k); sus = 1; }
      else{ const r = b.t - 0.5; est = -0.3 * Math.exp(-r * 9) * Math.cos(r * 16); sus = Math.exp(-r * 4); }
    }
    est += Math.sin(b.reloj * (dor > 0.5 ? 1.7 : 2.8)) * 0.018 * (1 - and);   // respira
    const alto = mezcla(b.medio, (b.H / 2 + 0.2) * u, dor) + salto + b.H / 2 * u * est + Math.abs(Math.sin(f)) * e.bote * u * pasitos;
    const sr = Math.sin(b.rumbo), cr = Math.cos(b.rumbo);

    for(const F of b.figs){
      F.g.position.set(b.x, 0, b.z);
      F.cuerpo.position.set(0, alto, 0);
      F.cuerpo.scale.set(1 - est * 0.5, 1 + est, 1 - est * 0.5);
      F.cuerpo.rotation.set(0, b.rumbo * e.yaw, Math.sin(f) * 0.055 * pasitos - and * 0.05 * sr, 'YXZ');
      F.cuerpo.updateMatrix();
      if(e.copa){
        const c = e.cuello * u;
        F.copa.rotation.z = b.meneo;
        F.copa.position.set(Math.sin(b.meneo) * c, c - Math.cos(b.meneo) * c, 0);
      }
      /* Las hojas: salen de la copa, caen meciéndose y se encogen en el suelo. */
      F.hojas.forEach((m, i) => {
        const o = e.hojas[i], t = b.caida - 0.12 - i * 0.09;
        m.visible = t > 0 && t < 2;
        if(!m.visible) return;
        const y0 = b.medio + 0.2 + o[1] * u, y = Math.max(0.15 * u, y0 + 0.5 * t - 0.85 * t * t);
        const vuela = y > 0.16 * u ? 1 : 0;
        if(vuela) m.userData.t = t;
        const a = m.userData.t || t;
        m.position.set((o[0] * (1 + a * 0.5) + Math.sin(a * 6 + i * 2) * 1.6) * u, y, 4.2 * u);
        m.rotation.set(vuela * Math.sin(a * 7 + i) * 0.9, a * 3 + i, vuela * Math.sin(a * 5 + i) * 0.8);
        m.scale.setScalar(tope((2 - t) / 0.45, 0.01, 1));
      });

      const abre = Math.max(0.12, b.despierto * (b.parpadeo < 0 ? 0.12 : 1)) * (1 + sus * 0.3);
      F.ojos.forEach((o, i) => {
        o.position.set((e.ojos[i][0] + b.ojosX * (e.mirada || 0.7)) * u, e.ojos[i][1] * u, e.ojoZ * u);
        o.scale.set(1 + sus * 0.25, abre, 1);
      });

      /* Los brazos: se balancean al andar, arriba con el susto, y saluda
         el que queda a la derecha de quien mira. */
      F.brazos.forEach((h, i) => {
        const l = i ? 1 : -1, B = e.brazos;
        let a = Math.sin(f + i * Math.PI) * 0.3 * pasitos - 0.3 * dor;
        a = mezcla(a, 0.95, sus);
        if(i) a = mezcla(a, 0.75 + Math.sin(b.t * 12) * 0.5, b.saludo);
        h.rotation.z = l * a;
        /* Levantado sale del costado y se estira, o se pierde contra el cuerpo. */
        const arriba = Math.max(sus, i ? b.saludo : 0);
        h.position.set(((B.cx || 0) + l * (B.x + 0.6 * arriba)) * u, (B.y + 1.4 * arriba) * u, 0);
        h.scale.x = 1 + 0.6 * arriba;
      });

      F.patas.forEach((m, i) => {
        const cuatro = e.patas.length > 2;
        const x = e.patas[i] * u, z = cuatro ? (i === 0 || i === 3 ? 1.3 : -1.3) * u : 0;
        cad.set(x, (-b.H / 2 + 0.8) * u, z).applyMatrix4(F.cuerpo.matrix);
        /* EL PIE. En el apoyo va de +a a -a en línea recta, a la velocidad
           del cuerpo; en el aire vuelve por arriba. */
        const p = ((b.fase + (i % 2) * 0.5) % 1 + 1) % 1, a = APOYO * e.paso * u / 2 * and;
        let ade, sube;
        if(p < APOYO){ ade = a * (1 - 2 * p / APOYO); sube = 0; }
        else{ const k = (p - APOYO) / (1 - APOYO); ade = a * (2 * suave(k) - 1); sube = Math.sin(Math.PI * k) * 0.5 * e.pata.l * u * pasitos; }
        pie.set(x + ade * sr, sube + salto * 0.85, z + ade * cr);
        eje.subVectors(cad, pie);
        const l = Math.max(eje.length(), 0.01);
        m.position.addVectors(cad, pie).multiplyScalar(0.5);
        m.scale.y = l;
        m.quaternion.setFromUnitVectors(Y, eje.divideScalar(l));
      });

      /* Las bolas flotan alrededor, cada una a su aire, y se abren con el
         susto. Van en el plano del disco: girando por delante tapaban la S.
         Dormido, están en el suelo. */
      F.bolas.forEach((m, i) => {
        const o = e.bolas[i], a = o[2] + Math.sin(b.reloj * 0.9 + i * 2.1) * 0.22, d = o[0] + sus * 1.6 + Math.sin(b.reloj * 2.3 + i) * 0.35;
        m.position.set(Math.cos(a) * d * u, mezcla(Math.sin(a) * d, -b.H / 2 + o[1] / 2, dor) * u, (i ? 0 : dor * 4) * u);
        m.rotation.set(0, b.reloj * 0.8 + i, 0);
      });
    }
  }

  real.visible = espejo.visible = false;

  return {
    /* Una vez por fotograma. `ver`: la nave ya tiene (o está cogiendo) luz. */
    mover(dt, ver){
      real.visible = espejo.visible = ver;
      if(!ver) return;
      if(dt > 0) for(const b of bichos) pensar(b, dt);
      for(const b of bichos) posar(b);
    },
    nombres: bichos.map(b => b.nombre),
    bichos,
    /* Lo nombran desde la lista: da un bote y saluda hasta que lo sueltan. */
    llamar(nombre){
      const b = bichos.find(b => b.nombre === nombre);
      if(!b || b.estado === 'duerme' || b.llamado) return;
      b.llamado = true; b.con = null; pasar(b, 'susto');
    },
    soltar(nombre){ for(const b of bichos) if(b.nombre === nombre) b.llamado = false; },
    /* A quién se está señalando, o null. */
    senalado(){
      const c = sala.cursor(); if(!c) return null;
      const b = bichos.find(b => { const p = enPantalla(b); return Math.hypot(c.x - p.x, c.y - p.y) < 42; });
      return b ? b.nombre : null;
    }
  };
}
