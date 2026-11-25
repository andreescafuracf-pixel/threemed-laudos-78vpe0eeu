import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Download,
  Eye,
  LogOut,
  ShieldCheck,
  Calendar,
  Lock,
  User,
  AlertCircle,
  Clock,
  Printer,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PdfViewerModal } from '@/components/PdfViewerModal'

import {
  getStoredPatientSession,
  clearPatientSession,
  getPatientExams,
  logPatientExamAccess,
  type PatientExamItem,
  type PatientPortalSession,
} from '@/services/patientAuth'
import { getExamFileUrl } from '@/services/exams'
import { formatDateBR, formatDateTimeBR, formatBytes } from '@/lib/masks'

export default function PatientExams() {
  const navigate = useNavigate()
  const [session, setSession] = useState<PatientPortalSession | null>(null)
  const [exams, setExams] = useState<PatientExamItem[]>([])
  const [loading, setLoading] = useState(true)

  // PDF Viewer Modal
  const [selectedExam, setSelectedExam] = useState<{
    id: string
    exam_name: string
    exam_date: string
    file_name?: string
    pdf_url?: string
    patient_name?: string
  } | null>(null)
  const [isViewerOpen, setIsViewerOpen] = useState(false)

  useEffect(() => {
    const currentSession = getStoredPatientSession()
    if (!currentSession) {
      toast.error('Sessão expirada ou não identificada. Efetue novo acesso.')
      navigate('/portal')
      return
    }
    setSession(currentSession)

    const loadData = async () => {
      setLoading(true)
      try {
        const list = await getPatientExams(currentSession.token)
        setExams(list)
      } catch (err) {
        toast.error('Não foi possível carregar os exames.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [navigate])

  const handleLogout = () => {
    clearPatientSession()
    toast.info('Sessão encerrada com segurança.')
    navigate('/portal')
  }

  const handleViewExam = async (exam: PatientExamItem) => {
    if (!session) return
    // Portal: URL protegida com o token da sessão do paciente (hook exam-file.pb.js)
    const fileUrl = getExamFileUrl(
      { id: exam.id, pdf_file: exam.has_pdf ? 'x.pdf' : '' } as never,
      session.token,
    )
    setSelectedExam({
      id: exam.id,
      exam_name: exam.exam_name,
      exam_date: formatDateBR(exam.exam_date),
      file_name: exam.file_name,
      pdf_url: exam.has_pdf ? fileUrl : undefined,
      patient_name: session.patient.name,
    })
    setIsViewerOpen(true)

    // Audit log
    await logPatientExamAccess({
      examId: exam.id,
      action: 'view_exam',
      token: session.token,
    })
  }

  const handleDownloadExam = async (exam: PatientExamItem) => {
    if (!session) return
    await logPatientExamAccess({
      examId: exam.id,
      action: 'download_exam',
      token: session.token,
    })
    toast.success(`Download de ${exam.exam_name} iniciado.`)
  }

  if (!session) return null

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="bg-white border-b border-sky-100 shadow-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-sky-500/10">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                THREEMED <span className="text-sky-600 font-extrabold">LAUDOS</span>
              </span>
              <span className="text-[11px] text-teal-700 font-medium">Portal do Paciente</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-800">{session.patient.name}</span>
              <span className="text-[11px] text-slate-500">CPF: {session.patient.cpf_masked}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="text-xs text-rose-700 border-rose-200 hover:bg-rose-50 gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair com Segurança</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full">
        {/* Identificação do Paciente */}
        <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-teal-700 rounded-2xl p-6 text-white shadow-lg mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-xs font-medium mb-2">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
                Acesso Autenticado e Criptografado
              </div>
              <h1 className="text-2xl font-bold tracking-tight">{session.patient.name}</h1>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-sky-100">
                <span>
                  <strong>CPF:</strong> {session.patient.cpf_masked} (ocultado para sua proteção)
                </span>
                <span>•</span>
                <span>
                  <strong>Registro Interno:</strong> {session.patient.internal_code}
                </span>
                <span>•</span>
                <span>
                  <strong>Total de Exames:</strong> {exams.length} documento(s)
                </span>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-xl p-3 border border-white/15 text-xs text-sky-50 max-w-xs">
              <p className="flex items-center gap-1.5 font-medium mb-1">
                <Lock className="w-3.5 h-3.5 text-teal-300" /> Somente Leitura
              </p>
              <p className="text-[11px] text-sky-100/90 leading-relaxed">
                Você pode visualizar, baixar e imprimir seus laudos originais. A alteração ou
                exclusão é protegida.
              </p>
            </div>
          </div>
        </div>

        {/* Lista de Exames */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-4 border-b border-slate-100 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Histórico de Laudos e Exames
                <Badge variant="secondary" className="bg-sky-50 text-sky-700 border-sky-200">
                  {exams.length} disponíveis
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Organizados do mais recente para o mais antigo. Clique para visualizar ou baixar o
                PDF original.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                Carregando seus exames com segurança…
              </div>
            ) : exams.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Nenhum exame encontrado</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Ainda não há exames cadastrados para o seu perfil. Entre em contato com a equipe
                  da ThreeMed Saúde se você realizou exames recentemente.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 text-xs">
                      <TableHead className="font-semibold text-slate-700">Nome do Exame</TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Data de Realização
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Disponibilizado em
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Arquivo / Tamanho
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-right">
                        Ações
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exams.map((item) => (
                      <TableRow key={item.id} className="hover:bg-sky-50/40 transition-colors">
                        <TableCell className="font-medium text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="block text-sm font-semibold">{item.exam_name}</span>
                              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-emerald-600" /> Laudo Original
                                Certificado
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-medium bg-slate-100 px-2 py-1 rounded">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            {formatDateBR(item.exam_date)}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTimeBR(item.created)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">
                          <span className="font-mono text-[11px] block text-slate-700 truncate max-w-[180px]">
                            {item.file_name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatBytes(item.file_size)} • PDF
                          </span>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewExam(item)}
                              className="text-xs border-sky-300 text-sky-700 hover:bg-sky-50 gap-1.5 h-8"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Visualizar</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                handleViewExam(item)
                                handleDownloadExam(item)
                              }}
                              className="text-xs bg-sky-600 hover:bg-sky-700 text-white gap-1.5 h-8"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Baixar PDF</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Modal de visualização do PDF */}
      <PdfViewerModal
        open={isViewerOpen}
        onOpenChange={setIsViewerOpen}
        exam={selectedExam}
        token={session?.token}
        onDownload={() => {
          if (selectedExam && session) {
            logPatientExamAccess({
              examId: selectedExam.id,
              action: 'download_exam',
              token: session.token,
            })
          }
        }}
      />

      {/* Footer */}
      <footer className="w-full border-t border-sky-100 py-6 text-center text-xs text-slate-500 bg-white">
        <p className="max-w-md mx-auto px-4">
          THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          Atendimento ThreeMed Saúde • Dúvidas sobre laudos? Entre em contato com a clínica.
        </p>
      </footer>
    </div>
  )
}
