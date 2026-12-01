import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"
import { obtenerUsuarioAutenticado } from "../../server/drive-auth"

const carpetas = [
  {
    carpeta: "Preparación",
    id: "1x8VjwT1ddam_behL6TFFf_avNs2SVJll",
  },
  {
    carpeta: "Extrusión",
id: "16qLMPndY5tX0VgXU2u8M2CCe0S_-q-ee",
  },
  {
    carpeta: "Fibras",
    id: "1D84Ggh27OhEB3OHe56pczY9KdvWDdW_B",
  },
  {
    carpeta: "Mantenimiento",
    id: "1AZ19Ka47NkbZnq3icloaiZccV2R2aS3R",
  },
  {
    carpeta: "Manuales y documentación",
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
    const usuario = await obtenerUsuarioAutenticado(req)

    if (!usuario) {
      return res.status(401).json({ error: "No autorizado." })
    }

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

    const resultados = await Promise.all(
      carpetas.map(async (carpeta) => {
        const { data } = await drive.files.get({
          fileId: carpeta.id,
          supportsAllDrives: true,
          fields: "id,name,mimeType",
        })

        return {
          carpeta: carpeta.carpeta,
          accesible: true,
          tipo: data.mimeType,
        }
      })
    )

    return res.status(200).json({
      conectado: true,
      carpetas: resultados,
    })
  } catch (error) {
    console.error("Error al probar Google Drive:", error)

    return res.status(500).json({
      conectado: false,
      error:
        error instanceof Error
          ? error.message
          : "Error desconocido al conectar con Google Drive.",
    })
  }
}