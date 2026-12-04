// Encabezado de pantalla con titulo, subtitulo y boton de accion
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function Encabezado({ titulo, subtitulo, icono, onAccion, textoAccion }) {
  return (
    <View className="mb-4 flex-row items-end justify-between">
      <View className="flex-1 pr-3">
        <Text className="text-[22px] font-extrabold text-slate-800">{titulo}</Text>
        {subtitulo ? (
          <Text className="mt-0.5 text-[13px] text-slate-500">{subtitulo}</Text>
        ) : null}
      </View>
      {onAccion ? (
        <TouchableOpacity
          onPress={onAccion}
          className="flex-row items-center gap-1.5 rounded-full bg-marca-600 px-3.5 py-2"
        >
          <Ionicons name={icono || "add"} size={16} color="#fff" />
          <Text className="text-[13px] font-bold text-white">{textoAccion}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function Seccion({ titulo, children, onVerTodo, textoVer }) {
  return (
    <View className="mt-5">
      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-[17px] font-extrabold text-slate-800">{titulo}</Text>
        {onVerTodo ? (
          <TouchableOpacity onPress={onVerTodo}>
            <Text className="text-[13px] font-bold text-acento">{textoVer || "Ver todo"}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {children}
    </View>
  );
}
