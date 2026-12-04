// Panel de administracion y moderacion (solo rol admin/moderador)
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View
} from "react-native";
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

export default function AdminPantalla({ navigation }) {
  const [tab, setTab] = useState("reportes");
  const [resumen, setResumen] = useState(null);
  const [reportes, setReportes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [refresco, setRefresco] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [r, rep, prod] = await Promise.all([
        api.get("/admin/panel/"),
        api.get("/reportes/?estado=pendiente"),
        api.get("/productos/?incluir_pausados=1&ordering=-creado_en")
      ]);
      setResumen(r);
      setReportes(rep.results || rep || []);
      setProductos(prod.results || []);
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

  async function resolver(reporte, estado) {
    try {
      await api.patch(`/reportes/${reporte.id}/resolver/`, {
        estado,
        nota_moderacion: estado === "resuelto" ? "Contenido retirado tras revision." : "Reporte sin fundamento."
      });
      setReportes((prev) => prev.filter((r) => r.id !== reporte.id));
      Alert.alert("Reporte actualizado", `Estado: ${estado}`);
    } catch (e) {
      Alert.alert("No se pudo actualizar", e.message);
    }
  }

  async function suspender(usuario) {
    Alert.alert("Suspender cuenta", `Se cerraran las sesiones de ${usuario.username}.`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Suspender",
        style: "destructive",
        onPress: async () => {
          try {
            await api.post(`/admin/usuarios/${usuario.id}/suspender/`, {});
            setProductos((prev) =>
              prev.map((p) =>
                p.vendedor.id === usuario.id ? { ...p, vendedor: { ...p.vendedor, is_active: false } } : p
              )
            );
            Alert.alert("Cuenta suspendida");
          } catch (e) {
            Alert.alert("No se pudo suspender", e.message);
          }
        }
      }
    ]);
  }

  if (cargando) return <Cargando texto="Cargando panel…" />;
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
        <Text className="text-[20px] font-extrabold text-slate-800">Moderacion</Text>
      </View>

      <View className="flex-row gap-2 px-4 pb-3">
        {[["reportes", `Reportes (${reportes.length})`], ["catalogo", "Catalogo"], ["usuarios", "Usuarios"]].map(
          ([v, t]) => (
            <TouchableOpacity
              key={v}
              onPress={() => setTab(v)}
              className={`flex-1 rounded-full border py-2 ${
                tab === v ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
              }`}
            >
              <Text className={`text-center text-[12px] font-bold ${tab === v ? "text-white" : "text-slate-600"}`}>
                {t}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {resumen ? (
        <View className="mb-3 flex-row gap-2 px-4">
          <MiniDato valor={resumen.usuarios} etiqueta="Usuarios" />
          <MiniDato valor={resumen.productos} etiqueta="Publicaciones" />
          <MiniDato valor={resumen.reportes_pendientes} etiqueta="Pendientes" />
          <MiniDato valor={resumen.mensajes} etiqueta="Mensajes" />
        </View>
      ) : null}

      {tab === "reportes" ? (
        <FlatList
          data={reportes}
          keyExtractor={(r) => `rp-${r.id}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refresco} onRefresh={() => { setRefresco(true); cargar(); }} />}
          ListEmptyComponent={
            <Vacio titulo="Sin reportes pendientes" mensaje="Buen trabajo: no hay nada por revisar." icono="checkmark-done-outline" />
          }
          renderItem={({ item }) => (
            <View className="mb-2.5 rounded-2xl border border-slate-200 bg-white p-3.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-[14px] font-extrabold text-slate-800">{item.motivo_display}</Text>
                <View className={`rounded-full px-2 py-1 ${ESTADOS[item.estado] || ESTADOS.pendiente}`}>
                  <Text className="text-[10px] font-bold">{item.estado_display}</Text>
                </View>
              </View>
              <Text className="mt-1 text-[13px] text-slate-600">
                {item.producto_titulo ? `Producto: ${item.producto_titulo}` : "Usuario reportado"}
              </Text>
              <Text className="mt-0.5 text-[12px] text-slate-500">{item.descripcion}</Text>
              <Text className="mt-1 text-[11px] text-slate-400">
                Por {item.reportador_nombre} · {new Date(item.creado_en).toLocaleString("es-MX")}
              </Text>
              <View className="mt-3 flex-row gap-2">
                <TouchableOpacity
                  onPress={() => resolver(item, "resuelto")}
                  className="flex-1 items-center rounded-lg bg-emerald-600 py-2"
                >
                  <Text className="text-[12px] font-bold text-white">Resuelto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => resolver(item, "rechazado")}
                  className="flex-1 items-center rounded-lg border border-slate-300 bg-white py-2"
                >
                  <Text className="text-[12px] font-bold text-slate-600">Rechazar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      ) : tab === "catalogo" ? (
        <FlatList
          data={productos}
          keyExtractor={(p) => `p-${p.id}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          ListEmptyComponent={<Vacio titulo="Catalogo vacio" icono="storefront-outline" />}
          renderItem={({ item }) => (
            <View className="mb-2.5 rounded-2xl border border-slate-200 bg-white p-3">
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-[14px] font-bold text-slate-800" numberOfLines={1}>
                  {item.titulo}
                </Text>
                <View className={`rounded-full px-2 py-1 ${item.disponibilidad === "disponible" ? "bg-emerald-100" : "bg-slate-200"}`}>
                  <Text className="text-[10px] font-bold text-slate-600">{item.disponibilidad}</Text>
                </View>
              </View>
              <Text className="mt-0.5 text-[12px] text-slate-500">
                {item.precio_formateado} · {item.categoria_nombre} · {item.vendedor?.nombre_visible}
              </Text>
              <View className="mt-2 flex-row gap-2">
                <TouchableOpacity
                  onPress={() => resolverPublicacion(item)}
                  className="flex-1 items-center rounded-lg border border-peligro/40 bg-peligro/5 py-2"
                >
                  <Text className="text-[12px] font-bold text-peligro">Retirar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Detalle", { id: item.id })}
                  className="flex-1 items-center rounded-lg border border-slate-300 bg-white py-2"
                >
                  <Text className="text-[12px] font-bold text-slate-600">Ver</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={[...new Map(productos.map((p) => [p.vendedor.id, p.vendedor])).values()]}
          keyExtractor={(u) => `u-${u.id}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          ListEmptyComponent={<Vacio titulo="Sin usuarios en el catalogo" icono="people-outline" />}
          renderItem={({ item }) => (
            <View className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-marca-600">
                <Text className="text-[15px] font-bold text-white">
                  {(item.nombre_visible || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-bold text-slate-800">{item.nombre_visible}</Text>
                <Text className="text-[12px] text-slate-500">{item.email}</Text>
                <View className="mt-1 flex-row gap-1.5">
                  <View className="rounded-full bg-marca-50 px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-marca-600">{item.rol}</Text>
                  </View>
                  {item.verificado ? (
                    <View className="rounded-full bg-emerald-100 px-2 py-0.5">
                      <Text className="text-[10px] font-bold text-emerald-700">verificado</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <TouchableOpacity
                onPress={() => suspender(item)}
                className="rounded-lg bg-peligro/10 px-3 py-2"
              >
                <Text className="text-[12px] font-bold text-peligro">Suspender</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

async function resolverPublicacion(producto) {
  // Se usa el endpoint de estado: se marca como retirado por moderacion
  try {
    await api.post(`/productos/${producto.id}/pausar/`, {});
    Alert.alert("Publicacion pausada", "Deja de mostrarse en el catalogo publico.");
  } catch (e) {
    Alert.alert("No se pudo pausar", e.message);
  }
}

function MiniDato({ valor, etiqueta }) {
  return (
    <View className="flex-1 items-center rounded-xl border border-slate-200 bg-white py-2">
      <Text className="text-[16px] font-extrabold text-marca-600">{valor}</Text>
      <Text className="text-[10px] text-slate-500">{etiqueta}</Text>
    </View>
  );
}
