import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { Buscador, ChipsCategorias } from "../componentes/Buscador";
import Encabezado, { Seccion } from "../componentes/Encabezado";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";
import TarjetaProducto from "../componentes/TarjetaProducto";
import { useAuth } from "../context/AuthContext";

export default function InicioPantalla({ navigation }) {
  const { usuario } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [recientes, setRecientes] = useState([]);
  const [destacados, setDestacados] = useState([]);
  const [q, setQ] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [cats, rec, dest] = await Promise.all([
        api.get("/categorias/"),
        api.get("/productos/?ordering=-creado_en"),
        api.get("/productos/destacados/")
      ]);
      setCategorias(Array.isArray(cats) ? cats : cats.results || []);
      setRecientes(rec.results || []);
      setDestacados(dest || []);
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

  function irAExplorar(texto) {
    navigation.navigate("Tabs", { screen: "Explorar", params: { q: texto } });
  }

  if (cargando) return <Cargando texto="Cargando el mercado…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-10">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  return (
    <FlatList
      className="flex-1 bg-fondo"
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={
        <RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />
      }
      ListHeaderComponent={
        <View>
          <Encabezado
            titulo={`Hola, ${usuario?.first_name || usuario?.username || "estudiante"}`}
            subtitulo="Descubre lo que ofrecen tus compañeros"
            icono="notifications-outline"
            textoAccion=""
            onAccion={() => navigation.navigate("Notificaciones")}
          />

          <Buscador valor={q} onChange={setQ} placeholder="Buscar en Campus Market…" />
          <TouchableOpacity
            onPress={() => irAExplorar(q)}
            className="mt-2 flex-row items-center justify-center gap-2 rounded-xl bg-marca-600 py-3"
          >
            <Ionicons name="search" size={17} color="#fff" />
            <Text className="text-[14px] font-bold text-white">Buscar</Text>
          </TouchableOpacity>

          <Seccion titulo="Categorias" onVerTodo={() => irAExplorar("")} textoVer="Explorar todo">
            <ChipsCategorias
              categorias={categorias}
              seleccion={null}
              onSeleccionar={(slug) => navigation.navigate("Tabs", { screen: "Explorar", params: { categoria: slug } })}
            />
          </Seccion>

          {destacados.length > 0 ? (
            <Seccion titulo="Destacados">
              <FlatList
                horizontal
                data={destacados}
                keyExtractor={(i) => `d-${i.id}`}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => navigation.navigate("Detalle", { id: item.id })}
                    className="w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <View className="h-28 w-full bg-slate-100" />
                    <View className="p-2.5">
                      <Text numberOfLines={2} className="text-[13px] font-bold text-slate-800">
                        {item.titulo}
                      </Text>
                      <Text className="mt-1 text-[15px] font-extrabold text-marca-600">
                        {item.precio_formateado}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </Seccion>
          ) : null}

          <Seccion titulo="Recien publicado" />
        </View>
      }
      data={recientes}
      keyExtractor={(i) => `r-${i.id}`}
      ListEmptyComponent={
        <Vacio
          titulo="Todavia no hay publicaciones"
          mensaje="Sé el primero en publicar algo en Campus Market."
          icono="pricetags-outline"
          accion="Publicar ahora"
          onAccion={() => navigation.navigate("Tabs", { screen: "Publicar" })}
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
  );
}
