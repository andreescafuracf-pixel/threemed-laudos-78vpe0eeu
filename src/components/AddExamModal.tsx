import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  UploadCloud,
  FileCheck2,
  AlertTriangle,
  X,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'

import { createExam } from '@/services/exams'
import { validatePDFMagicBytes, formatBytes } from '@/lib/masks'

const examSchema = z.object({
  exam_name: z.string().min(2, 'Informe o nome do exame médico'),
  exam_date: z.string().min(1, 'Informe a data de realização do exame'),
})

interface AddExamModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patientId: string
  patientName: string
  onSuccess: () => void
}

export function AddExamModal({
  open,
  onOpenChange,
  patientId,
  patientName,
  onSuccess,
}: AddExamModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof examSchema>>({
    resolver: zodResolver(examSchema),
    mode: 'onTouched',
    defaultValues: {
      exam_name: '',
      exam_date: new Date().toISOString().split('T')[0],
    },
  })

  const handleFileValidation = async (file: File) => {
    setFileError(null)

    // 1. Check extension and MIME
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setFileError('O arquivo selecionado não é um documento PDF válido.')
      return false
    }

    // 2. Check maximum size (20 MB)
    if (file.size > 20 * 1024 * 1024) {
      setFileError('O arquivo excede o limite máximo permitido de 20 MB.')
      return false
    }

    // 3. Deep magic bytes verification (%PDF)
    const isRealPdf = await validatePDFMagicBytes(file)
    if (!isRealPdf) {
      setFileError('Arquivo corrompido ou inválido. O cabeçalho não corresponde a um PDF real.')
      return false
    }

    setSelectedFile(file)
    return true
  }

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFileValidation(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await handleFileValidation(e.target.files[0])
    }
  }

  const onSubmit = async (values: z.infer<typeof examSchema>) => {
    if (!selectedFile) {
      setFileError('Selecione ou arraste o arquivo PDF do laudo antes de continuar.')
      return
    }

    setIsSubmitting(true)
    setUploadProgress(15)

    try {
      // Simulate visual smooth upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 85) {
            clearInterval(progressInterval)
            return 85
          }
          return prev + 15
        })
      }, 100)

      await createExam({
        patientId,
        patientName,
        examName: values.exam_name,
        examDate: values.exam_date,
        file: selectedFile,
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      toast.success('Laudo anexado com sucesso ao prontuário do paciente!')
      setTimeout(() => {
        onSuccess()
        onOpenChange(false)
        form.reset()
        setSelectedFile(null)
        setUploadProgress(0)
      }, 400)
    } catch (err: any) {
      toast.error(err.message || 'Falha ao salvar exame.')
      setUploadProgress(0)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-white border-slate-200">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </span>
            Adicionar Novo Laudo / Exame
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Paciente vinculado: <strong className="text-slate-800">{patientName}</strong>
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="exam_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-slate-700">
                    Nome do Exame / Procedimento <span className="text-rose-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Ressonância Magnética de Encéfalo com Contraste"
                      required
                      className="text-base sm:text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="exam_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-slate-700">
                    Data de Realização do Exame <span className="text-rose-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input type="date" required className="text-base sm:text-sm" {...field} />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            {/* Drag & Drop Area */}
            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="laudo-pdf-upload"
                className="text-xs font-semibold text-slate-700 flex items-center justify-between"
              >
                <span>
                  Arquivo do Laudo (Exclusivamente PDF) <span className="text-rose-500">*</span>
                </span>
                <span className="text-[11px] text-slate-400 font-normal">Máx 20 MB</span>
              </label>

              <button
                type="button"
                id="laudo-pdf-upload-btn"
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-sky-500 bg-sky-50'
                    : selectedFile
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-300 hover:border-sky-400 bg-slate-50/60'
                }`}
              >
                <input
                  id="laudo-pdf-upload"
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,application/pdf"
                  className="hidden"
                />
                {selectedFile ? (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                      <FileCheck2 className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-semibold text-slate-800 break-all max-w-sm">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500 mt-0.5">
                      {formatBytes(selectedFile.size)} • PDF Validado
                    </span>
                    <span className="text-[11px] text-sky-600 underline mt-2">
                      Clique para trocar o arquivo
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mb-2">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-slate-800">
                      Arraste e solte o arquivo PDF aqui
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      ou clique para selecionar do seu computador
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Validação de magic bytes (.pdf original)
                    </div>
                  </div>
                )}
              </button>

              {fileError && (
                <div className="flex items-center gap-1.5 text-xs text-rose-600 pt-1">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}
            </div>

            {/* Upload Progress */}
            {isSubmitting && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Enviando e criptografando laudo…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2 bg-slate-100" />
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
                className="text-slate-600"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !selectedFile}
                className="bg-sky-600 hover:bg-sky-700 text-white gap-2 font-medium"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Gravando laudo…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Confirmar Envio do Laudo
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
