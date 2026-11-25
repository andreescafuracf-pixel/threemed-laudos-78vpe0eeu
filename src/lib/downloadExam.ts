import { getDemoPdfBlob } from '@/services/exams'

interface DownloadExamParams {
  /** URL protegida do laudo (já com o token de sessão). Vazio = laudo demo sem binário. */
  fileUrl: string
  fileName?: string
  examName: string
  examDate?: string
  patientName?: string
}

export function saveBlobUrl(blobUrl: string, downloadName: string) {
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = downloadName
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  // a.remove() remove o nó do próprio pai, sem removeChild no document.body
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
}

/**
 * Baixa o PDF original do laudo pela URL protegida do backend.
 * Se o download falhar, abre a URL protegida em nova aba.
 */
export async function downloadExamPdf({
  fileUrl,
  fileName,
  examName,
  examDate,
  patientName,
}: DownloadExamParams): Promise<void> {
  const downloadName = fileName || `${examName || 'laudo'}.pdf`

  if (!fileUrl) {
    // Laudo de demonstração sem binário anexado: gera o PDF sintético localmente
    const blob = getDemoPdfBlob(examName || 'Laudo', patientName, examDate)
    saveBlobUrl(URL.createObjectURL(blob), downloadName)
    return
  }

  try {
    const res = await fetch(fileUrl)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const blob = await res.blob()
    if (blob.size === 0) throw new Error('Arquivo vazio')
    saveBlobUrl(URL.createObjectURL(blob), downloadName)
  } catch {
    window.open(fileUrl, '_blank', 'noopener')
  }
}
