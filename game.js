/* ===========================================================
   GOTA A GOTA · game.js
   Juego de ritmo sobre el cuidado del agua.

   Cómo está organizado (cada parte tiene funciones pequeñas):
     1. DATOS      → textos, colores y los niveles con sus canciones
     2. AUDIO      → funciones que fabrican sonidos y tocan la música
     3. NIVELES    → convierte la melodía en gotas que caen
     4. JUEGO      → iniciar, tocar una gota, fallar, terminar
     5. DIBUJO     → pinta el fondo, el agua, las gotas y el marcador
     6. MENÚ       → botones, teclado y toques en pantalla
   =========================================================== */


/* ===========================================================
   1. DATOS
   =========================================================== */

/* Medidas del lienzo (en píxeles) y altura de la línea donde se tocan las gotas */
const ANCHO = 480;
const ALTO = 720;
const LINEA = 600;

/* Una tecla, un color, una acción y un icono por cada columna (4 columnas) */
const TECLAS = ['d', 'f', 'j', 'k'];
const COLORES = ['#0a9fd6', '#12b8a0', '#5b8dff', '#6fd0ee'];
const ACCIONES = ['Cerraste la llave', 'Reparaste una fuga', 'Recogiste lluvia', 'Reusaste agua'];
const ICONOS = ['🚿', '🔧', '🌧️', '♻️'];

/* Contaminantes: NO hay que tocarlos. "aviso" aparece al tocarlos */
const CONTAMINANTES = [
  { emoji: '🛢️', nombre: '¡Aceite al desagüe!', aviso: 'El aceite que se va por el desagüe contamina el agua y tapa las tuberías. Guárdalo en un frasco y llévalo a un lugar de recolección.' },
  { emoji: '🧴', nombre: '¡Químicos al río!', aviso: 'Pinturas y limpiadores fuertes dañan ríos y a los seres que viven en ellos. Úsalos con medida y no los tires al drenaje.' },
  { emoji: '🗑️', nombre: '¡Basura al agua!', aviso: 'La basura que llega a arroyos y ríos bloquea su cauce y contamina el agua. Tírala siempre en su lugar.' },
  { emoji: '🧪', nombre: '¡Tóxicos al agua!', aviso: 'Pilas, medicinas y solventes necesitan manejo especial: nunca los tires al agua ni al drenaje.' }
];

/* Consejos que van cambiando debajo del juego */
const CONSEJOS = [
  'Cerrar la llave mientras te cepillas los dientes evita desperdiciar litros de agua.',
  'Una llave que gotea puede perder cientos de litros al mes. Repárala pronto.',
  'Riega las plantas temprano o al atardecer: se evapora menos agua.',
  'El agua con la que lavas verduras sirve para regar las plantas.',
  'Una ducha corta gasta mucha menos agua que llenar una tina.',
  'Lava ropa y trastes con la carga completa para usar menos agua por pieza.',
  'Un tambo para recoger lluvia te da agua para limpiar o regar.',
  'Barrer la banqueta en lugar de usar la manguera ahorra mucha agua.'
];

/* ---------- Canciones ----------
   Cada canción dura 8 compases (1-4 parte A, 5-8 parte B) y se repite varias veces.
   Un compás tiene 8 pasos (corcheas).

   ACORDES: lista de 3 notas, contadas en semitonos desde la nota "raiz".
   MELODÍA: un texto por compás con 8 pasos. "." = silencio.
            Los números son semitonos; 0 es la primera nota de la escala. */

/* Acordes de la canción en tono mayor (Do mayor) */
const MAYOR = {
  Do: [0, 4, 7], Lam: [9, 12, 16], Fa: [5, 9, 12],
  Sol: [7, 11, 14], Mim: [4, 7, 11], Rem: [2, 5, 9]
};
/* Acordes de las canciones en tono menor (grados i, VI, III, VII, iv, V) */
const MENOR = {
  i: [0, 3, 7], VI: [8, 12, 15], III: [3, 7, 10],
  VII: [10, 14, 17], iv: [5, 8, 12], V: [7, 11, 14]
};
/* Los dos tonos menores usan la misma progresión de acordes */
const PROGRESION_MENOR = [MENOR.i, MENOR.VI, MENOR.III, MENOR.VII, MENOR.iv, MENOR.i, MENOR.VI, MENOR.V];

/* Convierte "4 . 7 ." en [4, null, 7, null] */
function leerCompas(texto) {
  return texto.split(' ').map(function (p) { return p === '.' ? null : Number(p); });
}

/* ---------- Niveles ----------
   bpm: velocidad · caida: segundos que tarda una gota en caer
   raiz: nota más grave (Hz) · octava: semitonos que se suben a la melodía
   timbre: 0 caja de música, 1 pluck, 2 sintetizador, 3 guitarra eléctrica
   vueltas: cuántas veces suena la canción
   castigo: agua que se pierde al fallar
   contaminantes: probabilidad de contaminantes en los silencios
   acentos: probabilidad de gota extra de bajo en los tiempos fuertes */
const NIVELES = [
  {
    id: 0, nombre: 'Gota', cancion: 'Lluvia', subtitulo: 'Fácil · 80 BPM',
    historia: 'Nivel Gota: cuida el agua de tu casa',
    bpm: 80, caida: 2.0, raiz: 130.81, octava: 12, timbre: 0, vueltas: 2,
    castigo: 6, contaminantes: 0, acentos: 0,
    acordes: [MAYOR.Do, MAYOR.Lam, MAYOR.Fa, MAYOR.Sol, MAYOR.Fa, MAYOR.Mim, MAYOR.Rem, MAYOR.Sol],
    melodia: ['4 . 7 . 12 . 7 .', '9 . 12 . 9 . 4 .', '5 . 9 . 12 . 9 .', '7 . 11 . 14 . 11 7',
              '12 . 9 . 5 . 9 .', '7 . 11 . 16 . 11 .', '5 . 9 . 14 . 9 .', '11 . 7 . 11 . 14 .'].map(leerCompas),
    reto: 'Reto de hoy: cierra la llave mientras te cepillas los dientes.'
  },
  {
    id: 1, nombre: 'Arroyo', cancion: 'Corriente', subtitulo: 'Medio · 100 BPM',
    historia: 'Nivel Arroyo: cuida el agua de tu barrio',
    bpm: 100, caida: 1.6, raiz: 110, octava: 24, timbre: 1, vueltas: 3,
    castigo: 8, contaminantes: 0.25, acentos: 0.5,
    acordes: PROGRESION_MENOR,
    melodia: ['0 3 7 . 7 5 3 .', '8 . 8 7 3 . 0 3', '3 . 7 10 7 . 3 5', '10 . 10 7 5 . 2 5',
              '5 . 8 12 8 . 5 .', '12 . 7 3 0 . 3 7', '8 . 12 15 12 . 8 3', '7 . 11 . 14 . 11 7'].map(leerCompas),
    reto: 'Reto de esta semana: revisa llaves y baños en casa para encontrar fugas.'
  },
  {
    id: 2, nombre: 'Río', cancion: 'Cascada', subtitulo: 'Difícil · 124 BPM',
    historia: 'Nivel Río: protege el agua de todos',
    bpm: 124, caida: 1.25, raiz: 73.42, octava: 24, timbre: 2, vueltas: 4,
    castigo: 10, contaminantes: 0.35, acentos: 0.8,
    acordes: PROGRESION_MENOR,
    melodia: ['12 . 7 3 7 . 12 15', '15 . 12 8 12 . 15 20', '10 . 15 19 15 . 10 7', '10 . 14 17 14 . 10 14',
              '17 . 12 8 5 . 8 12', '7 . 12 15 12 . 7 3', '8 . 12 15 20 . 15 12', '7 . 11 14 19 . 14 11'].map(leerCompas),
    reto: 'Reto del mes: no tires aceite ni químicos al desagüe y cuéntale a tu familia lo que aprendiste.'
  },
  {
    /* Nivel secreto: se desbloquea con 3 estrellas en Río, o escribiendo "tormenta" en el menú.
       La melodía es original (no es de ninguna canción existente). */
    id: 3, secreto: true, nombre: 'Tormenta', cancion: 'Tormenta eléctrica', subtitulo: 'Secreto · 132 BPM',
    historia: 'Nivel secreto: la tormenta llega a la presa',
    bpm: 132, caida: 1.1, raiz: 82.41, octava: 24, timbre: 3, vueltas: 4,
    castigo: 12, contaminantes: 0.4, acentos: 1,
    acordes: PROGRESION_MENOR,
    melodia: ['0 0 . 3 0 . 5 3', '8 8 . 12 8 . 15 12', '3 3 . 7 3 . 10 7', '10 10 . 14 10 . 17 14',
              '5 5 . 8 5 . 12 8', '0 0 . 3 0 . 7 5', '8 8 . 12 15 . 12 8', '7 . 11 . 14 11 7 .'].map(leerCompas),
    reto: 'Reto final: cuando llueva fuerte, recoge agua limpia en un tambo y cuida que los desagües estén libres de basura.'
  }
];

/* Una compás tiene 8 pasos; antes de la melodía hay 1 compás de cuenta atrás */
const PASOS_POR_COMPAS = 8;
const PASOS_CUENTA_ATRAS = 8;

/* Elementos de la página (los de index.html) */
const lienzo = document.getElementById('lienzo');
const pincel = lienzo.getContext('2d');
/* Pantallas de móvil tienen muchos más píxeles: dibujamos al doble de resolución
   (máximo x2) para que todo se vea nítido, pero seguimos usando coordenadas de 480x720 */
const DPR = Math.min(window.devicePixelRatio || 1, 2);
lienzo.width = ANCHO * DPR;
lienzo.height = ALTO * DPR;
pincel.scale(DPR, DPR);

/* Variables que cambian mientras se juega */
let juego = null;               // todo lo de la partida actual (ver iniciarNivel)
let mejorEstrellas = {};        // mejores estrellas por nivel: {0: 3, 1: 2}
let secretoDesbloqueado = false;
let teclasEscritas = '';        // últimas letras escritas (para el código secreto)
let colores = {};               // colores leídos de styles.css
let indiceConsejo = 0;          // consejo que se muestra ahora
let segundosConsejo = 0;        // tiempo desde el último cambio de consejo
let ultimoCuadro = 0;           // para calcular el tiempo entre cuadros


/* ===========================================================
   2. AUDIO
   Todos los sonidos se fabrican con código (no hay archivos de audio).
   =========================================================== */

let audio = null;               // motor de audio del navegador
let salida = null;              // volumen general (para silenciar)
let silenciado = false;
let bufferRuido = null;         // ruido blanco para platillos y caja
let pasoMusica = 0;             // siguiente paso de la música por programar
let tiempoInicio = 0;           // momento (en audio) en que empezó la partida

/* Crea el motor de audio la primera vez (debe ser tras un clic del jugador) */
function prepararAudio() {
  if (audio) return;
  /* iPhone: que el sonido suene aunque el interruptor de silencio esté activado */
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  audio = new (window.AudioContext || window.webkitAudioContext)();
  salida = audio.createGain();
  salida.gain.value = silenciado ? 0 : 1;
  salida.connect(audio.destination);
}

/* Frecuencia (Hz) de una nota: "semitonos" por encima de la raíz del nivel */
function frecuencia(nivel, semitonos) {
  return nivel.raiz * Math.pow(2, semitonos / 12);
}

/* Nota simple que se apaga sola. tipo: 'sine' | 'triangle' | 'square' | 'sawtooth' */
function tono(hz, inicio, duracion, tipo, volumen) {
  const oscilador = audio.createOscillator();
  const vol = audio.createGain();
  oscilador.type = tipo;
  oscilador.frequency.value = hz;
  vol.gain.setValueAtTime(volumen, inicio);
  vol.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);
  oscilador.connect(vol);
  vol.connect(salida);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.02);
}

/* Nota larga y suave (colchón de fondo): sube despacio y baja despacio */
function colchon(hz, inicio, duracion, volumen) {
  const oscilador = audio.createOscillator();
  const vol = audio.createGain();
  oscilador.frequency.value = hz;
  vol.gain.setValueAtTime(0.001, inicio);
  vol.gain.linearRampToValueAtTime(volumen, inicio + duracion * 0.3);
  vol.gain.linearRampToValueAtTime(0.001, inicio + duracion);
  oscilador.connect(vol);
  vol.connect(salida);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.02);
}

/* Bombo de batería: un tono que baja rápido de agudo a grave */
function bombo(inicio, volumen) {
  const oscilador = audio.createOscillator();
  const vol = audio.createGain();
  oscilador.frequency.setValueAtTime(150, inicio);
  oscilador.frequency.exponentialRampToValueAtTime(40, inicio + 0.15);
  vol.gain.setValueAtTime(volumen, inicio);
  vol.gain.exponentialRampToValueAtTime(0.001, inicio + 0.22);
  oscilador.connect(vol);
  vol.connect(salida);
  oscilador.start(inicio);
  oscilador.stop(inicio + 0.24);
}

/* Ruido corto: sirve para la caja, los platillos y el redoble.
   "agudoDesde" = solo deja pasar sonidos más agudos que esa frecuencia */
function ruido(inicio, duracion, volumen, agudoDesde) {
  if (!bufferRuido) {
    bufferRuido = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
    const datos = bufferRuido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  }
  const fuente = audio.createBufferSource();
  const filtro = audio.createBiquadFilter();
  const vol = audio.createGain();
  fuente.buffer = bufferRuido;
  filtro.type = 'highpass';
  filtro.frequency.value = agudoDesde;
  vol.gain.setValueAtTime(volumen, inicio);
  vol.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);
  fuente.connect(filtro);
  filtro.connect(vol);
  vol.connect(salida);
  fuente.start(inicio);
  fuente.stop(inicio + duracion + 0.02);
}

/* --- Los 4 timbres de la melodía (uno por nivel) --- */

function cajaDeMusica(hz, inicio, d) {
  tono(hz, inicio, d * 1.8, 'sine', 0.2);
  tono(hz * 2, inicio, d * 0.6, 'sine', 0.06);
  tono(hz * 3, inicio, d * 0.3, 'sine', 0.025);
}

function pluck(hz, inicio, d) {
  tono(hz, inicio, d * 1.3, 'triangle', 0.18);
  tono(hz * 2, inicio, d * 0.5, 'square', 0.025);
}

function sintetizador(hz, inicio, d) {
  const filtro = audio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(3200, inicio);
  filtro.frequency.exponentialRampToValueAtTime(700, inicio + d);
  filtro.connect(salida);
  [-7, 7].forEach(function (desafine) {           // dos ondas ligeramente desafinadas
    const oscilador = audio.createOscillator();
    const vol = audio.createGain();
    oscilador.type = 'sawtooth';
    oscilador.frequency.value = hz;
    oscilador.detune.value = desafine;
    vol.gain.setValueAtTime(0.05, inicio);
    vol.gain.exponentialRampToValueAtTime(0.001, inicio + d);
    oscilador.connect(vol);
    vol.connect(filtro);
    oscilador.start(inicio);
    oscilador.stop(inicio + d + 0.02);
  });
}

function guitarraElectrica(hz, inicio, d) {
  const distorsion = audio.createWaveShaper();    // "aplasta" la onda para sonar distorsionada
  const curva = new Float32Array(256);
  for (let i = 0; i < 256; i++) curva[i] = Math.tanh((i / 128 - 1) * 6);
  distorsion.curve = curva;
  const vol = audio.createGain();
  vol.gain.setValueAtTime(0.07, inicio);
  vol.gain.exponentialRampToValueAtTime(0.001, inicio + d * 1.1);
  distorsion.connect(vol);
  vol.connect(salida);
  [0, 7].forEach(function (semitonos) {           // nota + quinta = acorde de potencia
    const oscilador = audio.createOscillator();
    oscilador.type = 'sawtooth';
    oscilador.frequency.value = hz * Math.pow(2, semitonos / 12);
    oscilador.connect(distorsion);
    oscilador.start(inicio);
    oscilador.stop(inicio + d * 1.1 + 0.02);
  });
}

/* Toca una nota de la melodía con el timbre del nivel */
function tocarMelodia(nivel, semitonos, inicio, d) {
  const hz = frecuencia(nivel, semitonos + nivel.octava);
  if (nivel.timbre === 0) cajaDeMusica(hz, inicio, d);
  else if (nivel.timbre === 1) pluck(hz, inicio, d);
  else if (nivel.timbre === 2) sintetizador(hz, inicio, d);
  else guitarraElectrica(hz, inicio, d);
}

/* --- Partes de la música: cuenta atrás, bajo+batería y final --- */

/* Compás de cuenta atrás: clics y bombo suave */
function tocarCuentaAtras(nivel, paso, inicio, corchea) {
  if (paso === 0) {
    nivel.acordes[0].forEach(function (n) { colchon(frecuencia(nivel, n + 12), inicio, corchea * 8, 0.05); });
  }
  if (paso % 2 === 0) {
    tono(1600, inicio, 0.04, 'square', 0.04);
    if (paso % 4 === 0) bombo(inicio, 0.3);
  }
}

/* Bajo, batería y acompañamiento de un paso. Cada nivel suena distinto */
function tocarBateriaYBajo(nivel, i, compas, inicio, corchea) {
  const acorde = nivel.acordes[compas];
  const hz = function (n) { return frecuencia(nivel, n); };

  if (nivel.id === 0) {                                   // suave: bombo y bajo en tiempos 1 y 3
    if (i % 4 === 0) { bombo(inicio, 0.28); tono(hz(acorde[0]), inicio, corchea * 3, 'triangle', 0.2); }
    if (i === 2 || i === 6) ruido(inicio, 0.04, 0.025, 5000);
  } else if (nivel.id === 1) {                            // ritmo sincopado con arpegio
    if (i === 0 || i === 3 || i === 4) bombo(inicio, 0.35);
    if (i === 0 || i === 4) tono(hz(acorde[0]), inicio, corchea * 2.5, 'triangle', 0.22);
    if (i === 3 || i === 6) tono(hz(acorde[0] + 7), inicio, corchea * 1.2, 'triangle', 0.12);
    if (i === 2 || i === 6) ruido(inicio, 0.12, 0.1, 1800);   // caja
    if (i % 2 === 1) ruido(inicio, 0.03, 0.04, 7000);         // platillo cerrado
    tono(hz(acorde[i % 3] + 24), inicio, corchea * 0.9, 'triangle', 0.04);
  } else {                                                // Río y Tormenta: rápido y marcado
    if (i % 2 === 0) bombo(inicio, 0.4);
    tono(hz(acorde[0] + (i % 2 ? 12 : 0)), inicio, corchea * 0.9, 'square', 0.05);
    if (i === 2 || i === 6) ruido(inicio, 0.14, 0.11, 1800);
    ruido(inicio, 0.03, i % 2 ? 0.06 : 0.035, 7000);
    tono(hz(acorde[i % 3] + 36), inicio, corchea * 0.7, 'triangle', 0.035);
    if (compas % 4 === 3 && i >= 4) ruido(inicio, 0.08, 0.06 + (i - 4) * 0.02, 1500); // redoble
  }
  if (nivel.id === 3) {                                   // Tormenta: doble bombo y platillo largo
    if (i % 2 === 1) bombo(inicio, 0.18);
    if (i % 4 === 0) ruido(inicio, 0.25, 0.07, 2500);
  }
}

/* Acorde final cuando termina la canción */
function tocarFinal(nivel, inicio, corchea) {
  nivel.acordes[0].forEach(function (n) {
    colchon(frecuencia(nivel, n + 12), inicio, corchea * 8, 0.07);
    tono(frecuencia(nivel, n + 24), inicio, corchea * 6, 'triangle', 0.05);
  });
  bombo(inicio, 0.3);
  tono(frecuencia(nivel, nivel.acordes[0][0]), inicio, corchea * 6, 'triangle', 0.25);
}

/* Programa la música un poquito antes de que suene (se llama en cada cuadro).
   Así el sonido queda exacto con las gotas, aunque la pantalla se trabe. */
function programarMusica() {
  const nivel = juego.nivel;
  const corchea = 60 / nivel.bpm / 2;                     // duración de un paso en segundos
  const totalPasos = PASOS_CUENTA_ATRAS + nivel.vueltas * 64;

  while (!juego.musicaTerminada && tiempoInicio + pasoMusica * corchea < audio.currentTime + 0.25) {
    const inicio = tiempoInicio + pasoMusica * corchea;

    if (pasoMusica >= totalPasos) {                       // se acabó la canción
      tocarFinal(nivel, inicio, corchea);
      juego.musicaTerminada = true;
    } else if (pasoMusica < PASOS_CUENTA_ATRAS) {         // cuenta atrás
      tocarCuentaAtras(nivel, pasoMusica, inicio, corchea);
      pasoMusica++;
    } else {                                              // canción normal
      const paso = pasoMusica - PASOS_CUENTA_ATRAS;
      const i = paso % PASOS_POR_COMPAS;                  // posición dentro del compás (0 a 7)
      const compas = Math.floor(paso / PASOS_POR_COMPAS) % 8;
      if (paso % 64 === 0) ruido(inicio, 0.9, 0.07, 3500);            // platillo al empezar cada vuelta
      if (i === 0) {                                                  // acorde de fondo
        nivel.acordes[compas].forEach(function (n) {
          colchon(frecuencia(nivel, n + 12), inicio, corchea * 8, compas > 3 ? 0.065 : 0.05);
        });
      }
      tocarBateriaYBajo(nivel, i, compas, inicio, corchea);
      const nota = nivel.melodia[compas][i];
      if (nota !== null) tocarMelodia(nivel, nota, inicio, corchea);
      pasoMusica++;
    }
  }
}


/* ===========================================================
   3. NIVELES
   Las gotas se crean a partir de la melodía: una nota = una gota.
   =========================================================== */

/* Generador de números al azar que siempre da la misma secuencia
   (así cada nivel es igual cada vez que lo juegas) */
function crearAzar(semilla) {
  return function () {
    semilla |= 0; semilla = semilla + 0x6D2B79F5 | 0;
    let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Elige la columna (0 a 3) según qué tan aguda es la nota:
   notas graves → izquierda, notas agudas → derecha */
function columnaDeNota(nota, grave, aguda) {
  const posicion = (nota - grave) / (aguda - grave + 1);
  return Math.min(3, Math.floor(posicion * 4));
}

/* Crea la lista de gotas y contaminantes de un nivel.
   Cada gota: { columna, tiempo (seg.), nota, contaminante, tipo, estado }
   estado: 0 = pendiente, 1 = tocada, 2 = perdida */
function crearGotas(nivel) {
  const azar = crearAzar(nivel.id * 77 + 5);
  const corchea = 60 / nivel.bpm / 2;
  const gotas = [];
  const todas = nivel.melodia.flat().filter(function (n) { return n !== null; });
  const grave = Math.min(...todas);
  const aguda = Math.max(...todas);

  for (let vuelta = 0; vuelta < nivel.vueltas; vuelta++) {
    for (let compas = 0; compas < 8; compas++) {
      for (let i = 0; i < PASOS_POR_COMPAS; i++) {
        const paso = PASOS_CUENTA_ATRAS + vuelta * 64 + compas * PASOS_POR_COMPAS + i;
        const tiempo = paso * corchea;
        const nota = nivel.melodia[compas][i];

        if (nota !== null) {
          // Una gota por cada nota de la melodía
          const columna = columnaDeNota(nota, grave, aguda);
          gotas.push({ columna: columna, tiempo: tiempo, nota: nota, contaminante: false, tipo: 0, estado: 0 });
          // A veces, una gota extra de bajo en la columna 1 en los tiempos fuertes
          if (i % 4 === 0 && columna !== 0 && azar() < nivel.acentos) {
            gotas.push({ columna: 0, tiempo: tiempo, nota: nivel.acordes[compas][0] - 12, contaminante: false, tipo: 0, estado: 0 });
          }
        } else if (azar() < nivel.contaminantes * 0.5) {
          // En los silencios, a veces cae un contaminante
          gotas.push({ columna: Math.floor(azar() * 4), tiempo: tiempo, nota: 0, contaminante: true, tipo: Math.floor(azar() * 4), estado: 0 });
        }
      }
    }
  }
  return gotas;
}


/* ===========================================================
   4. JUEGO
   =========================================================== */

/* Lee los colores definidos en styles.css para usarlos al dibujar */
function leerColores() {
  const estilo = getComputedStyle(document.documentElement);
  const leer = function (nombre) { return estilo.getPropertyValue(nombre).trim(); };
  colores = { cielo1: leer('--cielo-1'), cielo2: leer('--cielo-2'), carril: leer('--carril'), texto: leer('--texto'), acento: leer('--acento') };
}

/* Muestra un consejo en el texto de debajo del juego */
function mostrarConsejo(texto) {
  document.getElementById('consejo').textContent = texto;
}

/* Muestra un mensaje grande que se desvanece (Perfecto, Bien, Combo...) */
function mostrarMensaje(texto, color, subtexto) {
  juego.mensaje = { texto: texto, color: color, subtexto: subtexto, desde: audio.currentTime - tiempoInicio };
}

/* Empieza un nivel desde cero */
function iniciarNivel(id) {
  prepararAudio();
  leerColores();
  /* En el móvil el audio tarda un instante en despertar: esperamos a que esté listo
     para que el reloj de la música y las gotas empiecen sincronizados. */
  let listo = false;
  const empezar = function () { if (listo) return; listo = true; comenzarNivel(id); };
  try { audio.resume().then(empezar, empezar); } catch (e) { empezar(); }
  setTimeout(empezar, 400);                               // por si el navegador no responde
}

/* Prepara la partida y arranca el bucle */
function comenzarNivel(id) {
  const nivel = NIVELES[id];
  const gotas = crearGotas(nivel);
  const corchea = 60 / nivel.bpm / 2;
  pasoMusica = 0;
  tiempoInicio = audio.currentTime + 0.1;

  juego = {
    nivel: nivel, gotas: gotas,
    puntos: 0, racha: 0, mejorRacha: 0, multiplicador: 1,
    agua: 55,              // nivel real del reservorio (0 a 100)
    aguaVista: 55,         // nivel que se dibuja (se mueve suave hacia "agua")
    perfectos: 0, buenos: 0, perdidas: 0, evitados: 0,
    totalGotas: gotas.filter(function (g) { return !g.contaminante; }).length,
    activo: true, musicaTerminada: false,
    brillo: [0, 0, 0, 0],  // destello de cada columna al tocarla
    chispas: [], ondas: [], mensaje: null,
    duracion: (PASOS_CUENTA_ATRAS + nivel.vueltas * 64) * corchea + 2.2
  };
  document.getElementById('menu').hidden = true;
  document.getElementById('final').hidden = true;
  indiceConsejo = 0;
  segundosConsejo = 0;
  mostrarConsejo(CONSEJOS[0]);
  requestAnimationFrame(bucle);
}

/* Busca la gota más cercana a "ahora" en una columna (hasta 0.19 s de diferencia) */
function buscarGota(columna, ahora) {
  let mejor = null;
  let mejorDistancia = 0.19;
  juego.gotas.forEach(function (g) {
    const distancia = Math.abs(g.tiempo - ahora);
    if (g.columna === columna && g.estado === 0 && distancia < mejorDistancia) {
      mejorDistancia = distancia;
      mejor = g;
    }
  });
  return { gota: mejor, distancia: mejorDistancia };
}

/* El jugador falló una gota: pierde la racha y agua */
function perderGota() {
  juego.racha = 0;
  juego.multiplicador = 1;
  juego.perdidas++;
  juego.agua -= juego.nivel.castigo;
  mostrarMensaje('Se perdió una gota', '#e5533d', '');
  tono(110, audio.currentTime, 0.14, 'sawtooth', 0.1);
  revisarAgua();
}

/* Si el reservorio se vacía, se acaba la partida */
function revisarAgua() {
  if (juego.agua <= 0) {
    juego.agua = 0;
    terminarNivel(false);
  }
}

/* El jugador tocó un contaminante: pierde la racha y aprende por qué es malo */
function tocarContaminante(gota) {
  const info = CONTAMINANTES[gota.tipo];
  juego.racha = 0;
  juego.multiplicador = 1;
  juego.agua -= 12;
  mostrarMensaje(info.nombre, '#c9772a', 'Evita lo que contamina');
  mostrarConsejo(info.aviso);
  segundosConsejo = -7;                                   // deja leer el aviso unos segundos
  tono(90, audio.currentTime, 0.25, 'sawtooth', 0.16);
  revisarAgua();
}

/* El jugador acertó una gota: suma puntos, racha y agua, y salen efectos */
function acertarGota(gota, columna, distancia) {
  const perfecto = distancia < 0.07;
  if (perfecto) juego.perfectos++; else juego.buenos++;

  juego.racha++;
  juego.mejorRacha = Math.max(juego.mejorRacha, juego.racha);
  juego.multiplicador = 1 + Math.min(3, Math.floor(juego.racha / 10)); // x2 a 10, x3 a 20, x4 a 30
  juego.puntos += (perfecto ? 300 : 100) * juego.multiplicador;
  juego.agua = Math.min(100, juego.agua + (perfecto ? 3 : 1.5));

  const hito = juego.racha % 10 === 0;
  mostrarMensaje(hito ? '¡Combo ' + juego.racha + '!' : perfecto ? 'Perfecto' : 'Bien',
                 perfecto ? COLORES[1] : COLORES[0], ACCIONES[columna]);
  // Al acertar suena la nota de la melodía
  tono(frecuencia(juego.nivel, gota.nota + juego.nivel.octava + 12), audio.currentTime, 0.25, 'sine', 0.12);

  // Efectos: onda en el agua y gotitas que saltan
  const x = columna * ANCHO / 4 + ANCHO / 8;
  juego.ondas.push({ x: x, y: LINEA, radio: 20, vida: 1, color: COLORES[columna] });
  for (let i = 0; i < 8; i++) {
    juego.chispas.push({ x: x, y: LINEA, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 280 - 40, vida: 0.5 });
  }
}

/* El jugador pulsó una columna (con tecla o con el dedo) */
function presionar(columna) {
  if (!juego || !juego.activo) return;
  juego.brillo[columna] = 1;
  const ahora = audio.currentTime - tiempoInicio;
  const encontrada = buscarGota(columna, ahora);
  const gota = encontrada.gota;
  if (!gota) return;                                      // no había gota cerca: no pasa nada

  gota.estado = 1;
  if (gota.contaminante) tocarContaminante(gota);
  else acertarGota(gota, columna, encontrada.distancia);
}

/* Marca como perdidas las gotas que ya pasaron sin tocarse */
function revisarGotasPasadas(ahora) {
  juego.gotas.forEach(function (g) {
    if (g.estado === 0 && ahora - g.tiempo > 0.19) {
      g.estado = 2;
      if (g.contaminante) juego.evitados++; else perderGota();
    }
  });
}

/* Cambia el consejo cada 9 segundos */
function actualizarConsejo(dt) {
  segundosConsejo += dt;
  if (segundosConsejo > 9) {
    segundosConsejo = 0;
    indiceConsejo++;
    mostrarConsejo(CONSEJOS[indiceConsejo % CONSEJOS.length]);
  }
}

/* Se repite en cada cuadro de la animación: música, lógica y dibujo */
function bucle(marca) {
  if (!juego || !juego.activo) return;
  const ahora = audio.currentTime - tiempoInicio;
  const dt = Math.min(0.05, (marca - ultimoCuadro) / 1000 || 0.016);
  ultimoCuadro = marca;

  programarMusica();
  revisarGotasPasadas(ahora);
  if (juego.activo) { actualizarConsejo(dt); dibujarTodo(ahora, dt); }
  if (juego.activo && ahora > juego.duracion) { terminarNivel(true); return; }
  if (juego.activo) requestAnimationFrame(bucle);
}

/* Cuántas estrellas (0 a 3) según la precisión */
function calcularEstrellas(precision, completo) {
  if (!completo) return 0;
  if (precision >= 0.9) return 3;
  if (precision >= 0.75) return 2;
  if (precision >= 0.5) return 1;
  return 0;
}

/* Termina el nivel y muestra los resultados */
function terminarNivel(completo) {
  if (!juego.activo) return;
  juego.activo = false;
  dibujarTodo(audio.currentTime - tiempoInicio, 0);

  const precision = (juego.perfectos + juego.buenos * 0.6) / Math.max(1, juego.totalGotas);
  const estrellas = calcularEstrellas(precision, completo);
  mejorEstrellas[juego.nivel.id] = Math.max(mejorEstrellas[juego.nivel.id] || 0, estrellas);

  // ¿Se desbloquea el nivel secreto?
  const nuevoSecreto = completo && juego.nivel.id === 2 && estrellas === 3 && !secretoDesbloqueado;
  if (nuevoSecreto) secretoDesbloqueado = true;

  document.getElementById('finalTitulo').textContent = completo ? '¡Reservorio a salvo!' : 'Se secó el reservorio';
  document.getElementById('estrellas').textContent = '★'.repeat(estrellas) + '☆'.repeat(3 - estrellas);
  document.getElementById('finalDatos').innerHTML =
    '<dt>Puntaje</dt><dd>' + juego.puntos + '</dd>' +
    '<dt>Mejor combo</dt><dd>x' + juego.mejorRacha + '</dd>' +
    '<dt>Gotas salvadas</dt><dd>' + (juego.perfectos + juego.buenos) + '</dd>' +
    '<dt>Contaminantes evitados</dt><dd>' + juego.evitados + '</dd>' +
    '<dt>Gotas perdidas</dt><dd>' + juego.perdidas + '</dd>' +
    '<dt>Precisión</dt><dd>' + Math.round(precision * 100) + '%</dd>';
  document.getElementById('finalReto').textContent =
    (completo ? '' : 'Cada gota perdida vacía el reservorio y rompe tu combo. ') + juego.nivel.reto +
    (nuevoSecreto ? ' ¡Se desbloqueó un nivel secreto en el menú!' : '');
  document.getElementById('final').hidden = false;
}


/* ===========================================================
   5. DIBUJO
   Todo se pinta en el lienzo (canvas) en cada cuadro.
   =========================================================== */

/* Mezcla dos colores [r,g,b]. cantidad: 0 = el primero, 1 = el segundo */
function mezclarColor(a, b, cantidad) {
  return a.map(function (x, i) { return Math.round(x + (b[i] - x) * cantidad); });
}

/* Escribe texto en el lienzo */
function escribir(texto, x, y, tamano, color, alinear, negrita) {
  pincel.font = (negrita ? 'bold ' : '') + tamano + 'px "Trebuchet MS",system-ui,sans-serif';
  pincel.fillStyle = color;
  pincel.textAlign = alinear;
  pincel.fillText(texto, x, y);
}

/* Dibuja una gota con forma de lágrima y un brillo */
function dibujarGota(x, y, r, color) {
  const degradado = pincel.createRadialGradient(x - r * 0.4, y, r * 0.1, x, y, r * 1.4);
  degradado.addColorStop(0, '#fff');
  degradado.addColorStop(0.35, color);
  degradado.addColorStop(1, color);
  pincel.fillStyle = degradado;
  pincel.beginPath();
  pincel.moveTo(x, y - r * 1.7);
  pincel.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.4, x + r, y + r * 0.3);
  pincel.arc(x, y + r * 0.3, r, 0, Math.PI, false);
  pincel.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.2, y - r * 0.9, x, y - r * 1.7);
  pincel.fill();
  pincel.fillStyle = 'rgba(255,255,255,.55)';            // brillo
  pincel.beginPath();
  pincel.ellipse(x - r * 0.4, y + r * 0.1, r * 0.16, r * 0.36, 0.3, 0, 7);
  pincel.fill();
}

/* Fondo: cielo, sol, nubes que se mueven, colinas y lluvia */
function dibujarFondo(ahora, id) {
  const cielo = pincel.createLinearGradient(0, 0, 0, ALTO);
  cielo.addColorStop(0, colores.cielo1);
  cielo.addColorStop(1, colores.cielo2);
  pincel.globalAlpha = 1;
  pincel.fillStyle = cielo;
  pincel.fillRect(0, 0, ANCHO, ALTO);
  if (id === 3) {                                         // la tormenta oscurece todo
    pincel.fillStyle = 'rgba(10,20,40,.4)';
    pincel.fillRect(0, 0, ANCHO, ALTO);
  }
  pincel.fillStyle = 'rgba(255,214,120,.5)';              // sol
  pincel.beginPath(); pincel.arc(400, 150, 34, 0, 7); pincel.fill();

  pincel.fillStyle = 'rgba(255,255,255,.3)';              // 3 nubes que avanzan
  for (let n = 0; n < 3; n++) {
    const x = ((ahora * (8 + n * 5) + n * 190) % (ANCHO + 200)) - 100;
    for (let k = 0; k < 3; k++) {
      pincel.beginPath(); pincel.arc(x + k * 26, 110 + n * 48 - (k % 2) * 10, 22, 0, 7); pincel.fill();
    }
  }
  for (let capa = 0; capa < 2; capa++) {                  // 2 capas de colinas
    pincel.fillStyle = capa ? 'rgba(15,120,100,.2)' : 'rgba(30,90,130,.16)';
    pincel.beginPath(); pincel.moveTo(0, ALTO);
    for (let x = 0; x <= ANCHO; x += 16) pincel.lineTo(x, ALTO * (0.5 + capa * 0.07) + Math.sin(x / 90 + id * 2 + capa * 3) * 34);
    pincel.lineTo(ANCHO, ALTO); pincel.fill();
  }
  const gotasDeLluvia = [30, 14, 0, 40][id];              // cantidad de lluvia según el nivel
  pincel.strokeStyle = 'rgba(150,210,240,.4)';
  pincel.lineWidth = 1.5;
  for (let n = 0; n < gotasDeLluvia; n++) {
    const x = (n * 37 + n * n) % ANCHO;
    const y = (ahora * 240 + n * 61) % ALTO;
    pincel.beginPath(); pincel.moveTo(x, y); pincel.lineTo(x - 3, y + 14); pincel.stroke();
  }
}

/* Agua del reservorio: sube y baja con tu nivel y se vuelve café si hay poca */
function dibujarAgua(ahora, dt) {
  juego.aguaVista += (juego.agua - juego.aguaVista) * Math.min(1, dt * 4);   // se mueve suave
  const sucia = Math.max(0, Math.min(1, (45 - juego.aguaVista) / 45));
  const c = mezclarColor([40, 170, 225], [135, 100, 55], sucia);
  const y = ALTO - 30 - juego.aguaVista / 100 * 250;
  for (let ola = 0; ola < 2; ola++) {                     // 2 olas, una sobre otra
    pincel.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (ola ? 0.22 : 0.3) + ')';
    pincel.beginPath(); pincel.moveTo(0, ALTO);
    for (let x = 0; x <= ANCHO; x += 12) pincel.lineTo(x, y + Math.sin(x / 55 + ahora * (1.5 + ola) + ola * 2) * (6 + ola * 3));
    pincel.lineTo(ANCHO, ALTO); pincel.fill();
  }
}

/* Las 4 columnas, la línea de toque, los aros con icono y las teclas */
function dibujarCarriles(ahora, dt, latido) {
  const ancho = ANCHO / 4;
  for (let c = 0; c < 4; c++) {
    if (c % 2) { pincel.fillStyle = colores.carril; pincel.fillRect(c * ancho, 0, ancho, ALTO); }
    if (juego.brillo[c] > 0) {                            // destello al tocar
      pincel.globalAlpha = juego.brillo[c] * 0.35;
      pincel.fillStyle = COLORES[c];
      pincel.fillRect(c * ancho, 0, ancho, LINEA + 60);
      pincel.globalAlpha = 1;
      juego.brillo[c] = Math.max(0, juego.brillo[c] - dt * 5);
    }
  }
}

function dibujarAros(latido) {
  const ancho = ANCHO / 4;
  pincel.strokeStyle = colores.acento; pincel.lineWidth = 2;
  pincel.beginPath(); pincel.moveTo(0, LINEA); pincel.lineTo(ANCHO, LINEA); pincel.stroke();
  for (let c = 0; c < 4; c++) {
    const x = c * ancho + ancho / 2;
    pincel.strokeStyle = COLORES[c]; pincel.lineWidth = 3;
    pincel.beginPath(); pincel.arc(x, LINEA, 32 + latido * 5, 0, 7); pincel.stroke();   // el aro late con el compás
    pincel.font = '28px serif'; pincel.textAlign = 'center'; pincel.fillText(ICONOS[c], x, LINEA + 10);
    escribir(TECLAS[c].toUpperCase(), x, LINEA + 78, 20, colores.texto, 'center', true);
  }
}

/* Gotas y contaminantes que caen */
function dibujarGotas(ahora) {
  const ancho = ANCHO / 4;
  const velocidad = (LINEA + 50) / juego.nivel.caida;     // píxeles por segundo
  juego.gotas.forEach(function (g) {
    if (g.estado === 1) return;                           // las tocadas desaparecen
    const y = LINEA - (g.tiempo - ahora) * velocidad;
    if (y < -50 || y > ALTO + 40) return;
    const x = g.columna * ancho + ancho / 2;
    pincel.globalAlpha = g.estado === 2 ? 0.3 : 1;        // las perdidas se ven tenues
    if (g.contaminante) { pincel.font = '36px serif'; pincel.textAlign = 'center'; pincel.fillText(CONTAMINANTES[g.tipo].emoji, x, y + 12); }
    else dibujarGota(x, y, 22, COLORES[g.columna]);
  });
  pincel.globalAlpha = 1;
}

/* Ondas en el agua y gotitas que saltan al acertar */
function dibujarEfectos(dt) {
  juego.ondas = juego.ondas.filter(function (o) { o.vida -= dt * 1.8; return o.vida > 0; });
  juego.ondas.forEach(function (o) {
    o.radio += 110 * dt;
    pincel.globalAlpha = o.vida; pincel.strokeStyle = o.color; pincel.lineWidth = 3;
    pincel.beginPath(); pincel.ellipse(o.x, o.y, o.radio, o.radio * 0.4, 0, 0, 7); pincel.stroke();
  });
  juego.chispas = juego.chispas.filter(function (p) { p.vida -= dt; return p.vida > 0; });
  juego.chispas.forEach(function (p) {
    p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    pincel.globalAlpha = Math.max(0, p.vida * 2); pincel.fillStyle = COLORES[3];
    pincel.beginPath(); pincel.arc(p.x, p.y, 4, 0, 7); pincel.fill();
  });
  pincel.globalAlpha = 1;
}

/* Marcador: puntos, racha, barra del reservorio, canción y progreso */
function dibujarMarcador(ahora) {
  escribir(String(juego.puntos), 16, 38, 26, colores.texto, 'left', true);
  escribir(juego.racha ? juego.racha + ' en racha · x' + juego.multiplicador : 'Sin racha', ANCHO - 16, 38, 26, colores.texto, 'right', true);

  const poca = juego.agua < 25;
  pincel.fillStyle = colores.carril; pincel.fillRect(16, 52, ANCHO - 32, 12);            // fondo de la barra
  pincel.fillStyle = poca ? (Math.floor(ahora * 4) % 2 ? '#e5533d' : '#c9772a') : COLORES[0];
  pincel.fillRect(16, 52, (ANCHO - 32) * juego.agua / 100, 12);                         // agua que queda
  escribir('Reservorio ' + Math.round(juego.agua) + '%' + (poca ? ' · ¡el agua se contamina!' : ''), 16, 82, 13, colores.texto, 'left', false);
  escribir('♪ ' + juego.nivel.cancion, ANCHO - 16, 82, 13, colores.texto, 'right', false);
  pincel.fillStyle = COLORES[1];
  pincel.fillRect(16, 90, (ANCHO - 32) * Math.max(0, Math.min(1, ahora / juego.duracion)), 3); // progreso
}

/* Mensajes grandes: el de aciertos y el de inicio del nivel */
function dibujarMensajes(ahora) {
  const m = juego.mensaje;
  if (m) {
    const edad = ahora - m.desde;
    if (edad < 0.8) {
      pincel.globalAlpha = 1 - edad / 0.8;                // se desvanece
      escribir(m.texto, ANCHO / 2, LINEA - 200 - edad * 40, 32, m.color, 'center', true);
      escribir(m.subtexto, ANCHO / 2, LINEA - 172 - edad * 40, 18, colores.texto, 'center', false);
      pincel.globalAlpha = 1;
    }
  }
  if (audio.state !== 'running') {                        // juego en pausa
    pincel.fillStyle = 'rgba(0,0,0,.45)';
    pincel.fillRect(0, 0, ANCHO, ALTO);
    escribir('Pausa', ANCHO / 2, ALTO / 2 - 10, 34, '#ffffff', 'center', true);
    escribir('Toca para continuar', ANCHO / 2, ALTO / 2 + 26, 20, '#ffffff', 'center', false);
    return;
  }
  if (ahora < 2.4) {                                      // título del nivel al empezar
    escribir(juego.nivel.historia, ANCHO / 2, ALTO / 2 - 20, 26, colores.texto, 'center', true);
    escribir('Cada gota cae al ritmo de la melodía', ANCHO / 2, ALTO / 2 + 14, 18, colores.texto, 'center', false);
  }
}

/* Dibuja un cuadro completo, de atrás hacia adelante */
function dibujarTodo(ahora, dt) {
  const corchea = 60 / juego.nivel.bpm / 2;
  const latido = Math.max(0, 1 - ((ahora / (corchea * 2)) % 1) * 3);   // pulso que sigue el compás
  dibujarFondo(ahora, juego.nivel.id);
  if (juego.nivel.id === 3 && latido > 0.5 && Math.floor(ahora / (corchea * 2)) % 8 === 0) {
    pincel.fillStyle = 'rgba(255,255,255,.2)';            // relámpago de la tormenta
    pincel.fillRect(0, 0, ANCHO, ALTO);
  }
  dibujarCarriles(ahora, dt, latido);
  dibujarAgua(ahora, dt);
  dibujarAros(latido);
  dibujarGotas(ahora);
  dibujarEfectos(dt);
  dibujarMarcador(ahora);
  dibujarMensajes(ahora);
}


/* ===========================================================
   6. MENÚ Y CONTROLES
   =========================================================== */

/* Texto de estrellas: ★★☆ */
function textoEstrellas(cantidad) {
  return '★'.repeat(cantidad) + '☆'.repeat(3 - cantidad);
}

/* Muestra el menú con un botón por cada nivel (el secreto solo si está desbloqueado) */
function mostrarMenu() {
  if (juego) juego.activo = false;
  document.getElementById('final').hidden = true;
  document.getElementById('menu').hidden = false;
  mostrarConsejo('');
  const lista = document.getElementById('niveles');
  lista.innerHTML = '';
  NIVELES.forEach(function (nivel) {
    if (nivel.secreto && !secretoDesbloqueado) return;
    const boton = document.createElement('button');
    boton.className = 'nivel';
    const estrellas = mejorEstrellas[nivel.id];
    boton.innerHTML = '<span>' + nivel.nombre + ' · ♪ ' + nivel.cancion + '<small>' + nivel.subtitulo + '</small></span>' +
                      '<span>' + (estrellas === undefined ? '' : textoEstrellas(estrellas)) + '</span>';
    boton.onclick = function () { iniciarNivel(nivel.id); };
    lista.appendChild(boton);
  });
}

/* Activa o silencia el sonido */
function alternarSonido() {
  silenciado = !silenciado;
  document.getElementById('botonSonido').textContent = silenciado ? '🔇' : '🔊';
  if (salida) salida.gain.value = silenciado ? 0 : 1;
}

/* Teclado: D F J K tocan las columnas, Esc vuelve al menú.
   Escribir "tormenta" en el menú desbloquea el nivel secreto. */
function alPulsarTecla(evento) {
  if (evento.repeat) return;
  teclasEscritas = (teclasEscritas + evento.key.toLowerCase()).slice(-8);
  if (teclasEscritas === 'tormenta' && !document.getElementById('menu').hidden) {
    secretoDesbloqueado = true;
    mostrarMenu();
    return;
  }
  if (evento.key === 'Escape') { mostrarMenu(); return; }
  const columna = TECLAS.indexOf(evento.key.toLowerCase());
  if (columna >= 0) { evento.preventDefault(); presionar(columna); }
}

/* Pantalla táctil / ratón: la columna se calcula según dónde se toque */
function alTocarLienzo(evento) {
  evento.preventDefault();
  /* Si el audio está en pausa (llamada, cambio de app...), este toque lo reanuda */
  if (juego && juego.activo && audio && audio.state !== 'running') { audio.resume(); return; }
  const caja = lienzo.getBoundingClientRect();
  const columna = Math.floor((evento.clientX - caja.left) / caja.width * 4);
  presionar(Math.min(3, Math.max(0, columna)));
}

/* Conecta botones y controles, y muestra el menú al abrir el juego */
document.getElementById('botonReintentar').onclick = function () { iniciarNivel(juego.nivel.id); };
document.getElementById('botonMenu').onclick = mostrarMenu;
document.getElementById('botonSonido').onclick = alternarSonido;
addEventListener('keydown', alPulsarTecla);
lienzo.addEventListener('pointerdown', alTocarLienzo);
lienzo.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // sin menú al mantener el dedo

/* Si el jugador sale de la app o apaga la pantalla, el juego se pausa solo
   (el reloj del juego es el del audio, así que no se pierden gotas) */
document.addEventListener('visibilitychange', function () {
  if (document.hidden && juego && juego.activo && audio) audio.suspend();
});
mostrarMenu();
leerColores();
