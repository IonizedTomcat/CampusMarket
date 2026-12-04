// Perfil publico del vendedor + sus publicaciones
import { useCallback, useState } from "react";
import { Alert, FlatList, Image, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api, urlImagen } from "../api/client";
import Boton from "../componentes/Boton";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";
import TarjetaProducto from "../componentes/TarjetaProducto";

export default function VendedorPantalla({ route, navigation }) {
  const { id } = route.params;
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setDatos(await api.get(`/usuarios/${id}/`));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  async function contactar() {
    try {
      const c = await api.post("/conversaciones/", { vendedor_id: id });
      navigation.navigate("Chat", { id: c.id, titulo: datos.usuario.nombre_visible });
    } catch (e) {
      Alert.alert("No se pudo abrir el chat", e.message);
    }
  }

  if (cargando) return <Cargando texto="Cargando perfil…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  const u = datos.usuario;
  const foto = urlImagen(u.foto);
  const publicaciones = datos.productos || [];

  return (
    <View className="flex-1 bg-fondo">
      <View className="flex-row items-center gap-2 px-4 pb-1 pt-12">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
        </TouchableOpacity>
        <Text className="text-[19px] font-extrabold text-slate-800">Perfil del vendedor</Text>
      </View>

      <FlatList
        data={publicaciones}
        keyExtractor={(i) => `v-${i.id}`}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View>
            <View className="items-center rounded-2xl border border-slate-200 bg-white p-5">
              {foto ? (
                <Image source={{ uri: foto }} className="h-24 w-24 rounded-full bg-slate-100" />
              ) : (
                <View className="h-24 w-24 items-center justify-center rounded-full bg-marca-600">
                  <Text className="text-3xl font-extrabold text-white">
                    {(u.nombre_visible || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <Text className="mt-3 text-xl font-extrabold text-slate-800">{u.nombre_visible}</Text>
              <Text className="text-[13px] text-slate-500">{u.carrera || "Estudiante"}</Text>

              <View className="mt-2 flex-row gap-2">
                {u.verificado ? (
                  <View className="flex-row items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1">
                    <Ionicons name="shield-checkmark" size={13} color="#047857" />
                    <Text className="text-[11px] font-bold text-emerald-700">Verificado</Text>
                  </View>
                ) : null}
                <View className="rounded-full bg-slate-100 px-2.5 py-1">
                  <Text className="text-[11px] font-bold text-slate-600">
                    {u.productos_activos} publicaciones
                  </Text>
                </View>
              </View>

              {u.bio ? <Text className="mt-3 text-center text-[13px] text-slate-600">{u.bio}</Text> : null}

              <View className="mt-4 w-full">
                <Boton titulo="Enviar mensaje" variante="acento" onPress={contactar} />
              </View>
            </View>

            <Text className="mb-3 mt-5 text-[15px] font-bold text-slate-800">
              Publicaciones de {u.nombre_visible}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Vacio
            titulo="Sin publicaciones visibles"
            mensaje="Este estudiante no tiene articulos disponibles ahora mismo."
            icono="storefront-outline"
          />
        }
        renderItem={({ item }) => (
          <TarjetaProducto
            producto={item}
            esFavorito={item.es_favorito}
            onPress={() => navigation.navigate("Detalle", { id: item.id })}
            onVendedor={() => navigation.navigate("Vendedor", { id: item.vendedor.id })}
          />
        )}
      />
    </View>
  );
}
