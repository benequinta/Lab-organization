
import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"
import { pipeline } from "node:stream/promises"
import { obtenerUsuarioAutenticado } from "./drive-auth.js"

const CARPETAS_PERMITIDAS = [
  "1x8VjwT1ddam_behL6TFFf_avNs2SVJll", // Preparación
  "1HRRmzgbCTSGdhmxwtQHhQOpWRAgCfNmW", // Manuales y documentación
  "16qLMPndY5tX0VgXU2u8M2CCe0S_-q-ee", // Extrusión
  "1AZ19Ka47NkbZnq3icloaiZccV2R2aS3R", // Mantenimiento
  "1GgSbgzUm4vRSP_cXT_Wmz7Ri77UKsJqe", // Caracterización
]

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método no permitido." })
  }

  try {
    // Verificar sesión
    const usuario = await obtenerUsuarioAutenticado(req)

    if (!usuario) {
      return res.status(401).json({ error: "No autorizado." })
    }

    const fileId = req.query.id

    if (typeof fileId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(fileId)) {
      return res.status(400).json({ error: "ID de archivo inválido." })
    }

    // Conectar con Google Drive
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

    // Comprobar que el archivo pertenece a Preparación
    const { data: metadata } = await drive.files.get({
      fileId,
      supportsAllDrives: true,
      fields: "id,name,mimeType,parents",
    })

const tiposPermitidos = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff",
]

if (
  !tiposPermitidos.includes(metadata.mimeType || "") ||
  !metadata.parents?.some((carpeta) =>
    CARPETAS_PERMITIDAS.includes(carpeta)
  )
) {
  return res.status(403).json({
    error: "No se puede acceder a este archivo.",
  })
}

    // Obtener el contenido del PDF
    const respuesta = await drive.files.get(
      {
        fileId,
        supportsAllDrives: true,
        alt: "media",
      },
      {
        responseType: "stream",
      }
    )

    const nombre = encodeURIComponent(metadata.name || "archivo")

res.setHeader("Content-Type", metadata.mimeType || "application/octet-stream")
    res.setHeader(
      "Content-Disposition",
      `inline; filename*=UTF-8''${nombre}`
    )
    res.setHeader("Cache-Control", "private, no-store")

    await pipeline(respuesta.data, res)
  } catch (error) {
    console.error("Error al abrir PDF de Google Drive:", error)

    if (!res.headersSent) {
      return res.status(500).json({
        error: "No se pudo abrir el archivo.",
      })
    }

    res.destroy()
  }
}
