import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"

export default function handler(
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

    return res.status(200).json({
      funcionando: true,
      googleAuth: !!auth,
      tieneClientEmail: !!credenciales.client_email,
      tienePrivateKey: !!credenciales.private_key,
    })
  } catch (error) {
    console.error("Error al inicializar GoogleAuth:", error)

    return res.status(500).json({
      funcionando: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    })
  }
}