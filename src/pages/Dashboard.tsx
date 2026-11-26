import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  FileText,
  Clock,
  PlusCircle,
  Search,
  ArrowUpRight,
  ShieldCheck,
  Calendar,
  FilePlus,
  Activity,
  CheckCircle2,
} from 'lucide-react'
import { KeyRound } from 'lucide-react'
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

import pb from '@/lib/pocketbase/client'
import { listPatients, type Patient } from '@/services/patients'
import { listAllExams, type Exam } from '@/services/exams'
import { MasterCodeCard } from '@/components/MasterCodeCard'
import { formatCPF, formatDateBR, formatDateTimeBR, formatBytes, cleanCPF } from '@/lib/masks'

export default function Dashboard() {
  const navigate = useNavigate()
  const [quickSearch, setQuickSearch] = useState('')
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalExams: 0,
    examsToday: 0,
  })
  const [recentPatients, setRecentPatients] = useState<Patient[]>([])
  const [recentExams, setRecentExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true)
      try {
        const todayStr = new Date().toISOString().split('T')[0]

        // 1. Counts
        const patientsRes = await pb.collection('patients').getList(1, 1)
        const examsRes = await pb.collection('exams').getList(1, 1)
        const examsTodayRes = await pb.collection('exams').getList(1, 1, {
          filter: `created >= "${todayStr} 00:00:00"`,
        })

        setStats({
          totalPatients: patientsRes.totalItems,
          totalExams: examsRes.totalItems,
          examsToday: examsTodayRes.totalItems,
        })

        // 2. Recent patients
        const pList = await pb.collection('patients').getList<Patient>(1, 5, {
          sort: '-created',
        })
        setRecentPatients(pList.items)

        // 3. Recent exams
        const eList = await pb.collection('exams').getList<Exam>(1, 5, {
          sort: '-created',
          expand: 'patient,created_by',
        })
        setRecentExams(eList.items)
      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickSearch.trim()) return
    const digits = cleanCPF(quickSearch)
    if (digits.length === 11) {
      navigate(`/admin/pacientes?cpf=${digits}`)
    } else {
      navigate(`/admin/pacientes?search=${encodeURIComponent(quickSearch.trim())}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-sky-800 via-sky-700 to-teal-700 p-6 rounded-2xl text-white shadow-md">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-xs font-medium mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            Central de Laudos ThreeMed
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Painel de Controle</h1>
          <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
            THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.
          </p>
        </div>

        {/* Quick Search */}
        <div className="w-full lg:w-96">
          <form onSubmit={handleQuickSearch} className="relative">
            <Input
              type="text"
              placeholder="Pesquisa rápida (digite o CPF ou nome)…"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              className="bg-white/10 backdrop-blur border-white/20 text-white placeholder:text-sky-200 pr-10 text-xs sm:text-sm h-11 focus-visible:ring-teal-400"
            />
            <button
              type="submit"
              className="absolute right-2 top-2 h-7 w-7 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center justify-center transition-colors"
              aria-label="Pesquisar"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <Card className="border-slate-200 bg-white shadow-sm hover:shadow transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total de Pacientes
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-1">{stats.totalPatients}</h2>
              <span className="text-[11px] text-teal-600 font-medium inline-flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3" /> Pacientes registrados
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm hover:shadow transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Laudos Armazenados
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-1">{stats.totalExams}</h2>
              <span className="text-[11px] text-sky-600 font-medium inline-flex items-center gap-1 mt-1">
                <ShieldCheck className="w-3 h-3" /> Documentos em PDF
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm hover:shadow transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Inseridos Hoje
              </p>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-1">{stats.examsToday}</h2>
              <span className="text-[11px] text-slate-400 font-medium inline-flex items-center gap-1 mt-1">
                <Activity className="w-3 h-3 text-emerald-500" /> Movimentação diária
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Código master do dia — suporte de acesso ao portal */}
      <MasterCodeCard />

      {/* Quick Action Shortcuts */}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => navigate('/admin/novo-exame')}
          className="bg-sky-600 hover:bg-sky-700 text-white gap-2 shadow-sm text-xs sm:text-sm font-semibold h-10 px-4"
        >
          <FilePlus className="w-4 h-4" />+ Inserir Novo Exame
        </Button>

        <Button
          variant="outline"
          onClick={() => navigate('/admin/pacientes?tab=novo')}
          className="border-slate-300 text-slate-700 hover:bg-slate-50 gap-2 text-xs sm:text-sm h-10 px-4"
        >
          <PlusCircle className="w-4 h-4 text-teal-600" />+ Cadastrar Paciente
        </Button>

        <Button
          variant="outline"
          onClick={() => navigate('/admin/exames')}
          className="border-slate-300 text-slate-700 hover:bg-slate-50 gap-2 text-xs sm:text-sm h-10 px-4"
        >
          <Search className="w-4 h-4 text-sky-600" />
          Consultar Todos os Exames
        </Button>
      </div>

      {/* Two columns: Recent Patients & Recent Exam Uploads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Patients */}
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Últimos Pacientes Cadastrados
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Acesse o cadastro e histórico direto pelo registro.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/pacientes')}
              className="text-xs text-sky-600 hover:text-sky-700 gap-1 h-8"
            >
              Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recentPatients.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Nenhum paciente cadastrado.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="text-xs bg-slate-50/50">
                    <TableHead>Paciente</TableHead>
                    <TableHead>CPF</TableHead>
                    <TableHead>Cód. Interno</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentPatients.map((p) => (
                    <TableRow key={p.id} className="text-xs hover:bg-slate-50/80">
                      <TableCell className="font-semibold text-slate-800">{p.name}</TableCell>
                      <TableCell className="text-slate-600 font-mono">{formatCPF(p.cpf)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {p.internal_code}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/admin/pacientes/${p.id}`)}
                          className="h-7 text-xs text-sky-600 hover:bg-sky-50 px-2"
                        >
                          Abrir Cadastro
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Exams Uploaded */}
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Últimos Documentos Enviados
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Laudos e exames anexados recentemente na clínica.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/exames')}
              className="text-xs text-sky-600 hover:text-sky-700 gap-1 h-8"
            >
              Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recentExams.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Nenhum exame enviado recentemente.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="text-xs bg-slate-50/50">
                    <TableHead>Exame</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Data Exame</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentExams.map((ex) => (
                    <TableRow key={ex.id} className="text-xs hover:bg-slate-50/80">
                      <TableCell className="font-medium text-slate-800">
                        <span className="block truncate max-w-[160px] font-semibold">
                          {ex.exam_name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {ex.file_name} • {formatBytes(ex.file_size || 0)}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {ex.expand?.patient?.name || 'Paciente'}
                      </TableCell>
                      <TableCell className="text-slate-500 whitespace-nowrap">
                        {formatDateBR(ex.exam_date)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (ex.patient) {
                              navigate(`/admin/pacientes/${ex.patient}`)
                            } else {
                              navigate('/admin/exames')
                            }
                          }}
                          className="h-7 text-xs text-sky-600 hover:bg-sky-50 px-2"
                        >
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
