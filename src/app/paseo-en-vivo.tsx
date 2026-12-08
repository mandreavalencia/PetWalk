import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import MapaPaseo from "../components/MapaPaseo";
import { Colores } from "../constants/colores";
import { EnVivo, getEnVivo } from "../services/liveService";
import { formatDistancia, formatTiempo } from "../services/walkService";

export default function PaseoEnVivoScreen() {
  const router = useRouter();
  const { requestId, petName, walkerName } = useLocalSearchParams<{
    requestId?: string;
    petName?: string;
    walkerName?: string;
  }>();

  const [vivo, setVivo] = useState<EnVivo | null>(null);
  const [recibidoEn, setRecibidoEn] = useState(Date.now());
  const [cargado, setCargado] = useState(false);
  const [visto, setVisto] = useState(false);
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    if (!requestId) return;
    let activo = true;

    const cargar = async () => {
      const v = await getEnVivo(requestId);
      if (!activo) return;
      setVivo(v);
      setRecibidoEn(Date.now());
      if (v) setVisto(true);
      setCargado(true);
    };

    cargar();
    const consulta = setInterval(cargar, 4000); // se actualiza sola cada 4 segundos
    const reloj = setInterval(() => setAhora(Date.now()), 1000);

    return () => {
      activo = false;
      clearInterval(consulta);
      clearInterval(reloj);
    };
  }, [requestId]);

  if (!cargado) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={Colores.primario} />
      </View>
    );
  }

  if (!vivo) {
    return (
      <View style={styles.centro}>
        <Stack.Screen options={{ title: "Paseo en vivo" }} />
        <Text style={styles.emoji}>{visto ? "🎉" : "⏳"}</Text>
        <Text style={styles.mensaje}>
          {visto
            ? `¡El paseo de ${petName ?? "tu mascota"} terminó!`
            : "El paseo todavía no ha comenzado."}
        </Text>
        <Text style={styles.ayuda}>
          {visto
            ? "Puedes ver el recorrido completo en el historial."
            : "Esta pantalla se actualiza sola cuando empiece."}
        </Text>
        {visto && (
          <TouchableOpacity style={styles.boton} onPress={() => router.replace("/historial")}>
            <Text style={styles.textoBoton}>Ver historial</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // Los tiempos vienen del servidor; solo se suma lo que pasó desde que llegaron
  const delta = Math.max(0, Math.floor((ahora - recibidoEn) / 1000));
  const transcurrido = Math.floor(vivo.transcurridoSeg) + delta;
  const hace = Math.floor(vivo.sinNovedadSeg) + delta;

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <Stack.Screen options={{ title: "Paseo en vivo" }} />
      <View style={styles.contenido}>
        <View style={styles.cabecera}>
          <Text style={styles.titulo}>
            🦮 {walkerName || "Tu paseador"} está paseando a {vivo.petName}
          </Text>
          <View style={styles.chip}>
            <Text style={styles.chipTexto}>🔴 En vivo</Text>
          </View>
        </View>

        <MapaPaseo ruta={vivo.ruta} modo="vivo" />

        <View style={styles.fila}>
          <View style={styles.dato}>
            <Text style={styles.datoEtiqueta}>Tiempo</Text>
            <Text style={styles.datoValor}>{formatTiempo(transcurrido)}</Text>
          </View>
          <View style={styles.dato}>
            <Text style={styles.datoEtiqueta}>Distancia</Text>
            <Text style={styles.datoValor}>{formatDistancia(vivo.distanciaM)}</Text>
          </View>
        </View>

        <Text style={styles.ayuda}>Última actualización: hace {hace} s</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, alignItems: "center", padding: 20, backgroundColor: Colores.fondo },
  contenido: { width: "100%", maxWidth: 420, gap: 14 },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: Colores.fondo,
    gap: 12,
  },
  emoji: { fontSize: 52 },
  mensaje: { fontSize: 20, fontWeight: "bold", color: Colores.primario, textAlign: "center" },
  ayuda: { fontSize: 14, color: Colores.textoSuave, textAlign: "center" },
  cabecera: { gap: 8 },
  titulo: { fontSize: 17, fontWeight: "bold", color: Colores.texto },
  chip: {
    alignSelf: "flex-start",
    backgroundColor: "#F8D7D3",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  chipTexto: { color: Colores.peligro, fontWeight: "700", fontSize: 13 },
  fila: { flexDirection: "row", gap: 12 },
  dato: {
    flex: 1,
    backgroundColor: Colores.tarjeta,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colores.borde,
    padding: 14,
  },
  datoEtiqueta: { fontSize: 13, color: Colores.textoApagado },
  datoValor: { fontSize: 24, fontWeight: "bold", color: Colores.primario, marginTop: 4 },
  boton: {
    backgroundColor: Colores.primario,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 15,
    marginTop: 8,
  },
  textoBoton: { color: Colores.blanco, fontSize: 16, fontWeight: "bold" },
});