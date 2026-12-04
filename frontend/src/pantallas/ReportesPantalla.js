// Mis reportes (historial del usuario)
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";

const ESTADOS = {
  pendiente: "bg-amber-100 text-amber-700",
  en_revision: "bg-blue-100 text-blue-700",
  rechazado: "bg-slate-200 text-slate-600",
  resuelto: "bg-emerald-100 text-emerald-700"
};

export default function ReportesPantalla({ navigation }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const r = await api.get("/reportes/");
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

  if (cargando) return <Cargando texto="Cargando reportes…" />;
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
        <Text className="text-[20px] font-extrabold text-slate-800">Mis reportes</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(r) => `r-${r.id}`}
        contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />}
        ListHeaderComponent={
          <View className="mb-3 rounded-2xl bg-marca-50 p-3">
            <Text className="text-[12px] leading-5 text-slate-600">
              Los reportes se envian al equipo de moderacion. Recibiras una notificacion cuando
              sean revisados.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Vacio
            titulo="No has hecho reportes"
            mensaje="Si ves contenido inapropiado, usa el boton de reportar en la publicacion."
            icono="flag-outline"
            accion="Explorar publicaciones"
            onAccion={() => navigation.navigate("Tabs", { screen: "Explorar" })}
          />
        }
        renderItem={({ item }) => (
          <View className="mb-2.5 rounded-2xl border border-slate-200 bg-white p-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-extrabold text-slate-800">{item.motivo_display}</Text>
              <View className={`rounded-full px-2.5 py-1 ${ESTADOS[item.estado] || ESTADOS.pendiente}`}>
                <Text className="text-[11px] font-bold">{item.estado_display}</Text>
              </View>
            </View>
            {item.producto_titulo ? (
              <Text className="mt-1 text-[13px] text-slate-600">
                Publicacion: {item.producto_titulo}
              </Text>
            ) : null}
            {item.descripcion ? (
              <Text className="mt-1 text-[13px] text-slate-500">{item.descripcion}</Text>
            ) : null}
            {item.nota_moderacion ? (
              <View className="mt-2 rounded-lg bg-slate-100 p-2">
                <Text className="text-[12px] font-semibold text-slate-600">
                  Moderacion: {item.nota_moderacion}
                </Text>
              </View>
            ) : null}
            <Text className="mt-2 text-[11px] text-slate-400">
              Enviado {new Date(item.creado_en).toLocaleString("es-MX")}
            </Text>
          </View>
        )}
      />
    </View>
  );
}
