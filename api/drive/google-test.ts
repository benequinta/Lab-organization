import type { VercelRequest, VercelResponse } from "@vercel/node"
import { obtenerUsuarioAutenticado } from "./drive-auth.js"

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    const usuario = await obtenerUsuarioAutenticado(req)

    return res.status(200).json({
      funcionando: true,
      moduloCargado: true,
      funcionDisponible: typeof obtenerUsuarioAutenticado,
      autenticado: !!usuario,
    })
  } catch (error) {
    console.error("Error en google-test:", error)

    return res.status(500).json({
      funcionando: false,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}