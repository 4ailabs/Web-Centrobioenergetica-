import React from 'react';
import type { SimboloCono } from '../../data/cognicionDiversa2026';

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

export default Cono;
