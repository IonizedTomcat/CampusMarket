// Conversacion: mensajes en tiempo real por refresco periodico
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function ChatPantalla({ route, navigation }) {
  const { id, titulo } = route.params;
  const { usuario } = useAuth();
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(null);
  const listaRef = useRef(null);

  const cargar = useCallback(async () => {
    try {
      const r = await api.get(`/conversaciones/${id}/mensajes/`);
      const nuevos = r.results || r || [];
      setMensajes(nuevos);
      // Marca como leidos los mensajes que llegaron
      if (nuevos.some((m) => !m.es_mio && !m.leido)) {
        api.post(`/conversaciones/${id}/leer/`, {}).catch(() => {});
      }
    } catch {
      // el refresco silencioso no interrumpe al usuario
    } finally {
      setCargando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      cargar();
      const intervalo = setInterval(cargar, 4000);
      return () => clearInterval(intervalo);
    }, [cargar])
  );

  useEffect(() => {
    if (mensajes.length) {
      setTimeout(() => listaRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [mensajes.length]);

  async function enviar() {
    const limpio = texto.trim();
    if (!limpio || enviando) return;
    try {
      setEnviando(true);
      setErrorEnvio(null);
      const creado = await api.post(`/conversaciones/${id}/mensajes/`, { texto: limpio });
      setMensajes((prev) => [...prev, creado]);
      setTexto("");
    } catch (e) {
      setErrorEnvio(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-fondo"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <View className="flex-row items-center gap-2 border-b border-slate-200 bg-white px-4 pb-3 pt-12">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-[17px] font-extrabold text-slate-800" numberOfLines={1}>
            {titulo || "Chat"}
          </Text>
          <Text className="text-[11px] text-acento">Conversacion activa</Text>
        </View>
        <Ionicons name="shield-checkmark-outline" size={18} color="#00897b" />
      </View>

      {cargando ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#0f3d5e" />
        </View>
      ) : (
        <FlatList
          ref={listaRef}
          data={mensajes}
          keyExtractor={(m) => `m-${m.id}`}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          ListEmptyComponent={
            <View className="items-center rounded-2xl bg-white p-6">
              <Ionicons name="chatbubble-ellipses-outline" size={40} color="#94a3b8" />
              <Text className="mt-2 text-center text-[13px] text-slate-500">
                Aun no hay mensajes. Escribe el primero para acordar la compra.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const mio = item.es_mio;
            return (
              <View className={`max-w-[80%] self-start rounded-2xl px-3.5 py-2.5 ${mio ? "bg-marca-600" : "bg-white border border-slate-200"}`}>
                <Text className={`text-[14px] leading-5 ${mio ? "text-white" : "text-slate-700"}`}>
                  {item.texto}
                </Text>
                <Text className={`mt-1 text-[10px] ${mio ? "text-white/70" : "text-slate-400"}`}>
                  {new Date(item.creado_en).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
            );
          }}
        />
      )}

      {errorEnvio ? (
        <View className="bg-peligro/10 px-4 py-2">
          <Text className="text-[12px] font-semibold text-peligro">{errorEnvio}</Text>
        </View>
      ) : null}

      <View className="flex-row items-center gap-2 border-t border-slate-200 bg-white px-3 py-3">
        <TextInput
          value={texto}
          onChangeText={setTexto}
          placeholder="Escribe un mensaje…"
          placeholderTextColor="#94a3b8"
          multiline
          className="max-h-28 flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-[14px] text-slate-800"
        />
        <TouchableOpacity
          onPress={enviar}
          disabled={!texto.trim() || enviando}
          className={`h-11 w-11 items-center justify-center rounded-full ${
            !texto.trim() || enviando ? "bg-slate-200" : "bg-acento"
          }`}
        >
          {enviando ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={19} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
