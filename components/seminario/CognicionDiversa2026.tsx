import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../../lib/api';
import {
  CD2026_JORNADAS,
  horaLocal,
  type JornadaCD2026,
  type SimboloCono,
} from '../../data/cognicionDiversa2026';
import './cognicion-diversa-2026.css';

// Vista del curso Cognición Diversa 2026 en el portal. Reproduce la página de
// jornada de Framer y agrega, bajo cada sesión, su grabación. Las grabaciones
// llegan solas desde api/stream-token?lista=cd2026; cada una se reproduce con un
// permiso firmado de api/stream-token, como el resto de los cursos.

interface Parte {
  uid: string;
  inicio: string;
  duracion: number;
}

interface Respuesta {
  enVivo: { uid: string; jornada: number | null; sesion: number | null } | null;
  sesiones: Record<string, Parte[]>;
  otras?: Parte[];
}

const authHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/* ── Símbolo: los cuatro estados del cono, con la geometría de Cono.tsx ── */

const Cono: React.FC<{ estado: SimboloCono; size: number }> = ({ estado, size }) => {
  const fino = size >= 60;
  const t = fino ? 6 : 11;
  return (
    <svg className="cd26-cono" width={size} height={size} viewBox="0 -20 240 260" fill="none" overflow="visible" aria-hidden="true">
      <line x1="20" y1="120" x2="220" y2="120" stroke="currentColor" strokeWidth={fino ? 1.8 : 3.3} opacity={0.5} />
      {estado === 'degradado' ? (
        <>
          <path d="M 58 120 L 120 20 L 182 120 L 120 182 Z" stroke="currentColor" strokeWidth={t / 2} opacity={0.22} />
          <path d="M 90 120 L 120 96 L 150 120 L 120 146 Z" stroke="var(--cierre)" strokeWidth={t} />
          <circle cx="120" cy="120" r={fino ? 4.5 : 8.25} fill="var(--cierre)" />
        </>
      ) : (
        <>
          <path d="M 58 120 L 120 20 L 182 120 L 120 182 Z" stroke="currentColor" strokeWidth={t} />
          <circle cx="120" cy="120" r={fino ? 4.5 : 8.25} fill="currentColor" />
        </>
      )}
      {estado === 'cerrado' && (
        fino
          ? <line x1="100.16" y1="17" x2="139.84" y2="17" stroke="var(--cierre)" strokeWidth={6.3} />
          : <line x1="89" y1="14" x2="151" y2="14" stroke="var(--cierre)" strokeWidth={15.4} />
      )}
      {estado === 'apertura' && (
        <>
          <line x1="100.16" y1="17" x2="139.84" y2="17" stroke="var(--cierre)" strokeWidth={fino ? 6.3 : 11} />
          <path d="M 100.16 13 L 120 -17 L 139.84 13" stroke="var(--apertura)" strokeWidth={t} />
        </>
      )}
    </svg>
  );
};

/* ── Reproductor: mismo diseño que VideoSesion.tsx de Framer ── */

const Triangulo = () => (
  <svg width={22} height={22} viewBox="0 0 30 30" aria-hidden="true"><path d="M10 6 L24 15 L10 24 Z" fill="#FFFFFF" /></svg>
);

function usePermiso(uid: string | null) {
  const [permiso, setPermiso] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!uid) return;
    let cancelado = false;
    setPermiso(null);
    setError(false);
    fetch(`${API_BASE}/api/stream-token?uid=${encodeURIComponent(uid)}`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: { token?: string }) => { if (!cancelado) d.token ? setPermiso(d.token) : setError(true); })
      .catch(() => { if (!cancelado) setError(true); });
    return () => { cancelado = true; };
  }, [uid]);
  return { permiso, error };
}

const Reproductor: React.FC<{ uid: string; vivo: boolean; etiqueta: string; titulo: string }> = ({ uid, vivo, etiqueta, titulo }) => {
  const { permiso, error } = usePermiso(uid);
  const [activo, setActivo] = useState(false);
  useEffect(() => setActivo(false), [uid]);

  if (activo && permiso) {
    return (
      <div className="cd26-video">
        <iframe
          title={titulo}
          src={`https://iframe.videodelivery.net/${permiso}?autoplay=true`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <div className="cd26-video">
      <button type="button" className="cd26-video-boton" onClick={() => setActivo(true)} disabled={!permiso} aria-label={`${etiqueta}: ${titulo}`}>
        {vivo || !permiso ? (
          <div className="cd26-video-fondo-vivo" />
        ) : (
          <img className="cd26-video-portada" alt="" src={`https://videodelivery.net/${permiso}/thumbnails/thumbnail.jpg?time=20s&height=720`}
            onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        )}
        <div className="cd26-video-velo" />
        <div className="cd26-pildora">
          <div className="cd26-play"><Triangulo /></div>
          <span className="cd26-pildora-texto" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {vivo && <span className="cd26-punto-vivo" />}
            {error ? 'No se pudo cargar' : permiso ? etiqueta : 'Cargando'}
          </span>
        </div>
      </button>
    </div>
  );
};

/* ── Una sesión ── */

const minutos = (s: number) => `${Math.round(s / 60)} min`;

const Sesion: React.FC<{
  jornada: JornadaCD2026;
  indice: number;
  partes: Parte[];
  vivoUid: string | null;
  jornadaPasada: boolean;
}> = ({ jornada, indice, partes, vivoUid, jornadaPasada }) => {
  const s = jornada.sesiones[indice];
  const [parte, setParte] = useState(0);
  useEffect(() => { if (parte >= partes.length) setParte(0); }, [partes.length, parte]);
  const actual = partes[parte];

  let contenido: React.ReactNode;
  if (vivoUid) {
    contenido = <Reproductor uid={vivoUid} vivo etiqueta="En vivo · ver ahora" titulo={s.objeto} />;
  } else if (actual) {
    contenido = (
      <>
        <Reproductor uid={actual.uid} vivo={false} etiqueta={partes.length > 1 ? `Ver la parte ${parte + 1}` : 'Ver la sesión'} titulo={s.objeto} />
        {partes.length > 1 && (
          <div className="cd26-partes">
            {partes.map((p, i) => (
              <button key={p.uid} type="button" className="cd26-mono cd26-parte" aria-current={i === parte} onClick={() => setParte(i)}>
                Parte {i + 1} · {minutos(p.duracion)}
              </button>
            ))}
          </div>
        )}
      </>
    );
  } else {
    contenido = (
      <div className="cd26-pendiente">
        <span className="cd26-mono">{jornadaPasada ? 'Sin grabación' : 'Próximamente · se publica al terminar la sesión'}</span>
      </div>
    );
  }

  return (
    <>
      <div className="cd26-filete" />
      <section className="cd26-sesion">
        <div className="cd26-sesion-etiqueta">
          <span className="cd26-mono">Sesión {indice + 1}</span>
          <span className="cd26-mono">{s.inicio} – {s.fin}</span>
        </div>
        <div className="cd26-sesion-cuerpo">
          <h2 className="cd26-h2">{s.objeto}</h2>
          <p className="cd26-especificacion">{s.especificacion}</p>
          {contenido}
        </div>
      </section>
    </>
  );
};

/* ── Vista completa ── */

const CognicionDiversa2026: React.FC<{ hasAccess: boolean; isAdmin: boolean }> = ({ hasAccess, isAdmin }) => {
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const hoy = horaLocal(new Date().toISOString()).fecha;

  const cargar = useCallback(() => {
    fetch(`${API_BASE}/api/stream-token?lista=cd2026`, { headers: authHeaders() })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? `HTTP ${r.status}`);
        return r.json() as Promise<Respuesta>;
      })
      .then((d) => { setDatos(d); setFallo(null); })
      .catch((e: Error) => setFallo(e.message));
  }, []);

  useEffect(() => {
    if (!hasAccess) return;
    cargar();
    // Durante el seminario se vuelve a consultar cada minuto: la sesión que
    // termina aparece sola, y la que empieza muestra el aviso «En vivo».
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') cargar(); }, 60_000);
    return () => window.clearInterval(id);
  }, [hasAccess, cargar]);

  const jornadaInicial = useMemo(() => {
    const deHoy = CD2026_JORNADAS.find((j) => j.fecha === hoy);
    if (deHoy) return deHoy.n;
    const conVideo = [...CD2026_JORNADAS].reverse().find((j) => j.sesiones.some((_, i) => datos?.sesiones[`${j.n}-${i + 1}`]?.length));
    return conVideo?.n ?? 1;
  }, [hoy, datos]);
  const [elegida, setElegida] = useState<number | null>(null);
  const n = elegida ?? jornadaInicial;
  const jornada = CD2026_JORNADAS.find((j) => j.n === n) ?? CD2026_JORNADAS[0];

  return (
    <div className="cd26">
      <div className="cd26-marco">
        <div className="cd26-cabecera">
          <Link to="/" className="cd26-mono">← Portal de alumnos</Link>
          <span className="cd26-mono">Cognición Diversa y Sistemas Predictivos</span>
        </div>

        <nav className="cd26-indice" aria-label="Jornadas">
          {CD2026_JORNADAS.map((j) => (
            <button key={j.n} type="button" className="cd26-jornada-btn" aria-current={j.n === n} onClick={() => setElegida(j.n)}>
              <Cono estado={j.simbolo} size={28} />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="cd26-jornada-nombre">{j.nombre}</span>
                <span className="cd26-mono" style={{ fontSize: 11 }}>{j.fechaCorta}</span>
              </span>
            </button>
          ))}
        </nav>

        <header className="cd26-titulo">
          <div className="cd26-titulo-textos">
            <span className="cd26-mono">Jornada · {jornada.fechaLarga}</span>
            <h1 className="cd26-h1">{jornada.nombre}</h1>
            <p className="cd26-rotulo">{jornada.rotulo}</p>
          </div>
          <Cono estado={jornada.simbolo} size={200} />
        </header>
        <div className="cd26-filete-tinta" />

        {!hasAccess ? (
          <div className="cd26-aviso">
            <span className="cd26-mono">Acceso para inscritos</span>
            <p className="cd26-especificacion">Las sesiones grabadas se ven con la cuenta con la que te inscribiste al seminario.</p>
          </div>
        ) : fallo && !datos ? (
          <div className="cd26-aviso">
            <span className="cd26-mono">No se pudieron cargar las sesiones</span>
            <p className="cd26-especificacion">{fallo}</p>
          </div>
        ) : (
          jornada.sesiones.map((_, i) => {
            const vivo = datos?.enVivo && datos.enVivo.jornada === jornada.n && datos.enVivo.sesion === i + 1 ? datos.enVivo.uid : null;
            return (
              <Sesion
                key={`${jornada.n}-${i}`}
                jornada={jornada}
                indice={i}
                partes={datos?.sesiones[`${jornada.n}-${i + 1}`] ?? []}
                vivoUid={vivo}
                jornadaPasada={hoy > jornada.fecha}
              />
            );
          })
        )}

        {isAdmin && datos && (datos.otras?.length || (datos.enVivo && datos.enVivo.jornada === null)) ? (
          <>
            <div className="cd26-filete-tinta" />
            <section className="cd26-sesion">
              <div className="cd26-sesion-etiqueta">
                <span className="cd26-mono">Pruebas</span>
                <span className="cd26-mono">Solo administrador</span>
              </div>
              <div className="cd26-sesion-cuerpo">
                <p className="cd26-especificacion">Transmisiones fuera de las fechas del seminario. Sirven para probar el montaje; los alumnos no las ven.</p>
                {datos.enVivo && datos.enVivo.jornada === null && (
                  <Reproductor uid={datos.enVivo.uid} vivo etiqueta="Prueba en vivo" titulo="Prueba en vivo" />
                )}
                {(datos.otras ?? []).slice(0, 3).map((p) => (
                  <div key={p.uid} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span className="cd26-mono">{new Date(p.inicio).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })} · {minutos(p.duracion)}</span>
                    <Reproductor uid={p.uid} vivo={false} etiqueta="Ver la prueba" titulo="Prueba" />
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        <div className="cd26-filete" />
        <div className="cd26-pie">
          <span className="cd26-mono">Instituto Centrobioenergetica · Ciudad de México</span>
          <span className="cd26-mono">Cognición Diversa 2026</span>
        </div>
      </div>
    </div>
  );
};

export default CognicionDiversa2026;
