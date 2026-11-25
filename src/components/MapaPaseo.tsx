import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { WebView } from "react-native-webview";
import { Coord } from "../services/walkService";
import { mapaHtml } from "./mapaHtml";

type Props = {
  ruta: Coord[];
  modo?: "vivo" | "resumen";
  style?: ViewStyle;
};

export default function MapaPaseo({ ruta, modo = "vivo", style }: Props) {
  const webRef = useRef<WebView>(null);
  const [listo, setListo] = useState(false);

  // Cada vez que llega un punto nuevo, se lo enviamos al mapa
  useEffect(() => {
    if (!listo || ruta.length === 0) return;
    webRef.current?.injectJavaScript(
      `if (window.actualizar) { window.actualizar(${JSON.stringify(ruta)}, ${JSON.stringify(modo)}); } true;`
    );
  }, [listo, ruta, modo]);

  return (
    <View style={[styles.caja, style]}>
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html: mapaHtml, baseUrl: "https://petwalk.example.com" }}
        onLoadEnd={() => setListo(true)}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { height: 340, borderRadius: 15, overflow: "hidden" },
  web: { flex: 1, backgroundColor: "transparent" },
});