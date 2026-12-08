import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapaPaseo from "../components/MapaPaseo";
import { Colores } from "../constants/colores";
import { getCurrentUser, getUserById } from "../services/authService";
import { publicarEnVivo, terminarEnVivo } from "../services/liveService";
import { getPets } from "../services/petService";
import { cambiarEstado } from "../services/requestService";
import {
  Coord,
  distanciaEntre,
  formatDistancia,
  formatTiempo,
  saveWalk,
  Walk,
} from "../services/walkService";

export default function PaseoScreen() {
  const router = useRouter();
  const { petId, ownerId, requestId } = useLocalSearchParams<{
    petId?: string;
    ownerId?: string;
    requestId?: string;
  }>();

  const [petName, setPetName] = useState("");
  const [ruta, setRuta] = useState<Coord[]>([]);
  const [segundos, setSegundos] = useState(0);
  const [distancia, setDistancia] = useState(0);
  const [estado, setEstado] = useState<"cargando" | "activo" | "error">("cargando");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState("");
  const [simulando, setSimulando] = useState(false);
  const [avisoVivo, setAvisoVivo] = useState("");

  const userIdRef = useRef("");
  const ownerNameRef = useRef("");
  const petNameRef = useRef("");
  const inicioRef = useRef(Date.now());
  const rutaRef = useRef<Coord[]>([]);
  const distRef = useRef(0);
  const subRef = useRef<Location.LocationSubscription | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const detener = () => {
    subRef.current?.remove();
    subRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    if (liveRef.current) clearInterval(liveRef.current);
    if (simRef.current) clearInterval(simRef.current);
    timerRef.current = null;
    liveRef.current = null;
    simRef.current = null;
  };

  const agregarPunto = (p: Coord) => {
    const ultimo = rutaRef.current[rutaRef.current.length - 1];
    if (ultimo) distRef.current += distanciaEntre(ultimo, p);
    rutaRef.current = [...rutaRef.current, p];
    setRuta(rutaRef.current);
    setDistancia(distRef.current);
  };

  const fallar = (mensaje: string) => {
    setError(mensaje);
    setEstado("error");
  };

  // Envía la posición actual para que el propietario la vea en vivo
  const publicar = async () => {
    if (!requestId || rutaRef.current.length === 0) return;
    const r = await publicarEnVivo({
      requestId,
      walkerId: userIdRef.current,
      ownerId: ownerId ?? "",
      petName: petNameRef.current,
      ruta: rutaRef.current,
      distanciaM: distRef.current,
    });
    setAvisoVivo(r.ok ? "" : "El propietario no puede ver el paseo en vivo: " + (r.error ?? "error desconocido"));
  };

  useEffect(() => {
    let cancelado = false;

    (async () => {
      if (!requestId) {
        fallar("Este paseo debe iniciarse desde una solicitud aceptada. Entra a Solicitudes y toca Iniciar paseo.");
        return;
      }

      const user = await getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      userIdRef.current = user.id;

      // Datos de la mascota y de su dueño
      const pets = await getPets(ownerId ?? "");
      const nombre = pets.find((p) => p.id === petId)?.name ?? "tu mascota";
      petNameRef.current = nombre;
      setPetName(nombre);
      ownerNameRef.current = (await getUserById(ownerId ?? ""))?.nombre ?? "";

      try {
        // 1. Pedir permiso de ubicación
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          fallar(
            "Necesitamos el permiso de ubicación para registrar el paseo. Actívalo en los ajustes del celular."
          );
          return;
        }

        // 2. Revisar que el GPS esté encendido
        const gpsActivo = await Location.hasServicesEnabledAsync();
        if (!gpsActivo) {
          fallar("El GPS está apagado. Enciéndelo e inténtalo de nuevo.");
          return;
        }

        // 3. Obtener la ubicación actual (punto de inicio)
        const inicial = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (cancelado) return;
        inicioRef.current = Date.now();
        agregarPunto({
          latitude: inicial.coords.latitude,
          longitude: inicial.coords.longitude,
        });

        // 4. Seguir la ubicación mientras camina
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 2000 },
          (loc) => {
            // Ignora lecturas muy imprecisas
            if (loc.coords.accuracy && loc.coords.accuracy > 50) return;
            agregarPunto({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            });
          }
        );
        if (cancelado) {
          sub.remove();
          return;
        }
        subRef.current = sub;

        // 5. Cronómetro
        timerRef.current = setInterval(() => {
          setSegundos(Math.floor((Date.now() - inicioRef.current) / 1000));
        }, 1000);

        // 6. Paseo en vivo para el propietario
        publicar();
        liveRef.current = setInterval(publicar, 5000);

        setEstado("activo");
      } catch {
        fallar(
          "No se pudo obtener la ubicación. Revisa que el GPS esté activado e inténtalo de nuevo."
        );
      }
    })();

    return () => {
      cancelado = true;
      detener();
    };
  }, []);

  // Evita salir del paseo con el botón "atrás" de Android
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  // MODO DEMOSTRACIÓN: recorre un cuadrado de unos 90 m alrededor del punto actual
  const simular = () => {
    if (simulando || estado !== "activo") return;
    const base = rutaRef.current[rutaRef.current.length - 1];
    if (!base) return;

    subRef.current?.remove(); // se detiene el GPS real mientras dura la simulación
    subRef.current = null;
    setSimulando(true);

    const paso = 0.000013; // cerca de 1,5 m por segundo (caminata)
    const pasoLon = paso / Math.cos((base.latitude * Math.PI) / 180);
    let pos: Coord = { ...base };
    let n = 0;

    simRef.current = setInterval(() => {
      const lado = Math.floor(n / 60) % 4;
      if (lado === 0) pos = { ...pos, latitude: pos.latitude + paso };
      else if (lado === 1) pos = { ...pos, longitude: pos.longitude + pasoLon };
      else if (lado === 2) pos = { ...pos, latitude: pos.latitude - paso };
      else pos = { ...pos, longitude: pos.longitude - pasoLon };
      n++;
      agregarPunto(pos);
    }, 1000);
  };

  const finalizar = async () => {
    if (guardando) return;
    setGuardando(true);
    setErrorGuardar("");
    detener();

    const fin = Date.now();
    const walk: Omit<Walk, "id"> = {
      userId: userIdRef.current,
      petId: petId ?? "",
      petName,
      ownerId: ownerId ?? "",
      ownerName: ownerNameRef.current,
      requestId: requestId ?? "",
      inicio: inicioRef.current,
      fin,
      duracionSeg: Math.floor((fin - inicioRef.current) / 1000),
      distanciaM: distRef.current,
      ruta: rutaRef.current,
    };

    const r = await saveWalk(userIdRef.current, walk);
    if (!r.ok || !r.id) {
      // El recorrido sigue en memoria: al tocar de nuevo se reintenta
      setGuardando(false);
      setErrorGuardar(r.error ?? "No se pudo guardar el paseo. Inténtalo de nuevo.");
      return;
    }

    if (requestId) {
      await cambiarEstado(requestId, "finalizada");
      await terminarEnVivo(requestId);
    }

    router.replace({ pathname: "/paseo-resumen", params: { id: r.id } });
  };

  if (estado === "error") {
    return (
      <View style={styles.centro}>
        <Text style={styles.emoji}>📍</Text>
        <Text style={styles.error}>{error}</Text>
        <TouchableOpacity style={styles.boton} onPress={() => router.back()}>
          <Text style={styles.textoBoton}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (estado === "cargando") {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={Colores.primario} />
        <Text style={styles.cargando}>Obteniendo tu ubicación…</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <View style={styles.contenido}>
        <Text style={styles.titulo}>🐶 Paseando con {petName}</Text>

        {simulando ? (
          <Text style={styles.aviso}>🧪 Modo demostración: recorrido simulado</Text>
        ) : null}

        {avisoVivo ? <Text style={styles.avisoVivo}>{avisoVivo}</Text> : null}

        <MapaPaseo ruta={ruta} modo="vivo" />

        <View style={styles.fila}>
          <View style={styles.dato}>
            <Text style={styles.datoEtiqueta}>Tiempo</Text>
            <Text style={styles.datoValor}>{formatTiempo(segundos)}</Text>
          </View>
          <View style={styles.dato}>
            <Text style={styles.datoEtiqueta}>Distancia</Text>
            <Text style={styles.datoValor}>{formatDistancia(distancia)}</Text>
          </View>
        </View>

        {errorGuardar ? <Text style={styles.errorGuardar}>{errorGuardar}</Text> : null}

        {!simulando && (
          <TouchableOpacity style={styles.botonSecundario} activeOpacity={0.8} onPress={simular}>
            <Text style={styles.textoSecundario}>🧪 Simular recorrido (demostración)</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.boton, styles.botonFinalizar]}
          activeOpacity={0.8}
          onPress={finalizar}
          disabled={guardando}
        >
          <Text style={styles.textoBoton}>
            {guardando ? "Guardando…" : "Finalizar paseo"}
          </Text>
        </TouchableOpacity>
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
  },
  emoji: { fontSize: 48, marginBottom: 12 },
  cargando: { marginTop: 14, color: Colores.textoSuave, fontSize: 16 },
  error: { color: Colores.peligro, textAlign: "center", fontSize: 16, marginBottom: 24 },
  errorGuardar: { color: Colores.peligro, textAlign: "center", fontSize: 14 },
  titulo: { fontSize: 17, fontWeight: "bold", color: Colores.texto },
  aviso: {
    backgroundColor: Colores.ambar,
    color: Colores.ambarTexto,
    fontWeight: "600",
    textAlign: "center",
    padding: 10,
    borderRadius: 12,
    overflow: "hidden",
  },
  avisoVivo: {
    backgroundColor: "#F8D7D3",
    color: Colores.peligro,
    textAlign: "center",
    fontSize: 13,
    padding: 10,
    borderRadius: 12,
    overflow: "hidden",
  },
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
  boton: { backgroundColor: Colores.primario, padding: 16, borderRadius: 15, alignItems: "center" },
  botonFinalizar: { backgroundColor: Colores.peligro },
  botonSecundario: {
    borderWidth: 2,
    borderColor: Colores.primario,
    paddingVertical: 12,
    borderRadius: 15,
    alignItems: "center",
  },
  textoSecundario: { color: Colores.primario, fontSize: 15, fontWeight: "bold" },
  textoBoton: { color: Colores.blanco, fontSize: 17, fontWeight: "bold" },
});