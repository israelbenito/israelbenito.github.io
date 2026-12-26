/* =========================================================
   EL CV DENTRO DE LA WEB *(5 dic 2026, lo pidió Israel)*
   Al pulsar un CV —en la barra o en contacto— no se descarga: se abre
   una capa con el PDF dentro, en el visor del propio navegador, y arriba
   un botón para descargarlo y otro para cerrar. Se puede cambiar de
   idioma sin salir.

   EL VISOR ES EL DEL NAVEGADOR, y eso es la decisión (Israel eligió la 1
   de dos): el texto se selecciona, el email se pulsa y se lee nítido a
   cualquier zoom. Una imagen del CV se habría visto igual en todas
   partes, pero muda.

   LO QUE CUESTA: los móviles no pintan un PDF dentro de una página
   (Android lo descarga sin más; el iPhone enseña una imagen fija). Así
   que en táctil, o donde el navegador diga que no tiene visor de PDF, NO
   se monta nada y el enlace descarga como siempre — que es el estado
   de partida del HTML, así que sin JS también funciona.

   Un solo módulo para la home y las páginas de proyecto: los enlaces se
   marcan con `data-cv` y aquí se escuchan todos a la vez. */
import { CONTACTO } from './datos.js';
import { reducido } from './comun.js';

export function montarCv({ ruta = u => u, peso = null } = {}){
  const cvs = CONTACTO.enlaces
    .filter(e => e.descarga && e.disponible)
    .sort((a, b) => (b.principal ? 1 : 0) - (a.principal ? 1 : 0));
  if(!cvs.length) return;
  if(navigator.pdfViewerEnabled !== true) return;
  if(matchMedia('(pointer:coarse)').matches) return;

  /* El idioma sale de la etiqueta de la ficha: "CV (PDF) · Spanish". */
  const idioma = e => (e.etiqueta.split('·').pop() || e.etiqueta).trim();

  const capa = document.createElement('div');
  /* CERRADA NO ES `hidden` *(5 dic 2026)*: con `display:none` el visor de
     PDF se desmonta, y al abrir tardaba unos cientos de ms en volver a
     pintar — el despliegue destapaba la hoja a medias. Cerrada, la capa
     sigue montada, transparente, sin clics e `inert`. */
  capa.className = 'cv cv--cerrada';
  capa.inert = true;
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-labelledby', 'cv-titulo');
  capa.innerHTML = `
    <div class="cv__marco">
      <div class="cv__barra mono">
        <span class="cv__titulo" id="cv-titulo">Curriculum vitae</span>
        ${cvs.length > 1 ? `<span class="cv__idiomas" role="group" aria-label="Language">
          ${cvs.map((e, i) => `<button type="button" class="cv__idioma" data-i="${i}">${idioma(e)}</button>`).join('')}
        </span>` : ''}
        <span class="cv__acciones">
          <a class="cv__boton cv__descargar">Download PDF <span aria-hidden="true">↓</span></a>
          <button type="button" class="cv__boton cv__cerrar">Close <span aria-hidden="true">×</span></button>
        </span>
      </div>
      <div class="cv__hoja">
        <i class="cv__esq cv__esq--ni"></i><i class="cv__esq cv__esq--nd"></i>
        <i class="cv__esq cv__esq--si"></i><i class="cv__esq cv__esq--sd"></i>
        <i class="cv__borde cv__borde--i"></i><i class="cv__borde cv__borde--d"></i>
        <i class="cv__costura"></i>
        <i class="cv__persiana cv__persiana--i"></i><i class="cv__persiana cv__persiana--d"></i>
        <div class="cv__lamina">${cvs.map((e, i) =>
          `<iframe class="cv__pdf" data-i="${i}" title="Curriculum vitae of Israel Benito (${idioma(e)})"></iframe>`).join('')}</div>
      </div>
    </div>`;
  document.body.append(capa);

  const pdfs = [...capa.querySelectorAll('.cv__pdf')];
  const descargar = capa.querySelector('.cv__descargar');
  const cerrarBtn = capa.querySelector('.cv__cerrar');
  const botones = [...capa.querySelectorAll('.cv__idioma')];
  let actual = -1, abridor = null, turno = 0;
  const abierta = () => !capa.classList.contains('cv--cerrada');

  /* UN VISOR POR IDIOMA, y se carga ANTES del clic: al pasar el ratón por
     un enlace de CV (o enfocarlo). Lo que tarda es el visor del navegador
     en pintar, no la red; con la intención por delante, al pulsar ya está.
     Promesa por idioma: se resuelve con el `load` del iframe. */
  const cargas = [];
  const cargar = (i) => cargas[i] ??= new Promise(res => {
    const f = pdfs[i];
    f.addEventListener('load', () => res(), { once:true });
    /* Sin la barra del visor (`toolbar=0`): la descarga ya la da la capa,
       y así el PDF es la hoja y nada más. `FitH`: ancho de la hoja. */
    f.src = ruta(cvs[i].url) + '#toolbar=0&navpanes=0&view=FitH';
  });
  const cargado = [];
  cvs.forEach((_, i) => pdfs[i].addEventListener('load', () => { cargado[i] = performance.now(); }));

  const poner = (i) => {
    if(i === actual) return;
    actual = i;
    cargar(i);
    pdfs.forEach((f, j) => f.classList.toggle('cv__pdf--activo', j === i));
    descargar.href = ruta(cvs[i].url);
    descargar.setAttribute('download', cvs[i].descarga);
    botones.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  };

  const espera = ms => new Promise(r => setTimeout(r, ms));

  const abrir = async (i, desde) => {
    abridor = desde;
    const yo = ++turno;
    poner(i);
    capa.getAnimations({ subtree:true }).forEach(a => a.cancel());
    delete capa.dataset.cerrando;
    capa.classList.remove('cv--cerrada');
    capa.inert = false;
    /* El fondo no se mueve, por los dos sitios —Lenis y el navegador— y
       compensando la barra de scroll, como la lupa de la galería. */
    const barra = innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add('cv-abierto');
    if(barra > 0) document.documentElement.style.paddingRight = barra + 'px';
    peso?.stop();
    cerrarBtn.focus();
    if(reducido){ await cargar(i); return; }

    /* LA HOJA NO SE ABRE HASTA QUE EL PDF ESTÁ: mientras tanto la costura
       crece y late en el centro —el visor "se ve venir"—. Si el PDF acaba
       de llegar se le dan 150 ms más, que es lo que tarda el visor en
       pintar después del `load`. Con la carga hecha al pasar el ratón,
       casi siempre no hay espera. Tope de 2,5 s: con la red muy lenta se
       abre igual, y es mejor una hoja a medias que una capa colgada. */
    capa.classList.add('cv--preparando');
    capa.animate([{ opacity:0 }, { opacity:1 }], { duration:160, easing:'ease-out' });
    const costura = capa.querySelector('.cv__costura');
    costura.animate([{ transform:'scaleY(0)' }, { transform:'scaleY(1)' }],
                    { duration:120, easing:'ease-out' });
    /* Y SIEMPRE SE ESPERA A QUE PINTE, también con el PDF ya cargado:
       Chrome deja dormido un visor de PDF invisible (capa transparente,
       recorte a cero) y solo lo pinta al hacerse visible. Medido en
       ráfagas: sin esta espera, un fotograma con la hoja abriéndose en
       gris vacío, en frío Y en caliente. Así que la capa se muestra con
       el PDF entero detrás de las persianas —visible para Chrome, tapado
       para el ojo— y la hoja se abre 300 ms después de mostrarse y del
       `load`. */
    await Promise.all([espera(300), Promise.race([cargar(i), espera(2500)])]);
    if(cargado[i] && performance.now() - cargado[i] < 300) await espera(300 - (performance.now() - cargado[i]));
    if(yo !== turno || !abierta()) return;
    capa.classList.remove('cv--preparando');
    desplegar();
  };

  /* EL DESPLIEGUE *(5 dic 2026, lo pidió Israel)*: el de los visores del
     T-800, en corto. Allí dura un segundo y espera a que llegues bajando;
     aquí lo dispara un clic, y en una capa que pides tú todo lo que pase
     de medio segundo es esperar. Así que sin fase de espera:
       0–120 ms   la costura LED crece en el centro
       120–450    la hoja se abre POR LOS LADOS; cada mitad de la costura
                  viaja con su borde y las escuadras con sus esquinas —la
                  MISMA curva en las tres, o la luz se despega—
       450–750    las escuadras destellan al llegar
       250–550    la barra de botones entra detrás
     Cerrar no se anima al revés: un fundido de 0,2 s y fuera. */
  const CURVA = 'cubic-bezier(.2,.7,.2,1)';
  /* La costura ya ha crecido en `abrir` (y ha latido si hubo que esperar
     al PDF): aquí empieza la apertura, sin retardo. */
  const desplegar = () => {
    const hoja = capa.querySelector('.cv__hoja');
    const mitad = hoja.clientWidth / 2;
    const abrirse = { duration:330, easing:CURVA, fill:'backwards' };

    /* Persianas y no `clip-path` sobre el PDF: ver base.css. */
    capa.querySelectorAll('.cv__persiana').forEach(p =>
      p.animate([{ transform:'scaleX(1)' }, { transform:'scaleX(0)' }], abrirse));
    /* El viaje ocupa la animación ENTERA, como el recorte: si llega antes
       (se probó con el apagado dentro del mismo tramo), la luz va por
       delante de la hoja. El apagado es otra animación, después. */
    capa.querySelectorAll('.cv__borde').forEach(b => {
      const lado = b.classList.contains('cv__borde--i') ? 1 : -1;
      b.animate([{ transform:`translateX(${lado * mitad}px)`, opacity:1 },
                 { transform:'none', opacity:1 }], abrirse);
      b.animate([{ opacity:1 }, { opacity:0 }], { delay:330, duration:250, easing:'ease-out' });
    });
    capa.querySelectorAll('.cv__esq').forEach(e => {
      const izq = e.classList.contains('cv__esq--ni') || e.classList.contains('cv__esq--si');
      const lado = izq ? 1 : -1;
      e.animate([{ transform:`translateX(${lado * (mitad - 12)}px)`, opacity:1 },
                 { transform:'none', opacity:1 }], abrirse);
      e.animate([{ filter:'none' },
                 { filter:'brightness(2.2) drop-shadow(0 0 6px var(--signal))', offset:.25 },
                 { filter:'none' }],
                { delay:330, duration:300, easing:'ease-out' });
    });
    capa.querySelector('.cv__barra').animate(
      [{ opacity:0, transform:'translateY(-6px)' }, { opacity:1, transform:'none' }],
      { delay:130, duration:300, easing:CURVA, fill:'backwards' });
  };

  const cerrar = () => {
    if(!abierta() || capa.dataset.cerrando) return;
    turno++;
    if(!reducido){
      capa.dataset.cerrando = '1';
      capa.animate([{ opacity:1 }, { opacity:0 }], { duration:200, easing:'ease-in' })
          .onfinish = () => { if(capa.dataset.cerrando){ delete capa.dataset.cerrando; ocultar(); } };
      return;
    }
    ocultar();
  };

  const ocultar = () => {
    capa.classList.remove('cv--preparando');
    capa.classList.add('cv--cerrada');
    capa.inert = true;
    document.documentElement.classList.remove('cv-abierto');
    document.documentElement.style.paddingRight = '';
    peso?.start();
    abridor?.focus();
    abridor = null;
  };

  /* Todos los enlaces de CV, también los que se pinten después: se
     escucha en el documento. Con Ctrl/Cmd o botón central se respeta lo
     que pide el visitante —abrir o descargar a su manera—. */
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[data-cv]');
    if(!a || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if(a.getAttribute('aria-disabled') === 'true') return;
    const i = cvs.findIndex(e => ruta(e.url) === a.getAttribute('href') || e.url === a.getAttribute('href'));
    if(i < 0) return;
    ev.preventDefault();
    abrir(i, a);
  });

  /* La intención: ratón encima o foco con el tabulador. Carga ese idioma
     (1,3–2,4 MB, una vez por página) antes de que se pulse. */
  const indice = a => cvs.findIndex(e => ruta(e.url) === a.getAttribute('href') || e.url === a.getAttribute('href'));
  const intencion = ev => {
    const a = ev.target.closest?.('a[data-cv]');
    if(!a) return;
    const i = indice(a);
    if(i >= 0) cargar(i);
  };
  document.addEventListener('pointerover', intencion);
  document.addEventListener('focusin', intencion);

  /* Cambiar de idioma con la capa abierta: el otro visor, ya cargado o
     cargándose, sin repetir el despliegue. */
  botones.forEach(b => b.addEventListener('click', () => poner(+b.dataset.i)));
  cerrarBtn.addEventListener('click', cerrar);
  /* Fuera de la hoja y de la barra, cierra. */
  capa.addEventListener('click', ev => { if(ev.target === capa) cerrar(); });

  /* Escape cierra, y el foco no se escapa de la capa con el tabulador. */
  addEventListener('keydown', ev => {
    if(!abierta()) return;
    if(ev.key === 'Escape'){ ev.preventDefault(); cerrar(); return; }
    if(ev.key !== 'Tab') return;
    const f = [...capa.querySelectorAll('button, a[href], iframe')];
    const i = f.indexOf(document.activeElement);
    if(ev.shiftKey && i <= 0){ ev.preventDefault(); f[f.length - 1].focus(); }
    else if(!ev.shiftKey && i === f.length - 1){ ev.preventDefault(); f[0].focus(); }
  });
}
