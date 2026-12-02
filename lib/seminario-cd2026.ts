import { CD2026_LIVE_INPUT_UID, ubicarGrabacion } from '../data/cognicionDiversa2026.js';

// Grabaciones de Cognición Diversa 2026, asignadas a su sesión. Se leen de la
// entrada en directo de Cloudflare en cada consulta: una sesión aparece en el
// portal en cuanto Cloudflare termina de grabarla, sin publicar nada.
// La expone api/stream-token.ts con ?lista=cd2026 (el plan Hobby de Vercel
// admite solo 12 funciones y el portal ya las usa todas).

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

export interface ListaCD2026 {
  enVivo: { uid: string; jornada: number | null; sesion: number | null } | null;
  sesiones: Record<string, Parte[]>;
  otras: Parte[];
}

/** Lee la entrada en directo y asigna cada grabación lista a su sesión. Lanza si Cloudflare falla. */
export async function listarGrabacionesCD2026(accountId: string, apiToken: string): Promise<ListaCD2026> {
  const cfResp = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/live_inputs/${CD2026_LIVE_INPUT_UID}/videos`,
    { headers: { Authorization: `Bearer ${apiToken}` } },
  );
  const data = (await cfResp.json()) as { success?: boolean; result?: VideoCloudflare[]; errors?: unknown };
  if (!cfResp.ok || !data.success || !Array.isArray(data.result)) {
    throw new Error(`Cloudflare: ${JSON.stringify(data.errors ?? data)}`);
  }
  const sesiones: Record<string, Parte[]> = {};
  const otras: Parte[] = [];
  let enVivo: ListaCD2026['enVivo'] = null;
  for (const v of data.result) {
    const estado = v.status?.state;
    const lugar = ubicarGrabacion(v.created);
    if (estado === 'live-inprogress') {
      enVivo = { uid: v.uid, jornada: lugar?.jornada ?? null, sesion: lugar?.sesion ?? null };
      continue;
    }
    if (estado !== 'ready') continue;
    const parte: Parte = { uid: v.uid, inicio: v.created, duracion: Math.round(v.duration ?? 0) };
    if (!lugar) { otras.push(parte); continue; }
    (sesiones[`${lugar.jornada}-${lugar.sesion}`] ??= []).push(parte);
  }
  for (const partes of Object.values(sesiones)) partes.sort((a, b) => a.inicio.localeCompare(b.inicio));
  otras.sort((a, b) => b.inicio.localeCompare(a.inicio));
  return { enVivo, sesiones, otras };
}
