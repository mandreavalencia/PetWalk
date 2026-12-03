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
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = async (u: User) => {
    setLista(
      u.tipo === "paseador" ? await getSolicitudesPaseador(u.id) : await getSolicitudesPropietario(u.id)
    );
  };

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const u = await getCurrentUser();
        if (!u) {
          router.replace("/login");
          return;
        }
        setUser(u);
        await cargar(u);
        setCargando(false);
      })();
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

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <Stack.Screen options={{ title: esPaseador ? "Solicitudes recibidas" : "Mis solicitudes" }} />
      <View style={styles.contenido}>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {cargando ? (
          <ActivityIndicator size="large" color={Colores.primario} style={{ marginTop: 40 }} />
        ) : lista.length === 0 ? (
          <Text style={styles.vacio}>
            {esPaseador
              ? "Todavía no has recibido solicitudes 🐾"
              : "Todavía no has enviado solicitudes 🐾"}
          </Text>
        ) : (
          lista.map((s) => {
            const est = ESTILO[s.estado];
            return (
              <View key={s.id} style={styles.tarjeta}>
                <View style={styles.fila}>
                  <Text style={styles.nombre}>🐶 {s.petName}</Text>
                  <View style={[styles.chip, { backgroundColor: est.bg }]}>
                    <Text style={[styles.chipTexto, { color: est.fg }]}>{est.label}</Text>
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
                    <Text style={styles.btnPrimarioTxt}>Iniciar paseo</Text>
                  </TouchableOpacity>
                )}

                {!esPaseador && (s.estado === "pendiente" || s.estado === "aceptada") && (
                  <TouchableOpacity
                    style={[styles.btn, styles.btnPeligro, { marginTop: 10 }]}
                    onPress={() => accion(s.id, "cancelada")}
                  >
                    <Text style={styles.btnPeligroTxt}>Cancelar solicitud</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}

        {!esPaseador && !cargando && (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimario, { marginTop: 8, padding: 16 }]}
            onPress={() => router.push("/solicitar-paseo" as any)}
          >
            <Text style={styles.btnPrimarioTxt}>+ Nueva solicitud</Text>
          </TouchableOpacity>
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
  btnPrimario: { backgroundColor: Colores.primario },
  btnPrimarioTxt: { color: Colores.blanco, fontWeight: "bold", fontSize: 15 },
  btnPeligro: { borderWidth: 2, borderColor: Colores.peligro },
  btnPeligroTxt: { color: Colores.peligro, fontWeight: "bold", fontSize: 15 },
});