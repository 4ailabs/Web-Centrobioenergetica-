// Cognición Diversa y Sistemas Predictivos 2026 — sesiones del seminario.
//
// Los títulos se copiaron del CMS «Jornadas» de Framer (proyecto Instituto) el
// 2026-12-01; si cambian allá, se cambian aquí. Los horarios son los del programa
// publicado (temario/programa-publicable.md en el repositorio del seminario).
//
// Las grabaciones no se registran a mano: cada transmisión de OBS a la entrada en
// directo de Cloudflare crea un video, y api/seminario-grabaciones.ts lo asigna a
// su sesión por la hora en que empezó (ubicarGrabacion).

export const CD2026_COURSE_ID = 112;
export const CD2026_LIVE_INPUT_UID = 'c9c1840c6cad6549ac3ac820c046af5e';
export const CD2026_ZONA = 'America/Mexico_City';

export type SimboloCono = 'integro' | 'degradado' | 'cerrado' | 'apertura';

export interface SesionCD2026 {
  objeto: string;
  especificacion: string;
  inicio: string; // HH:MM, hora de Ciudad de México
  fin: string;
}

export interface JornadaCD2026 {
  n: number;
  nombre: string;
  rotulo: string;
  fecha: string; // AAAA-MM-DD
  fechaLarga: string;
  fechaCorta: string;
  simbolo: SimboloCono;
  sesiones: SesionCD2026[];
}

const HORARIOS = [
  { inicio: '10:00', fin: '12:00' },
  { inicio: '12:20', fin: '13:30' },
  { inicio: '15:10', fin: '16:20' },
  { inicio: '16:45', fin: '18:00' },
];

const sesiones = (lista: [string, string][]): SesionCD2026[] =>
  lista.map(([objeto, especificacion], i) => ({ objeto, especificacion, ...HORARIOS[i] }));

export const CD2026_JORNADAS: JornadaCD2026[] = [
  {
    n: 1, nombre: 'Agencia y marco', rotulo: 'Agencia y marco',
    fecha: '2026-12-03', fechaLarga: 'Jueves 3 de diciembre de 2026', fechaCorta: 'Jue 3 dic', simbolo: 'integro',
    sesiones: sesiones([
      ['Indefensión aprendida', 'Control, eficacia y expectativa de futuro'],
      ['Historia de la agencia', 'Permisos, instituciones y futuros plausibles'],
      ['Marco TAME-quíntuple', 'Los cinco componentes de un sistema de control multiescala'],
      ['Agencia, eficiencia y superaditividad', 'Qué distingue un colectivo de un agregado'],
    ]),
  },
  {
    n: 2, nombre: 'Contracción', rotulo: 'La diabetes como problema modelo',
    fecha: '2026-12-04', fechaLarga: 'Viernes 4 de diciembre de 2026', fechaCorta: 'Vie 4 dic', simbolo: 'degradado',
    sesiones: sesiones([
      ['Fallo de coordinación multiescala', 'La diabetes tipo 2 como problema modelo'],
      ['Permisos fisiológicos y resistencia a la insulina', 'Mecanismos moleculares y consecuencias terapéuticas'],
      ['Reversibilidad en la diabetes tipo 2', 'Trinquetes y ventanas de reversión'],
      ['Estrategias terapéuticas', 'Qué no ataca el arsenal actual y qué dianas quedan'],
    ]),
  },
  {
    n: 3, nombre: 'Reescritura', rotulo: 'Predicción y reconsolidación',
    fecha: '2026-12-05', fechaLarga: 'Sábado 5 de diciembre de 2026', fechaCorta: 'Sáb 5 dic', simbolo: 'cerrado',
    sesiones: sesiones([
      ['Procesamiento predictivo', 'Cómo una expectativa llega a vivirse como percepción'],
      ['Niveles de procesamiento', 'Cuatro campos de información y la compatibilidad de la intervención'],
      ['Reconsolidación de memoria', 'La ventana en que un aprendizaje emocional vuelve a ser modificable'],
      ['Improntas defensivas', 'Mecanismo de instalación y formas que adopta'],
    ]),
  },
  {
    n: 4, nombre: 'Acto', rotulo: 'El acto de quiebre',
    fecha: '2026-12-06', fechaLarga: 'Domingo 6 de diciembre de 2026', fechaCorta: 'Dom 6 dic', simbolo: 'apertura',
    sesiones: sesiones([
      ['El acto de quiebre somático', 'Cómo se completa un ciclo defensivo interrumpido'],
      ['Estructura del acto de quiebre', 'Componentes y filtros de validación'],
      ['Irreversibilidad endógena', 'Dónde se inscribe y cómo se diseña'],
      ['Diseño del acto terapéutico', 'De la predicción concreta a la acción que la contradice'],
    ]),
  },
];

const aMinutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Fecha (AAAA-MM-DD) y minuto del día en Ciudad de México para un instante ISO. */
export function horaLocal(iso: string): { fecha: string; minuto: number } {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: CD2026_ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '00';
  return { fecha: `${v('year')}-${v('month')}-${v('day')}`, minuto: Number(v('hour')) * 60 + Number(v('minute')) };
}

/**
 * Asigna una grabación a su jornada y sesión por la hora en que empezó.
 * La frontera entre dos sesiones es el punto medio del descanso: una transmisión
 * que se reanuda poco después de terminar una sesión sigue contando en ella, y una
 * que arranca un poco antes de la siguiente ya cuenta en la siguiente.
 * Devuelve null si la grabación no cae en ninguno de los cuatro días.
 */
export function ubicarGrabacion(iso: string): { jornada: number; sesion: number } | null {
  const { fecha, minuto } = horaLocal(iso);
  const jornada = CD2026_JORNADAS.find((j) => j.fecha === fecha);
  if (!jornada) return null;
  let sesion = 1;
  for (let i = 1; i < jornada.sesiones.length; i++) {
    const frontera = (aMinutos(jornada.sesiones[i - 1].fin) + aMinutos(jornada.sesiones[i].inicio)) / 2;
    if (minuto >= frontera) sesion = i + 1;
  }
  return { jornada: jornada.n, sesion };
}
