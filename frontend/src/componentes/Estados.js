// Estados vacios, de carga y de error (reutilizados en todas las pantallas)
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Boton from "./Boton";

export function Cargando({ texto = "Cargando…" }) {
  return (
    <View className="flex-1 items-center justify-center py-16">
      <ActivityIndicator size="large" color="#0f3d5e" />
      <Text className="mt-3 text-sm text-slate-500">{texto}</Text>
    </View>
  );
}

export function Vacio({ titulo, mensaje, icono = "file-tray-outline", accion, onAccion }) {
  return (
    <View className="items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12">
      <Ionicons name={icono} size={44} color="#94a3b8" />
      <Text className="mt-3 text-center text-base font-bold text-slate-700">{titulo}</Text>
      {mensaje ? (
        <Text className="mt-1 text-center text-sm text-slate-500">{mensaje}</Text>
      ) : null}
      {accion ? (
        <View className="mt-4 w-full">
          <Boton titulo={accion} onPress={onAccion} variante="secundario" />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorVista({ mensaje, onReintentar }) {
  return (
    <View className="items-center justify-center rounded-2xl border border-peligro/30 bg-peligro/5 px-6 py-10">
      <Ionicons name="cloud-offline-outline" size={44} color="#dc2626" />
      <Text className="mt-3 text-center text-sm font-semibold text-peligro">{mensaje}</Text>
      {onReintentar ? (
        <TouchableOpacity onPress={onReintentar} className="mt-4 rounded-lg bg-slate-100 px-5 py-2.5">
          <Text className="text-sm font-bold text-slate-700">Reintentar</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
