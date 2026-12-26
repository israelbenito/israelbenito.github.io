import { $, $$, reducido } from './comun.js';
import { CONTACTO, ENCARGO } from './datos.js';
import { t } from './idioma.js';

/* =========================================================
   04 · START A PROJECT
   El cuestionario del que viene a encargar algo. Casi todo se
   contesta pulsando y al lado se va escribiendo el encargo.
   Las preguntas están en `ENCARGO` (datos.js), no aquí.

   CÓMO LLEGA AL CORREO. Esto es una web estática, sin servidor,
   así que lo reparte Formspree: se le manda la ficha y él escribe
   el correo. Basta con poner el código del formulario en
   `CONTACTO.formulario`. El correo de Israel NO viaja en el
   envío: lo sabe Formspree por el código.

   SIN CÓDIGO, O SI EL ENVÍO FALLA, no se pierde nada: el botón
   abre el programa de correo con todo escrito, y otro lo copia.
   ========================================================= */

const DESTINO = 'https://formspree.io/f/';
const BORRADOR = 'ib-encargo';

/* Una respuesta: un botón, o una casilla para escribir. La casilla no lleva
   `radio` propio: escribir en ella suelta los botones de su pregunta, y
   pulsar uno la vacía. Así nunca hay dos respuestas a la vez. */
function opcion(p, o, k){
  if(o.libre === 'plazo') return `
          <span class="encargo__libre">${t('In')}
            <input type="text" name="${p.id}_n" inputmode="numeric" maxlength="2" placeholder="3" autocomplete="off" aria-label="${t('How many weeks or months')}">
            <select name="${p.id}_u" aria-label="${t('Weeks or months')}"><option value="month">${t('months')}</option><option value="week">${t('weeks')}</option></select></span>`;
  if(o.libre) return `
          <span class="encargo__libre encargo__libre--texto"><input type="text" name="${p.id}_n" maxlength="40" placeholder="${t(o.pista)}" autocomplete="off" aria-label="${t(o.rotulo)}"></span>`;
  return `
          <label class="encargo__op"><input type="${p.varias ? 'checkbox' : 'radio'}" name="${p.id}" value="${k}"><span>${t(o)}</span></label>`;
}

export function montarEncargo(form){
  if(!form) return;
  const codigo = CONTACTO.formulario;

  form.innerHTML = `
    <div class="encargo__barra mono">
      <span class="encargo__archivo">new_project.ib</span>
      <span class="encargo__cuenta" id="enc-cuenta"></span>
    </div>
    <div class="encargo__preguntas">
      ${ENCARGO.map((p, i) => `
      <fieldset class="encargo__grupo" data-campo="${p.id}">
        <legend><span class="encargo__n mono">${i + 1}</span>${t(p.pregunta)}${
          p.nota ? ` <small>${t(p.nota)}</small>` : ''}</legend>
        <div class="encargo__opciones">${p.opciones.map((o, k) => opcion(p, o, k)).join('')}
        </div>
        ${p.falta ? `<p class="encargo__error" id="enc-e-${p.id}" hidden>${t(p.falta)}</p>` : ''}
      </fieldset>`).join('')}
      <div class="encargo__grupo" data-campo="mensaje">
        <label class="encargo__rotulo" for="enc-mensaje"><span class="encargo__n mono">${ENCARGO.length + 1}</span>${t('Tell me about it')} <small>${t('optional')}</small></label>
        <textarea id="enc-mensaje" name="mensaje" rows="4" maxlength="1500" aria-describedby="enc-pista"></textarea>
        <p class="encargo__pista" id="enc-pista">${t('What it is, how many things you need, the style you have in mind, and a link to references if you have them.')}</p>
      </div>
      <div class="encargo__grupo encargo__grupo--dos">
        <div data-campo="nombre">
          <label class="encargo__rotulo" for="enc-nombre"><span class="encargo__n mono">${ENCARGO.length + 2}</span>${t('Your name or studio')}</label>
          <input id="enc-nombre" name="nombre" type="text" maxlength="100" autocomplete="name" aria-describedby="enc-e-nombre">
          <p class="encargo__error" id="enc-e-nombre" hidden>${t('Tell me who I am writing to.')}</p>
        </div>
        <div data-campo="correo">
          <label class="encargo__rotulo" for="enc-correo">${t('Your email')}</label>
          <input id="enc-correo" name="correo" type="email" maxlength="160" autocomplete="email" inputmode="email" aria-describedby="enc-e-correo">
          <p class="encargo__error" id="enc-e-correo" hidden>${t('I need a valid email to reply to you.')}</p>
        </div>
      </div>
      <!-- La trampa para robots: una persona no la ve ni llega con el tabulador. -->
      <input class="encargo__trampa" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
    </div>

    <aside class="encargo__ficha">
      <p class="encargo__ficha-t mono">${t('Your brief')}</p>
      <dl class="encargo__lista mono" id="enc-lista"></dl>
      <div class="encargo__pie">
        <div class="encargo__pista-barra" aria-hidden="true"><i id="enc-barra"></i></div>
        <button class="encargo__enviar mono" type="submit"><span id="enc-boton"></span><span aria-hidden="true">→</span></button>
        <p class="encargo__aviso" id="enc-aviso" role="status"></p>
        <div class="encargo__plan mono" id="enc-plan" hidden>
          <a id="enc-mailto" href="#">${t('Open my email app')}</a>
          <button type="button" id="enc-copiar">${t('Copy the brief')}</button>
        </div>
        <p class="encargo__privado">${codigo
          ? `${t('I only use your details to reply to you. The form is delivered by Formspree.')} <a href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener">${t('Privacy')} ↗</a>`
          : t('This opens your email app with everything written. Nothing is sent until you press send there.')}</p>
      </div>
    </aside>`;

  const boton = $('#enc-boton'), aviso = $('#enc-aviso'), plan = $('#enc-plan');
  const reposo = codigo ? t('Send project') : t('Write the email');
  boton.textContent = reposo;

  /* ---- lo contestado ---- */
  function elegidas(p){
    const n = form.elements[p.id + '_n'], u = form.elements[p.id + '_u'], v = n ? n.value.trim() : '';
    if(v && !u) return [v];
    if(+v) return [`${t('In')} ${+v} ${t(+v === 1 ? u.value : u.value + 's')}`];
    return $$(`input[name="${p.id}"]:checked`, form).map(i => t(p.opciones[+i.value]));
  }
  const valor = (n) => form.elements[n].value.trim();
  const correoVale = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor('correo'));

  function respuestas(){
    return [...ENCARGO.map(p => [t(p.corto), elegidas(p).join(', ')]),
      [t('Details'), valor('mensaje')], [t('Name'), valor('nombre')], [t('Email'), valor('correo')]];
  }
  const texto = () => respuestas().filter(r => r[1]).map(([k, v]) => `${k}: ${v}`).join('\n');
  const asunto = () => `${t('New project')} · ${elegidas(ENCARGO[0]).join(', ')} · ${valor('nombre')}`;

  /* La ficha de la derecha: una línea por pregunta, y las filas NO se
     recrean, solo cambia su valor. */
  const lista = $('#enc-lista');
  lista.innerHTML = respuestas().map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join('');
  const celdas = $$('dd', lista);
  function pintar(){
    const r = respuestas();
    r.forEach(([, v], i) => {
      const corto = v.length > 90 ? v.slice(0, 88).trimEnd() + '…' : v;
      if(celdas[i].textContent !== (corto || '—')) celdas[i].textContent = corto || '—';
      celdas[i].classList.toggle('puesto', !!v);
    });
    const n = r.filter(x => x[1]).length;
    $$('.encargo__libre', form).forEach(s => s.classList.toggle('puesto', !!$('input', s).value.trim()));
    $('#enc-cuenta').textContent = `${n} / ${r.length}`;
    $('#enc-barra').style.transform = `scaleX(${n / r.length})`;
  }

  /* ---- lo que falta ---- */
  function fallo(campo, mal){
    const caja = $(`[data-campo="${campo}"]`, form), e = $(`#enc-e-${campo}`);
    e.hidden = !mal;
    caja.classList.toggle('encargo--mal', mal);
    const i = form.elements[campo];
    if(i && i.setAttribute) i.setAttribute('aria-invalid', String(mal));
    return mal;
  }
  const PRUEBAS = {
    ...Object.fromEntries(ENCARGO.filter(p => p.falta).map(p => [p.id, () => !elegidas(p).length])),
    nombre: () => !valor('nombre'),
    correo: () => !correoVale()
  };
  function repasar(){
    const mal = Object.keys(PRUEBAS).filter(c => fallo(c, PRUEBAS[c]()));
    if(!mal.length) return true;
    const caja = $(`[data-campo="${mal[0]}"]`, form);
    $('input, textarea', caja).focus({ preventScroll:true });
    caja.scrollIntoView({ block:'center', behavior:reducido ? 'auto' : 'smooth' });
    return false;
  }

  /* ---- el borrador: cambiar de idioma recarga la página ---- */
  function guardar(){
    try{ sessionStorage.setItem(BORRADOR, JSON.stringify({
      op:$$('input:checked', form).map(i => [i.name, i.value]),
      tx:$$('input[type="text"], input[type="email"], select, textarea', form).map(i => i.name).filter(n => n !== '_gotcha').map(n => [n, form.elements[n].value]) })); }catch(e){}
  }
  function olvidar(){ try{ sessionStorage.removeItem(BORRADOR); }catch(e){} }
  try{
    const b = JSON.parse(sessionStorage.getItem(BORRADOR));
    if(b){
      b.op.forEach(([n, v]) => { const i = $(`input[name="${n}"][value="${v}"]`, form); if(i) i.checked = true; });
      b.tx.forEach(([n, v]) => { if(form.elements[n]) form.elements[n].value = v; });
    }
  }catch(e){}

  form.addEventListener('input', (e) => {
    const c = e.target.name, dueno = c.replace(/_[nu]$/, ''), casilla = form.elements[dueno + '_n'];
    if(casilla){
      if(form.elements[dueno + '_u']) casilla.value = casilla.value.replace(/\D/g, '').replace(/^0+/, '');
      if(c === dueno) casilla.value = '';
      else if(casilla.value.trim()) $$(`input[name="${dueno}"]:checked`, form).forEach(i => { i.checked = false; });
    }
    /* Un error se quita en cuanto se arregla; no aparece mientras se escribe. */
    if(PRUEBAS[c] && !$(`#enc-e-${c}`).hidden) fallo(c, PRUEBAS[c]());
    pintar(); guardar();
  });

  /* ---- mandarlo ---- */
  const carta = () => `mailto:${CONTACTO.email}?subject=${encodeURIComponent(asunto())}&body=${encodeURIComponent(texto())}`;
  function planB(){ $('#enc-mailto').href = carta(); plan.hidden = false; }
  function decir(s, mal){ aviso.textContent = s; aviso.classList.toggle('encargo__aviso--mal', !!mal); }

  $('#enc-copiar').addEventListener('click', async () => {
    try{ await navigator.clipboard.writeText(texto()); decir(`${t('Copied. Send it to')} ${CONTACTO.email}`); }
    catch(e){ decir(`${t('I could not copy it. Write to')} ${CONTACTO.email}`, true); }
  });

  let ocupado = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(ocupado || !repasar()) return;
    if(!codigo){
      planB();
      decir(t('If your email app has not opened, copy the brief and send it to me.'));
      location.href = carta();
      return;
    }
    ocupado = true; plan.hidden = true; decir('');
    form.classList.add('encargo--enviando');
    form.setAttribute('aria-busy', 'true');
    boton.textContent = t('Sending…');
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 20000);
    try{
      const r = await fetch(DESTINO + codigo, {
        method:'POST', signal:corte.signal,
        headers:{ 'Content-Type':'application/json', 'Accept':'application/json' },
        /* `email` es el nombre que Formspree usa para el "responder a". */
        body:JSON.stringify({ _subject:asunto(), _gotcha:form.elements._gotcha.value, email:valor('correo'),
          ...Object.fromEntries(respuestas().slice(0, -1).map(([k, v]) => [k, v || '—'])) })
      });
      if(!r.ok) throw new Error('Formspree ' + r.status);
      olvidar();
      terminado(form);
    }catch(err){
      console.warn('el encargo no ha salido —', err.message);
      planB();
      decir(t('It could not be sent. Your answers are still here: send them by email.'), true);
    }finally{
      clearTimeout(reloj);
      ocupado = false;
      form.classList.remove('encargo--enviando');
      form.removeAttribute('aria-busy');
      if(boton.isConnected) boton.textContent = reposo;
    }
  });

  pintar();
}

/* Enviado: la ventana se queda, con el alto que tenía, y dice que ha
   llegado. Encoger la página debajo del que acaba de pulsar lo movería. */
function terminado(form){
  form.style.minHeight = form.offsetHeight + 'px';
  form.classList.add('encargo--hecho');
  form.innerHTML = `
    <div class="encargo__barra mono"><span class="encargo__archivo">new_project.ib</span><span class="encargo__cuenta">100%</span></div>
    <div class="encargo__gracias" tabindex="-1">
      <p class="encargo__gracias-t">${t('Brief received.')}</p>
      <p class="prosa">${t("Thank you. I'll read it and reply to your email.")}</p>
    </div>`;
  const g = $('.encargo__gracias', form);
  g.focus({ preventScroll:true });
  g.scrollIntoView({ block:'center', behavior:reducido ? 'auto' : 'smooth' });
}
