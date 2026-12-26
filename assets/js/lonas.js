/* =========================================================
   LAS LONAS
   Lo que alumbra la segunda pareja de lámparas del hangar: el
   coche y el T-800, tapados. Se intuye qué son y no se ven; la
   respuesta está bajando, en sus páginas.

   LAS FORMAS SON LAS DE VERDAD. Cada lona es el resultado de
   dejar caer una tela, simulada, sobre el modelo —el Formentor
   de `Cupra.ma`, el robot de `T800.fbx`—. A la web solo viaja la
   tela: ni un polígono de los modelos.

   EL ARCHIVO es una rejilla y no una malla: `nu`, `nv`, las
   posiciones en milímetros (int16) y la sombra de los pliegues
   ya calculada (uint8). Lo generan los guiones de `maya/lonas/`. Los triángulos salen de la rejilla y las
   normales se calculan aquí, así que pesa la cuarta parte.
   ========================================================= */

function malla(buf){
  const T = THREE, dv = new DataView(buf), nu = dv.getUint16(0, true), nv = dv.getUint16(2, true), n = nu * nv;
  const xyz = new Int16Array(buf, 4, n * 3), luz = new Uint8Array(buf, 4 + n * 6, n);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
  for(let i=0;i<n*3;i++) pos[i] = xyz[i] === -32768 ? 0 : xyz[i] / 1000;
  /* La sombra, como color de vértice: donde un pliegue se cierra no
     llega luz, y sin sombras de verdad eso no lo sabe nadie más. */
  for(let i=0;i<n;i++) col[i*3] = col[i*3+1] = col[i*3+2] = Math.pow(luz[i] / 255, 1.5);
  const hay = (p) => xyz[p * 3] !== -32768;
  for(let j=0;j<nv-1;j++) for(let i=0;i<nu-1;i++){
    const p = j * nu + i;
    if(hay(p) && hay(p+1) && hay(p+nu) && hay(p+nu+1)) idx.push(p, p+nu, p+1, p+1, p+nu, p+nu+1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  /* La costura de la funda: el primer y el último punto de cada fila son
     el mismo, y con normales distintas se vería una raya. */
  const N = g.attributes.normal;
  for(let j=0;j<nv;j++){
    const a = j * nu, b = a + nu - 1;
    if(!hay(a) || !hay(b) || Math.abs(pos[a*3] - pos[b*3]) + Math.abs(pos[a*3+2] - pos[b*3+2]) > 0.002) continue;
    const v = new T.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/* `sala` trae: { sumar(objeto) —a la nave y a su reflejo—, luz(l), apuntarMat,
   halo, base (ruta de assets/) }. `sitios` viene de `hangar.js`. */
export function montarLonas(sala, sitios){
  const T = THREE;
  const tela = new T.MeshStandardMaterial({ color:0xA39C90, roughness:0.94, metalness:0, vertexColors:true, side:T.DoubleSide });

  /* Con la luz del cursor encima, el rojo se topaba antes que el resto y
     la tela se quemaba en amarillo. Se comprime por el canal más alto, los
     tres a la vez: aclara, conserva el color y no pierde los pliegues. */
  /* `uK` es el encendido de su lámpara. No basta con apagar su foco: las
     luces del LOGO siguen encendidas en la pantalla de carga —hacen falta
     para renderizarlo— y le daban de lleno a la tela, así que las lonas
     se veían antes de que se abriera la nave. Y a cero no se dibuja: en
     negro se recortaba su silueta contra el fondo, que es azul oscuro. Se
     descarta en el shader y no con `visible`, para que llegue compilado. */
  const uK = { value:1 };
  sala.apuntarMat(uK, 'value', { fila:sitios[0].fila });
  tela.onBeforeCompile = (sh) => {
    sh.uniforms.uK = uK;
    sh.fragmentShader = 'uniform float uK;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
      'if(uK < 0.004) discard;\n  float pico = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));\n' +
      '  outgoingLight *= uK * 1.25 / (1.0 + 0.85 * pico);\n' +
      '  gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
  };

  /* La sombra de debajo: sin ella parece que flotan. */
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g2 = c.getContext('2d'), r = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(0.62, 'rgba(0,0,0,.8)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = r; g2.fillRect(0, 0, 128, 128);
  const sombra = new T.MeshBasicMaterial({ map:new T.CanvasTexture(c), transparent:true, depthWrite:false });
  sala.apuntarMat(sombra, 'opacity', { fila:sitios[0].fila });

  for(const s of sitios){
    /* Su foco, desde la campana que tiene encima. Las luces se crean ya,
       aunque la tela no haya llegado: sumar una luz después recompila
       todos los shaders y daría un tirón. */
    const f = new T.SpotLight(0xFFBE82, s.fuerza, 15, 0.62, 0.9, 1);
    f.position.set(s.lampara[0], s.lampara[1], s.lampara[2]); f.target.position.set(s.x, 0.6, s.z);
    f.userData.fila = s.fila;
    sala.luz(f);

    fetch(sala.base + 'datos/lona-' + s.nombre + '.bin').then(q => { if(!q.ok) throw new Error(q.status); return q.arrayBuffer(); }).then(buf => {
      const g = new T.Group();
      g.position.set(s.x, 0.02, s.z); g.rotation.y = s.giro; g.scale.setScalar(s.escala);
      g.add(new T.Mesh(malla(buf), tela));
      const p = new T.Mesh(new T.PlaneGeometry(s.sombra[0], s.sombra[1]), sombra);
      p.rotation.x = -Math.PI / 2; p.position.y = 0.022; p.renderOrder = 3; g.add(p);
      /* Los ojos del T-800, a través de la tela. Tiñen y no suman: sumando
         rojo a una tela clara no se veía nada. */
      if(s.ojos){
        const m = new T.SpriteMaterial({ map:s.brillo, color:0xFF1408, transparent:true, depthWrite:false, fog:false, opacity:1 });
        sala.apuntarMat(m, 'opacity', { fila:s.fila + 2 });     // dos filas después que su lámpara
        for(const l of [-1, 1]){
          const o = new T.Sprite(m); o.position.set(l * s.ojos[0], s.ojos[1], s.ojos[2]); o.scale.set(0.1, 0.1, 1); o.renderOrder = 5; g.add(o);
        }
      }
      sala.sumar(g);
    }).catch(e => console.warn('lona ' + s.nombre + ' no cargó —', e.message));
  }
}
