/* =========================================================
   EL HANGAR
   La nave de la intro: pórticos de acero, cubierta a dos aguas
   y dos filas de campanas industriales que se pierden en la
   niebla. Todo fuga hacia el logo, que está delante del punto
   de fuga: la nave es fondo y el logo es sujeto.

   LAS LÁMPARAS SE ENCIENDEN POR FILAS, una tras otra, desde el
   logo hacia el fondo. Llevan su propio reloj (`arrancar`) y no
   la onda del revelado: la onda va en pantalla, del centro hacia
   fuera, y en una nave que fuga el centro es el fondo — se
   encenderían al revés. El neón del suelo sí va con la onda.

   Aquí solo se construye. Quien gradúa la luz es `sala.js`: a
   cada cosa que alumbra se le apunta su fila, `{ fila:k }`, y él
   pregunta `factor(k)`.
   ========================================================= */

const VANO  = 7;                       // distancia entre pórticos
const Z0    = 2;                       // la fila de lámparas más cercana
const FILAS = 8;
const CON_LUZ = 5;                     // filas con luz de verdad; el resto, solo se ven
const ALERO = 9.4, CUMBRE = 12.6;      // alturas de la cubierta
const ALTO_LAMPARA = 7.7;

const ESPERA = 0.45;                   // s hasta que salta la primera
const PASO   = 0.22;                   // s entre filas
const TIRON  = 0.62;                   // lo que tarda una en quedarse fija

/* Una campana de descarga que arranca: chispazo, bajón y sube
   pasándose un poco. UN solo parpadeo: la cascada ya da el ritmo. */
function arranque(s){
  if(s <= 0) return 0;
  if(s < 0.06) return 0.9 * s / 0.06;
  if(s < 0.15) return 0.9 - 0.75 * (s - 0.06) / 0.09;
  if(s >= TIRON) return 1;
  const k = (s - 0.15) / (TIRON - 0.15);
  return 0.15 + 0.85 * (1 - Math.pow(1 - k, 3)) + 0.35 * Math.sin(Math.PI * k) * (1 - k);
}

/* `sala` trae: { aspecto, halo (textura), apuntarMat(m, prop, donde), marcarLuz(l) } */
export function montarHangar(world, sala){
  const T = THREE;
  /* En un móvil la ventana es una rendija: con el ancho del ordenador
     las lámparas y los pilares quedarían fuera hasta el fondo. */
  const W  = 11 * Math.max(0.5, Math.min(1, sala.aspecto / 1.4));
  const LX = W * 0.47;
  const FONDO = Z0 - VANO * FILAS - 2, CERCA = 16, LARGO = CERCA - FONDO, ZM = (CERCA + FONDO) / 2;

  /* ---- el acero: una sola malla instanciada ---- */
  const piezas = [];
  const m4 = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 0, 1);
  function caja(x, y, z, sx, sy, sz, giro){
    q.setFromAxisAngle(eje, giro || 0);
    piezas.push(m4.clone().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)));
  }
  function barra(x0, y0, x1, y1, z, g, f){       // de un punto a otro, en el plano del pórtico
    caja((x0 + x1) / 2, (y0 + y1) / 2, z, Math.hypot(x1 - x0, y1 - y0), g, f, Math.atan2(y1 - y0, x1 - x0));
  }
  function volcar(mat){
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, piezas.length);
    piezas.forEach((m, i) => im.setMatrixAt(i, m));
    im.frustumCulled = false;                    // la caja que mira three es la de UNA pieza
    piezas.length = 0; world.add(im);
    return im;
  }
  const cubierta = (x) => CUMBRE - (CUMBRE - ALERO) * Math.abs(x) / W;

  for(let i=-1;i<=FILAS;i++){
    const z = Z0 + VANO / 2 - i * VANO;
    for(const l of [-1, 1]){
      /* Pilar en H: dos alas y el alma. */
      caja(l * (W - 0.05), ALERO / 2, z, 0.09, ALERO, 0.62);
      caja(l * (W - 0.75), ALERO / 2, z, 0.09, ALERO, 0.62);
      caja(l * (W - 0.40), ALERO / 2, z, 0.62, ALERO, 0.09);
      caja(l * (W - 0.40), 0.05, z, 1.1, 0.1, 0.95);                 // placa de anclaje
      barra(l * (W - 0.75), 7.2, l * (W - 2.6), ALERO - 0.1, z, 0.16, 0.2);
      barra(l * W, ALERO, 0, CUMBRE, z, 0.26, 0.3);                   // cordón de arriba
      /* La celosía: montantes y diagonales. */
      const n = 4;
      for(let k=0;k<n;k++){
        const a = l * W * (1 - k / n), b = l * W * (1 - (k + 1) / n);
        barra(b, ALERO, b, cubierta(b), z, 0.1, 0.12);
        barra(a, k ? cubierta(a) : ALERO, b, ALERO, z, 0.1, 0.12);
      }
    }
    caja(0, ALERO, z, W * 2, 0.22, 0.3);                             // cordón de abajo
  }
  for(const l of [-1, 1]){
    /* Carril del puente grúa y correas de la cubierta, de punta a punta. */
    caja(l * (W - 1.05), 6.9, ZM, 0.42, 0.1, LARGO);
    caja(l * (W - 1.05), 6.62, ZM, 0.1, 0.5, LARGO);
    for(let k=1;k<4;k++){ const x = l * W * k / 4; caja(x, cubierta(x) + 0.2, ZM, 0.12, 0.16, LARGO); }
  }
  volcar(new T.MeshStandardMaterial({ color:0x343B47, roughness:0.58, metalness:0.35 }));

  /* ---- la chapa: paredes grecadas y cubierta ---- */
  for(const l of [-1, 1]){
    caja(l * (W + 0.35), ALERO / 2, ZM, 0.1, ALERO, LARGO);
    for(let z=CERCA;z>FONDO;z-=0.8) caja(l * (W + 0.24), 3.45, z, 0.16, 6.9, 0.34);
    barra(l * (W + 0.4), ALERO + 0.35, 0, CUMBRE + 0.45, ZM, 0.06, LARGO);
  }
  caja(0, CUMBRE / 2, FONDO, W * 2 + 1, CUMBRE + 1, 0.2);
  volcar(new T.MeshStandardMaterial({ color:0x1B2028, roughness:0.8, metalness:0.15 }));

  /* ---- la ventana corrida: noche fría, para que lo cálido se lea ---- */
  for(const l of [-1, 1]) for(let i=0;i<=FILAS;i++) for(let k=0;k<4;k++)
    caja(l * (W + 0.27), 8.2, Z0 + VANO / 2 - (i - 1) * VANO - 1.25 - k * 1.5, 0.05, 1.5, 1.32);
  const cristal = new T.MeshBasicMaterial({ color:0x1C2A3E });
  sala.apuntarMat(cristal, 'color');
  volcar(cristal);

  /* ---- la pintura del suelo: el pasillo ---- */
  /* Color fijo y no iluminado: con la luz del cursor encima, el rojo
     topaba antes que el verde y la línea se ponía verdosa. */
  const pintura = new T.MeshBasicMaterial({ color:0x6A3714, transparent:true, opacity:0.85, depthWrite:false });
  sala.apuntarMat(pintura, 'color');
  for(const l of [-1, 1]){
    const p = new T.Mesh(new T.PlaneGeometry(0.13, LARGO), pintura);
    p.rotation.x = -Math.PI / 2; p.position.set(l * W * 0.27, 0.012, ZM); p.renderOrder = 1;
    world.add(p);
  }

  /* ---- las campanas ---- */
  const gPantalla = new T.CylinderGeometry(0.17, 0.66, 0.5, 24, 1, true);
  const gCuerpo = new T.CylinderGeometry(0.17, 0.17, 0.42, 12);
  const gTubo = new T.CylinderGeometry(0.018, 0.018, 1, 6);
  const gDisco = new T.CircleGeometry(0.58, 24);
  const RADIO = 2.5, gHaz = new T.CylinderGeometry(0.6, RADIO, ALTO_LAMPARA - 0.25, 40, 1, true);
  const gCharco = new T.PlaneGeometry(RADIO * 3, RADIO * 3);
  const chapa = new T.MeshStandardMaterial({ color:0x20242C, roughness:0.5, metalness:0.5, side:T.DoubleSide });

  const texCharco = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,176,98,.9)'); r.addColorStop(0.42, 'rgba(255,146,62,.5)');
    r.addColorStop(0.66, 'rgba(255,122,38,.13)'); r.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    return new T.CanvasTexture(c);
  })();

  /* El haz: aire con polvo. Se deshace por los bordes —donde el cono se
     ve de canto— y hacia el suelo, así que no se le nota la forma. */
  function matHaz(){
    return new T.ShaderMaterial({
      uniforms:{ uK:{ value:1 } }, transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending,
      vertexShader:'varying vec3 vN; varying vec3 vP; varying float vA;\n' +
        'void main(){ vA = uv.y; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader:'uniform float uK; varying vec3 vN; varying vec3 vP; varying float vA;\n' +
        'void main(){ float d = length(vP); float f = abs(dot(normalize(vN), vP / d));\n' +
        '  float a = 0.24 * uK * pow(f, 2.2) * pow(vA, 1.7) * exp(-d * d * 0.0007);\n' +
        '  gl_FragColor = vec4(vec3(1.0, 0.70, 0.40) * a, 1.0); }'
    });
  }

  for(let k=0;k<FILAS;k++){
    const z = Z0 - k * VANO, donde = { fila:k };
    const mDisco = new T.MeshBasicMaterial({ color:0xFFF0D8, side:T.DoubleSide, fog:false });
    const mHalo = new T.SpriteMaterial({ map:sala.halo, color:0xFFA550, blending:T.AdditiveBlending, transparent:true, depthWrite:false, opacity:1 });
    const mCharco = new T.MeshBasicMaterial({ map:texCharco, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:0.6 });
    const mHaz = matHaz();
    sala.apuntarMat(mDisco, 'color', donde);
    sala.apuntarMat(mHalo, 'opacity', donde);
    sala.apuntarMat(mCharco, 'opacity', donde);
    sala.apuntarMat(mHaz.uniforms.uK, 'value', donde);

    for(const l of [-1, 1]){
      const poner = (g, m, y) => { const o = new T.Mesh(g, m); o.position.set(l * LX, y, z); world.add(o); return o; };
      poner(gPantalla, chapa, ALTO_LAMPARA);
      poner(gCuerpo, chapa, ALTO_LAMPARA + 0.42);
      const alto = cubierta(LX) - ALTO_LAMPARA - 0.6;
      poner(gTubo, chapa, ALTO_LAMPARA + 0.6 + alto / 2).scale.y = alto;
      const di = poner(gDisco, mDisco, ALTO_LAMPARA - 0.2); di.rotation.x = Math.PI / 2; di.userData.sinReflejo = true;
      const haz = poner(gHaz, mHaz, (ALTO_LAMPARA - 0.25) / 2); haz.renderOrder = 3;
      const ch = poner(gCharco, mCharco, 0.02); ch.rotation.x = -Math.PI / 2; ch.renderOrder = 2;
      const s = new T.Sprite(mHalo); s.position.set(l * LX, ALTO_LAMPARA - 0.25, z); s.scale.set(3.6, 3.6, 1); s.renderOrder = 4;
      world.add(s);
    }
    if(k < CON_LUZ){
      const L = new T.PointLight(0xFFAC62, 1.7 * Math.sqrt(W / 11), 18, 2)   /* más estrecha, paredes más cerca */;
      L.position.set(0, ALTO_LAMPARA - 0.9, z);
      L.userData.fila = k;
      sala.marcarLuz(L); world.add(L);
    }
  }

  /* El neón del suelo, que lo pinta `sala.js`: por dónde pasa. */
  const zocalos = [-1, 1].map(l => [CERCA, 4, -10, -26, FONDO + 1].map(z => new T.Vector3(l * (W - 1.05), 0, z)));

  /* Lo que hay bajo la segunda pareja, la de detrás del logo. En una
     ventana estrecha van más pequeñas y pegadas a la pared. */
  const e = Math.max(0.6, W / 11), zL = Z0 - VANO, estrecho = W < 8;
  const sitios = [
    { nombre:'coche', fila:1, x:-LX - (estrecho ? 0.35 : 0.5), z:zL + 0.6, giro:1.05, escala:1.32 * e, sombra:[3.4, 6], fuerza:estrecho ? 0.7 : 1.25, lampara:[-LX, ALTO_LAMPARA - 0.3, zL + 1.2] },
    { nombre:'t800', fila:1, x:LX - (estrecho ? 0.55 : 0), z:zL + 1, giro:-0.3, escala:1.6 * e, sombra:[1.9, 1.9], fuerza:estrecho ? 0.6 : 1.05, lampara:[LX, ALTO_LAMPARA - 0.3, zL + 1.8], ojos:[0.033, 1.85, 0.16], brillo:sala.halo }
  ];

  let reloj = -1;                       // -1: sin cascada; las filas siguen al número global
  const FIN = ESPERA + PASO * (FILAS - 1) + TIRON;
  return {
    zocalos, sitios,
    arrancar(){ if(reloj < 0) reloj = 0; },
    /* Devuelve si la cascada sigue viva, o sea si hay que repintar luces. */
    avanzar(dt){
      if(reloj < 0 || reloj > FIN) return false;
      reloj += dt; return true;
    },
    /* La primera y la segunda saltan juntas: una está delante del logo y
       la otra detrás. De ahí, al fondo. */
    factor(k, global){ return reloj < 0 ? global : arranque(reloj - ESPERA - PASO * Math.max(0, k - 1)); }
  };
}
