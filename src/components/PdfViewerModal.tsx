import { useEffect, useRef, useState, useCallback } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Download, Printer, ShieldCheck, FileText, AlertTriangle, Loader2 } from 'lucide-react'
import { getDemoPdfBlob } from '@/services/exams'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exam: {
    id: string
    exam_name: string
    exam_date: string
    file_name?: string
    pdf_url?: string
    patient_name?: string
  } | null
  onDownload?: () => void
  /** Token de sessão do portal do paciente (obrigatório no portal; no painel o usuário já vem autenticado) */
  token?: string
}

type ViewStatus = 'loading' | 'rendered' | 'error'

export function PdfViewerModal({
  open,
  onOpenChange,
  exam,
  onDownload,
  token,
}: PdfViewerModalProps) {
  const [status, setStatus] = useState<ViewStatus>('loading')
  const [errorMsg, setErrorMsg] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasUrlsRef = useRef<string[]>([])
  const renderSeqRef = useRef(0)

  // URL protegida do arquivo (hook exam-file.pb.js): token do portal na query,
  // ou sessão do painel enviada como cookie/credencial pelo próprio fetch.
  const fileUrl = exam?.pdf_url || ''

  const revokeCanvases = useCallback(() => {
    for (const u of canvasUrlsRef.current) URL.revokeObjectURL(u)
    canvasUrlsRef.current = []
    if (containerRef.current) containerRef.current.innerHTML = ''
  }, [])

  // Resolve a origem dos bytes do PDF: rota protegida -> fallback demo (laudos sem binário)
  const fetchPdfBytes = useCallback(async (): Promise<Uint8Array> => {
    if (fileUrl) {
      const res = await fetch(fileUrl, {
        credentials: 'include',
        headers: token ? { 'x-patient-token': token } : undefined,
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || `Falha ao carregar o laudo (HTTP ${res.status}).`)
      }
      const buf = await res.arrayBuffer()
      if (buf.byteLength === 0) throw new Error('Arquivo do laudo vazio.')
      return new Uint8Array(buf)
    }
    // Laudos de demonstração sem binário anexado: PDF sintético gerado localmente
    return new Uint8Array(
      await getDemoPdfBlob(
        exam?.exam_name || 'Laudo',
        exam?.patient_name,
        exam?.exam_date,
      ).arrayBuffer(),
    )
  }, [fileUrl, token, exam?.exam_name, exam?.patient_name, exam?.exam_date])

  // Renderização page a page com pdf.js dentro do contêiner do modal
  const renderPdf = useCallback(
    async (bytes: Uint8Array) => {
      const seq = ++renderSeqRef.current
      const container = containerRef.current
      if (!container) return

      setStatus('loading')
      revokeCanvases()

      try {
        const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise
        const containerWidth = container.clientWidth || 800

        for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
          if (seq !== renderSeqRef.current) return // modal fechado/trocou de exame

          const page = await doc.getPage(pageNum)
          const base = page.getViewport({ scale: 1 })
          const scale = Math.min(2, Math.max(1, (containerWidth - 32) / base.width))
          const viewport = page.getViewport({ scale })

          const canvas = document.createElement('canvas')
          canvas.width = Math.floor(viewport.width * (window.devicePixelRatio || 1))
          canvas.height = Math.floor(viewport.height * (window.devicePixelRatio || 1))
          canvas.style.width = '100%'
          canvas.style.maxWidth = `${Math.floor(viewport.width)}px`
          canvas.style.height = 'auto'
          canvas.className = 'bg-white shadow-md rounded'
          canvas.setAttribute('aria-label', `Página ${pageNum} de ${exam?.exam_name || 'laudo'}`)

          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('Não foi possível preparar a tela de renderização.')

          // pdfjs-dist 4.x: RenderParameters usa canvasContext (a prop `canvas`
          // só existe na API do pdf.js 5.x e causava o erro TS2353).
          await page.render({
            canvasContext: ctx,
            viewport,
            transform:
              window.devicePixelRatio > 1
                ? [window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0]
                : null,
          }).promise

          // Guarda dataURL para reimpressão sem re-render
          const dataUrl = canvas.toDataURL('image/png')
          canvasUrlsRef.current.push(dataUrl)
          if (seq !== renderSeqRef.current) return

          container.appendChild(canvas)
        }

        if (seq !== renderSeqRef.current) return
        setStatus('rendered')
      } catch (err) {
        console.error('Erro ao renderizar PDF:', err)
        if (seq !== renderSeqRef.current) return
        setErrorMsg(
          'Não foi possível exibir este PDF na tela (pode estar protegido ou corrompido). ' +
            'Use "Baixar Original" para abrir o arquivo completo.',
        )
        setStatus('error')
      }
    },
    [revokeCanvases, exam?.exam_name],
  )

  useEffect(() => {
    if (!open || !exam) return
    let cancelled = false

    const run = async () => {
      try {
        const bytes = await fetchPdfBytes()
        if (cancelled) return
        await renderPdf(bytes)
      } catch (err) {
        if (cancelled) return
        console.error('Erro ao carregar PDF:', err)
        setErrorMsg(
          err instanceof Error ? err.message : 'Não foi possível carregar o arquivo do laudo.',
        )
        setStatus('error')
      }
    }
    run()

    return () => {
      cancelled = true
      renderSeqRef.current++
      revokeCanvases()
      setStatus('loading')
    }
  }, [open, exam?.id, fileUrl, token, fetchPdfBytes, renderPdf, revokeCanvases])

  const handlePrint = () => {
    const canvases = canvasUrlsRef.current
    if (canvases.length === 0) {
      window.open(fileUrl || window.location.href, '_blank')
      return
    }
    const printWindow = window.open('', '_blank', 'width=900,height=700')
    if (!printWindow) {
      alert('Permita pop-ups para imprimir o laudo.')
      return
    }
    const imgs = canvases
      .map(
        (src, i) =>
          `<img src="${src}" style="width:100%;margin-bottom:16px;" alt="Página ${i + 1}" />`,
      )
      .join('')
    printWindow.document.write(`<!DOCTYPE html>
      <html><head><title>${exam?.exam_name || 'Laudo'} - ThreeMed</title></head>
      <body style="margin:0;padding:12px;">${imgs}
      <script>window.onload=function(){window.focus();window.print();}</script>
      </body></html>`)
    printWindow.document.close()
  }

  const handleDownload = () => {
    if (onDownload) onDownload()
    const a = document.createElement('a')
    a.href =
      fileUrl ||
      URL.createObjectURL(
        getDemoPdfBlob(exam?.exam_name || 'Laudo', exam?.patient_name, exam?.exam_date),
      )
    a.download = exam?.file_name || `${exam?.exam_name || 'laudo'}.pdf`
    a.rel = 'noopener'
    if (token) {
      // Baixa via fetch autenticado para incluir o token do portal
      fetch(fileUrl, { credentials: 'include', headers: { 'x-patient-token': token } })
        .then((r) => {
          if (!r.ok) throw new Error('download')
          return r.blob()
        })
        .then((blob) => {
          const blobUrl = URL.createObjectURL(blob)
          a.href = blobUrl
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          URL.revokeObjectURL(blobUrl)
        })
        .catch(() => {
          window.open(fileUrl, '_blank')
        })
      return
    }
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  if (!exam) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[90dvh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-900 border-slate-700">
        <DialogHeader className="p-4 bg-slate-900 text-white border-b border-slate-800 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base text-white font-semibold flex items-center gap-2">
                {exam.exam_name}
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-normal inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Assinado Digitalmente
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Data do exame: {exam.exam_date} • ThreeMed Laudos Seguros
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 pr-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="text-white border-slate-700 hover:bg-slate-800 bg-slate-800/80 gap-1.5"
            >
              <Printer className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Imprimir</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleDownload}
              className="bg-sky-600 hover:bg-sky-500 text-white gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Original</span>
            </Button>
          </div>
        </DialogHeader>

        {/* PDF Viewer Area */}
        <div
          ref={containerRef}
          className="flex-1 bg-slate-950 relative overflow-y-auto flex flex-col items-center gap-4 p-4"
        >
          {status === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
              <span className="text-sm">Carregando laudo com segurança…</span>
            </div>
          )}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center p-6">
              <AlertTriangle className="w-10 h-10 text-amber-400" />
              <p className="text-sm text-slate-300 max-w-md">{errorMsg}</p>
              <Button
                type="button"
                size="sm"
                onClick={handleDownload}
                className="bg-sky-600 hover:bg-sky-500 text-white gap-1.5 mt-1"
              >
                <Download className="w-4 h-4" /> Baixar Original
              </Button>
            </div>
          )}
        </div>

        {/* Security watermark footer */}
        <div className="px-4 py-2 bg-slate-900 text-xs text-slate-400 border-t border-slate-800 flex justify-between items-center">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            Ambiente seguro certificado ThreeMed Saúde • Visualização restrita
          </span>
          <span className="text-slate-500 text-[11px]">{exam.file_name || 'laudo.pdf'}</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
