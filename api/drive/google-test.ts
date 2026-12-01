import type { VercelRequest, VercelResponse } from "@vercel/node"
import { google } from "googleapis"

export default function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  return res.status(200).json({
    funcionando: true,
    googleapis: !!google.drive,
  })
}