// Campo de texto con etiqueta, error y apariencia Material Design 3
import { Text, TextInput, View } from "react-native";

export default function Campo({
  etiqueta,
  valor,
  onChange,
  error,
  multiline,
  teclado,
  placeholder,
  editable = true,
  sufijo
}) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">{etiqueta}</Text>
      <View
        className={`rounded-xl border bg-white px-3 ${
          error ? "border-peligro" : "border-slate-300"
        }`}
      >
        <TextInput
          value={valor}
          onChangeText={onChange}
          editable={editable}
          multiline={multiline}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          keyboardType={teclado}
          autoCapitalize={multiline ? "sentences" : "none"}
          className={`min-h-[46px] text-[15px] text-slate-800 ${multiline ? "py-3" : "py-2.5"}`}
          style={{ textAlignVertical: multiline ? "top" : "center" }}
        />
        {sufijo ? (
          <Text className="absolute right-3 top-3 text-[13px] text-slate-400">{sufijo}</Text>
        ) : null}
      </View>
      {error ? <Text className="mt-1 text-[12px] text-peligro">{error}</Text> : null}
    </View>
  );
}
