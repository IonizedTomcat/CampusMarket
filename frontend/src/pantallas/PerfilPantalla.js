// Perfil: datos academicos, publicaciones propias, ajustes y moderacion
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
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
import { Cargando, Vacio } from "../componentes/Estados";
import TarjetaProducto from "../componentes/TarjetaProducto";
import { useAuth } from "../context/AuthContext";

const ESTADOS = {
  disponible: "bg-emerald-100 text-emerald-700",
  pausado: "bg-amber-100 text-amber-700",
  vendido: "bg-slate-200 text-slate-600",
  agotado: "bg-orange-100 text-orange-700",
  retirado: "bg-red-100 text-red-700"
};

export default function PerfilPantalla({ navigation }) {
  const { usuario, refrescarPerfil, cerrarSesion, actualizarUsuario } = useAuth();
  const [productos, setProductos] = useState([]);
  const [editando, setEditando] = useState(false);
  const [f, setF] = useState({
    first_name: usuario?.first_name || "",
    last_name: usuario?.last_name || "",
    carrera: usuario?.carrera || "",
    telefono: usuario?.telefono || "",
    bio: usuario?.bio || ""
  });
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try {
      await refrescarPerfil();
      const r = await api.get(`/productos/?vendedor=${usuario.id}&incluir_pausados=1`);
      setProductos(r.results || []);
    } catch {
      // se mostrara el estado vacio
    } finally {
      setCargando(false);
    }
  }, [usuario?.id, refrescarPerfil]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  async function guardar() {
    try {
      setGuardando(true);
      const actualizado = await api.patch("/auth/perfil/", f);
      actualizarUsuario(actualizado);
      setEditando(false);
      Alert.alert("Perfil actualizado", "Tus datos se guardaron correctamente.");
    } catch (e) {
      Alert.alert("No se pudo guardar", e.message);
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarFoto() {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert("Permiso requerido", "Activa el acceso a tus fotos en los ajustes.");
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (r.canceled) return;
    try {
      const fd = new FormData();
      fd.append("foto", { uri: r.assets[0].uri, name: "perfil.jpg", type: "image/jpeg" });
      const actualizado = await api.subir("/auth/perfil/", fd);
      actualizarUsuario(actualizado);
      Alert.alert("Foto actualizada");
    } catch (e) {
      Alert.alert("No se pudo subir la foto", e.message);
    }
  }

  function confirmarSalir() {
    Alert.alert("Cerrar sesion", "Tendras que volver a iniciar sesion.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Cerrar sesion", style: "destructive", onPress: cerrarSesion }
    ]);
  }

  if (cargando) return <Cargando texto="Cargando tu perfil…" />;

  const esAdmin = usuario?.rol === "admin" || usuario?.rol === "moderador";
  const foto = urlImagen(usuario?.foto);

  return (
    <ScrollView className="flex-1 bg-fondo" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View className="items-center rounded-2xl bg-marca-600 p-5">
        <TouchableOpacity onPress={cambiarFoto}>
          {foto ? (
            <Image source={{ uri: foto }} className="h-24 w-24 rounded-full bg-white" />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-white/20">
              <Text className="text-3xl font-extrabold text-white">
                {(usuario?.nombre_visible || "?").charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View className="absolute -bottom-1 -right-1 rounded-full bg-white p-1.5">
            <Ionicons name="camera" size={15} color="#0f3d5e" />
          </View>
        </TouchableOpacity>

        <Text className="mt-3 text-xl font-extrabold text-white">{usuario?.nombre_visible}</Text>
        <Text className="text-[13px] text-white/80">{usuario?.email}</Text>

        <View className="mt-2 flex-row gap-2">
          {usuario?.verificado ? (
            <View className="flex-row items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
              <Ionicons name="shield-checkmark" size={13} color="#fff" />
              <Text className="text-[11px] font-bold text-white">Correo verificado</Text>
            </View>
          ) : (
            <View className="rounded-full bg-amber-400/90 px-2.5 py-1">
              <Text className="text-[11px] font-bold text-white">Sin verificar</Text>
            </View>
          )}
          <View className="rounded-full bg-white/20 px-2.5 py-1">
            <Text className="text-[11px] font-bold text-white">{usuario?.matricula || "Sin matricula"}</Text>
          </View>
        </View>
      </View>

      <View className="mt-4 flex-row gap-3">
        <Stat valor={String(productos.length)} etiqueta="Publicaciones" />
        <Stat valor={String(usuario?.productos_activos ?? 0)} etiqueta="Activas" />
        <Stat valor={usuario?.rol === "admin" ? "Admin" : usuario?.rol === "moderador" ? "Mod." : "Est."} etiqueta="Rol" />
      </View>

      <View className="mt-4 flex-row gap-2">
        <MenuTile icono="chatbubbles-outline" texto="Mis chats" onPress={() => navigation.navigate("Chats")} />
        <MenuTile icono="notifications-outline" texto="Notificaciones" onPress={() => navigation.navigate("Notificaciones")} />
      </View>
      <View className="mt-2 flex-row gap-2">
        <MenuTile icono="flag-outline" texto="Mis reportes" onPress={() => navigation.navigate("Reportes")} />
        <MenuTile icono="create-outline" texto="Editar datos" onPress={() => setEditando(!editando)} />
      </View>
      {esAdmin ? (
        <View className="mt-2">
          <MenuTile icono="shield-half-outline" texto="Panel de moderacion" onPress={() => navigation.navigate("Admin")} />
        </View>
      ) : null}

      {editando ? (
        <View className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <Text className="mb-3 text-[15px] font-bold text-slate-800">Editar datos</Text>
          <View className="flex-row gap-3">
            <View className="flex-1"><Campo etiqueta="Nombre" valor={f.first_name} onChange={(v) => setF({ ...f, first_name: v })} /></View>
            <View className="flex-1"><Campo etiqueta="Apellido" valor={f.last_name} onChange={(v) => setF({ ...f, last_name: v })} /></View>
          </View>
          <Campo etiqueta="Carrera" valor={f.carrera} onChange={(v) => setF({ ...f, carrera: v })} />
          <Campo etiqueta="Telefono" valor={f.telefono} onChange={(v) => setF({ ...f, telefono: v })} teclado="phone-pad" />
          <Campo etiqueta="Descripcion" valor={f.bio} onChange={(v) => setF({ ...f, bio: v })} multiline placeholder="Cuenta algo sobre ti…" />
          <Boton titulo="Guardar cambios" onPress={guardar} cargando={guardando} />
        </View>
      ) : null}

      <Text className="mb-2 mt-5 text-[15px] font-bold text-slate-800">Mis publicaciones</Text>
      {productos.length === 0 ? (
        <Vacio
          titulo="Nada publicado aun"
          mensaje="Publica tu primer articulo o servicio."
          icono="pricetags-outline"
          accion="Publicar"
          onAccion={() => navigation.navigate("Tabs", { screen: "Publicar" })}
        />
      ) : (
        productos.map((p) => (
          <View key={p.id}>
            <TarjetaProducto
              producto={p}
              onPress={() => navigation.navigate("Detalle", { id: p.id })}
              onVendedor={() => navigation.navigate("Vendedor", { id: p.vendedor.id })}
            />
            <View className="-mt-2 mb-3 flex-row gap-2">
              <MiniBoton texto="Editar" icono="create-outline" onPress={() => navigation.navigate("Editar", { id: p.id })} />
              <View className={`flex-1 items-center rounded-lg px-3 py-2 ${ESTADOS[p.disponibilidad] || ESTADOS.disponible}`}>
                <Text className="text-[12px] font-bold capitalize">{p.disponibilidad}</Text>
              </View>
            </View>
          </View>
        ))
      )}

      <View className="mt-6">
        <Boton titulo="Cerrar sesion" variante="peligro" onPress={confirmarSalir} />
      </View>
    </ScrollView>
  );
}

function Stat({ valor, etiqueta }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-slate-200 bg-white py-3">
      <Text className="text-[18px] font-extrabold text-marca-600">{valor}</Text>
      <Text className="text-[11px] text-slate-500">{etiqueta}</Text>
    </View>
  );
}

function MenuTile({ icono, texto, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-1 flex-row items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3"
    >
      <Ionicons name={icono} size={18} color="#0f3d5e" />
      <Text className="flex-1 text-[13px] font-bold text-slate-700">{texto}</Text>
      <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
    </TouchableOpacity>
  );
}

function MiniBoton({ texto, icono, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-row items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2"
    >
      <Ionicons name={icono} size={14} color="#0f3d5e" />
      <Text className="text-[12px] font-bold text-marca-600">{texto}</Text>
    </TouchableOpacity>
  );
}
