# 🐾 PetWalk

Aplicación móvil para organizar y seguir los paseos de mascotas de forma segura y confidencial. El **propietario elige al paseador** de confianza y puede ver el recorrido de su mascota en vivo.

## ✨ Funcionalidades

**Propietario**
- Registra y administra a sus mascotas.
- Elige a un paseador y le envía una **solicitud de paseo**.
- Consulta el estado de cada solicitud (pendiente, aceptada, rechazada, cancelada o finalizada).
- Ve el **paseo en vivo** en el mapa mientras su mascota pasea.
- Consulta el historial y el detalle de los recorridos anteriores.

**Paseador**
- Recibe las solicitudes dirigidas a él y las **acepta o rechaza**.
- Inicia el paseo desde una solicitud aceptada: la app activa el GPS, marca el **punto de inicio**, dibuja la **ruta** mientras camina y marca el **punto final**.
- Al finalizar, se calcula la duración y la distancia, y el paseo queda guardado.
- Consulta su historial de paseos.

**Para los dos:** registro e inicio de sesión por rol, y perfil editable.

## 🔒 Confidencialidad

- El paseador **solo ve las mascotas de las solicitudes que le enviaron**, nunca las de otros propietarios.
- El propietario solo ve a su paseador y solo durante el paseo; los datos en vivo se eliminan al finalizar.
- Estas reglas están en la base de datos (seguridad por filas de Supabase), no solo en la interfaz.

## 📲 Descargar la app (Android)

👉 **[Descargar PetWalk v1.1 (APK)](ENLACE-DE-LA-RELEASE)**

1. Abre el enlace desde un celular Android y descarga el `.apk`.
2. Android pedirá permiso para instalar apps de origen desconocido: actívalo.
3. Instala y abre PetWalk. Si tienes una versión anterior, desinstálala primero.

> Solo funciona en Android. Requiere internet y GPS activado.

## 👤 Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Propietario | [michell16@gmail.com] | [123456] |
| Paseador | [yaira@gmail.com] | [123456] |

La cuenta de propietario ya tiene una mascota registrada. Para probar con otra cuenta, puedes registrarte con cualquier correo; en este entorno de pruebas la confirmación del correo es automática.

## 🎬 Recorrido de demostración

Conviene tener dos celulares, o un celular y un navegador, para ver a los dos roles a la vez.

1. **Propietario:** inicia sesión. En la pantalla de inicio toca **Propietario** → **"¿Ya tienes cuenta? Inicia sesión"** y entra con la cuenta de prueba.
2. Toca **Paseos y solicitudes** → **+ Solicitar un paseo**, elige la mascota y al paseador, y envía.
3. **Paseador:** entra con su cuenta (**Paseador** → **"¿Ya tienes cuenta? Inicia sesión"**). En **Solicitudes y paseos** toca **Aceptar**.
4. En la misma tarjeta toca **🦮 Iniciar paseo** y acepta el permiso de ubicación.
   - Con GPS real: camina unos 50 a 100 metros al aire libre.
   - Sin salir a caminar: toca **🧪 Simular recorrido**, que genera una caminata de demostración (la app lo avisa en pantalla).
5. **Propietario:** en el inicio aparece **🔴 Ver paseo en vivo**. Toca para ver el mapa con la ruta y las estadísticas actualizándose.
6. **Paseador:** toca **Finalizar paseo**. Se muestra el resumen con duración, distancia y punto final.
7. En **Historial de paseos** (ambos roles) se consulta el recorrido anterior y su detalle en el mapa.

## 🛠️ Tecnologías

- **React Native + Expo** (TypeScript) con **Expo Router**
- **Supabase**: autenticación, base de datos PostgreSQL y reglas de seguridad por filas
- **OpenStreetMap + Leaflet** (dentro de un WebView) para el mapa, sin costo
- **expo-location** para el GPS

## 🗄️ Base de datos

| Tabla | Contenido |
|---|---|
| `profiles` | Usuarios: nombre, correo, tipo (propietario o paseador), teléfono y zona |
| `pets` | Mascotas de cada propietario |
| `walk_requests` | Solicitudes de paseo y su estado |
| `walks` | Paseos realizados: fecha, duración, distancia y ruta |
| `walk_live` | Paseo en curso, visible solo para el propietario y el paseador |

## 📁 Estructura del proyecto

```
src
├── app          Pantallas (inicio, login, registro, mascotas, solicitudes, paseo, historial, perfil…)
├── components   Mapa del paseo (celular y web)
├── services     Acceso a datos: auth, mascotas, solicitudes, paseos y paseo en vivo
├── lib          Conexión con Supabase
└── constants    Colores
```

## 💻 Ejecutar en desarrollo

**Requisitos:** [Node.js](https://nodejs.org) (LTS) y la app **Expo Go** o un emulador de Android.

1. Clona el repositorio e instala las dependencias:
   ```bash
   git clone [https://github.com/mandreavalencia/PetWalk]
   cd PetWalk
   npm install
   ```
2. Crea un archivo `.env` en la raíz, junto a `package.json` (sin comillas):
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
   ```
3. Inicia la app y escanea el QR con Expo Go:
   ```bash
   npx expo start -c
   ```
   Si no conecta, usa `npx expo start --tunnel -c`.

El proyecto de Supabase necesita las tablas descritas arriba, con sus políticas de seguridad.

## ⚠️ Notas

- El **modo "Simular recorrido"** es solo de demostración.
- El mapa necesita internet para cargar.
- Para publicar la app de forma real, habría que reactivar la confirmación de correo y guardar las fotos de las mascotas en un almacenamiento en línea.

## 👥 Equipo

[MICHELL ANDREA VALENCIA HURTADO] 