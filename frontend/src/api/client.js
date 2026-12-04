// =====================================================================
//  Cliente HTTP de la API de Campus Market
//  Centraliza: URL base, token de sesion, errores normalizados,
//  multipart (imagenes) y absolutizacion de rutas de medios.
// =====================================================================
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

/**
 * URL base de la API.
 *  1. Variable de entorno EXPO_PUBLIC_API_URL (si existe).
 *  2. En WEB: se usa el MISMO host de la pagina (localhost en local y la
 *     IP de la PC si se abre desde otro equipo). Evita el proxy corporativo
 *     que bloquea la IP LAN.
 *  3. En MÓVIL (Expo Go): la IP de la PC definida en app.json.
 */
function resolverUrlBase() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  const enWeb =
    typeof window !== "undefined" &&
    window.location &&
    typeof window.location.hostname === "string" &&
    window.location.hostname.length > 0;

  if (enWeb) {
    return `http://${window.location.hostname}:8000/api`;
  }

  const extra = Constants.expoConfig && Constants.expoConfig.extra;
  return (extra && extra.apiUrl) || "http://192.168.40.115:8000/api";
}

export const API_URL = resolverUrlBase();

/** Raiz del servidor (para convertir rutas de imagen en URLs absolutas). */
export const SERVIDOR_URL = API_URL.replace(/\/api\/?$/, "");

const CLAVE_TOKEN = "campusmarket_token";

export const guardarToken = (token) =>
  token
    ? AsyncStorage.setItem(CLAVE_TOKEN, token)
    : AsyncStorage.removeItem(CLAVE_TOKEN);

export const leerToken = () => AsyncStorage.getItem(CLAVE_TOKEN);

/** Convierte "/media/productos/a.jpg" en una URL descargable. */
export function urlImagen(ruta) {
  if (!ruta) return null;
  if (/^https?:\/\//i.test(ruta)) return ruta;
  return SERVIDOR_URL + ruta;
}

function mensajeError(datos, status) {
  if (datos && datos.detalle) {
    const d = datos.detalle;
    if (typeof d === "string") return d;
    // Errores de validacion: {campo: [msgs]}
    return Object.values(d)
      .flat()
      .filter(Boolean)
      .join("\n");
  }
  if (status === 401) return "Tu sesion expiro. Vuelve a iniciar sesion.";
  if (status === 403) return "No tienes permiso para esta accion.";
  if (status === 404) return "No se encontro lo que buscabas.";
  if (status >= 500) return "Error del servidor. Intentalo mas tarde.";
  return "Ocurrio un problema. Intentalo de nuevo.";
}

function errorDe(status, datos) {
  const e = new Error(mensajeError(datos, status));
  e.status = status;
  e.datos = datos;
  return e;
}

async function peticion(metodo, ruta, cuerpo, opciones = {}) {
  const token = await leerToken();
  const encabezados = { Accept: "application/json", ...(opciones.encabezados || {}) };
  if (token) encabezados.Authorization = `Token ${token}`;
  if (cuerpo && !(cuerpo instanceof FormData)) {
    encabezados["Content-Type"] = "application/json";
    cuerpo = JSON.stringify(cuerpo);
  }

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: encabezados,
      body: cuerpo ?? undefined
    });
  } catch {
    throw new Error(
      "Sin conexion con el servidor. Verifica que Django este corriendo y que la URL en .env sea correcta."
    );
  }

  let datos = null;
  const texto = await respuesta.text();
  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = { detalle: texto.slice(0, 200) };
    }
  }

  if (!respuesta.ok) throw errorDe(respuesta.status, datos);
  return datos;
}

export const api = {
  get: (ruta) => peticion("GET", ruta),
  post: (ruta, cuerpo) => peticion("POST", ruta, cuerpo),
  patch: (ruta, cuerpo) => peticion("PATCH", ruta, cuerpo),
  put: (ruta, cuerpo) => peticion("PUT", ruta, cuerpo),
  del: (ruta) => peticion("DELETE", ruta),
  /** Subida de archivos (FormData con imagenes). */
  subir: (ruta, formData) => peticion("POST", ruta, formData),
  /** Construye query string ignorando valores vacios. */
  conParametros: (ruta, params = {}) => {
    const q = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    return q ? `${ruta}?${q}` : ruta;
  }
};
