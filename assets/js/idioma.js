/* =========================================================
   EL IDIOMA *(5 dic 2026, Israel: bilingüe y el botón en la intro)*

   Revierte "la web está en inglés, un solo idioma y sin selector" de la
   sección 2 del brief, con el coste delante: cada texto, cada `alt` y
   cada ficha futura existen ahora dos veces.

   CÓMO, sin build y sin duplicar páginas. Un solo diccionario
   inglés → castellano (es.js) y tres capas que lo aplican:
     1. LAS FICHAS. Al importarse este módulo, recorre `datos.js` y
        cambia cada texto que esté en el diccionario. Los módulos pintan
        ya en castellano sin saber que existe el idioma.
     2. EL HTML ESTÁTICO: nodos de texto y los atributos `alt`,
        `aria-label` y `title`, antes de que ningún módulo pinte nada.
     3. LO QUE PINTA EL JS DESPUÉS: un MutationObserver traduce lo que
        se añade. Con eso no hay que envolver cada cadena del código.
   La clave es el texto inglés CON LOS ESPACIOS NORMALIZADOS. Lo que
   lleva números dentro va en `PATRONES`, con expresiones regulares.

   Lo que no está en el diccionario se queda en inglés: falla hacia lo
   que había, nunca hacia un hueco.

   Este módulo tiene que importarse EL PRIMERO en home.js y proyecto.js:
   la capa 1 tiene que pasar antes de que nadie lea una ficha.

   Lo que se queda en inglés A PROPÓSITO: la pantalla de carga. Es una
   ventana de render y su log, y el software de render habla inglés. */

import { ES, PATRONES } from './es.js';
import { PROYECTOS, CONTACTO, SOFTWARE } from './datos.js';

export const IDIOMA = document.documentElement.lang === 'es' ? 'es' : 'en';
const CLAVE = 'ib-idioma';

const norma = s => s.replace(/\s+/g, ' ').trim();

/* Traduce una cadena. Sin traducción, la devuelve igual. */
export function t(s){
  if(IDIOMA !== 'es' || typeof s !== 'string') return s;
  const k = norma(s);
  if(!k) return s;
  if(Object.prototype.hasOwnProperty.call(ES, k)) return ES[k];
  for(const [re, sust] of PATRONES){
    if(re.test(k)) return typeof sust === 'function'
      ? k.replace(re, (...a) => sust(t, ...a.slice(0, -2)))
      : k.replace(re, sust);
  }
  return s;
}

/* Cambia el idioma y recarga. En la home, la marca de vuelta hace que la
   recarga no repita la pantalla de carga y te deje en el capítulo que
   estabas mirando (el selector vive en la barra, que solo se ve fuera
   de la intro). En las páginas de proyecto el navegador ya restaura el
   scroll. */
export function cambiarIdioma(nuevo){
  try{
    if(nuevo === 'es') localStorage.setItem(CLAVE, 'es');
    else localStorage.removeItem(CLAVE);
    const caps = [...document.querySelectorAll('#intro, main > section[id]')];
    if(caps.length){
      const visto = caps.filter(c => c.getBoundingClientRect().top <= innerHeight / 2).pop() || caps[0];
      sessionStorage.setItem('ib-vuelta', '#' + visto.id);
    }
  }catch(e){}
  location.reload();
}

/* EL SELECTOR, en la barra, a la derecha del CV, en las cinco páginas
   *(5 dic 2026, Israel)*. Está escrito en el HTML de cada una. */
document.querySelectorAll('.idioma button').forEach(b => {
  b.setAttribute('aria-pressed', String(b.dataset.idioma === IDIOMA));
  b.addEventListener('click', () => { if(b.dataset.idioma !== IDIOMA) cambiarIdioma(b.dataset.idioma); });
});

/* ---- 1 · las fichas ---- */
function traducirDatos(o, vistos = new Set()){
  if(!o || typeof o !== 'object' || vistos.has(o)) return;
  vistos.add(o);
  for(const k of Object.keys(o)){
    const v = o[k];
    if(typeof v === 'string') o[k] = t(v);
    else if(v && typeof v === 'object') traducirDatos(v, vistos);
  }
}

/* ---- 2 y 3 · el DOM ---- */
const ATRIBUTOS = ['alt', 'aria-label', 'title'];
const traducirNodo = (n) => {
  if(n.nodeType === 3){
    const v = n.nodeValue, k = norma(v);
    if(!k) return;
    const tr = t(k);
    if(tr !== k){
      /* Conserva los espacios de los bordes: separan de los hermanos. */
      const ini = v.match(/^\s*/)[0], fin = v.match(/\s*$/)[0];
      n.nodeValue = ini + tr + fin;
    }
    return;
  }
  if(n.nodeType !== 1) return;
  if(n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
  for(const a of ATRIBUTOS){
    const v = n.getAttribute(a);
    if(v){ const tr = t(v); if(tr !== v) n.setAttribute(a, tr); }
  }
  for(const h of n.childNodes) traducirNodo(h);
};

if(IDIOMA === 'es'){
  traducirDatos(SOFTWARE);
  traducirDatos(PROYECTOS);
  /* El CV que se lleva la barra es el del idioma de la web: aquí el
     castellano. Y el que no lleva marca de idioma en el nombre del
     archivo también (sección 5 del brief). */
  CONTACTO.enlaces.forEach(e => {
    if(!e.descarga) return;
    const esp = /-es\.pdf$/.test(e.url);
    e.principal = esp;
    e.descarga = esp ? 'Israel Benito — CV.pdf' : 'Israel Benito — CV (English).pdf';
  });
  traducirDatos(CONTACTO);

  document.title = t(document.title);
  const desc = document.querySelector('meta[name="description"]');
  if(desc) desc.content = t(desc.content);
  traducirNodo(document.body);

  new MutationObserver(cambios => {
    for(const c of cambios){
      if(c.type === 'characterData') traducirNodo(c.target);
      else if(c.type === 'attributes'){
        /* Solo ese atributo: el elemento entero se recorrería cada vez
           que el carrusel reescribe un `aria-label`. */
        const v = c.target.getAttribute(c.attributeName);
        if(v){ const tr = t(v); if(tr !== v) c.target.setAttribute(c.attributeName, tr); }
      }
      else c.addedNodes.forEach(traducirNodo);
    }
  }).observe(document.body, { childList:true, subtree:true, characterData:true,
                              attributes:true, attributeFilter:ATRIBUTOS });

  document.documentElement.classList.remove('traduciendo');
}
