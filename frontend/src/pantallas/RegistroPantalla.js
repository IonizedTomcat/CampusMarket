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

const CARRERAS = [
  "Ingenieria en Sistemas",
  "Ingenieria Industrial",
  "Administracion de Empresas",
  "Contaduria",
  "Diseño Grafico",
  "Mercadotecnia",
  "TSU en Tecnologias de la Informacion",
  "Otra"
];

export default function RegistroPantalla({ navigation }) {
  const { registrarse } = useAuth();
  const [f, setF] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    matricula: "",
    carrera: ""
  });
  const [cargando, setCargando] = useState(false);

  const set = (clave) => (valor) => setF((x) => ({ ...x, [clave]: valor }));

  async function crear() {
    if (!f.username.trim() || !f.email.trim() || !f.password) {
      Alert.alert("Faltan datos", "Nombre de usuario, correo y contrasena son obligatorios.");
      return;
    }
    if (f.password.length < 8) {
      Alert.alert("Contrasena corta", "Usa al menos 8 caracteres.");
      return;
    }
    try {
      setCargando(true);
      await registrarse({
        ...f,
        username: f.username.trim(),
        email: f.email.trim()
      });
    } catch (e) {
      Alert.alert("No se pudo crear la cuenta", e.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-fondo"
    >
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mb-4 flex-row items-center gap-1">
          <Ionicons name="arrow-back" size={20} color="#0f3d5e" />
          <Text className="text-[14px] font-bold text-marca-600">Volver</Text>
        </TouchableOpacity>

        <Text className="text-[26px] font-extrabold text-slate-800">Crea tu cuenta</Text>
        <Text className="mb-5 mt-1 text-[14px] text-slate-500">
          Solo para miembros de la comunidad universitaria.
        </Text>

        <View className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Campo etiqueta="Nombre de usuario" valor={f.username} onChange={set("username")} placeholder="carlos123" />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo etiqueta="Nombre" valor={f.first_name} onChange={set("first_name")} placeholder="Carlos" />
            </View>
            <View className="flex-1">
              <Campo etiqueta="Apellido" valor={f.last_name} onChange={set("last_name")} placeholder="Perez" />
            </View>
          </View>
          <Campo
            etiqueta="Correo institucional"
            valor={f.email}
            onChange={set("email")}
            teclado="email-address"
            placeholder="nombre@utdelacosta.edu.mx"
          />
          <Campo
            etiqueta="Contrasena (minimo 8 caracteres)"
            valor={f.password}
            onChange={set("password")}
            placeholder="••••••••"
          />
          <Campo etiqueta="Matricula (opcional)" valor={f.matricula} onChange={set("matricula")} placeholder="AL01-0001" />

          <Text className="mb-1.5 text-[13px] font-semibold text-slate-600">Carrera</Text>
          <View className="mb-2 flex-row flex-wrap gap-2">
            {CARRERAS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => set("carrera")(c)}
                className={`rounded-full border px-3 py-1.5 ${
                  f.carrera === c ? "border-marca-600 bg-marca-600" : "border-slate-300 bg-white"
                }`}
              >
                <Text className={`text-[12px] font-semibold ${f.carrera === c ? "text-white" : "text-slate-600"}`}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Boton titulo="Crear cuenta" onPress={crear} cargando={cargando} className="mt-3" />
        </View>

        <View className="mt-4 flex-row items-start gap-2 rounded-xl bg-marca-50 p-3">
          <Ionicons name="information-circle" size={18} color="#0f3d5e" />
          <Text className="flex-1 text-[12px] leading-5 text-slate-600">
            Si usas un correo institucional tu cuenta queda verificada automaticamente y aparece
            con el distintivo de estudiante verificado.
          </Text>
        </View>

        <TouchableOpacity onPress={() => navigation.goBack()} className="mt-6 items-center">
          <Text className="text-[14px] text-slate-600">
            ¿Ya tienes cuenta? <Text className="font-bold text-acento">Inicia sesion</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
