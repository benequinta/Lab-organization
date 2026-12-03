
import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"
import { Readable } from "stream"
import { obtenerUsuarioAutenticado } from "./drive-auth.js"

const CARPETAS_DRIVE = {
  preparacion: "1x8VjwT1ddam_behL6TFFf_avNs2SVJll",
  documentacion: "1HRRmzgbCTSGdhmxwtQHhQOpWRAgCfNmW",
  extrusion: "16qLMPndY5tX0VgXU2u8M2CCe0S_-q-ee",
  mantenimiento: "1AZ19Ka47NkbZnq3icloaiZccV2R2aS3R",
  caracterizacion: "1GgSbgzUm4vRSP_cXT_Wmz7Ri77UKsJqe",

}


export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido." })
  }

  try {
    // Verificar que el usuario tenga una sesión válida
    const usuario = await obtenerUsuarioAutenticado(req)

    if (!usuario) {
      return res.status(401).json({ error: "No autorizado." })
    }

    // Validar los datos recibidos
const {
  nombre,
  contenido,
  tipo,
  carpeta = "preparacion",
} = req.body || {}

    if (!nombre || !contenido || !tipo) {
      return res.status(400).json({
        error: "Faltan datos del archivo.",
      })
    }

    const tiposPermitidos = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff",
]

if (!tiposPermitidos.includes(tipo)) {
  return res.status(400).json({
    error: "Solo se permiten archivos PDF o imágenes JPG, PNG, GIF, WEBP, BMP y TIFF.",
  })
}

if (!(carpeta in CARPETAS_DRIVE)) {
  return res.status(400).json({
    error: "Carpeta de destino no válida.",
  })
}

const carpetaDestino =
  CARPETAS_DRIVE[carpeta as keyof typeof CARPETAS_DRIVE]
  

    // Decodificar el archivo recibido en Base64
    const archivo = Buffer.from(contenido, "base64")

    if (archivo.length === 0) {
      return res.status(400).json({
        error: "El archivo está vacío.",
      })
    }

    // Inicializar Google Drive
    const credenciales = JSON.parse(
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "{}"
    )

    const auth = new google.auth.GoogleAuth({
      credentials: credenciales,
      scopes: ["https://www.googleapis.com/auth/drive"],
    })

    const drive = google.drive({
      version: "v3",
      auth,
    })

    // Subir el archivo a la carpeta Preparación
    const { data } = await drive.files.create({
      requestBody: {
        name: nombre,
        mimeType: tipo,
        parents: [carpetaDestino],
      },
      media: {
        mimeType: tipo,
body: Readable.from([archivo]),
      },
      supportsAllDrives: true,
      fields: "id,name,mimeType,webViewLink",
    })

    return res.status(200).json({
      exito: true,
      archivo: {
        id: data.id,
        nombre: data.name,
        tipo: data.mimeType,
        url: data.webViewLink,
      },
    })
  } catch (error) {
    console.error("Error al subir archivo a Google Drive:", error)

    return res.status(500).json({
      exito: false,
      error:
        error instanceof Error
          ? error.message
          : "Error desconocido al subir el archivo.",
    })
  }
}
