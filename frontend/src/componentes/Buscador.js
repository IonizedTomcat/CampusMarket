// Barra de busqueda + chips horizontales de categoria
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function Buscador({ valor, onChange, placeholder = "Buscar productos o servicios…" }) {
  return (
    <View className="flex-row items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
      <Ionicons name="search" size={19} color="#64748b" />
      <TextInput
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        returnKeyType="search"
        className="flex-1 text-[15px] text-slate-800"
      />
      {valor ? (
        <TouchableOpacity onPress={() => onChange("")}>
          <Ionicons name="close-circle" size={18} color="#94a3b8" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ChipsCategorias({ categorias, seleccion, onSeleccionar }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
    >
      <Chip
        etiqueta="Todas"
        activo={seleccion === null}
        onPress={() => onSeleccionar(null)}
      />
      {categorias.map((c) => (
        <Chip
          key={c.id}
          etiqueta={`${c.icono || ""} ${c.nombre}`.trim()}
          activo={seleccion === c.slug}
          onPress={() => onSeleccionar(seleccion === c.slug ? null : c.slug)}
        />
      ))}
    </ScrollView>
  );
}

function Chip({ etiqueta, activo, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`rounded-full border px-3.5 py-2 ${
        activo ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
      }`}
    >
      <Text className={`text-[13px] font-semibold ${activo ? "text-white" : "text-slate-600"}`}>
        {etiqueta}
      </Text>
    </TouchableOpacity>
  );
}
