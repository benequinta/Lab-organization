
import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"

const carpetas = [
  {
    nombre: "Preparación",
    id: "1x8VjwT1ddam_behL6TFFf_avNs2SVJll",
  },
  {
    nombre: "Extrusión",
    id: "16qLMPndY5tX0VgXU2u8M2CCe0S_-q-ee",
  },
  {
    nombre: "Fibras",
    id: "1D84Ggh27OhEB3OHe56pczY9KdvWDdW_B",
  },
  {
    nombre: "Mantenimiento",
    id: "1AZ19Ka47NkbZnq3icloaiZccV2R2aS3R",
  },
  {
    nombre: "Manuales y documentación",
    id: "1HRRmzgbCTSGdhmxwtQHhQOpWRAgCfNmW",
  },
]

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método no permitido." })
  }

  try {
    const jsonCredenciales = process.env.GOOGLE_SERVICE_ACCOUNT_JSON

    if (!jsonCredenciales) {
      throw new Error("Falta GOOGLE_SERVICE_ACCOUNT_JSON.")
    }

    const credenciales = JSON.parse(jsonCredenciales)

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: credenciales.client_email,
        private_key: credenciales.private_key,
      },
      scopes: ["https://www.googleapis.com/auth/drive"],
    })

    const drive = google.drive({
      version: "v3",
      auth,
    })

    const resultados = await Promise.all(
      carpetas.map(async (carpeta) => {
        const respuesta = await drive.files.get({
          fileId: carpeta.id,
          supportsAllDrives: true,
          fields: "id,name,mimeType",
        })

        return {
          carpeta: carpeta.nombre,
          accesible: Boolean(respuesta.data.id),
          tipo: respuesta.data.mimeType,
        }
      })
    )

    return res.status(200).json({
      conectado: true,
      carpetas: resultados,
    })
  } catch (error) {
    console.error("Error conectando con Google Drive:", error)

    return res.status(500).json({
      conectado: false,
      error: "No se pudo conectar con Google Drive o acceder a las carpetas.",
    })
  }
}
