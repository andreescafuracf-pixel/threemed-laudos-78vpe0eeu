import { useEffect, useState } from 'react'
import {
  FileSpreadsheet,
  Search,
  Filter,
  Shield,
  Download,
  Calendar,
  User,
  Activity,
  FileText,
  Clock,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { fetchAuditLogs, type AuditLogItem } from '@/services/audit'
import { useAuth } from '@/hooks/use-auth'
import { formatDateTimeBR } from '@/lib/masks'

export default function AuditReports() {
  const { isAdmin } = useAuth()
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [userFilter, setUserFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  const loadLogs = async () => {
    setLoading(true)
    try {
      const filters: string[] = []
      if (actionFilter && actionFilter !== 'all') {
        filters.push(`action = "${actionFilter}"`)
      }
      if (userFilter.trim()) {
        filters.push(`user_name ~ "${userFilter.trim()}"`)
      }
      if (dateFilter) {
        filters.push(`created >= "${dateFilter} 00:00:00" && created <= "${dateFilter} 23:59:59"`)
      }

      const res = await fetchAuditLogs(filters.join(' && '), 1, 100)
      setLogs(res.items)
    } catch {
      toast.error('Erro ao carregar relatórios de auditoria.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) {
      loadLogs()
    }
  }, [isAdmin, actionFilter])

  const handleExportCSV = () => {
    if (logs.length === 0) {
      toast.info('Não há registros para exportar.')
      return
    }

    const headers = [
      'Data e Hora',
      'Acao',
      'Tipo',
      'Descricao',
      'Usuario Responsavel',
      'Perfil',
      'Paciente',
      'IP',
    ]
    const rows = logs.map((l) => [
      formatDateTimeBR(l.created),
      l.action,
      l.entity_type,
      `"${l.description.replace(/"/g, '""')}"`,
      `"${l.user_name || '-'}"`,
      l.user_role || '-',
      `"${l.patient_name || '-'}"`,
      l.ip_address || '-',
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute(
      'download',
      `auditoria_threemed_${new Date().toISOString().split('T')[0]}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório de auditoria exportado em CSV.')
  }

  const getActionBadge = (action: AuditLogItem['action']) => {
    switch (action) {
      case 'upload_exam':
        return (
          <Badge className="bg-sky-100 text-sky-800 border-sky-200 hover:bg-sky-100 font-semibold">
            Inclusão de Laudo
          </Badge>
        )
      case 'delete_exam':
        return (
          <Badge className="bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100 font-semibold">
            Exclusão de Laudo
          </Badge>
        )
      case 'view_exam':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-semibold">
            Acesso / Visualização
          </Badge>
        )
      case 'download_exam':
        return (
          <Badge className="bg-teal-100 text-teal-800 border-teal-200 hover:bg-teal-100 font-semibold">
            Download de PDF
          </Badge>
        )
      case 'create_patient':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 hover:bg-indigo-100 font-semibold">
            Novo Paciente
          </Badge>
        )
      case 'login_admin':
        return (
          <Badge variant="outline" className="text-slate-700 bg-slate-50 font-semibold">
            Login Colaborador
          </Badge>
        )
      case 'login_patient':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100 font-semibold">
            Login Paciente (OTP)
          </Badge>
        )
      case 'login_patient_master':
        return (
          <Badge className="bg-violet-100 text-violet-900 border-violet-300 hover:bg-violet-100 font-semibold">
            Acesso via Código Master
          </Badge>
        )
      case 'lgpd_consent':
        return (
          <Badge className="bg-teal-100 text-teal-900 border-teal-300 hover:bg-teal-100 font-semibold">
            Termo LGPD Aceito
          </Badge>
        )
      case 'lgpd_refusal':
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-100 font-semibold">
            Termo LGPD Recusado
          </Badge>
        )
      case 'new_exam_notification':
        return (
          <Badge className="bg-cyan-100 text-cyan-900 border-cyan-300 hover:bg-cyan-100 font-semibold">
            Aviso de Novo Laudo
          </Badge>
        )
      case 'resend_patient_access':
        return (
          <Badge className="bg-orange-100 text-orange-900 border-orange-300 hover:bg-orange-100 font-semibold">
            E-mail de Acesso ao Portal
          </Badge>
        )
      case 'create_user':
      case 'update_user':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 font-semibold">
            Gestão de Usuários
          </Badge>
        )
      default:
        return <Badge variant="secondary">{action}</Badge>
    }
  }

  if (!isAdmin) {
    return (
      <Card className="border-rose-200 bg-rose-50 p-6 text-center max-w-lg mx-auto">
        <h2 className="text-base font-bold text-rose-800">Acesso Restrito</h2>
        <p className="text-xs text-rose-700 mt-1">
          Apenas usuários com perfil Administrador podem visualizar os relatórios e logs de
          auditoria do sistema.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Relatórios e Auditoria de Acessos
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rastreabilidade completa: registro de quem incluiu, alterou, excluiu documentos e todos
            os acessos/downloads aos laudos.
          </p>
        </div>

        <Button
          onClick={handleExportCSV}
          variant="outline"
          className="border-slate-300 text-slate-700 hover:bg-slate-50 gap-2 text-xs font-semibold h-10 px-4"
        >
          <Download className="w-4 h-4 text-emerald-600" />
          Exportar Relatório (CSV)
        </Button>
      </div>

      {/* Filters */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 pb-2 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Filter className="w-4 h-4 text-sky-600" /> Filtros do Relatório
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadLogs()
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <div>
              <label
                htmlFor="select-tipo-evento"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Tipo de Evento
              </label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger id="select-tipo-evento" className="text-xs h-9">
                  <SelectValue placeholder="Todos os eventos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os eventos</SelectItem>
                  <SelectItem value="upload_exam">Inclusão de Laudo</SelectItem>
                  <SelectItem value="view_exam">Visualização de Laudo</SelectItem>
                  <SelectItem value="download_exam">Download de PDF</SelectItem>
                  <SelectItem value="delete_exam">Exclusão de Laudo</SelectItem>
                  <SelectItem value="create_patient">Cadastro de Paciente</SelectItem>
                  <SelectItem value="login_patient">Acesso do Paciente (OTP)</SelectItem>
                  <SelectItem value="login_patient_master">Acesso via Código Master</SelectItem>
                  <SelectItem value="login_admin">Login de Colaborador</SelectItem>
                  <SelectItem value="lgpd_consent">Aceite do Termo LGPD</SelectItem>
                  <SelectItem value="new_exam_notification">
                    Aviso de Novo Laudo (E-mail)
                  </SelectItem>
                  <SelectItem value="resend_patient_access">E-mail de Acesso ao Portal</SelectItem>
                  <SelectItem value="lgpd_refusal">Recusa do Termo LGPD</SelectItem>
                  <SelectItem value="create_user">Criação de Usuário</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label
                htmlFor="input-user-filtro"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Usuário / Paciente
              </label>
              <Input
                id="input-user-filtro"
                placeholder="Filtrar por nome…"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div>
              <label
                htmlFor="input-data-filtro"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Data Específica
              </label>
              <div className="flex gap-2">
                <Input
                  id="input-data-filtro"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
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

      {/* Logs Table */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-900">
            Trilha de Auditoria ({logs.length} registros)
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Carregando registros de auditoria…
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Nenhum evento registrado com os filtros informados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 text-xs">
                    <TableHead>Data e Hora</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Descrição do Evento</TableHead>
                    <TableHead>Usuário Responsável</TableHead>
                    <TableHead>Paciente Vinculado</TableHead>
                    <TableHead>Origem / IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} className="text-xs hover:bg-slate-50">
                      <TableCell className="text-slate-500 whitespace-nowrap font-mono text-[11px]">
                        {formatDateTimeBR(log.created)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {getActionBadge(log.action)}
                      </TableCell>
                      <TableCell className="font-medium text-slate-800 max-w-sm">
                        {log.description}
                      </TableCell>
                      <TableCell className="text-slate-700">
                        <span className="font-semibold block">{log.user_name || '-'}</span>
                        {log.user_role && (
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                            {log.user_role}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600">{log.patient_name || '-'}</TableCell>
                      <TableCell className="text-slate-500 font-mono text-[11px]">
                        {log.ip_address || 'web'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
