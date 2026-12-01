# 🐾 PetWalk

Aplicación móvil para organizar y seguir los paseos de mascotas de forma más segura.

## ¿Qué hace?

- **Propietario:** registra a sus mascotas y consulta los paseos que se han hecho con ellas, con el recorrido en el mapa.
- **Paseador:** elige la mascota, inicia el paseo y la app registra su ubicación, marca el inicio, dibuja la ruta y marca el final. Al terminar calcula tiempo y distancia.
- **Historial:** cada paseo queda guardado y se puede consultar después.

## Descargar la app (Android)

👉 [Descargar el APK](https://github.com/mandreavalencia/PetWalk/releases/tag/v1.0)

1. Abre el enlace desde un celular Android.
2. Descarga el archivo `.apk`.
3. Android pedirá permiso para instalar apps de origen desconocido: actívalo.
4. Instala y abre PetWalk.

> El APK solo funciona en Android.

## Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Propietario | [michell16@gmail.com] | [123456] |
| Paseador | [yaira@gmail.com] | [123456] |

## Recorrido de demostración

1. En la pantalla de inicio toca **Paseador** y luego **"¿Ya tienes cuenta? Inicia sesión"**. Entra con el usuario paseador.
2. Toca **Iniciar paseo**, elige la mascota y confirma. Acepta el permiso de ubicación.
3. Camina unos 50 a 100 metros al aire libre: verás tu ubicación, el punto de inicio y la ruta dibujándose.
4. Toca **Finalizar paseo** para ver el resumen con duración, distancia y punto final.
5. En **Historial de paseos** consulta los recorridos anteriores y abre uno para ver su mapa.
6. Cierra sesión y entra con el usuario propietario para ver **Mis mascotas** y **Paseos de mis mascotas**.

Requiere internet, GPS activado y mantener la pantalla encendida durante el paseo.

## Tecnologías

- React Native con Expo (TypeScript) y Expo Router
- Supabase (autenticación y base de datos)
- OpenStreetMap con Leaflet (mapa)
- expo-location (GPS)

## Ejecutar en desarrollo

```bash
npm install
```

Crea un archivo `.env` en la raíz con tus datos de Supabase:

```
EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
```

Luego:

```bash
npx expo start -c
```

## Equipo

[MICHELL ANDREA VALENCIA HURTADO]