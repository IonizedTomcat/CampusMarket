// Editar / gestionar una publicacion propia
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { api, urlImagen } from "../api/client";
import Boton from "../componentes/Boton";
import Campo from "../componentes/Campo";
import { Cargando, ErrorVista } from "../componentes/Estados";

const ACCIONES = [
  ["pausar", "Pausar", "pause-circle-outline"],
  ["retomar", "Reactivar", "play-circle-outline"],
  ["vendido", "Marcar vendido", "checkmark-done-outline"],
  ["agotado", "Marcar agotado", "close-circle-outline"]
];

export default function EditarPantalla({ route, navigation }) {
  const { id } = route.params;
  const [p, setP] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [f, setF] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      const [prod, cats] = await Promise.all([
        api.get(`/productos/${id}/`),
        api.get("/categorias/")
      ]);
      setP(prod);
      setCategorias(Array.isArray(cats) ? cats : cats.results || []);
      setF({
        titulo: prod.titulo,
        descripcion: prod.descripcion,
        categoria: prod.categoria,
        precio: String(prod.precio),
        cantidad: String(prod.cantidad),
        estado: prod.estado,
        ubicacion_entrega: prod.ubicacion_entrega || ""
      });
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

  const set = (clave) => (valor) => setF((x) => ({ ...x, [clave]: valor }));

  async function guardar() {
    if (f.titulo.trim().length < 5 || f.descripcion.trim().length < 20) {
      Alert.alert("Revisa el formulario", "Titulo minimo 5 y descripcion minimo 20 caracteres.");
      return;
    }
    try {
      setGuardando(true);
      await api.patch(`/productos/${id}/`, {
        titulo: f.titulo.trim(),
        descripcion: f.descripcion.trim(),
        categoria: f.categoria,
        precio: Number(f.precio),
        cantidad: Number(f.cantidad),
        estado: f.estado,
        ubicacion_entrega: f.ubicacion_entrega.trim()
      });
      Alert.alert("Guardado", "Los cambios se aplicaron correctamente.", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      Alert.alert("No se pudo guardar", e.message);
    } finally {
      setGuardando(false);
    }
  }

  async function accion(accion) {
    try {
      const r = await api.post(`/productos/${id}/${accion}/`);
      setP((x) => ({ ...x, disponibilidad: r.disponibilidad }));
      Alert.alert("Listo", r.detalle);
    } catch (e) {
      Alert.alert("No se pudo completar", e.message);
    }
  }

  async function agregarImagen() {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert("Permiso requerido", "Activa el acceso a tus fotos en los ajustes.");
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 4,
      quality: 0.7
    });
    if (r.canceled) return;
    for (const asset of r.assets) {
      const fd = new FormData();
      fd.append("imagen", { uri: asset.uri, name: `foto_${Date.now()}.jpg`, type: "image/jpeg" });
      try {
        const actualizado = await api.subir(`/productos/${id}/imagenes/`, fd);
        setP(actualizado);
      } catch (e) {
        Alert.alert("Imagen", e.message);
      }
    }
  }

  async function eliminarImagen(imagenId) {
    try {
      await api.del(`/productos/${id}/imagenes/${imagenId}/`);
      setP((x) => ({ ...x, imagenes: x.imagenes.filter((i) => i.id !== imagenId) }));
    } catch (e) {
      Alert.alert("Imagen", e.message);
    }
  }

  async function eliminarPublicacion() {
    Alert.alert(
      "Eliminar publicacion",
      "Esta accion es permanente y no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await api.del(`/productos/${id}/`);
              Alert.alert("Eliminada", "Tu publicacion fue retirada del mercado.");
              navigation.goBack();
            } catch (e) {
              Alert.alert("No se pudo eliminar", e.message);
            }
          }
        }
      ]
    );
  }

  if (cargando || !f) return <Cargando texto="Cargando publicacion…" />;
  if (error)
    return (
      <View className="flex-1 p-4 pt-12">
        <ErrorVista mensaje={error} onReintentar={cargar} />
      </View>
    );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-fondo">
      <View className="flex-row items-center gap-2 px-4 pb-2 pt-12">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f3d5e" />
        </TouchableOpacity>
        <Text className="text-[20px] font-extrabold text-slate-800">Editar publicacion</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-4">
          <Text className="mb-3 text-[13px] font-bold uppercase tracking-wide text-slate-400">
            Estado actual: {p.disponibilidad}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {ACCIONES.map(([v, t, icono]) => (
              <TouchableOpacity
                key={v}
                onPress={() => accion(v)}
                className="flex-row items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2"
              >
                <Ionicons name={icono} size={15} color="#0f3d5e" />
                <Text className="text-[12px] font-semibold text-slate-700">{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="rounded-2xl border border-slate-200 bg-white p-4">
          <Campo etiqueta="Titulo" valor={f.titulo} onChange={set("titulo")} />
          <Campo etiqueta="Descripcion" valor={f.descripcion} onChange={set("descripcion")} multiline />

          <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">Categoria</Text>
          <View className="mb-3 flex-row flex-wrap gap-2">
            {categorias
              .filter((c) => c.tipo === "ambos" || c.tipo === p.tipo)
              .map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => set("categoria")(c.slug)}
                  className={`rounded-full border px-3 py-2 ${
                    f.categoria === c.slug ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
                  }`}
                >
                  <Text className={`text-[13px] font-semibold ${f.categoria === c.slug ? "text-white" : "text-slate-600"}`}>
                    {c.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo etiqueta="Precio (MXN)" valor={f.precio} onChange={set("precio")} teclado="numeric" />
            </View>
            <View className="flex-1">
              <Campo etiqueta="Cantidad" valor={f.cantidad} onChange={set("cantidad")} teclado="numeric" />
            </View>
          </View>

          <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">Estado del articulo</Text>
          <View className="mb-2 flex-row gap-2">
            {[["nuevo", "Nuevo"], ["usado", "Usado"], ["no_aplica", "No aplica"]].map(([v, t]) => (
              <TouchableOpacity
                key={v}
                onPress={() => set("estado")(v)}
                className={`flex-1 rounded-full border py-2 ${
                  f.estado === v ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
                }`}
              >
                <Text className={`text-center text-[13px] font-semibold ${f.estado === v ? "text-white" : "text-slate-600"}`}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Campo etiqueta="Lugar de entrega" valor={f.ubicacion_entrega} onChange={set("ubicacion_entrega")} />
          <Boton titulo="Guardar cambios" onPress={guardar} cargando={guardando} />
        </View>

        <Text className="mb-2 mt-5 text-[15px] font-bold text-slate-800">Fotografias</Text>
        <View className="flex-row flex-wrap gap-2">
          {(p.imagenes || []).map((img) => (
            <View key={img.id} className="relative">
              <Image source={{ uri: urlImagen(img.url) }} className="h-24 w-24 rounded-xl bg-slate-100" />
              <View className="absolute left-1 top-1 rounded-full bg-marca-600 px-1.5">
                <Text className="text-[10px] font-bold text-white">{img.es_principal ? "Principal" : ""}</Text>
              </View>
              <TouchableOpacity
                onPress={() => eliminarImagen(img.id)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1"
              >
                <Ionicons name="close" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
          {(p.imagenes || []).length < 6 ? (
            <TouchableOpacity
              onPress={agregarImagen}
              className="h-24 w-24 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white"
            >
              <Ionicons name="add" size={26} color="#0f3d5e" />
              <Text className="mt-1 text-[11px] font-semibold text-marca-600">Agregar</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View className="mt-8 rounded-2xl border border-peligro/30 bg-peligro/5 p-4">
          <Text className="text-[14px] font-bold text-peligro">Zona de peligro</Text>
          <Text className="mt-1 mb-3 text-[12px] text-slate-600">
            Al eliminar, la publicacion desaparece del mercado para todos.
          </Text>
          <Boton titulo="Eliminar publicacion" variante="peligro" onPress={eliminarPublicacion} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
