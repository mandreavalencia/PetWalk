import { createElement, useEffect, useRef } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { Coord } from "../services/walkService";
import { mapaHtml } from "./mapaHtml";

type Props = {
  ruta: Coord[];
  modo?: "vivo" | "resumen";
  style?: ViewStyle;
};

export default function MapaPaseo({ ruta, modo = "vivo", style }: Props) {
  const ref = useRef<any>(null);

  const enviar = () => {
    const w = ref.current?.contentWindow;
    if (w && w.actualizar && ruta.length > 0) w.actualizar(ruta, modo);
  };

  useEffect(enviar, [ruta, modo]);

  return (
    <View style={[styles.caja, style]}>
      {createElement("iframe", {
        ref,
        srcDoc: mapaHtml,
        onLoad: enviar,
        title: "Mapa del paseo",
        style: { border: 0, width: "100%", height: "100%" },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { height: 340, borderRadius: 15, overflow: "hidden" },
});
