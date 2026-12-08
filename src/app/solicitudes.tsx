import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colores } from "../constants/colores";
import { getCurrentUser, User } from "../services/authService";
import { getEnVivoPropietario } from "../services/liveService";
import {
  cambiarEstado,
  Estado,
  getSolicitudesPaseador,
  getSolicitudesPropietario,
  Solicitud,
} from "../services/requestService";
import { formatFecha } from "../services/walkService";

const ESTILO: Record<Estado, { bg: string; fg: string; label: string }> = {
  pendiente: { bg: Colores.ambar, fg: Colores.ambarTexto, label: "Pendiente" },
  aceptada: { bg: Colores.fondoClaro, fg: Colores.primario, label: "Aceptada" },
  finalizada: { bg: Colores.fondoClaro, fg: Colores.primario, label: "Finalizada" },
  rechazada: { bg: "#F8D7D3", fg: Colores.peligro, label: "Rechazada" },
  cancelada: { bg: "#E6ECE9", fg: Colores.textoSuave, label: "Cancelada" },
};

export default function SolicitudesScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [vivas, setVivas] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = async (u: User) => {
    if (u.tipo === "paseador") {
      setLista(await getSolicitudesPaseador(u.id));
    } else {
      const [l, v] = await Promise.all([getSolicitudesPropietario(u.id), getEnVivoPropietario()]);
      setLista(l);
      setVivas(new Set(v.map((x) => x.requestId)));
    }
  };

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      let timer: ReturnType<typeof setInterval> | null = null;

      (async () => {
        const u = await getCurrentUser();
        if (!u) {
          router.replace("/login");
          return;
        }
        if (!activo) return;
        setUser(u);
        await cargar(u);
        setCargando(false);
        timer = setInterval(() => {
          cargar(u);
        }, 5000);
      })();

      return () => {
        activo = false;
        if (timer) clearInterval(timer);
      };
    }, [])
  );

  const accion = async (id: string, estado: Estado) => {
    if (!user) return;
    setError("");
    const r = await cambiarEstado(id, estado);
    if (!r.ok) setError(r.error ?? "No se pudo actualizar.");
    await cargar(user);
  };

  const esPaseador = user?.tipo === "paseador";

  const tarjeta = (s: Solicitud) => {
    const est = ESTILO[s.estado];
    const enVivo = !esPaseador && s.estado === "aceptada" && vivas.has(s.id);
    return (
      <View key={s.id} style={styles.tarjeta}>
        <View style={styles.fila}>
          <Text style={styles.nombre}>🐶 {s.petName}</Text>
          <View style={[styles.chip, { backgroundColor: enVivo ? "#F8D7D3" : est.bg }]}>
            <Text style={[styles.chipTexto, { color: enVivo ? Colores.peligro : est.fg }]}>
              {enVivo ? "🔴 En vivo" : est.label}
            </Text>
          </View>
        </View>

        <Text style={styles.linea}>
          {esPaseador
            ? `Dueño/a: ${s.ownerName}${s.petSpecies ? ` · ${s.petSpecies}` : ""}${
                s.petBreed ? ` · ${s.petBreed}` : ""
              }`
            : `Paseador: ${s.walkerName}`}
        </Text>
        {s.nota ? <Text style={styles.linea}>📝 {s.nota}</Text> : null}
        <Text style={styles.fecha}>{formatFecha(s.createdAt)}</Text>

        {esPaseador && s.estado === "pendiente" && (
          <View style={styles.acciones}>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimario]}
              onPress={() => accion(s.id, "aceptada")}
            >
              <Text style={styles.btnPrimarioTxt}>Aceptar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnPeligro]}
              onPress={() => accion(s.id, "rechazada")}
            >
              <Text style={styles.btnPeligroTxt}>Rechazar</Text>
            </TouchableOpacity>
          </View>
        )}

        {esPaseador && s.estado === "aceptada" && (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimario, { marginTop: 10 }]}
            onPress={() =>
              router.push({
                pathname: "/paseo",
                params: { petId: s.petId, ownerId: s.ownerId, requestId: s.id },
              })
            }
          >
            <Text style={styles.btnPrimarioTxt}>🦮 Iniciar paseo</Text>
          </TouchableOpacity>
        )}

        {enVivo && (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimario, { marginTop: 10 }]}
            onPress={() =>
              router.push({
                pathname: "/paseo-en-vivo" as any,
                params: { requestId: s.id, petName: s.petName, walkerName: s.walkerName },
              })
            }
          >
            <Text style={styles.btnPrimarioTxt}>📍 Ver paseo en vivo</Text>
          </TouchableOpacity>
        )}

        {!esPaseador && !enVivo && (s.estado === "pendiente" || s.estado === "aceptada") && (
          <TouchableOpacity
            style={[styles.btn, styles.btnPeligro, { marginTop: 10 }]}
            onPress={() => accion(s.id, "cancelada")}
          >
            <Text style={styles.btnPeligroTxt}>Cancelar solicitud</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const seccion = (titulo: string, items: Solicitud[]) =>
    items.length === 0 ? null : (
      <View key={titulo} style={styles.seccion}>
        <Text style={styles.seccionTitulo}>
          {titulo} ({items.length})
        </Text>
        {items.map(tarjeta)}
      </View>
    );

  const pendientes = lista.filter((s) => s.estado === "pendiente");
  const aceptadas = lista.filter((s) => s.estado === "aceptada");
  const anteriores = lista.filter(
    (s) => s.estado === "finalizada" || s.estado === "rechazada" || s.estado === "cancelada"
  );

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <Stack.Screen options={{ title: esPaseador ? "Solicitudes y paseos" : "Paseos y solicitudes" }} />
      <View style={styles.contenido}>
        {!esPaseador && !cargando && (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimario, styles.btnNueva]}
            onPress={() => router.push("/solicitar-paseo" as any)}
          >
            <Text style={styles.btnPrimarioTxt}>+ Solicitar un paseo</Text>
          </TouchableOpacity>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {cargando ? (
          <ActivityIndicator size="large" color={Colores.primario} style={{ marginTop: 40 }} />
        ) : lista.length === 0 ? (
          <Text style={styles.vacio}>
            {esPaseador
              ? "Todavía no has recibido solicitudes 🐾"
              : "Todavía no has enviado solicitudes 🐾"}
          </Text>
        ) : esPaseador ? (
          <>
            {seccion("📨 Por responder", pendientes)}
            {seccion("🦮 Listos para pasear", aceptadas)}
            {seccion("🗂️ Anteriores", anteriores)}
          </>
        ) : (
          <>
            {seccion("⏳ Activas", [...pendientes, ...aceptadas])}
            {seccion("🗂️ Anteriores", anteriores)}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, alignItems: "center", padding: 20, backgroundColor: Colores.fondo },
  contenido: { width: "100%", maxWidth: 420, gap: 12 },
  vacio: { textAlign: "center", color: Colores.textoApagado, fontSize: 16, marginTop: 40 },
  error: { color: Colores.peligro, textAlign: "center" },
  seccion: { gap: 10, marginTop: 6 },
  seccionTitulo: { fontSize: 16, fontWeight: "bold", color: Colores.primario },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 14,
    gap: 6,
  },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  nombre: { fontSize: 17, fontWeight: "bold", color: Colores.texto, flexShrink: 1 },
  chip: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14 },
  chipTexto: { fontSize: 12, fontWeight: "700" },
  linea: { fontSize: 14, color: Colores.textoSuave },
  fecha: { fontSize: 12, color: Colores.textoApagado },
  acciones: { flexDirection: "row", gap: 10, marginTop: 10 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  btnNueva: { flex: 0, paddingVertical: 16, borderRadius: 15 },
  btnPrimario: { backgroundColor: Colores.primario },
  btnPrimarioTxt: { color: Colores.blanco, fontWeight: "bold", fontSize: 15 },
  btnPeligro: { borderWidth: 2, borderColor: Colores.peligro },
  btnPeligroTxt: { color: Colores.peligro, fontWeight: "bold", fontSize: 15 },
});