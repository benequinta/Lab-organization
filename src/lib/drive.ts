
import { supabase } from "@/lib/supabase"

interface ArchivoDrive {
  id: string
  nombre: string
  tipo: string
  url: string | null
}

interface RespuestaUpload {
  exito: boolean
  archivo?: ArchivoDrive
  error?: string
}

function convertirABase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const partes: string[] = []
  const tamanoBloque = 0x8000

  for (let i = 0; i < bytes.length; i += tamanoBloque) {
    const bloque = bytes.subarray(i, i + tamanoBloque)
    partes.push(String.fromCharCode(...bloque))
  }

  return btoa(partes.join(""))
}

type CarpetaDrive =
  | "preparacion"
  | "documentacion"
  | "extrusion"
  | "mantenimiento"
  | "caracterizacion"

export async function subirArchivoDrive(
  archivo: File,
  carpeta: CarpetaDrive
): Promise<ArchivoDrive> {
  const tiposPermitidos = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/tiff",
  ]

  if (!tiposPermitidos.includes(archivo.type)) {
    throw new Error("Formato no permitido. Subí un PDF o una imagen JPG, PNG, GIF, WEBP, BMP o TIFF.")
  }

  const { data, error } = await supabase.auth.getSession()

  if (error || !data.session) {
    throw new Error("No hay una sesión activa. Volvé a iniciar sesión.")
  }

  const contenido = convertirABase64(await archivo.arrayBuffer())

  const respuesta = await fetch("/api/drive/upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify({
      nombre: archivo.name,
      contenido,
      tipo: archivo.type,
      carpeta,
    }),
  })

  const resultado: RespuestaUpload = await respuesta.json()

  if (!respuesta.ok || !resultado.exito || !resultado.archivo) {
    throw new Error(
      resultado.error || "No se pudo subir el archivo a Google Drive."
    )
  }

  return resultado.archivo
}

export async function subirPdfDrive(
  archivo: File,
  carpeta: CarpetaDrive = "preparacion"
): Promise<ArchivoDrive> {
  if (archivo.type !== "application/pdf") {
    throw new Error("Solo se permiten archivos PDF.")
  }

  return subirArchivoDrive(archivo, carpeta)
}


export async function abrirPdfDrive(fileId: string): Promise<void> {
  // Abrir la pestaña inmediatamente para evitar el bloqueo del navegador
  const ventana = window.open("about:blank", "_blank")

  if (!ventana) {
    throw new Error("El navegador bloqueó la ventana emergente.")
  }

  try {
    const { data, error } = await supabase.auth.getSession()

    if (error || !data.session) {
      throw new Error("No hay una sesión activa.")
    }

    const respuesta = await fetch(
      `/api/drive/open?id=${encodeURIComponent(fileId)}`,
      {
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
      }
    )

    if (!respuesta.ok) {
      throw new Error("No se pudo abrir el PDF de Google Drive.")
    }

    const archivo = await respuesta.blob()
    const url = URL.createObjectURL(archivo)

    ventana.location.href = url

    ventana.addEventListener("beforeunload", () => {
      URL.revokeObjectURL(url)
    })
  } catch (error) {
    ventana.close()
    throw error
  }
}