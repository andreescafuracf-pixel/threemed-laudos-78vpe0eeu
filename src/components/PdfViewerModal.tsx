import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Download, Printer, ExternalLink, ShieldCheck, FileText } from 'lucide-react'
import { getDemoPdfBlob } from '@/services/exams'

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
}

export function PdfViewerModal({ open, onOpenChange, exam, onDownload }: PdfViewerModalProps) {
  if (!exam) return null

  // If exam has no direct server PDF file, create a synthetic blob URL for live browser preview
  const pdfUrl =
    exam.pdf_url ||
    URL.createObjectURL(getDemoPdfBlob(exam.exam_name, exam.patient_name, exam.exam_date))

  const handlePrint = () => {
    const iframe = document.getElementById('threemed-pdf-frame') as HTMLIFrameElement
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    } else {
      window.open(pdfUrl, '_blank')?.print()
    }
  }

  const handleDownload = () => {
    if (onDownload) {
      onDownload()
    }
    const a = document.createElement('a')
    a.href = pdfUrl
    a.download = exam.file_name || `${exam.exam_name}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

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
        <div className="flex-1 bg-slate-950 relative flex items-center justify-center p-2">
          <iframe
            id="threemed-pdf-frame"
            src={`${pdfUrl}#toolbar=1&navpanes=0`}
            title={exam.exam_name}
            className="w-full h-full rounded border-0 bg-white"
          />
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
