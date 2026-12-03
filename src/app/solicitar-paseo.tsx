import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colores } from "../constants/colores";
import { getCurrentUser, User } from "../services/authService";
import { getPets, Pet } from "../services/petService";
import { crearSolicitud, getPaseadores, Paseador } from "../services/requestService";

export default function SolicitarPaseoScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [pets, setPets] = useState<Pet[]>([]);
  const [paseadores, setPaseadores] = useState<Paseador[]>([]);
  const [petSel, setPetSel] = useState<string | null>(null);
  const [walkerSel, setWalkerSel] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cargado, setCargado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const u = await getCurrentUser();
        if (!u) {
          router.replace("/login");
          return;
        }
        setUser(u);
        const [lp, lw] = await Promise.all([getPets(u.id), getPaseadores()]);
        setPets(lp);
        setPaseadores(lw);
        setPetSel((prev) => (prev && lp.some((p) => p.id === prev) ? prev : lp[0]?.id ?? null));
        setCargado(true);
      })();
    }, [])
  );

  const enviar = async () => {
    setError("");
    if (!user) return;
    if (!petSel) return setError("Elige la mascota.");
    if (!walkerSel) return setError("Elige un paseador.");

    setEnviando(true);
    const r = await crearSolicitud(user.id, walkerSel, petSel, nota);
    setEnviando(false);

    if (!r.ok) return setError(r.error ?? "No se pudo enviar la solicitud.");
    router.replace("/solicitudes" as any);
  };

  if (cargado && pets.length === 0) {
    return (
      <View style={styles.centro}>
        <Text style={styles.vacio}>Primero registra a tu mascota 🐾</Text>
        <TouchableOpacity style={styles.boton} onPress={() => router.replace("/mascotas")}>
          <Text style={styles.textoBoton}>Ir a Mis mascotas</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      <View style={styles.contenido}>
        <Text style={styles.seccion}>1. Elige tu mascota</Text>
        {pets.map((p) => {
          const activa = p.id === petSel;
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.tarjeta, activa && styles.tarjetaActiva]}
              activeOpacity={0.8}
              onPress={() => setPetSel(p.id)}
            >
              <Text style={styles.emoji}>🐶</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.nombre}>{p.name}</Text>
                <Text style={styles.detalle}>
                  {p.species}
                  {p.breed ? ` · ${p.breed}` : ""}
                </Text>
              </View>
              <Text style={styles.radio}>{activa ? "●" : "○"}</Text>
            </TouchableOpacity>
          );
        })}

        <Text style={styles.seccion}>2. Elige al paseador</Text>
        {cargado && paseadores.length === 0 ? (
          <Text style={styles.detalle}>Todavía no hay paseadores registrados.</Text>
        ) : (
          paseadores.map((w) => {
            const activa = w.id === walkerSel;
            return (
              <TouchableOpacity
                key={w.id}
                style={[styles.tarjeta, activa && styles.tarjetaActiva]}
                activeOpacity={0.8}
                onPress={() => setWalkerSel(w.id)}
              >
                <Text style={styles.emoji}>🦮</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{w.nombre}</Text>
                  <Text style={styles.detalle}>Zona: {w.zona || "sin indicar"}</Text>
                </View>
                <Text style={styles.radio}>{activa ? "●" : "○"}</Text>
              </TouchableOpacity>
            );
          })
        )}

        <Text style={styles.seccion}>3. Nota para el paseador (opcional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Horario, indicaciones, cuidados…"
          value={nota}
          onChangeText={setNota}
          multiline
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.boton, enviando && styles.botonInactivo]}
          activeOpacity={0.8}
          onPress={enviar}
          disabled={enviando}
        >
          <Text style={styles.textoBoton}>{enviando ? "Enviando…" : "Enviar solicitud"}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, alignItems: "center", padding: 20, backgroundColor: Colores.fondo },
  contenido: { width: "100%", maxWidth: 420 },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: Colores.fondo,
    gap: 16,
  },
  vacio: { textAlign: "center", color: Colores.textoApagado, fontSize: 16 },
  seccion: { fontSize: 17, fontWeight: "bold", color: Colores.texto, marginTop: 18, marginBottom: 10 },
  tarjeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: Colores.tarjeta,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colores.borde,
  },
  tarjetaActiva: { borderColor: Colores.primario, borderWidth: 3 },
  emoji: { fontSize: 28 },
  nombre: { fontSize: 17, fontWeight: "bold", color: Colores.texto },
  detalle: { fontSize: 13, color: Colores.textoSuave, marginTop: 2 },
  radio: { fontSize: 22, color: Colores.primario },
  input: {
    backgroundColor: Colores.tarjeta,
    borderWidth: 1,
    borderColor: Colores.borde,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: "top",
  },
  error: { color: Colores.peligro, textAlign: "center", marginTop: 14 },
  boton: {
    backgroundColor: Colores.primario,
    padding: 16,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 22,
  },
  botonInactivo: { backgroundColor: Colores.gris },
  textoBoton: { color: Colores.blanco, fontSize: 17, fontWeight: "bold" },
});