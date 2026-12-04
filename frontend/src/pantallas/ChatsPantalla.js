// Lista de conversaciones del usuario
import { useCallback, useState } from "react";
import { FlatList, Image, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api, urlImagen } from "../api/client";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";

export default function ChatsPantalla({ navigation }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const r = await api.get("/conversaciones/");
      setItems(r.results || r || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
      setRefresco(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  if (cargando) return <Cargando texto="Cargando chats…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  return (
    <View className="flex-1 bg-fondo">
      <View className="flex-row items-center gap-2 px-4 pb-2 pt-12">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
        </TouchableOpacity>
        <Text className="text-[20px] font-extrabold text-slate-800">Mensajes</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => `c-${i.id}`}
        contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />}
        ListEmptyComponent={
          <Vacio
            titulo="No tienes conversaciones"
            mensaje="Contacta a un vendedor desde cualquier publicacion para abrir un chat."
            icono="chatbubbles-outline"
            accion="Explorar productos"
            onAccion={() => navigation.navigate("Tabs", { screen: "Explorar" })}
          />
        }
        renderItem={({ item }) => {
          const contacto = item.comprador;
          const esComprador = item.comprador?.id === contacto?.id;
          const titulo = item.producto_titulo || "Conversacion general";
          const sinLeer = item.mensajes_no_leidos || 0;
          const imagen = urlImagen(item.producto_imagen);
          return (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("Chat", {
                  id: item.id,
                  titulo: esComprador ? item.vendedor?.nombre_visible : item.comprador?.nombre_visible
                })
              }
              className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
            >
              {imagen ? (
                <Image source={{ uri: imagen }} className="h-12 w-12 rounded-xl bg-slate-100" />
              ) : (
                <View className="h-12 w-12 items-center justify-center rounded-xl bg-marca-600">
                  <Ionicons name="person" size={22} color="#fff" />
                </View>
              )}
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-slate-800" numberOfLines={1}>
                  {item.vendedor?.nombre_visible}
                </Text>
                <Text className="text-[12px] text-acento" numberOfLines={1}>
                  {titulo}
                </Text>
                <Text className="mt-0.5 text-[13px] text-slate-500" numberOfLines={1}>
                  {item.ultimo_mensaje ? item.ultimo_mensaje.texto : "Sin mensajes aun"}
                </Text>
              </View>
              {sinLeer > 0 ? (
                <View className="h-6 min-w-6 items-center justify-center rounded-full bg-peligro px-1.5">
                  <Text className="text-[11px] font-bold text-white">{sinLeer}</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}
