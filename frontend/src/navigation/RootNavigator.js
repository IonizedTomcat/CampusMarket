// =====================================================================
//  Mapa de navegacion
//  Inicio de sesion ─┬─ Login ─ Registro
//  App ──────────────┴─ Tabs (Inicio · Explorar · Publicar · Favoritos · Perfil)
//                       └─ pila: Detalle, Vendedor, Chat, Chats, Notificaciones,
//                                Editar publicacion, Reportes, Administracion
// =====================================================================
import { ActivityIndicator, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "../context/AuthContext";
import AdminPantalla from "../pantallas/AdminPantalla";
import ChatPantalla from "../pantallas/ChatPantalla";
import ChatsPantalla from "../pantallas/ChatsPantalla";
import DetallePantalla from "../pantallas/DetallePantalla";
import EditarPantalla from "../pantallas/EditarPantalla";
import ExplorarPantalla from "../pantallas/ExplorarPantalla";
import FavoritosPantalla from "../pantallas/FavoritosPantalla";
import InicioPantalla from "../pantallas/InicioPantalla";
import LoginPantalla from "../pantallas/LoginPantalla";
import NotificacionesPantalla from "../pantallas/NotificacionesPantalla";
import PerfilPantalla from "../pantallas/PerfilPantalla";
import PublicarPantalla from "../pantallas/PublicarPantalla";
import RegistroPantalla from "../pantallas/RegistroPantalla";
import ReportesPantalla from "../pantallas/ReportesPantalla";
import VendedorPantalla from "../pantallas/VendedorPantalla";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONOS = {
  Inicio: ["home", "home-outline"],
  Explorar: ["search", "search-outline"],
  Publicar: ["add-circle", "add-circle-outline"],
  Favoritos: ["heart", "heart-outline"],
  Perfil: ["person", "person-outline"]
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#0f3d5e",
        tabBarInactiveTintColor: "#94a3b8",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#e2e8f0",
          height: 62,
          paddingBottom: 8,
          paddingTop: 6
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarIcon: ({ focused, color, size }) => {
          const [activo, inactivo] = ICONOS[route.name] || ["ellipse", "ellipse-outline"];
          return <Ionicons name={focused ? activo : inactivo} size={size - 2} color={color} />;
        }
      })}
    >
      <Tab.Screen name="Inicio" component={InicioPantalla} />
      <Tab.Screen name="Explorar" component={ExplorarPantalla} />
      <Tab.Screen name="Publicar" component={PublicarPantalla} />
      <Tab.Screen
        name="Favoritos"
        component={FavoritosPantalla}
        options={{ title: "Guardados" }}
      />
      <Tab.Screen name="Perfil" component={PerfilPantalla} />
    </Tab.Navigator>
  );
}

const PILA = {
  headerShown: false,
  contentStyle: { backgroundColor: "#f4f7fa" },
  animation: "slide_from_right"
};

export default function RootNavigator() {
  const { cargando, autenticado } = useAuth();

  if (cargando) {
    return (
      <View className="flex-1 items-center justify-center bg-fondo">
        <ActivityIndicator size="large" color="#0f3d5e" />
        <Text className="mt-3 text-sm text-slate-500">Cargando Campus Market…</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={PILA}>
      {!autenticado ? (
        <>
          <Stack.Screen name="Login" component={LoginPantalla} />
          <Stack.Screen name="Registro" component={RegistroPantalla} />
        </>
      ) : (
        <>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Detalle" component={DetallePantalla} />
          <Stack.Screen name="Vendedor" component={VendedorPantalla} />
          <Stack.Screen name="Chats" component={ChatsPantalla} />
          <Stack.Screen name="Chat" component={ChatPantalla} />
          <Stack.Screen name="Notificaciones" component={NotificacionesPantalla} />
          <Stack.Screen name="Editar" component={EditarPantalla} />
          <Stack.Screen name="Reportes" component={ReportesPantalla} />
          <Stack.Screen name="Admin" component={AdminPantalla} />
        </>
      )}
    </Stack.Navigator>
  );
}
