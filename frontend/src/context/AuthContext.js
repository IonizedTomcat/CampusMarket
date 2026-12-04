// =====================================================================
//  Sesion de usuario: token + datos del estudiante
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, guardarToken, leerToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [cargando, setCargando] = useState(true);
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);

  // Restaura la sesion guardada al abrir la aplicacion
  useEffect(() => {
    (async () => {
      try {
        const guardado = await leerToken();
        if (guardado) {
          const perfil = await api.get("/auth/perfil/");
          setToken(guardado);
          setUsuario(perfil);
        }
      } catch {
        // Token invalido o servidor caido: se limpia la sesion
        await guardarToken(null);
        setToken(null);
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const iniciarSesion = useCallback(async (email, password) => {
    const r = await api.post("/auth/login/", { email, password });
    await guardarToken(r.token);
    setToken(r.token);
    setUsuario(r.usuario);
    return r.usuario;
  }, []);

  const registrarse = useCallback(async (datos) => {
    const r = await api.post("/auth/registro/", datos);
    await guardarToken(r.token);
    setToken(r.token);
    setUsuario(r.usuario);
    return r.usuario;
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      await api.post("/auth/logout/");
    } catch {
      // Aunque falle el servidor, la sesion local se cierra igual
    }
    await guardarToken(null);
    setToken(null);
    setUsuario(null);
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const perfil = await api.get("/auth/perfil/");
    setUsuario(perfil);
    return perfil;
  }, []);

  const actualizarUsuario = useCallback((parcial) => {
    setUsuario((u) => (u ? { ...u, ...parcial } : u));
  }, []);

  const valor = useMemo(
    () => ({
      cargando,
      token,
      usuario,
      autenticado: !!token,
      iniciarSesion,
      registrarse,
      cerrarSesion,
      refrescarPerfil,
      actualizarUsuario
    }),
    [cargando, token, usuario, iniciarSesion, registrarse, cerrarSesion, refrescarPerfil, actualizarUsuario]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
