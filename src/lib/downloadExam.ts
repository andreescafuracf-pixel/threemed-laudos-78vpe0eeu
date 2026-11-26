import { getExamFileUrl, type Exam } from '@/services/exams'

interface DownloadExamParams {
  /** URL protegida do laudo (já com o token de sessão). Vazio = laudo sem PDF anexado. */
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
 * Laudos sem PDF anexado (fileUrl vazio) não têm o que baixar — o usuário é avisado.
 */
export async function downloadExamPdf({
  fileUrl,
  fileName,
  examName,
}: DownloadExamParams): Promise<void> {
  if (!fileUrl) {
    // Laudo sem binário anexado: nada a baixar (dados de produção são sempre reais)
    throw new Error('Este laudo não possui arquivo PDF anexado.')
  }

  const downloadName = fileName || `${examName || 'laudo'}.pdf`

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
