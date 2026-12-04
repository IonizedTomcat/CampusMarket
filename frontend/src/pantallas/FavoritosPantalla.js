// Favoritos guardados por el usuario
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";
import Encabezado from "../componentes/Encabezado";
import TarjetaProducto from "../componentes/TarjetaProducto";

export default function FavoritosPantalla({ navigation }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const r = await api.get("/favoritos/");
      setItems((r.results || r || []).map((f) => f.producto).filter(Boolean));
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

  async function quitar(producto) {
    setItems((prev) => prev.filter((p) => p.id !== producto.id));
    try {
      await api.del(`/favoritos/?producto=${producto.id}`);
    } catch {
      // si falla, se recarga al volver a enfocar
    }
  }

  if (cargando) return <Cargando texto="Cargando favoritos…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-fondo"
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />}
      ListHeaderComponent={
        <Encabezado titulo="Guardados" subtitulo="Tus productos y servicios favoritos" />
      }
      data={items}
      keyExtractor={(i) => `f-${i.id}`}
      ListEmptyComponent={
        <Vacio
          titulo="Aun no tienes favoritos"
          mensaje="Toca el corazon de cualquier publicacion para guardarla aqui."
          icono="heart-outline"
          accion="Explorar el mercado"
          onAccion={() => navigation.navigate("Tabs", { screen: "Explorar" })}
        />
      }
      renderItem={({ item }) => (
        <TarjetaProducto
          producto={item}
          esFavorito
          onPress={() => navigation.navigate("Detalle", { id: item.id })}
          onVendedor={() => navigation.navigate("Vendedor", { id: item.vendedor.id })}
          onFavorito={() => quitar(item)}
        />
      )}
    />
  );
}
