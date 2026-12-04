// Notificaciones del usuario
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";

const ICONOS = {
  favorito: ["heart", "#dc2626"],
  mensaje: ["chatbubble", "#00897b"],
  venta: ["checkmark-done", "#0f3d5e"],
  reporte: ["flag", "#f59e0b"],
  moderacion: ["shield-half", "#7c3aed"],
  sistema: ["information-circle", "#64748b"]
};

export default function NotificacionesPantalla({ navigation }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const r = await api.get("/notificaciones/");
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

  async function marcar(item) {
    if (!item.leida) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, leida: true } : n)));
      api.post(`/notificaciones/${item.id}/leer/`, {}).catch(() => {});
    }
    if (item.enlace) {
      if (item.enlace.startsWith("/producto/")) {
        navigation.navigate("Detalle", { id: Number(item.enlace.split("/")[2]) });
      } else if (item.enlace.startsWith("/chat/")) {
        navigation.navigate("Chat", { id: Number(item.enlace.split("/")[2]) });
      } else if (item.enlace === "/perfil") {
        navigation.navigate("Tabs", { screen: "Perfil" });
      }
    }
  }

  async function marcarTodas() {
    try {
      await api.post("/notificaciones/leer_todas/", {});
      setItems((prev) => prev.map((n) => ({ ...n, leida: true })));
    } catch {
      // silencioso
    }
  }

  if (cargando) return <Cargando texto="Cargando notificaciones…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  const noLeidas = items.filter((n) => !n.leida).length;

  return (
    <View className="flex-1 bg-fondo">
      <View className="flex-row items-center justify-between px-4 pb-2 pt-12">
        <View className="flex-row items-center gap-2">
          <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
            <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
          </TouchableOpacity>
          <Text className="text-[20px] font-extrabold text-slate-800">Notificaciones</Text>
        </View>
        {noLeidas > 0 ? (
          <TouchableOpacity onPress={marcarTodas} className="rounded-full bg-marca-50 px-3 py-1.5">
            <Text className="text-[12px] font-bold text-marca-600">Marcar todas</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(n) => `n-${n.id}`}
        contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />}
        ListEmptyComponent={
          <Vacio
            titulo="Sin notificaciones"
            mensaje="Avisaremos aqui cuando alguien te escriba o guarde tu publicacion."
            icono="notifications-off-outline"
          />
        }
        renderItem={({ item }) => {
          const [icono, color] = ICONOS[item.tipo] || ICONOS.sistema;
          return (
            <TouchableOpacity
              onPress={() => marcar(item)}
              className={`mb-2.5 flex-row gap-3 rounded-2xl border p-3 ${
                item.leida ? "border-slate-200 bg-white" : "border-marca-600/30 bg-marca-50"
              }`}
            >
              <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
                <Ionicons name={icono} size={18} color={color} />
              </View>
              <View className="flex-1">
                <Text className={`text-[14px] ${item.leida ? "font-semibold text-slate-700" : "font-extrabold text-slate-800"}`}>
                  {item.titulo}
                </Text>
                {item.mensaje ? (
                  <Text className="mt-0.5 text-[13px] text-slate-500" numberOfLines={2}>
                    {item.mensaje}
                  </Text>
                ) : null}
                <Text className="mt-1 text-[11px] text-slate-400">
                  {new Date(item.creada_en).toLocaleString("es-MX")}
                </Text>
              </View>
              {!item.leida ? <View className="mt-1 h-2.5 w-2.5 rounded-full bg-marca-600" /> : null}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}
