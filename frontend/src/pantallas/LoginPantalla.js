import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Boton from "../componentes/Boton";
import Campo from "../componentes/Campo";
import { useAuth } from "../context/AuthContext";

export default function LoginPantalla({ navigation }) {
  const { iniciarSesion } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ver, setVer] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    if (!email.trim() || !password) {
      Alert.alert("Faltan datos", "Escribe tu correo y tu contrasena.");
      return;
    }
    try {
      setCargando(true);
      await iniciarSesion(email.trim(), password);
      // Al cambiar el estado de sesion, RootNavigator cambia de pila solo
    } catch (e) {
      Alert.alert("No se pudo iniciar sesion", e.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-fondo"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View className="flex-1 justify-center px-7 pb-10 pt-16">
          <View className="mb-8 items-center">
            <View className="h-20 w-20 items-center justify-center rounded-3xl bg-marca-600">
              <Ionicons name="storefront" size={40} color="#fff" />
            </View>
            <Text className="mt-4 text-[28px] font-extrabold text-marca-600">Campus Market</Text>
            <Text className="mt-1 text-center text-[14px] text-slate-500">
              Compra, vende y ofrece servicios entre estudiantes
            </Text>
          </View>

          <View className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Campo
              etiqueta="Correo institucional"
              valor={email}
              onChange={setEmail}
              placeholder="tu.nombre@utdelacosta.edu.mx"
              teclado="email-address"
            />
            <Campo
              etiqueta="Contrasena"
              valor={password}
              onChange={setPassword}
              teclado="default"
              placeholder="••••••••"
            />
            <TouchableOpacity onPress={() => setVer(!ver)} className="mb-3 self-start">
              <Text className="text-[13px] font-semibold text-acento">
                {ver ? "Ocultar contrasena" : "Mostrar contrasena"}
              </Text>
            </TouchableOpacity>

            <Boton titulo="Iniciar sesion" onPress={entrar} cargando={cargando} />

            <View className="mt-3 flex-row items-center justify-center gap-1.5">
              <Ionicons name="shield-checkmark-outline" size={14} color="#64748b" />
              <Text className="text-[12px] text-slate-500">
                Tu contrasena se guarda cifrada
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("Registro")}
            className="mt-6 items-center"
          >
            <Text className="text-[14px] text-slate-600">
              ¿No tienes cuenta?{" "}
              <Text className="font-bold text-acento">Registrate como estudiante</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
