import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FilePlus,
  Search,
  User,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  UserPlus,
} from 'lucide-react'
import { toast } from 'sonner'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { findPatientByCPF, listPatients, type Patient } from '@/services/patients'
import { AddExamModal } from '@/components/AddExamModal'
import { applyMask, CPF_MASK, formatCPF, cleanCPF, formatDateBR } from '@/lib/masks'

export default function NewExamQuick() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [foundPatient, setFoundPatient] = useState<Patient | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchTerm.trim()) {
      toast.info('Informe o CPF ou nome do paciente.')
      return
    }

    setIsSearching(true)
    setHasSearched(true)
    setFoundPatient(null)

    try {
      const digits = cleanCPF(searchTerm)
      if (digits.length === 11) {
        const p = await findPatientByCPF(digits)
        if (p) {
          setFoundPatient(p)
          setIsModalOpen(true)
          toast.success(`Paciente ${p.name} localizado!`)
        } else {
          toast.warning('Nenhum paciente cadastrado com este CPF.')
        }
      } else {
        const res = await listPatients({ search: searchTerm })
        if (res.items.length > 0) {
          setFoundPatient(res.items[0])
          setIsModalOpen(true)
          toast.success(`Paciente ${res.items[0].name} localizado!`)
        } else {
          toast.warning('Nenhum paciente encontrado com este termo.')
        }
      }
    } catch {
      toast.error('Erro na localização do paciente.')
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Inserir Novo Exame / Laudo
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Fluxo simplificado do colaborador: Localize o paciente pelo CPF → Anexe o laudo em PDF.
        </p>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base text-slate-900 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </span>
            Etapa 1: Localizar Paciente por CPF
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Digite o CPF do paciente para vincular o laudo ao seu prontuário.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="space-y-4">
            <div>
              <label
                htmlFor="quick-cpf-input"
                className="text-xs font-semibold text-slate-700 block mb-1.5"
              >
                CPF do Paciente
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  id="quick-cpf-input"
                  placeholder="000.000.000-00 ou nome do paciente"
                  value={searchTerm}
                  onChange={(e) => {
                    const val = e.target.value
                    if (
                      /^\d+$/.test(val.replace(/\D/g, '')) &&
                      val.replace(/\D/g, '').length <= 11
                    ) {
                      setSearchTerm(applyMask(val, CPF_MASK))
                    } else {
                      setSearchTerm(val)
                    }
                  }}
                  className="text-base sm:text-sm h-11 flex-1 font-mono"
                />
                <Button
                  type="submit"
                  disabled={isSearching}
                  className="bg-sky-600 hover:bg-sky-700 text-white px-6 h-11 font-medium gap-2"
                >
                  {isSearching ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Localizando…
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Localizar e Inserir Exame
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>

          {hasSearched && !foundPatient && !isSearching && (
            <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-xs text-slate-600 font-medium">
                Paciente não encontrado com o CPF informado.
              </p>
              <div className="mt-3 flex justify-center gap-3">
                <Button
                  size="sm"
                  onClick={() => navigate('/admin/pacientes?tab=novo')}
                  className="bg-teal-600 hover:bg-teal-700 text-white text-xs gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Cadastrar Paciente Primeiro
                </Button>
              </div>
            </div>
          )}

          {foundPatient && (
            <div className="mt-6 p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-sky-700 uppercase">
                  Paciente Selecionado
                </span>
                <h3 className="text-base font-bold text-slate-900">{foundPatient.name}</h3>
                <div className="text-xs text-slate-600 flex gap-3 mt-0.5">
                  <span>CPF: {formatCPF(foundPatient.cpf)}</span>
                  <span>Código: {foundPatient.internal_code}</span>
                  <span>Nascimento: {formatDateBR(foundPatient.birth_date)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setIsModalOpen(true)}
                  className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5"
                >
                  <FilePlus className="w-3.5 h-3.5" /> Adicionar Laudo
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/admin/pacientes/${foundPatient.id}`)}
                  className="text-xs border-sky-300 text-sky-800"
                >
                  Ver Cadastro Completo
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {foundPatient && (
        <AddExamModal
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          patientId={foundPatient.id}
          patientName={foundPatient.name}
          onSuccess={() => {
            navigate(`/admin/pacientes/${foundPatient.id}`)
          }}
        />
      )}
    </div>
  )
}
