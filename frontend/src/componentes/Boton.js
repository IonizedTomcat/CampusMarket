// Boton principal / secundario / peligro con estados de carga
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

const VARIANTES = {
  primario: "bg-marca-600",
  secundario: "bg-white border border-slate-300",
  acento: "bg-acento",
  peligro: "bg-peligro",
  fantasma: "bg-slate-100"
};

const TEXTO = {
  primario: "text-white",
  secundario: "text-slate-700",
  acento: "text-white",
  peligro: "text-white",
  fantasma: "text-slate-700"
};

export default function Boton({
  titulo,
  onPress,
  variante = "primario",
  cargando = false,
  deshabilitado = false,
  icono: Icono,
  className = ""
}) {
  const inactivo = deshabilitado || cargando;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={inactivo}
      activeOpacity={0.8}
      className={`flex-row items-center justify-center gap-2 rounded-xl px-4 py-3.5 ${
        VARIANTES[variante]
      } ${inactivo ? "opacity-50" : ""} ${className}`}
    >
      {cargando ? (
        <ActivityIndicator color={variante === "secundario" ? "#0f3d5e" : "#ffffff"} />
      ) : (
        <View className="flex-row items-center gap-2">
          {Icono ? <Icono size={18} color={variante === "secundario" ? "#0f3d5e" : "#fff"} /> : null}
          <Text className={`text-[15px] font-bold ${TEXTO[variante]}`}>{titulo}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
