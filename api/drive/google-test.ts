import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"
import { obtenerUsuarioAutenticado } from "../../server/drive-auth"


export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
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

    const { data } = await drive.files.get({
      fileId: "1x8VjwT1ddam_behL6TFFf_avNs2SVJll",
      supportsAllDrives: true,
      fields: "id,name,mimeType",
    })

    return res.status(200).json({
      funcionando: true,
      carpeta: data.name,
      tipo: data.mimeType,
    })
  } catch (error) {
    console.error("Error al consultar Google Drive:", error)

    return res.status(500).json({
      funcionando: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    })
  }
}