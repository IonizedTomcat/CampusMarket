// Publicar: formulario + seleccion de imagenes (galeria o camara)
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

import { api } from "../api/client";
import Boton from "../componentes/Boton";
import Campo from "../componentes/Campo";
import { Vacio } from "../componentes/Estados";
import { useAuth } from "../context/AuthContext";

const ESTADOS_ARTICULO = [
  ["nuevo", "Nuevo"],
  ["usado", "Usado"],
  ["no_aplica", "No aplica"]
];

export default function PublicarPantalla({ navigation }) {
  const { usuario } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [f, setF] = useState({
    titulo: "",
    descripcion: "",
    categoria: null,
    precio: "",
    cantidad: "1",
    tipo: "producto",
    estado: "nuevo",
    ubicacion_entrega: ""
  });
  const [fotos, setFotos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errores, setErrores] = useState({});

  const set = (clave) => (valor) => setF((x) => ({ ...x, [clave]: valor }));

  useEffect(() => {
    (async () => {
      try {
        const c = await api.get("/categorias/");
        const lista = Array.isArray(c) ? c : c.results || [];
        const validas = lista.filter(
          (x) => x.activa && (x.tipo === "ambos" || x.tipo === (f.tipo || "producto"))
        );
        setCategorias(validas);
        if (!f.categoria && validas.length) set("categoria")(validas[0].slug);
      } catch {
        // se cargara al reintentar
      }
    })();
  }, [f.tipo]);

  const elegirImagenes = useCallback(async (desdeCamara) => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        "Permiso requerido",
        "Activa el acceso a tus fotos desde los ajustes para adjuntar imagenes."
      );
      return;
    }
    let resultado;
    if (desdeCamara) {
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      if (!cam.granted) {
        Alert.alert("Permiso requerido", "Activa el acceso a la camara desde los ajustes.");
        return;
      }
      resultado = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true, aspect: [4, 3] });
    } else {
      resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 4,
        quality: 0.7
      });
    }
    if (!resultado.canceled) {
      setFotos((prev) => [...prev, ...resultado.assets.map((a) => a.uri)].slice(0, 6));
    }
  }, []);

  function validar() {
    const e = {};
    if (f.titulo.trim().length < 5) e.titulo = "Minimo 5 caracteres";
    if (f.descripcion.trim().length < 20) e.descripcion = "Cuenta mas detalles (minimo 20)";
    if (!f.categoria) e.categoria = "Elige una categoria";
    const precio = Number(f.precio);
    if (Number.isNaN(precio) || precio < 0) e.precio = "Precio invalido";
    const cantidad = Number(f.cantidad);
    if (Number.isNaN(cantidad) || cantidad < 0) e.cantidad = "Cantidad invalida";
    setErrores(e);
    return Object.keys(e).length === 0;
  }

  async function publicar() {
    if (!validar()) return;
    try {
      setCargando(true);
      const creado = await api.post("/productos/", {
        titulo: f.titulo.trim(),
        descripcion: f.descripcion.trim(),
        categoria: f.categoria,
        tipo: f.tipo,
        precio: Number(f.precio),
        cantidad: Number(f.cantidad),
        estado: f.estado,
        ubicacion_entrega: f.ubicacion_entrega.trim()
      });

      // Las imagenes se suben en una llamada aparte (multipart)
      for (const uri of fotos) {
        const fd = new FormData();
        fd.append("imagen", { uri, name: `foto_${Date.now()}.jpg`, type: "image/jpeg" });
        try {
          await api.subir(`/productos/${creado.id}/imagenes/`, fd);
        } catch {
          // una imagen que falle no invalida la publicacion
        }
      }

      Alert.alert("Publicado", "Tu publicacion ya esta en Campus Market.", [
        {
          text: "Ver",
          onPress: () => {
            setF({ titulo: "", descripcion: "", categoria: categorias[0]?.slug || null, precio: "", cantidad: "1", tipo: f.tipo, estado: "nuevo", ubicacion_entrega: "" });
            setFotos([]);
            navigation.navigate("Detalle", { id: creado.id });
          }
        }
      ]);
    } catch (e) {
      Alert.alert("No se pudo publicar", e.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-fondo">
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Text className="text-[22px] font-extrabold text-slate-800">Publicar</Text>
        <Text className="mb-4 mt-1 text-[13px] text-slate-500">
          Vende un articulo o ofrece un servicio a tus compañeros
        </Text>

        {!usuario?.verificado ? (
          <View className="mb-4 flex-row items-start gap-2 rounded-xl bg-amber-50 p-3">
            <Ionicons name="warning-outline" size={18} color="#b45309" />
            <Text className="flex-1 text-[12px] leading-5 text-amber-800">
              Tu correo aun no esta verificado. Puedes publicar, pero las cuentas verificadas
              generan mas confianza.
            </Text>
          </View>
        ) : null}

        <View className="mb-4 flex-row gap-2">
          <TipoBoton activo={f.tipo === "producto"} texto="Producto" icono="pricetag-outline" onPress={() => set("tipo")("producto")} />
          <TipoBoton activo={f.tipo === "servicio"} texto="Servicio" icono="construct-outline" onPress={() => set("tipo")("servicio")} />
        </View>

        <View className="rounded-2xl border border-slate-200 bg-white p-4">
          <Campo etiqueta="Titulo" valor={f.titulo} onChange={set("titulo")} error={errores.titulo} placeholder="Ej. Calculadora cientifica Casio" />
          <Campo etiqueta="Descripcion" valor={f.descripcion} onChange={set("descripcion")} error={errores.descripcion} multiline placeholder="Estado, caracteristicas, motivo de venta…" />

          <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">Categoria</Text>
          <View className="mb-1 flex-row flex-wrap gap-2">
            {categorias.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => set("categoria")(c.slug)}
                className={`rounded-full border px-3 py-2 ${
                  f.categoria === c.slug ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
                }`}
              >
                <Text className={`text-[13px] font-semibold ${f.categoria === c.slug ? "text-white" : "text-slate-600"}`}>
                  {c.icono ? `${c.icono} ` : ""}{c.nombre}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {errores.categoria ? <Text className="mb-2 text-[12px] text-peligro">{errores.categoria}</Text> : null}

          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <Campo etiqueta="Precio (MXN)" valor={f.precio} onChange={set("precio")} teclado="numeric" error={errores.precio} placeholder="0" />
            </View>
            <View className="flex-1">
              <Campo etiqueta="Cantidad" valor={f.cantidad} onChange={set("cantidad")} teclado="numeric" error={errores.cantidad} />
            </View>
          </View>

          <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">Estado del articulo</Text>
          <View className="mb-3 flex-row gap-2">
            {ESTADOS_ARTICULO.map(([v, t]) => (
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

          <Campo etiqueta="Lugar de entrega (opcional)" valor={f.ubicacion_entrega} onChange={set("ubicacion_entrega")} placeholder="Ej. Biblioteca central" />
        </View>

        <Text className="mb-2 mt-5 text-[15px] font-bold text-slate-800">Fotografias</Text>
        <View className="flex-row flex-wrap gap-2">
          {fotos.map((uri, i) => (
            <View key={`${uri}-${i}`} className="relative">
              <Image source={{ uri }} className="h-24 w-24 rounded-xl bg-slate-100" />
              <TouchableOpacity
                onPress={() => setFotos((p) => p.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1"
              >
                <Ionicons name="close" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
          {fotos.length < 6 ? (
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => elegirImagenes(false)}
                className="h-24 w-24 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white"
              >
                <Ionicons name="images-outline" size={26} color="#0f3d5e" />
                <Text className="mt-1 text-[11px] font-semibold text-marca-600">Galeria</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => elegirImagenes(true)}
                className="h-24 w-24 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white"
              >
                <Ionicons name="camera-outline" size={26} color="#0f3d5e" />
                <Text className="mt-1 text-[11px] font-semibold text-marca-600">Camara</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
        <Text className="mt-2 text-[12px] text-slate-400">
          {fotos.length}/6 imagenes · se suben al servidor al publicar
        </Text>

        <Boton titulo="Publicar ahora" onPress={publicar} cargando={cargando} className="mt-5" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TipoBoton({ activo, texto, icono, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-3 ${
        activo ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
      }`}
    >
      <Ionicons name={icono} size={17} color={activo ? "#fff" : "#64748b"} />
      <Text className={`text-[14px] font-bold ${activo ? "text-white" : "text-slate-600"}`}>{texto}</Text>
    </TouchableOpacity>
  );
}
