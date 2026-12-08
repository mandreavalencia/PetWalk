import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack>
        <Stack.Screen
          name="historial"
          options={{ title: "Historial de paseos" }}
        />
        <Stack.Screen name="perfil" options={{ title: "Mi perfil" }} />
        <Stack.Screen
          name="paseo"
          options={{
            title: "Paseo en curso",
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="paseo-resumen"
          options={{
            title: "Resumen del paseo",
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="solicitar-paseo"
          options={{ title: "Solicitar paseo" }}
        />
        <Stack.Screen
          name="paseo-en-vivo"
          options={{ title: "Paseo en vivo" }}
        />
        <Stack.Screen name="solicitudes" options={{ title: "Solicitudes" }} />
        <Stack.Screen
          name="paseo-detalle"
          options={{ title: "Detalle del paseo" }}
        />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ title: "Registro" }} />
        <Stack.Screen name="inicio" options={{ headerShown: false }} />
        <Stack.Screen name="mascotas" options={{ title: "Mis mascotas" }} />
        <Stack.Screen name="mascota-form" options={{ title: "Mascota" }} />
      </Stack>
    </ThemeProvider>
  );
}
