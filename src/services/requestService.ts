import { supabase } from "../lib/supabase";

export type Estado = "pendiente" | "aceptada" | "rechazada" | "cancelada" | "finalizada";

export type Solicitud = {
  id: string;
  ownerId: string;
  walkerId: string;
  petId: string;
  estado: Estado;
  nota: string;
  createdAt: number;
  petName: string;
  petSpecies: string;
  petBreed: string;
  ownerName: string;
  walkerName: string;
};

export type Paseador = { id: string; nombre: string; zona: string };

const SELECT =
  "*, pet:pets(name, species, breed), owner:profiles!owner_id(nombre), walker:profiles!walker_id(nombre)";

const uno = (x: any) => (Array.isArray(x) ? x[0] : x);

const aSolicitud = (r: any): Solicitud => {
  const pet = uno(r.pet);
  return {
    id: r.id,
    ownerId: r.owner_id,
    walkerId: r.walker_id,
    petId: r.pet_id,
    estado: r.estado,
    nota: r.nota ?? "",
    createdAt: new Date(r.created_at).getTime(),
    petName: pet?.name ?? "Mascota",
    petSpecies: pet?.species ?? "",
    petBreed: pet?.breed ?? "",
    ownerName: uno(r.owner)?.nombre ?? "",
    walkerName: uno(r.walker)?.nombre ?? "",
  };
};

// Lista de paseadores (solo nombre y zona)
export async function getPaseadores(): Promise<Paseador[]> {
  const { data, error } = await supabase
    .from("paseadores")
    .select("id, nombre, zona")
    .order("nombre");
  if (error || !data) return [];
  return data.map((p: any) => ({ id: p.id, nombre: p.nombre, zona: p.zona ?? "" }));
}

export async function crearSolicitud(
  ownerId: string,
  walkerId: string,
  petId: string,
  nota: string
): Promise<{ ok: boolean; error?: string }> {
  const { data: activas } = await supabase
    .from("walk_requests")
    .select("id")
    .eq("pet_id", petId)
    .eq("walker_id", walkerId)
    .in("estado", ["pendiente", "aceptada"]);

  if (activas && activas.length > 0) {
    return { ok: false, error: "Ya tienes una solicitud activa de esta mascota con ese paseador." };
  }

  const { error } = await supabase.from("walk_requests").insert({
    owner_id: ownerId,
    walker_id: walkerId,
    pet_id: petId,
    nota: nota.trim() || null,
  });

  return error
    ? { ok: false, error: "No se pudo enviar la solicitud: " + error.message }
    : { ok: true };
}

async function listar(col: "owner_id" | "walker_id", id: string, estados?: Estado[]) {
  let q = supabase
    .from("walk_requests")
    .select(SELECT)
    .eq(col, id)
    .order("created_at", { ascending: false });
  if (estados) q = q.in("estado", estados);
  const { data, error } = await q;
  if (error || !data) return [];
  return data.map(aSolicitud);
}

export const getSolicitudesPropietario = (ownerId: string) => listar("owner_id", ownerId);
export const getSolicitudesPaseador = (walkerId: string) => listar("walker_id", walkerId);
export const getAceptadasPaseador = (walkerId: string) =>
  listar("walker_id", walkerId, ["aceptada"]);

export async function cambiarEstado(
  id: string,
  estado: Estado
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase
    .from("walk_requests")
    .update({ estado })
    .eq("id", id)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) return { ok: false, error: "No se pudo actualizar la solicitud." };
  return { ok: true };
}