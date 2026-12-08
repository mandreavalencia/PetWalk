import { supabase } from "../lib/supabase";
import { Coord } from "./walkService";

export type EnVivo = {
  requestId: string;
  walkerId: string;
  ownerId: string;
  petName: string;
  ruta: Coord[];
  distanciaM: number;
  transcurridoSeg: number;
  sinNovedadSeg: number;
};

export type EnVivoResumen = { requestId: string; petName: string };

// Si pasan 2 minutos sin novedades del paseador, se considera que ya no está en vivo
const VIGENCIA_SEG = 120;

export async function publicarEnVivo(d: {
  requestId: string;
  walkerId: string;
  ownerId: string;
  petName: string;
  ruta: Coord[];
  distanciaM: number;
}): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("walk_live").upsert(
    {
      request_id: d.requestId,
      walker_id: d.walkerId,
      owner_id: d.ownerId,
      pet_name: d.petName,
      ruta: d.ruta,
      distancia_m: d.distanciaM,
    },
    { onConflict: "request_id" }
  );
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function terminarEnVivo(requestId: string) {
  await supabase.from("walk_live").delete().eq("request_id", requestId);
}

export async function getEnVivo(requestId: string): Promise<EnVivo | null> {
  const { data, error } = await supabase.rpc("paseo_en_vivo", { p_request: requestId });
  if (error || !data || data.length === 0) return null;
  const r: any = data[0];
  if (Number(r.segundos_sin_novedad) > VIGENCIA_SEG) return null;
  return {
    requestId: r.request_id,
    walkerId: r.walker_id,
    ownerId: r.owner_id,
    petName: r.pet_name,
    ruta: r.ruta ?? [],
    distanciaM: Number(r.distancia_m),
    transcurridoSeg: Number(r.segundos_transcurridos),
    sinNovedadSeg: Number(r.segundos_sin_novedad),
  };
}

// Paseos en vivo de las mascotas del propietario con sesión iniciada
export async function getEnVivoPropietario(): Promise<EnVivoResumen[]> {
  const { data, error } = await supabase.rpc("paseos_en_vivo_propietario");
  if (error || !data) return [];
  return data
    .filter((r: any) => Number(r.segundos_sin_novedad) <= VIGENCIA_SEG)
    .map((r: any) => ({ requestId: r.request_id, petName: r.pet_name }));
}