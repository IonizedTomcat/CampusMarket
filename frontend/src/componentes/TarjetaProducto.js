// Tarjeta de producto/servicio usada en Inicio, Explorar, Favoritos y Perfil
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { urlImagen } from "../api/client";

export function formatearPrecio(precio) {
  const n = Number(precio || 0);
  return n === 0 ? "Gratis" : `$${n.toLocaleString("es-MX", { minimumFractionDigits: 0 })}`;
}

const ETIQUETAS_ESTADO = {
  disponible: { texto: "Disponible", color: "bg-emerald-100 text-emerald-700" },
  pausado: { texto: "Pausado", color: "bg-amber-100 text-amber-700" },
  vendido: { texto: "Vendido", color: "bg-slate-200 text-slate-600" },
  agotado: { texto: "Agotado", color: "bg-orange-100 text-orange-700" },
  retirado: { texto: "Retirado", color: "bg-red-100 text-red-700" }
};

export default function TarjetaProducto({ producto, onPress, onVendedor, esFavorito, onFavorito }) {
  const imagen = urlImagen(producto.url_principal);
  const estado = ETIQUETAS_ESTADO[producto.disponibilidad] || ETIQUETAS_ESTADO.disponible;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      className="mb-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <View className="h-40 w-full bg-slate-100">
        {imagen ? (
          <Image source={{ uri: imagen }} className="h-full w-full" resizeMode="cover" />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Ionicons name="image-outline" size={38} color="#cbd5e1" />
          </View>
        )}
        <View className={`absolute left-2 top-2 rounded-full px-2 py-0.5 ${estado.color}`}>
          <Text className="text-[11px] font-bold">{estado.texto}</Text>
        </View>
        {producto.estado === "nuevo" ? (
          <View className="absolute right-2 top-2 rounded-full bg-marca-600 px-2 py-0.5">
            <Text className="text-[11px] font-bold text-white">Nuevo</Text>
          </View>
        ) : null}
        {onFavorito ? (
          <TouchableOpacity
            onPress={onFavorito}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="absolute bottom-2 right-2 rounded-full bg-white/90 p-2"
          >
            <Ionicons
              name={esFavorito ? "heart" : "heart-outline"}
              size={20}
              color={esFavorito ? "#dc2626" : "#64748b"}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="p-3">
        <Text numberOfLines={2} className="text-[15px] font-bold text-slate-800">
          {producto.titulo}
        </Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          <View className="rounded-full bg-marca-50 px-2 py-0.5">
            <Text className="text-[11px] font-semibold text-marca-600">
              {producto.categoria_nombre}
            </Text>
          </View>
          {producto.tipo === "servicio" ? (
            <View className="rounded-full bg-acento/10 px-2 py-0.5">
              <Text className="text-[11px] font-semibold text-acento">Servicio</Text>
            </View>
          ) : null}
        </View>
        <View className="mt-2 flex-row items-center justify-between">
          <Text className="text-lg font-extrabold text-marca-600">
            {formatearPrecio(producto.precio)}
          </Text>
          <TouchableOpacity onPress={onVendedor} className="flex-row items-center gap-1">
            <Ionicons name="person-circle-outline" size={16} color="#64748b" />
            <Text className="text-[12px] text-slate-500" numberOfLines={1}>
              {producto.vendedor?.nombre_visible || "Estudiante"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}
