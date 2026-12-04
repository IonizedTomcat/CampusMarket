// Detalle del producto: galeria, precio, vendedor, favorito, contacto y reporte
import { useCallback, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api, urlImagen } from "../api/client";
import Boton from "../componentes/Boton";
import { Cargando, ErrorVista } from "../componentes/Estados";
import { formatearPrecio } from "../componentes/TarjetaProducto";
import { useAuth } from "../context/AuthContext";

const ANCHO = Dimensions.get("window").width;

const ESTADOS = {
  disponible: { texto: "Disponible", color: "bg-emerald-100 text-emerald-700" },
  pausado: { texto: "Pausado", color: "bg-amber-100 text-amber-700" },
  vendido: { texto: "Vendido", color: "bg-slate-200 text-slate-600" },
  agotado: { texto: "Agotado", color: "bg-orange-100 text-orange-700" },
  retirado: { texto: "Retirado", color: "bg-red-100 text-red-700" }
};

export default function DetallePantalla({ route, navigation }) {
  const { id } = route.params;
  const { usuario } = useAuth();
  const [p, setP] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [imagen, setImagen] = useState(0);
  const [favorito, setFavorito] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const r = await api.get(`/productos/${id}/`);
      setP(r);
      setFavorito(!!r.es_favorito);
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

  async function alternarFavorito() {
    try {
      if (favorito) {
        await api.del(`/favoritos/?producto=${id}`);
        setFavorito(false);
      } else {
        await api.post("/favoritos/", { producto_id: id });
        setFavorito(true);
      }
    } catch (e) {
      Alert.alert("Favoritos", e.message);
    }
  }

  async function contactar() {
    try {
      const c = await api.post("/conversaciones/", {
        vendedor_id: p.vendedor.id,
        producto_id: p.id
      });
      navigation.navigate("Chat", { id: c.id, titulo: p.vendedor.nombre_visible });
    } catch (e) {
      Alert.alert("No se pudo abrir el chat", e.message);
    }
  }

  function reportar() {
    Alert.alert(
      "Reportar publicacion",
      "El equipo de moderacion revisara este contenido.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reportar",
          style: "destructive",
          onPress: async () => {
            try {
              await api.post("/reportes/", {
                motivo: "enganeso",
                descripcion: "Reporte rapido desde la aplicacion.",
                producto: p.id
              });
              Alert.alert("Gracias", "Tu reporte fue enviado a los moderadores.");
            } catch (e) {
              Alert.alert("No se pudo reportar", e.message);
            }
          }
        }
      ]
    );
  }

  if (cargando) return <Cargando texto="Cargando producto…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  const esDueno = p.vendedor?.id === usuario?.id;
  const estado = ESTADOS[p.disponibilidad] || ESTADOS.disponible;
  const imagenes = (p.imagenes || []).map((i) => urlImagen(i.url)).filter(Boolean);
  const puedeContactar = !esDueno && p.disponibilidad === "disponible";

  return (
    <View className="flex-1 bg-fondo">
      <View className="flex-row items-center justify-between px-4 pb-2 pt-12">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
        </TouchableOpacity>
        <View className="flex-row gap-4">
          <TouchableOpacity onPress={alternarFavorito} className="p-1">
            <Ionicons
              name={favorito ? "heart" : "heart-outline"}
              size={24}
              color={favorito ? "#dc2626" : "#0f3d5e"}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={reportar} className="p-1">
            <Ionicons name="flag-outline" size={22} color="#0f3d5e" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <FlatList
          horizontal
          data={imagenes.length ? imagenes : [null]}
          keyExtractor={(item, i) => `img-${i}`}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) =>
            setImagen(Math.round(e.nativeEvent.contentOffset.x / ANCHO))
          }
          renderItem={({ item }) =>
            item ? (
              <Image source={{ uri: item }} className="h-64 rounded-2xl bg-slate-100" style={{ width: ANCHO - 32 }} resizeMode="cover" />
            ) : (
              <View className="items-center justify-center rounded-2xl bg-slate-100" style={{ width: ANCHO - 32, height: 256 }}>
                <Ionicons name="image-outline" size={54} color="#cbd5e1" />
                <Text className="mt-2 text-sm text-slate-400">Sin fotografia</Text>
              </View>
            )
          }
        />
        {imagenes.length > 1 ? (
          <View className="mt-2 flex-row justify-center gap-1.5">
            {imagenes.map((_, i) => (
              <View
                key={i}
                className={`h-2 rounded-full ${i === imagen ? "w-5 bg-marca-600" : "w-2 bg-slate-300"}`}
              />
            ))}
          </View>
        ) : null}

        <View className="mt-4 flex-row items-center gap-2">
          <View className={`rounded-full px-2.5 py-1 ${estado.color}`}>
            <Text className="text-[12px] font-bold">{estado.texto}</Text>
          </View>
          <View className="rounded-full bg-marca-50 px-2.5 py-1">
            <Text className="text-[12px] font-bold text-marca-600">{p.categoria_nombre}</Text>
          </View>
          <View className="rounded-full bg-slate-100 px-2.5 py-1">
            <Text className="text-[12px] font-bold text-slate-600">
              {p.estado === "nuevo" ? "Nuevo" : p.estado === "usado" ? "Usado" : p.tipo === "servicio" ? "Servicio" : "Articulo"}
            </Text>
          </View>
        </View>

        <Text className="mt-3 text-[24px] font-extrabold leading-8 text-slate-800">{p.titulo}</Text>
        <Text className="mt-1 text-[30px] font-extrabold text-marca-600">{formatearPrecio(p.precio)}</Text>

        <TouchableOpacity
          onPress={() => navigation.navigate("Vendedor", { id: p.vendedor.id })}
          className="mt-3 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-marca-600">
            <Text className="text-[15px] font-bold text-white">
              {(p.vendedor?.nombre_visible || "?").charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-bold text-slate-800">{p.vendedor?.nombre_visible}</Text>
            <Text className="text-[12px] text-slate-500">
              {p.vendedor?.carrera || "Estudiante"} · {p.vendedor?.productos_activos ?? 0} publicaciones
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        {p.ubicacion_entrega ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-2xl bg-acento/10 p-3">
            <Ionicons name="location" size={18} color="#00897b" />
            <Text className="flex-1 text-[13px] font-semibold text-acento">
              Entrega en: {p.ubicacion_entrega}
            </Text>
          </View>
        ) : null}

        <Text className="mt-4 text-[15px] font-bold text-slate-800">Descripcion</Text>
        <Text className="mt-1.5 text-[14px] leading-6 text-slate-600">{p.descripcion}</Text>

        <View className="mt-4 flex-row gap-4 rounded-2xl bg-white p-3">
          <Dato etiqueta="Existencias" valor={String(p.cantidad)} />
          <Dato etiqueta="Vistas" valor={String(p.visitas)} />
          <Dato etiqueta="Publicado" valor={new Date(p.creado_en).toLocaleDateString("es-MX")} />
        </View>

        {esDueno ? (
          <View className="mt-5 gap-3">
            <Boton titulo="Editar publicacion" variante="secundario" onPress={() => navigation.navigate("Editar", { id: p.id })} />
            <Text className="text-center text-[12px] text-slate-400">
              Gestiona tu publicacion desde tu perfil
            </Text>
          </View>
        ) : puedeContactar ? (
          <View className="mt-5 gap-3">
            <Boton titulo="Contactar al vendedor" variante="acento" onPress={contactar} />
            <Text className="text-center text-[12px] text-slate-400">
              Acuerda el pago y la entrega directamente con el vendedor
            </Text>
          </View>
        ) : esDueno ? null : (
          <View className="mt-5 rounded-xl bg-slate-100 p-3">
            <Text className="text-center text-[13px] text-slate-500">
              Este articulo ya no esta disponible.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Dato({ etiqueta, valor }) {
  return (
    <View className="flex-1 items-center">
      <Text className="text-[15px] font-extrabold text-slate-700">{valor}</Text>
      <Text className="text-[11px] text-slate-500">{etiqueta}</Text>
    </View>
  );
}
