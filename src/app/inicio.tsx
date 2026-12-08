import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colores } from "../constants/colores";
import { getCurrentUser, logout, User } from "../services/authService";
import { getEnVivoPropietario } from "../services/liveService";
import { getSolicitudesPaseador, getSolicitudesPropietario } from "../services/requestService";

type OpcionProps = {
  titulo: string;
  ayuda: string;
  onPress?: () => void;
  destacada?: boolean;
};

function Opcion({ titulo, ayuda, onPress, destacada }: OpcionProps) {
  const activa = !!onPress;
  return (
    <TouchableOpacity
      style={[styles.boton, destacada && styles.botonVivo, !activa && styles.botonInactivo]}
      activeOpacity={0.8}
      disabled={!activa}
      onPress={onPress}
    >
      <Text style={styles.textoBoton}>{titulo}</Text>
      <Text style={styles.textoAyuda}>{activa ? ayuda : "Próximamente"}</Text>
    </TouchableOpacity>
  );
}

type Vivo = { requestId: string; petName: string; walkerName: string };

export default function InicioScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [pendientes, setPendientes] = useState(0);
  const [vivo, setVivo] = useState<Vivo | null>(null);

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      let timer: ReturnType<typeof setInterval> | null = null;

      const cargar = async (u: User) => {
        if (u.tipo === "paseador") {
          const lista = await getSolicitudesPaseador(u.id);
          if (activo) setPendientes(lista.filter((s) => s.estado === "pendiente").length);
        } else {
          const [sol, vivos] = await Promise.all([
            getSolicitudesPropietario(u.id),
            getEnVivoPropietario(),
          ]);
          if (!activo) return;
          const v = vivos[0];
          if (v) {
            const s = sol.find((x) => x.id === v.requestId);
            setVivo({ requestId: v.requestId, petName: v.petName, walkerName: s?.walkerName ?? "" });
          } else {
            setVivo(null);
          }
        }
      };

      (async () => {
        const u = await getCurrentUser();
        if (!u) {
          router.replace("/login");
          return;
        }
        if (!activo) return;
        setUser(u);
        await cargar(u);
        timer = setInterval(() => {
          cargar(u);
        }, 5000);
      })();

      return () => {
        activo = false;
        if (timer) clearInterval(timer);
      };
    }, []),
  );

  const cerrarSesion = async () => {
    await logout();
    router.replace("/login");
  };

  if (!user) return null;

  const esPaseador = user.tipo === "paseador";

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <View style={styles.contenido}>
        <Text style={styles.icono}>{esPaseador ? "🦮" : "🐶"}</Text>
        <Text style={styles.titulo}>¡Hola, {user.nombre}!</Text>
        <Text style={styles.subtitulo}>
          Cuenta de {esPaseador ? "paseador" : "propietario"}
        </Text>

        {esPaseador ? (
          <Opcion
            titulo="📨 Solicitudes y paseos"
            ayuda={
              pendientes > 0
                ? `Tienes ${pendientes} pendiente${pendientes === 1 ? "" : "s"}`
                : "Acepta solicitudes e inicia paseos"
            }
            onPress={() => router.push("/solicitudes" as any)}
          />
        ) : (
          <>
            {vivo && (
              <Opcion
                destacada
                titulo="🔴 Ver paseo en vivo"
                ayuda={`${vivo.petName} está de paseo ahora`}
                onPress={() =>
                  router.push({
                    pathname: "/paseo-en-vivo" as any,
                    params: {
                      requestId: vivo.requestId,
                      petName: vivo.petName,
                      walkerName: vivo.walkerName,
                    },
                  })
                }
              />
            )}
            <Opcion
              titulo="🐶 Mis mascotas"
              ayuda="Registra y administra tus mascotas"
              onPress={() => router.push("/mascotas")}
            />
            <Opcion
              titulo="🦮 Paseos y solicitudes"
              ayuda="Pide un paseo y consulta su estado"
              onPress={() => router.push("/solicitudes" as any)}
            />
          </>
        )}

        <Opcion
          titulo="📍 Historial de paseos"
          ayuda="Consulta los recorridos"
          onPress={() => router.push("/historial")}
        />

        <Opcion
          titulo="👤 Mi perfil"
          ayuda="Consulta y edita tus datos"
          onPress={() => router.push("/perfil" as any)}
        />

        <TouchableOpacity style={styles.botonSalir} activeOpacity={0.8} onPress={cerrarSesion}>
          <Text style={styles.textoSalir}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexGrow: 1,
    backgroundColor: Colores.fondo,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  contenido: { width: "100%", maxWidth: 420 },
  icono: { fontSize: 56, textAlign: "center", marginBottom: 8 },
  titulo: {
    fontSize: 30,
    fontWeight: "bold",
    color: Colores.primario,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitulo: {
    fontSize: 16,
    color: Colores.textoSuave,
    textAlign: "center",
    marginBottom: 32,
  },
  boton: {
    backgroundColor: Colores.primario,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 15,
    marginBottom: 12,
  },
  botonVivo: { backgroundColor: Colores.peligro },
  botonInactivo: { backgroundColor: Colores.gris },
  textoBoton: {
    color: Colores.blanco,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
  },
  textoAyuda: {
    color: Colores.fondoClaro,
    textAlign: "center",
    fontSize: 13,
    marginTop: 3,
  },
  botonSalir: {
    borderWidth: 2,
    borderColor: Colores.primario,
    paddingVertical: 14,
    borderRadius: 15,
    marginTop: 18,
  },
  textoSalir: {
    color: Colores.primario,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
  },
});