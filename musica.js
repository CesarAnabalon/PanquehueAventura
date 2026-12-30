// Música de fondo: parte solo cuando la persona la pide.
{
const VOLUMEN = .6;
const boton = document.querySelector('#musica'), inicio = document.querySelector('#con-musica');
const audio = new Audio('musica.mp3');
audio.preload = 'none'; audio.loop = true; audio.volume = 0;
let puesta = false, meta = 0, reloj = 0;

function pintar() {
  boton.setAttribute('aria-pressed', puesta);
  boton.setAttribute('aria-label', puesta ? 'Silenciar música' : 'Poner música');
  boton.title = puesta ? 'Silenciar música' : 'Poner música';
}
function volumen(v) { // sube o baja de a poco; en iPhone el volumen no se puede cambiar y solo parte o se detiene
  meta = v; clearInterval(reloj);
  reloj = setInterval(() => {
    const falta = meta - audio.volume;
    if (Math.abs(falta) < .03) { audio.volume = meta; clearInterval(reloj); if (!meta) audio.pause(); }
    else audio.volume += Math.sign(falta) * .03;
  }, 40);
}
function poner() {
  puesta = true; pintar(); volumen(VOLUMEN);
  audio.play().catch(() => { if (puesta && !document.hidden) { puesta = false; pintar(); } });
}
function silenciar() { puesta = false; pintar(); volumen(0); }

boton.addEventListener('click', () => puesta ? silenciar() : poner());
inicio.addEventListener('click', () => { if (!puesta) poner(); }); // además baja a la primera parada
document.addEventListener('visibilitychange', () => { // se calla si cambian de pestaña o bloquean el teléfono
  if (!puesta) return;
  if (document.hidden) audio.pause(); else poner();
});
}
