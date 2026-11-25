import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Users,
  Search,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Mail,
  Phone,
  FileText,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { findPatientByCPF, createPatient, listPatients, type Patient } from '@/services/patients'
import {
  applyMask,
  CPF_MASK,
  PHONE_MASK,
  isValidCPF,
  cleanCPF,
  formatCPF,
  formatDateBR,
} from '@/lib/masks'

const newPatientSchema = z.object({
  cpf: z
    .string()
    .min(1, 'CPF é obrigatório')
    .refine((val) => isValidCPF(val), 'Informe um CPF válido com 11 dígitos'),
  name: z.string().min(2, 'Nome completo é obrigatório (mínimo 2 letras)'),
  birth_date: z.string().min(1, 'Data de nascimento é obrigatória'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
})

export default function Patients() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab') === 'novo' ? 'novo' : 'pesquisar'
  const [activeTab, setActiveTab] = useState<'pesquisar' | 'novo'>(tabParam)

  // Search state
  const [cpfSearch, setCpfSearch] = useState(searchParams.get('cpf') || '')
  const [nameSearch, setNameSearch] = useState(searchParams.get('search') || '')
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)

  // Form state
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<z.infer<typeof newPatientSchema>>({
    resolver: zodResolver(newPatientSchema),
    mode: 'onTouched',
    defaultValues: {
      cpf: '',
      name: '',
      birth_date: '',
      email: '',
      phone: '',
    },
  })

  // Automatically execute search if URL has query parameters
  useEffect(() => {
    const cpfParam = searchParams.get('cpf')
    const termParam = searchParams.get('search')
    if (cpfParam || termParam) {
      handleSearch(cpfParam || termParam || '')
    }
  }, [searchParams])

  const handleSearch = async (termToSearch?: string) => {
    const term = termToSearch !== undefined ? termToSearch : cpfSearch || nameSearch
    if (!term.trim()) {
      toast.info('Informe um CPF ou nome de paciente para pesquisar.')
      return
    }

    setIsSearching(true)
    setHasSearched(true)
    try {
      const digits = cleanCPF(term)
      if (digits.length === 11) {
        // Exact CPF lookup
        const found = await findPatientByCPF(digits)
        setSearchResults(found ? [found] : [])
        if (found) {
          toast.success(`Paciente localizado: ${found.name}`)
        } else {
          toast.warning('Nenhum paciente cadastrado com este CPF.')
        }
      } else {
        // Name or code search
        const res = await listPatients({ search: term })
        setSearchResults(res.items)
        if (res.items.length === 0) {
          toast.info('Nenhum paciente encontrado para os termos buscados.')
        }
      }
    } catch {
      toast.error('Erro na pesquisa de pacientes.')
    } finally {
      setIsSearching(false)
    }
  }

  const onNewPatientSubmit = async (values: z.infer<typeof newPatientSchema>) => {
    setIsSubmitting(true)
    try {
      const patient = await createPatient({
        cpf: values.cpf,
        name: values.name,
        birth_date: values.birth_date,
        email: values.email,
        phone: values.phone,
      })

      toast.success(`Paciente ${patient.name} cadastrado com sucesso!`)
      // Redirect straight to patient individual screen
      navigate(`/admin/pacientes/${patient.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Erro ao cadastrar paciente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gerenciamento de Pacientes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pesquise por CPF para abrir o prontuário ou realize um novo cadastro com validação de
            duplicidade.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="w-full">
        <TabsList className="bg-slate-200/80 p-1 mb-6">
          <TabsTrigger
            value="pesquisar"
            className="text-xs sm:text-sm font-semibold gap-2 data-[state=active]:bg-white data-[state=active]:text-sky-700 data-[state=active]:shadow-sm"
          >
            <Search className="w-4 h-4" />
            PESQUISAR PACIENTE (POR CPF)
          </TabsTrigger>
          <TabsTrigger
            value="novo"
            className="text-xs sm:text-sm font-semibold gap-2 data-[state=active]:bg-white data-[state=active]:text-teal-700 data-[state=active]:shadow-sm"
          >
            <UserPlus className="w-4 h-4" />+ NOVO PACIENTE
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PESQUISAR PACIENTE */}
        <TabsContent value="pesquisar" className="space-y-6">
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base text-slate-900 flex items-center gap-2">
                <Search className="w-5 h-5 text-sky-600" />
                Localizar Paciente por CPF ou Nome
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Digite os 11 dígitos do CPF para abrir imediatamente o histórico de laudos.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSearch()
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <div className="flex-1">
                  <Input
                    placeholder="Digite o CPF (ex: 123.456.789-09) ou nome completo…"
                    value={cpfSearch}
                    onChange={(e) => {
                      const val = e.target.value
                      // Format if digits
                      if (
                        /^\d+$/.test(val.replace(/\D/g, '')) &&
                        val.replace(/\D/g, '').length <= 11
                      ) {
                        setCpfSearch(applyMask(val, CPF_MASK))
                      } else {
                        setCpfSearch(val)
                      }
                    }}
                    className="text-base sm:text-sm h-11"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isSearching}
                  className="bg-sky-600 hover:bg-sky-700 text-white px-6 h-11 font-medium gap-2"
                >
                  {isSearching ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Pesquisando…
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Pesquisar
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Search Results */}
          {hasSearched && (
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">
                    Resultado da Pesquisa ({searchResults.length} encontrado(s))
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {searchResults.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Nenhum paciente localizado para os dados informados.
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Deseja incluir este paciente agora?
                    </p>
                    <Button
                      onClick={() => {
                        setActiveTab('novo')
                        form.setValue('cpf', cpfSearch)
                      }}
                      className="mt-4 bg-teal-600 hover:bg-teal-700 text-white text-xs gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" /> Cadastrar Novo Paciente
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50 text-xs">
                          <TableHead>Nome do Paciente</TableHead>
                          <TableHead>CPF</TableHead>
                          <TableHead>Data de Nascimento</TableHead>
                          <TableHead>Cód. Interno Único</TableHead>
                          <TableHead>E-mail de Contato</TableHead>
                          <TableHead className="text-right">Ação</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {searchResults.map((p) => (
                          <TableRow key={p.id} className="text-xs hover:bg-sky-50/50">
                            <TableCell className="font-semibold text-slate-900">{p.name}</TableCell>
                            <TableCell className="font-mono text-slate-700">
                              {formatCPF(p.cpf)}
                            </TableCell>
                            <TableCell className="text-slate-600">
                              {formatDateBR(p.birth_date)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="font-mono text-[10px] bg-slate-50"
                              >
                                {p.internal_code}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-slate-500">{p.email || '-'}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                onClick={() => navigate(`/admin/pacientes/${p.id}`)}
                                className="bg-sky-600 hover:bg-sky-700 text-white text-xs h-8 gap-1.5"
                              >
                                <span>Abrir Cadastro</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TAB 2: NOVO PACIENTE */}
        <TabsContent value="novo">
          <Card className="border-slate-200 bg-white shadow-sm max-w-2xl">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-600" />
                Formulário de Cadastro de Paciente
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Campos com <span className="text-rose-500 font-bold">*</span> são de preenchimento
                obrigatório. O CPF é validado e possui proteção contra duplicidade.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-6">
              <Form {...form}>
                <form
                  noValidate
                  onSubmit={form.handleSubmit(onNewPatientSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="cpf"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-slate-700">
                          CPF do Paciente <span className="text-rose-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="000.000.000-00"
                            required
                            className="text-base sm:text-sm font-mono max-w-sm"
                            value={field.value}
                            onChange={(e) => field.onChange(applyMask(e.target.value, CPF_MASK))}
                          />
                        </FormControl>
                        <FormDescription className="text-[11px] text-slate-400">
                          Validação de dígitos e verificação de duplicidade no banco.
                        </FormDescription>
                        <FormMessage className="text-xs text-rose-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-slate-700">
                          Nome Completo do Paciente <span className="text-rose-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ex: Carlos Eduardo Silveira"
                            required
                            className="text-base sm:text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs text-rose-500" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="birth_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-slate-700">
                          Data de Nascimento <span className="text-rose-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            required
                            className="text-base sm:text-sm max-w-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-[11px] text-slate-400">
                          Necessária para autenticação no portal do paciente.
                        </FormDescription>
                        <FormMessage className="text-xs text-rose-500" />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-slate-700">
                            E-mail (para recebimento de código OTP)
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="paciente@email.com"
                              className="text-base sm:text-sm"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-xs text-rose-500" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-slate-700">
                            Telefone / Celular
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="(00) 00000-0000"
                              className="text-base sm:text-sm"
                              value={field.value || ''}
                              onChange={(e) =>
                                field.onChange(applyMask(e.target.value, PHONE_MASK))
                              }
                            />
                          </FormControl>
                          <FormMessage className="text-xs text-rose-500" />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => form.reset()}
                      className="text-slate-600"
                    >
                      Limpar
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-teal-600 hover:bg-teal-700 text-white font-medium px-6 gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Salvando paciente…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Cadastrar e Abrir Cadastro
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
