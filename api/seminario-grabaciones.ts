import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { getJwtSecret } from '../lib/jwt.js';
import { applyCors } from '../lib/cors.js';
import { CD2026_COURSE_ID, CD2026_LIVE_INPUT_UID, ubicarGrabacion } from '../data/cognicionDiversa2026.js';

// Lista las grabaciones de Cognición Diversa 2026 y las asigna a su sesión.
// Lee la entrada en directo de Cloudflare en cada consulta: una sesión aparece
// en el portal en cuanto Cloudflare termina de grabarla, sin publicar nada.
// Solo para alumnos aprobados con el curso asignado (o admin/premium), igual que
// api/stream-token.ts, que es quien firma el permiso para reproducir cada video.

interface VideoCloudflare {
  uid: string;
  created: string;
  duration?: number;
  status?: { state?: string };
}

interface Parte {
  uid: string;
  inicio: string;
  duracion: number;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, approved: true, isAdmin: true, premiumUnlocked: true },
    });
    if (!user || !user.approved) return res.status(403).json({ error: 'Usuario no autorizado' });

    if (!user.isAdmin && !user.premiumUnlocked) {
      const enrollment = await prisma.progress.findFirst({
        where: { userId: user.id, courseId: CD2026_COURSE_ID },
        select: { id: true },
      });
      if (!enrollment) return res.status(403).json({ error: 'No tienes acceso a este curso' });
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      console.error('Faltan CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN en el entorno');
      return res.status(500).json({ error: 'Servicio de video no configurado' });
    }

    const cfResp = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/live_inputs/${CD2026_LIVE_INPUT_UID}/videos`,
      { headers: { Authorization: `Bearer ${apiToken}` } },
    );
    const data = (await cfResp.json()) as { success?: boolean; result?: VideoCloudflare[]; errors?: unknown };
    if (!cfResp.ok || !data.success || !Array.isArray(data.result)) {
      console.error('Error de Cloudflare al listar grabaciones:', JSON.stringify(data.errors ?? data));
      return res.status(502).json({ error: 'No se pudieron leer las grabaciones' });
    }

    const sesiones: Record<string, Parte[]> = {};
    const otras: Parte[] = [];
    let enVivo: { uid: string; jornada: number | null; sesion: number | null } | null = null;

    for (const v of data.result) {
      const estado = v.status?.state;
      const lugar = ubicarGrabacion(v.created);
      if (estado === 'live-inprogress') {
        enVivo = { uid: v.uid, jornada: lugar?.jornada ?? null, sesion: lugar?.sesion ?? null };
        continue;
      }
      if (estado !== 'ready') continue;
      const parte: Parte = { uid: v.uid, inicio: v.created, duracion: Math.round(v.duration ?? 0) };
      if (!lugar) {
        otras.push(parte);
        continue;
      }
      (sesiones[`${lugar.jornada}-${lugar.sesion}`] ??= []).push(parte);
    }
    for (const partes of Object.values(sesiones)) partes.sort((a, b) => a.inicio.localeCompare(b.inicio));
    otras.sort((a, b) => b.inicio.localeCompare(a.inicio));

    res.setHeader('Cache-Control', 'private, no-store');
    // Las grabaciones fuera de las fechas del seminario son pruebas del montaje:
    // solo las ve el administrador.
    return res.json({ enVivo, sesiones, ...(user.isAdmin ? { otras: otras.slice(0, 10) } : {}) });
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }
    console.error('Error en /api/seminario-grabaciones:', error);
    return res.status(500).json({ error: 'Error interno' });
  }
}
