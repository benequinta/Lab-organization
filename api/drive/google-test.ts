import type { VercelRequest, VercelResponse } from "@vercel/node"
import { obtenerUsuarioAutenticado } from "./drive-auth"


export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    const modulo = await import("./drive-auth")
const usuario = await obtenerUsuarioAutenticado(req)

    return res.status(200).json({
      funcionando: true,
      moduloCargado: true,
      funcionDisponible: typeof modulo.obtenerUsuarioAutenticado,
      usuario: usuario || null,
    })
  } catch (error) {
    console.error("Error cargando drive-auth:", error)

    return res.status(500).json({
      funcionando: false,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : null,
    })
  }
}