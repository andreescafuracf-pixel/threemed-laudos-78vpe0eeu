import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Search,
  Filter,
  Eye,
  Download,
  Calendar,
  User,
  ArrowRight,
  RefreshCw,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

import { listAllExams, getExamFileUrl, type Exam } from '@/services/exams'
import { PdfViewerModal } from '@/components/PdfViewerModal'
import pb from '@/lib/pocketbase/client'
import {
  applyMask,
  CPF_MASK,
  formatCPF,
  formatDateBR,
  formatDateTimeBR,
  formatBytes,
} from '@/lib/masks'

export default function ExamsList() {
  const navigate = useNavigate()

  // Filters state
  const [cpf, setCpf] = useState('')
  const [patientName, setPatientName] = useState('')
  const [examName, setExamName] = useState('')
  const [examDate, setExamDate] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [exams, setExams] = useState<Exam[]>([])
  const [totalItems, setTotalItems] = useState(0)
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

  const fetchExams = async () => {
    setLoading(true)
    try {
      const res = await listAllExams({
        cpf,
        patientName,
        examName,
        examDate,
        startDate,
        endDate,
        perPage: 50,
      })
      setExams(res.items)
      setTotalItems(res.totalItems)
    } catch {
      toast.error('Erro ao carregar lista de exames.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExams()
  }, [])

  const handleClearFilters = () => {
    setCpf('')
    setPatientName('')
    setExamName('')
    setExamDate('')
    setStartDate('')
    setEndDate('')
    listAllExams({ perPage: 50 }).then((res) => {
      setExams(res.items)
      setTotalItems(res.totalItems)
    })
  }

  const handleOpenPdf = (exam: Exam) => {
    // Painel: envia o token da sessão autenticada (o hook exam-file valida via Bearer)
    const authToken = pb.authStore.token
    const fileUrl = getExamFileUrl(exam, authToken)
    setSelectedExam({
      id: exam.id,
      exam_name: exam.exam_name,
      exam_date: formatDateBR(exam.exam_date),
      file_name: exam.file_name,
      pdf_url: fileUrl || undefined,
      patient_name: exam.expand?.patient?.name,
    })
    setIsViewerOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Consulta Geral de Exames e Laudos
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pesquise por CPF, nome do paciente, nome do exame, data de realização ou período de
            inclusão.
          </p>
        </div>
      </div>

      {/* Filter Card */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Filter className="w-4 h-4 text-sky-600" /> Filtros de Pesquisa
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="text-xs text-slate-500 hover:text-slate-800 h-7 px-2"
          >
            <X className="w-3.5 h-3.5 mr-1" /> Limpar Filtros
          </Button>
        </CardHeader>

        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              fetchExams()
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <div>
              <label
                htmlFor="filter-cpf"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                CPF do Paciente
              </label>
              <Input
                id="filter-cpf"
                placeholder="000.000.000-00"
                value={cpf}
                onChange={(e) => setCpf(applyMask(e.target.value, CPF_MASK))}
                className="text-xs h-9 font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="filter-patient-name"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Nome do Paciente
              </label>
              <Input
                id="filter-patient-name"
                placeholder="Ex: Carlos Eduardo…"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div>
              <label
                htmlFor="filter-exam-name"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Nome do Exame
              </label>
              <Input
                id="filter-exam-name"
                placeholder="Ex: Ressonância, Ultrassom…"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div>
              <label
                htmlFor="filter-exam-date"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Data de Realização
              </label>
              <Input
                id="filter-exam-date"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div>
              <label
                htmlFor="filter-start-date"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Inclusão a partir de
              </label>
              <Input
                id="filter-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Inclusão até
              </label>
              <div className="flex gap-2">
                <Input
                  id="filter-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="text-xs h-9"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="bg-sky-600 hover:bg-sky-700 text-white text-xs px-4 h-9"
                >
                  Filtrar
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-900">
            Documentos Armazenados ({totalItems} laudos)
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Carregando documentos…</div>
          ) : exams.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Nenhum laudo encontrado com os filtros aplicados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 text-xs">
                    <TableHead>Exame</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>CPF</TableHead>
                    <TableHead>Data Realização</TableHead>
                    <TableHead>Inclusão</TableHead>
                    <TableHead>Arquivo</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exams.map((ex) => (
                    <TableRow key={ex.id} className="text-xs hover:bg-sky-50/40">
                      <TableCell className="font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-sky-600 flex-shrink-0" />
                          <span>{ex.exam_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-800 font-medium">
                        {ex.expand?.patient?.name || 'Paciente'}
                      </TableCell>
                      <TableCell className="font-mono text-slate-600">
                        {ex.expand?.patient?.cpf ? formatCPF(ex.expand.patient.cpf) : '-'}
                      </TableCell>
                      <TableCell className="text-slate-700 whitespace-nowrap">
                        {formatDateBR(ex.exam_date)}
                      </TableCell>
                      <TableCell className="text-slate-500 whitespace-nowrap">
                        {formatDateTimeBR(ex.created)}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        <span className="font-mono text-[11px] block truncate max-w-[140px]">
                          {ex.file_name || 'laudo.pdf'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatBytes(ex.file_size || 0)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenPdf(ex)}
                            className="text-xs border-sky-300 text-sky-700 hover:bg-sky-50 h-7 px-2"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> Visualizar
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleOpenPdf(ex)}
                            className="text-xs bg-sky-600 hover:bg-sky-700 text-white h-7 px-2"
                          >
                            <Download className="w-3.5 h-3.5 mr-1" /> Baixar
                          </Button>
                          {ex.patient && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/pacientes/${ex.patient}`)}
                              className="text-xs text-slate-600 hover:text-slate-900 h-7 px-2"
                            >
                              Cadastro <ArrowRight className="w-3 h-3 ml-1" />
                            </Button>
                          )}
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

      {/* PDF Viewer */}
      <PdfViewerModal open={isViewerOpen} onOpenChange={setIsViewerOpen} exam={selectedExam} />
    </div>
  )
}
