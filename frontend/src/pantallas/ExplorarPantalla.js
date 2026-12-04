// Explorar: buscador + filtros de categoria, precio, tipo y disponibilidad
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Modal,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../api/client";
import { Buscador, ChipsCategorias } from "../componentes/Buscador";
import { Cargando, ErrorVista, Vacio } from "../componentes/Estados";
import TarjetaProducto from "../componentes/TarjetaProducto";

const ORDENES = [
  { valor: "-creado_en", texto: "Mas recientes" },
  { valor: "precio", texto: "Precio: menor a mayor" },
  { valor: "-precio", texto: "Precio: mayor a menor" },
  { valor: "-visitas", texto: "Mas vistos" }
];

export default function ExplorarPantalla({ route, navigation }) {
  const [categorias, setCategorias] = useState([]);
  const [q, setQ] = useState(route.params?.q || "");
  const [categoria, setCategoria] = useState(route.params?.categoria || null);
  const [precioMin, setPrecioMin] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [tipo, setTipo] = useState("");
  const [disponibles, setDisponibles] = useState(true);
  const [orden, setOrden] = useState("-creado_en");
  const [pagina, setPagina] = useState(1);
  const [resultados, setResultados] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);
  const [abrirFiltros, setAbrirFiltros] = useState(false);

  // Sincroniza los parametros que llegan desde Inicio
  useEffect(() => {
    if (route.params?.q !== undefined) setQ(route.params.q);
    if (route.params?.categoria !== undefined) setCategoria(route.params.categoria);
  }, [route.params]);

  const buscar = useCallback(async (paginaNueva = 1) => {
    try {
      setError(null);
      const params = {
        q: q.trim(),
        categoria: categoria || "",
        precio_min: precioMin,
        precio_max: precioMax,
        tipo,
        disponibilidad: disponibles ? "" : "disponible",
        ordering: orden,
        page: paginaNueva
      };
      const ruta = `/productos/?${new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== "" && v !== null)
      ).toString()}`;
      const r = await api.get(ruta);
      setResultados((prev) => (paginaNueva === 1 ? r.results || [] : [...prev, ...(r.results || [])]));
      setTotal(r.count || 0);
      setPagina(paginaNueva);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
      setCargandoMas(false);
      setRefresco(false);
    }
  }, [q, categoria, precioMin, precioMax, tipo, disponibles, orden]);

  useFocusEffect(
    useCallback(() => {
      buscar(1);
    }, [buscar])
  );

  useEffect(() => {
    (async () => {
      try {
        const c = await api.get("/categorias/");
        setCategorias(Array.isArray(c) ? c : c.results || []);
      } catch {
        // Sin categorias la busqueda sigue funcionando
      }
    })();
  }, []);

  const hayMas = resultados.length < total;

  return (
    <View className="flex-1 bg-fondo">
      <View className="px-4 pb-2 pt-12">
        <Text className="mb-3 text-[22px] font-extrabold text-slate-800">Explorar</Text>
        <Buscador valor={q} onChange={(t) => { setQ(t); }} placeholder="Buscar por nombre o descripcion…" />
        <View className="mt-2 flex-row gap-2">
          <TouchableOpacity
            onPress={() => setAbrirFiltros(true)}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5"
          >
            <Ionicons name="options-outline" size={16} color="#0f3d5e" />
            <Text className="text-[13px] font-bold text-marca-600">Filtros</Text>
            {(precioMin || precioMax || tipo) ? (
              <View className="h-2 w-2 rounded-full bg-peligro" />
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => buscar(1)}
            className="flex-1 items-center justify-center rounded-xl bg-marca-600 py-2.5"
          >
            <Text className="text-[13px] font-bold text-white">Buscar</Text>
          </TouchableOpacity>
        </View>
        <View className="mt-2">
          <ChipsCategorias categorias={categorias} seleccion={categoria} onSeleccionar={setCategoria} />
        </View>
        <Text className="mt-2 text-[12px] text-slate-500">
          {total} resultado{total === 1 ? "" : "s"}
        </Text>
      </View>

      {cargando ? (
        <Cargando texto="Buscando…" />
      ) : error ? (
        <View className="flex-1 p-4">
          <ErrorVista mensaje={error} onReintentar={() => buscar(1)} />
        </View>
      ) : (
        <FlatList
          data={resultados}
          keyExtractor={(i) => `e-${i.id}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); buscar(1); }} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hayMas && !cargandoMas) {
              setCargandoMas(true);
              buscar(pagina + 1);
            }
          }}
          ListEmptyComponent={
            <Vacio
              titulo="Sin resultados"
              mensaje="Prueba con otras palabras o quita algunos filtros."
              icono="search-outline"
              accion="Limpiar filtros"
              onAccion={() => { setQ(""); setCategoria(null); setPrecioMin(""); setPrecioMax(""); setTipo(""); buscar(1); }}
            />
          }
          ListFooterComponent={
            cargandoMas ? (
              <View className="py-4"><Cargando texto="Cargando mas…" /></View>
            ) : null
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
      )}

      <Modal visible={abrirFiltros} transparent animationType="slide" onRequestClose={() => setAbrirFiltros(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="rounded-t-3xl bg-white p-5 pb-8">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-[18px] font-extrabold text-slate-800">Filtros</Text>
              <TouchableOpacity onPress={() => setAbrirFiltros(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text className="mb-2 text-[13px] font-bold text-slate-600">Tipo</Text>
            <View className="mb-4 flex-row gap-2">
              {[["", "Todo"], ["producto", "Productos"], ["servicio", "Servicios"]].map(([v, t]) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTipo(v)}
                  className={`flex-1 rounded-full border px-3 py-2 ${
                    tipo === v ? "border-marca-600 bg-marca-600" : "border-slate-300"
                  }`}
                >
                  <Text className={`text-center text-[13px] font-semibold ${tipo === v ? "text-white" : "text-slate-600"}`}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text className="mb-2 text-[13px] font-bold text-slate-600">Precio (MXN)</Text>
            <View className="mb-4 flex-row gap-3">
              <PrecioCampo label="Minimo" valor={precioMin} onChange={setPrecioMin} />
              <PrecioCampo label="Maximo" valor={precioMax} onChange={setPrecioMax} />
            </View>

            <Text className="mb-2 text-[13px] font-bold text-slate-600">Ordenar por</Text>
            <View className="mb-4 gap-2">
              {ORDENES.map((o) => (
                <TouchableOpacity
                  key={o.valor}
                  onPress={() => setOrden(o.valor)}
                  className="flex-row items-center gap-2"
                >
                  <Ionicons
                    name={orden === o.valor ? "radio-button-on" : "radio-button-off"}
                    size={18}
                    color={orden === o.valor ? "#0f3d5e" : "#94a3b8"}
                  />
                  <Text className={`text-[14px] ${orden === o.valor ? "font-bold text-marca-600" : "text-slate-600"}`}>
                    {o.texto}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => setDisponibles(!disponibles)}
              className="flex-row items-center gap-2"
            >
              <Ionicons
                name={disponibles ? "checkbox" : "square-outline"}
                size={20}
                color={disponibles ? "#00897b" : "#94a3b8"}
              />
              <Text className="text-[14px] text-slate-700">Solo articulos disponibles</Text>
            </TouchableOpacity>

            <View className="mt-5 flex-row gap-3">
              <TouchableOpacity
                onPress={() => { setPrecioMin(""); setPrecioMax(""); setTipo(""); setOrden("-creado_en"); setDisponibles(true); }}
                className="flex-1 items-center rounded-xl border border-slate-300 py-3"
              >
                <Text className="font-bold text-slate-600">Limpiar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setAbrirFiltros(false); buscar(1); }}
                className="flex-1 items-center rounded-xl bg-marca-600 py-3"
              >
                <Text className="font-bold text-white">Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function PrecioCampo({ label, valor, onChange }) {
  return (
    <View className="flex-1">
      <Text className="mb-1 text-[12px] text-slate-500">{label}</Text>
      <View className="rounded-xl border border-slate-300 bg-white px-3 py-2.5">
        <TextInput
          value={valor}
          onChangeText={onChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor="#94a3b8"
          className="text-[15px] text-slate-800"
        />
      </View>
    </View>
  );
}
