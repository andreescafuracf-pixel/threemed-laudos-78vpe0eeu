import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  FilePlus,
  Download,
  Trash2,
  Calendar,
  Mail,
  Phone,
  User,
  ShieldCheck,
  ArrowLeft,
  FileText,
  Clock,
  AlertCircle,
  ExternalLink,
  Send,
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

import { getPatientById, type Patient } from '@/services/patients'
import { listExamsByPatient, deleteExam, getExamFileUrl, type Exam } from '@/services/exams'
import { downloadExamPdf } from '@/lib/downloadExam'
import { AddExamModal } from '@/components/AddExamModal'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { sendPatientPortalAccess } from '@/services/patientAccess'
import { formatCPF, formatDateBR, formatDateTimeBR, formatBytes } from '@/lib/masks'

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()

  const [patient, setPatient] = useState<Patient | null>(null)
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)

  // Modal Inserir Exame
  const [isAddExamOpen, setIsAddExamOpen] = useState(false)

  // Envio do e-mail de acesso ao portal
  const [sendingAccess, setSendingAccess] = useState(false)

  const handleSendPortalAccess = async () => {
    if (!patient) return

    // Sem e-mail cadastrado: avisa na tela e NÃO envia nada
    if (!patient.email) {
      toast.error(
        'Este paciente não possui e-mail cadastrado. Atualize o cadastro antes de enviar o acesso ao portal.',
      )
      return
    }

    setSendingAccess(true)
    try {
      const res = await sendPatientPortalAccess(patient.id)
      toast.success(res.message || `E-mail enviado para ${patient.email}.`)
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível enviar o e-mail de acesso.')
    } finally {
      setSendingAccess(false)
    }
  }

  const loadData = async () => {
    if (!id) return
    setLoading(true)
    try {
      const p = await getPatientById(id)
      setPatient(p)
      const eList = await listExamsByPatient(id)
      setExams(eList)
    } catch {
      toast.error('Paciente não encontrado ou indisponível.')
      navigate('/admin/pacientes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  const handleDeleteExam = async (exam: Exam) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores possuem permissão para excluir laudos.')
      return
    }

    if (
      window.confirm(`Tem certeza que deseja remover o laudo "${exam.exam_name}" permanentemente?`)
    ) {
      try {
        await deleteExam(exam.id, exam.exam_name, patient?.id, patient?.name)
        toast.success('Exame excluído com sucesso.')
        loadData()
      } catch {
        toast.error('Erro ao excluir exame.')
      }
    }
  }

  const handleDownloadExam = (exam: Exam) => {
    // Painel: envia o token da sessão autenticada (o hook exam-file valida o token)
    const fileUrl = getExamFileUrl(exam, pb.authStore.token)
    downloadExamPdf({
      fileUrl,
      fileName: exam.file_name,
      examName: exam.exam_name,
      examDate: formatDateBR(exam.exam_date),
      patientName: patient?.name,
    })
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 text-sm">
        Carregando prontuário do paciente…
      </div>
    )
  }

  if (!patient) return null

  return (
    <div className="space-y-6">
      {/* Back button & title */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/admin/pacientes')}
          className="text-xs text-slate-600 hover:text-slate-900 gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para Pacientes
        </Button>
      </div>

      {/* Cadastro individual do paciente */}
      <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-teal-700 p-6 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-200">
                  Prontuário Individual do Paciente
                </span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-mono">
                  {patient.internal_code}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">{patient.name}</h1>
              <p className="text-xs text-sky-100 mt-1">
                Cadastro Ativo • Identificador Interno Único da ThreeMed Saúde
              </p>
            </div>

            {/* Action: + ADICIONAR NOVO EXAME */}
            <Button
              onClick={() => setIsAddExamOpen(true)}
              className="bg-white text-sky-800 hover:bg-sky-50 font-bold px-5 py-2.5 shadow-md gap-2 text-xs sm:text-sm self-start md:self-auto"
            >
              <FilePlus className="w-4 h-4 text-sky-700" />+ ADICIONAR NOVO EXAME
            </Button>
            {/* Action: enviar acesso ao portal por e-mail */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                onClick={handleSendPortalAccess}
                disabled={sendingAccess}
                className="bg-sky-800/80 hover:bg-sky-800 text-white border border-white/30 text-xs font-semibold gap-2 h-9 disabled:opacity-60 disabled:cursor-wait"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingAccess ? 'Enviando e-mail…' : 'Enviar acesso ao portal'}
              </Button>
              <span className="text-[11px] text-sky-100/90">
                {patient.email
                  ? 'Envia por e-mail as instruções de acesso ao Portal de Laudos para o paciente.'
                  : 'Cadastre um e-mail para este paciente antes de enviar o acesso ao portal.'}
              </span>
            </div>
          </div>
        </div>

        {/* Detailed Patient Attributes Grid */}
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                CPF
              </span>
              <span className="text-base font-bold text-slate-900 font-mono mt-0.5 block">
                {formatCPF(patient.cpf)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Data de Nascimento
              </span>
              <span className="text-base font-bold text-slate-900 mt-0.5 block">
                {formatDateBR(patient.birth_date)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Código Interno
              </span>
              <span className="text-base font-bold text-teal-700 font-mono mt-0.5 block">
                {patient.internal_code}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Quantidade de Exames
              </span>
              <span className="text-base font-bold text-sky-700 mt-0.5 block">
                {exams.length} laudo(s) armazenado(s)
              </span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <strong>E-mail:</strong> {patient.email || 'Não informado'}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <strong>Telefone:</strong> {patient.phone || 'Não informado'}
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Cadastrado em {formatDateTimeBR(patient.created)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Exames (do mais recente para o mais antigo) */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              Histórico de Exames do Paciente
              <Badge variant="secondary" className="bg-sky-50 text-sky-700 border-sky-200">
                {exams.length} registro(s)
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Ordenados do mais recente para o mais antigo, conforme diretrizes da clínica.
            </CardDescription>
          </div>

          <Button
            size="sm"
            onClick={() => setIsAddExamOpen(true)}
            className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5 h-8 font-semibold"
          >
            <FilePlus className="w-3.5 h-3.5" />+ Novo Exame
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {exams.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Nenhum exame inserido para este paciente
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Clique no botão acima para adicionar o primeiro arquivo PDF de laudo médico.
              </p>
              <Button
                onClick={() => setIsAddExamOpen(true)}
                className="mt-4 bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5"
              >
                <FilePlus className="w-4 h-4" /> Adicionar Exame Agora
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70 text-xs">
                    <TableHead className="font-semibold text-slate-700">Nome do Exame</TableHead>
                    <TableHead className="font-semibold text-slate-700">
                      Data de Realização
                    </TableHead>
                    <TableHead className="font-semibold text-slate-700">Data de Inclusão</TableHead>
                    <TableHead className="font-semibold text-slate-700">Arquivo PDF</TableHead>
                    <TableHead className="font-semibold text-slate-700 text-right">Ações</TableHead>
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
                      <TableCell className="text-slate-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-medium bg-slate-100 px-2 py-0.5 rounded">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {formatDateBR(ex.exam_date)}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-500 whitespace-nowrap">
                        {formatDateTimeBR(ex.created)}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        <span className="font-mono text-[11px] block text-slate-800 truncate max-w-[170px]">
                          {ex.file_name || 'laudo.pdf'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatBytes(ex.file_size || 0)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleDownloadExam(ex)}
                            className="text-xs bg-sky-600 hover:bg-sky-700 text-white gap-1.5 h-8"
                          >
                            <Download className="w-3.5 h-3.5" /> Baixar
                          </Button>

                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteExam(ex)}
                              className="text-xs text-rose-600 hover:bg-rose-50 h-8 px-2"
                              title="Excluir laudo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

      {/* Modal Inserir Exame */}
      <AddExamModal
        open={isAddExamOpen}
        onOpenChange={setIsAddExamOpen}
        patientId={patient.id}
        patientName={patient.name}
        onSuccess={loadData}
      />
    </div>
  )
}
