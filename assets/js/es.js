/* =========================================================
   EL DICCIONARIO inglés → castellano de idioma.js *(5 dic 2026)*.

   La clave es el texto inglés TAL CUAL SE VE, con los espacios
   normalizados a uno. Un texto nuevo en la web, o una ficha nueva, hay
   que añadirlo aquí: lo que falta se queda en inglés sin avisar. Para
   encontrarlo, se recorre la web en castellano y se buscan los nodos de
   texto que siguen en inglés (así se hizo esta lista).

   El vocabulario del oficio se queda como lo dice la industria en
   España: props, assets, wireframe, checker, texture sets, high poly,
   rig, turntable. Las cifras, con la notación española.
   ========================================================= */
export const ES = {
  /* ---- Cabecera de las páginas ---- */
  'Israel Benito — 3D Generalist · Props & Environments': 'Israel Benito — Artista 3D generalista · Props y entornos',
  'Portfolio of Israel Benito, 3D generalist artist based in Logroño, Spain. Props, assets, vehicles and environments for games, film, animation and advertising.':
    'Portfolio de Israel Benito, artista 3D generalista en Logroño (España). Props, assets, vehículos y entornos para videojuegos, cine, animación y publicidad.',
  'Terminator · Future War — Israel Benito': 'Terminator · Future War — Israel Benito',
  'Rifle, skulls, debris, explosion and environment assets for Future War. A team project.':
    'Rifle, calaveras, chatarra, explosión y assets del entorno para Future War. Un proyecto en equipo.',
  'Ekko Props · Arcane — Israel Benito': 'Props de Ekko · Arcane — Israel Benito',
  'Stylised Arcane props: sword, chronometer and hoverboard. Modelling and texturing.':
    'Props estilizados de Arcane: espada, cronómetro y aerodeslizador. Modelado y texturizado.',
  'Stylized — Israel Benito': 'Estilizado — Israel Benito',
  "Stylized work. The Blacksmith's House: a hand-painted diorama with its props. Modelling, UVs and texturing.":
    'Trabajo estilizado. La casa del herrero: un diorama pintado a mano con sus props. Modelado, UVs y texturizado.',
  'Hard surface for visualisation: the Cupra Formentor, re-rendered in V-Ray.':
    'Hard surface para visualización: el Cupra Formentor, re-renderizado en V-Ray.',
  'An environment built around vegetation: stone house, garden and foliage. Maya, SpeedTree, Substance Painter and Arnold.':
    'Un entorno construido alrededor de la vegetación: casa de piedra, jardín y follaje. Maya, SpeedTree, Substance Painter y Arnold.',

  /* ---- La barra y la intro ---- */
  'Israel Benito — home': 'Israel Benito — inicio',
  'Work': 'Trabajos',
  'About': 'Sobre mí',
  'Contact': 'Contacto',
  /* En móvil solo se ve el primer nodo (home.css, .hud__extra): "Artista
     3D" cabe junto al nombre; "Artista 3D generalista" lo pisaba a 360. */
  '3D Generalist': 'Artista 3D',
  'Artist · Props & Environments': 'generalista · Props y entornos',
  'Logroño, Spain': 'Logroño, España',
  'Art direction & 3D by Israel Benito · Site built with Claude Code':
    'Dirección de arte y 3D: Israel Benito · Web programada con Claude Code',
  'Enter': 'Entrar',
  'Language': 'Idioma',
  'Not available yet': 'Aún no disponible',

  /* ---- 01 · Trabajos ---- */
  'Selected work': 'Obra seleccionada',
  'Filter by discipline': 'Filtrar por disciplina',
  'All': 'Todos',
  'Environments': 'Entornos',
  'Environment': 'Entorno',
  'Previous piece': 'Pieza anterior',
  'Next piece': 'Pieza siguiente',
  'View project': 'Ver proyecto',
  'Render pending': 'Render pendiente',
  'Team project': 'Proyecto en equipo',

  /* ---- 02 · Sobre mí ---- */
  'Portrait of Israel Benito': 'Retrato de Israel Benito',
  'Active since 2024': 'En activo desde 2024',
  "I'm a 3D generalist artist specialising in production-ready props, assets, vehicles and environments. I work on weapons, set dressing, vegetation and hard surface pieces, and also cover rigging and animation.":
    'Soy artista 3D generalista, especializado en la creación de props, assets, vehículos y entornos listos para producción. Trabajo con armas, set dressing, vegetación y piezas hard surface, abarcando también procesos de rigging y animación.',
  "I'm interested in building pieces that can drop straight into a production and work within it. That's why I pay particular attention to topology, UVs, materials and textures, always looking for a balance between visual quality, efficiency and technical soundness.":
    'Me interesa construir piezas que puedan integrarse directamente en una producción y funcionar dentro de ella. Para ello, cuido especialmente la topología, las UVs, los materiales y las texturas, buscando siempre un equilibrio entre calidad visual, eficiencia y solidez técnica.',
  "I've also built my own ecosystem of Claude Code skills to improve my modelling and rigging workflows in Maya. This website was coded with Claude Code too, under my own art direction.":
    'He creado mi propio ecosistema de skills para Claude Code con el que mejoro mis flujos de trabajo de modelado y rigging en Maya. Esta web también está programada con Claude Code, bajo mi dirección de arte.',
  'Based in Logroño, Spain, working on outsourced asset and environment projects for games, film, animation and advertising.':
    'Desde Logroño (España), trabajo en proyectos externalizados de assets y entornos para videojuegos, cine, animación y publicidad.',
  'Main software': 'Software principal',
  /* Los grupos del software son los del CV (18 dic 2026), con su
     rótulo en castellano tal como lo dice el CV en español. */
  'Modeling': 'Modelado',
  'Texturing & Imaging': 'Texturizado e imagen',
  'Engines, Rendering & VFX': 'Motores, render y VFX',
  'Production & Development': 'Producción y desarrollo',

  /* ---- 03 · Contacto y el CV ---- */
  'Pending': 'Pendiente',
  'CV (PDF) · Spanish': 'CV (PDF) · Español',
  'CV (PDF) · English': 'CV (PDF) · Inglés',
  'Spanish': 'Español',
  'English': 'Inglés',
  'Curriculum vitae': 'Currículum',
  'Download PDF': 'Descargar PDF',
  'Close': 'Cerrar',

  /* ---- 04 · Empezar un proyecto ---- */
  'Start a project': 'Empezar un proyecto',
  "Have something in mind? Answer what you can, most of it is one click, and I'll reply to your email.":
    '¿Tienes algo en mente? Responde lo que puedas, casi todo es un clic, y te contesto por correo.',
  'What do you need?': '¿Qué necesitas?', 'one or more': 'una o varias', 'Needs': 'Necesita',
  'Weapons': 'Armas', 'Vehicle': 'Vehículo', 'Rigging': 'Rigging', 'Something else': 'Otra cosa',
  'Pick at least one.': 'Elige al menos una.',
  'What is it for?': '¿Para qué es?', 'For': 'Para',
  'Video game': 'Videojuego', 'Film': 'Cine', 'Animation': 'Animación', 'Advertising': 'Publicidad',
  'Interior renders': 'Renders de interiores', 'Other': 'Otro',
  'When do you need it?': '¿Para cuándo?', 'When': 'Plazo',
  'As soon as possible': 'Cuanto antes', 'No rush': 'Sin prisa',
  'In': 'En', 'weeks': 'semanas', 'months': 'meses', 'week': 'semana', 'month': 'mes',
  'How many weeks or months': 'Cuántas semanas o meses', 'Weeks or months': 'Semanas o meses',
  'Do you have a budget?': '¿Tienes un presupuesto?', 'optional': 'opcional', 'Budget': 'Presupuesto',
  'Your budget': 'Tu presupuesto', 'e.g. €1,500': 'p. ej. 1.500 €', 'Not sure yet': 'Aún no lo sé',
  'Tell me about it': 'Cuéntamelo',
  'What it is, how many things you need, the style you have in mind, and a link to references if you have them.':
    'Qué es, cuántas cosas son, el estilo que tienes en mente y un enlace a referencias, si las tienes.',
  'Your name or studio': 'Tu nombre o estudio', 'Tell me who I am writing to.': 'Dime a quién le escribo.',
  'Your email': 'Tu correo', 'I need a valid email to reply to you.': 'Necesito un correo válido para contestarte.',
  'Your brief': 'Tu encargo', 'Details': 'Detalles', 'Name': 'Nombre', 'Email': 'Correo', 'New project': 'Proyecto nuevo',
  'Send project': 'Enviar proyecto', 'Write the email': 'Escribir el correo', 'Sending…': 'Enviando…',
  'Open my email app': 'Abrir mi correo', 'Copy the brief': 'Copiar el encargo',
  'Copied. Send it to': 'Copiado. Envíalo a', 'I could not copy it. Write to': 'No he podido copiarlo. Escribe a',
  'I only use your details to reply to you. The form is delivered by Formspree.':
    'Solo uso tus datos para contestarte. El formulario lo entrega Formspree.', 'Privacy': 'Privacidad',
  'This opens your email app with everything written. Nothing is sent until you press send there.':
    'Se abre tu programa de correo con todo escrito. No se envía nada hasta que le das a enviar ahí.',
  'If your email app has not opened, copy the brief and send it to me.':
    'Si no se ha abierto tu programa de correo, copia el encargo y mándamelo.',
  'It could not be sent. Your answers are still here: send them by email.':
    'No se ha podido enviar. Tus respuestas siguen aquí: mándalas por correo.',
  'Brief received.': 'Encargo recibido.',
  "Thank you. I'll read it and reply to your email.": 'Gracias. Lo leo y te contesto por correo.',

  /* ---- Página de proyecto: rótulos ---- */
  'Back to work': 'Volver a trabajos',
  'Scroll': 'Bajar',
  'Specs': 'Ficha técnica',
  'Gallery': 'Galería',
  'Render passes': 'Pases de render',
  'Pass breakdown': 'Desglose de pases',
  'More renders': 'Más renders',
  'Next project': 'Siguiente proyecto',
  'Role': 'Rol',
  'Materials': 'Materiales',
  'Textures': 'Texturas',
  'Texture maps': 'Mapas de textura',
  'Triangles': 'Triángulos',
  'Vertices': 'Vértices',
  'Parts': 'Piezas',
  'Controls': 'Controles',
  'Resolution': 'Resolución',
  'Height': 'Altura',
  'Measured in scene': 'Medido en la escena',
  'Base color': 'Color base',
  'Metallic': 'Metálico',
  'Roughness': 'Rugosidad',
  'Ambient occlusion': 'Oclusión ambiental',
  'Normals': 'Normales',
  'Presentation': 'Presentación',
  'Model inspection': 'Inspección del modelo',
  'Full body': 'Cuerpo entero',
  '← Full body': '← Cuerpo entero',
  'Orbit': 'Órbita',
  'Rotate Y': 'Rotación Y',
  'Frame': 'Fotograma',
  'Play': 'Reproducir',
  'Pause': 'Pausa',
  'Full screen': 'Pantalla completa',
  'Graph editor · normalized': 'Editor de curvas · normalizado',
  'Keyed': 'Animado',
  'Rig response': 'Respuesta del rig',
  'Normalize': 'Normalizar',
  'stereo': 'estéreo',

  /* ---- Las fichas (datos.js) ---- */
  'Solo project': 'Proyecto individual',
  'Ekko Props · Arcane': 'Props de Ekko · Arcane',
  'Stylized': 'Estilizado',
  "The Blacksmith's House": 'La casa del herrero',
  'Stylized · Work 01': 'Estilizado · Trabajo 01',
  'Diorama': 'Diorama',
  'Barrel': 'Barril',
  'Tankard': 'Jarra',
  'Smithy sign': 'Letrero de la herrería',
  'Diorama & props sign': 'Letrero del diorama',
  'Palette': 'Paleta',
  'Campfire': 'Hoguera',
  /* El herrero: dial, recorrido y diorama (18 dic 2026). */
  'Day and night': 'Día y noche',
  'Sun position': 'Posición del sol',
  'Night': 'Noche', 'Dawn': 'Amanecer', 'Dusk': 'Atardecer',
  'Morning': 'Mañana', 'Afternoon': 'Tarde', 'Midday': 'Mediodía',
  'Drag the sun': 'Arrastra el sol',
  "The Blacksmith's House, a stylized diorama, at night. Drag the sun around the ring to bring the day in.":
    'La casa del herrero, un diorama estilizado, de noche. Arrastra el sol por el aro para que llegue el día.',
  'Walkthrough': 'Recorrido',
  'Scroll': 'Baja',
  'Forge': 'Fragua', 'Sign': 'Letrero', 'Zones': 'Zonas',
  "Camera flight around The Blacksmith's House: from the whole diorama down to the forge, the campfire and the sign":
    'Vuelo de cámara por La casa del herrero: del diorama entero a la fragua, la hoguera y el letrero',
  'Diorama & props': 'Diorama y props',
  '← Diorama': '← Diorama',
  'Pick a prop on the diorama to open it.': 'Pulsa un prop en el diorama para abrirlo.',
  "The Blacksmith's House at night, the whole diorama": 'La casa del herrero de noche, el diorama entero',
  'Diorama & props barrel': 'Barril del diorama',
  'Diorama & props tankard': 'Jarra del diorama',
  'Diorama & props smithy sign': 'Letrero de la herrería del diorama',
  'Diorama & props campfire': 'Hoguera del diorama',
  'Final look, at night, rendered in Arnold.': 'Acabado final, de noche, renderizado en Arnold.',
  'The whole diorama in wireframe.': 'El diorama entero en wireframe.',
  'Checker on the UVs across the whole diorama.': 'Checker sobre las UVs en todo el diorama.',
  'Base color: the hand-painted texture, without light.': 'Color base: la textura pintada a mano, sin luz.',
  'Checker on the UVs: texel density.': 'Checker sobre las UVs: densidad de texel.',
  'T-800 modeling and rigging, rifle, skulls, debris, explosion and environment assets':
    'Modelado y rigging del T-800, rifle, calaveras, chatarra, explosión y assets del entorno',
  'Garden chairs': 'Sillas de jardín',
  'Chronometer': 'Cronómetro',
  'Hoverboard': 'Aerodeslizador',
  'Sword': 'Espada',
  'Skull': 'Calavera',
  'Bust': 'Busto',
  'Hand': 'Mano',
  'Legs': 'Piernas',
  'Feet': 'Pies',
  'Body control': 'Control del cuerpo',
  'Jaw': 'Mandíbula',
  'Rig · body': 'Rig · cuerpo',
  'Rig · face': 'Rig · cara',
  '484,816': '484.816',
  '250,597': '250.597',
  '1,106': '1.106',

  'Final look, rendered in Arnold.': 'Acabado final, renderizado en Arnold.',
  'Final look, one full orbit in 144 frames.': 'Acabado final, una vuelta completa en 144 fotogramas.',
  'Final look.': 'Acabado final.',
  'Hard-surface topology: 484,816 triangles over 1,106 parts.': 'Topología hard surface: 484.816 triángulos en 1.106 piezas.',
  'Normals pass: which way every surface faces.': 'Pase de normales: hacia dónde mira cada superficie.',
  'Checker on the UVs: texel density across 16 4K UDIMs.': 'Checker sobre las UVs: densidad de texel en 16 UDIMs de 4K.',
  '78 controls, coloured as in Maya: left blue, right red, centre yellow.': '78 controles, con los colores de Maya: izquierda azul, derecha rojo, centro amarillo.',
  'The topology, turning: 484,816 triangles.': 'La topología, girando: 484.816 triángulos.',
  'Texel density across the whole body, turning.': 'Densidad de texel en todo el cuerpo, girando.',
  'The topology: 250K triangles, high poly.': 'La topología: 250K triángulos, high poly.',
  'The topology: 38K triangles, high poly.': 'La topología: 38K triángulos, high poly.',
  'Checker on the UVs: texel density across 5 texture sets.': 'Checker sobre las UVs: densidad de texel en 5 texture sets.',

  'Spring Cottage: an ivy-covered stone house at the end of a flagstone path':
    'Spring Cottage: una casa de piedra cubierta de hiedra al final de un camino de losas',
  'Spring Cottage by day, the full render: the ivy-covered stone house at the end of the flagstone path, with the garden in the foreground':
    'Spring Cottage de día, el render completo: la casa de piedra cubierta de hiedra al final del camino de losas, con el jardín en primer plano',
  'Spring Cottage at night: the house lit from within, the garden in half-light':
    'Spring Cottage de noche: la casa iluminada desde dentro y el jardín en penumbra',
  'A second angle on the scene: the garden and the path seen from the other side':
    'Un segundo ángulo de la escena: el jardín y el camino vistos desde el otro lado',
  'Future War cover shot: the T-800 in the foreground with an explosion and the M-25 rifle to its left':
    'Portada de Future War: el T-800 en primer plano, con una explosión y el rifle M-25 a su izquierda',
  'Scrap metal assets on a grey floor: rusted and teal sheet panels, a bent rod, a pipe, a wheel and steel beams':
    'Assets de chatarra sobre suelo gris: chapas oxidadas y verde azulado, una varilla doblada, un tubo, una rueda y vigas de acero',
  'A battered swing set asset on a grey floor: bent metal frame, two hanging seats and a third one broken loose':
    'Un columpio maltrecho sobre suelo gris: estructura de metal doblada, dos asientos colgando y un tercero suelto',
  'The T-800 endoskeleton standing full length in a pool of light, chrome body and red eyes':
    'El endoesqueleto del T-800 de cuerpo entero en un charco de luz, con el cuerpo cromado y los ojos rojos',
  "Ekko's chronometer, a stylised prop inspired by Arcane": 'El cronómetro de Ekko, un prop estilizado inspirado en Arcane',
  "The Blacksmith's House at night: a stylized diorama with the forge, the campfire lit and warm light in the windows":
    'La casa del herrero de noche: un diorama estilizado con la fragua, la hoguera encendida y luz cálida en las ventanas',
  "The Blacksmith's House by day: the timber house, the forge, the sign and the campfire on a grassy base against a pale blue sky":
    'La casa del herrero de día: la casa de madera, la fragua, el letrero y la hoguera sobre una base de hierba, con cielo azul claro',
  "Ekko's chronometer hanging above its exploded-view sheet, the movement parts laid out around it":
    'El cronómetro de Ekko colgado sobre su lámina de despiece, con las piezas del mecanismo alrededor',
  "Ekko's hoverboard beside its dimensioned technical drawing, with the rotor and engraving details called out":
    'El aerodeslizador de Ekko junto a su plano técnico acotado, con los detalles del rotor y del grabado señalados',
  "Ekko's sword lying diagonally on crimson fabric, with its turquoise blade and ring pommel":
    'La espada de Ekko en diagonal sobre tela granate, con su hoja turquesa y el pomo de anilla',
  'Cupra Formentor, hard surface rendered in V-Ray': 'Cupra Formentor, hard surface renderizado en V-Ray',
  'The Cupra Formentor in grey, front three-quarter view, the whole car inside the frame':
    'El Cupra Formentor en gris, en vista frontal de tres cuartos, con el coche entero dentro del encuadre',
  'The Formentor in dark green on a reflective floor, lit at night: the V-Ray re-render':
    'El Formentor en verde oscuro sobre un suelo reflectante, iluminado de noche: el re-render en V-Ray',
};

const coma = n => n.replace('.', ',');
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);

/* Lo que lleva números o nombres dentro: [expresión, sustitución]. La
   sustitución es una cadena o una función (t, coincidencia, grupos…),
   que recibe `t` para traducir lo que va dentro. Las fichas ya están
   traducidas cuando el JS monta estas frases, así que los grupos (.+)
   suelen llegar ya en castellano. El orden importa: de lo concreto a
   lo general. */
export const PATRONES = [
  [/^(\d+) · (.+)$/, (t, m, n, x) => `${n} · ${t(x)}`],
  [/^(\d+) \/ (.+)$/, (t, m, n, x) => `${n} / ${t(x)}`],
  [/^Piece (\d+) of (\d+) · (.+)$/, 'Pieza $1 de $2 · $3'],
  [/^Go to (.+)$/, (t, m, x) => `Ir a ${t(x)}`],
  [/^View larger: (.+)$/, 'Ampliar: $1'],
  [/^View the (.+) in detail$/, (t, m, x) => `Ver en detalle: ${t(mayus(x)).toLowerCase()}`],
  [/^(.+) · detail$/, (t, m, x) => `${t(x)} · detalle`],
  [/^(.+) project video$/, 'Vídeo del proyecto $1'],
  [/^(.+) presentation passes$/, 'Pases de la presentación · $1'],
  [/^(.+) turntable passes$/, 'Pases del turntable · $1'],
  [/^(.+) passes$/, (t, m, x) => `Pases · ${t(x)}`],
  [/^(.+), (beauty|base color|wireframe|normals|checker|rig) pass$/,
    (t, m, x, p) => `${t(x).replace(/\bbust\b/, 'busto')}, pase ${p === 'normals' ? 'de normales' : p === 'base color' ? 'de color base' : p}`],
  [/^(\d+)\.(\d+)K tris$/, '$1,$2K tris'],
  [/^The topology: (\d+K) triangles\.$/, 'La topología: $1 triángulos.'],
  [/^The render mesh: (\d+K) triangles\.$/, 'La malla de render: $1 triángulos.'],
  [/^(\d\d:\d\d), (.+)$/, (t, m, h, x) => `${h}, ${t(x)}`],
  [/^(.+) · (\d+) fps$/, (t, m, x, n) => `${t(x)} · ${n} fps`],
  [/^(\d+)\.(\d+)( : 1 · .+)$/, (t, m, a, b, r) => `${a},${b}${r.replace(/stereo$/, 'estéreo')}`],
  [/^Height: ([\d.]+) m$/, (t, m, n) => `Altura: ${coma(n)} m`],
  [/^Curriculum vitae of Israel Benito \((.+)\)$/, 'Currículum de Israel Benito ($1)'],
  [/^(.+) · stereo$/, '$1 · estéreo'],
  /* La nota del rig: se compone de sus datos medidos (proyecto.js). */
  [/^(\d+) keyed channels? drives? (\d+) measured responses\. ?(.*)$/,
    (t, m, a, b, resto) => `${a} ${a === '1' ? 'canal animado mueve' : 'canales animados mueven'} ${b} respuestas medidas. ${t(resto)}`.trim()],
  [/^Feet pinned by the IK: max slip ([\d.]+) mm\.$/,
    (t, m, n) => `Pies fijados por el IK: deslizamiento máximo de ${coma(n)} mm.`],
  [/^Cheek pistons stretch ([\d.]+) cm, rigged, not keyed\.$/,
    (t, m, n) => `Los pistones de la mejilla se estiran ${coma(n)} cm: los mueve el rig, sin claves.`],
];
