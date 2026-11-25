import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  UserCog,
  UserPlus,
  Shield,
  CheckCircle2,
  XCircle,
  Edit,
  Trash2,
  Lock,
  Mail,
  User,
  RefreshCw,
  AlertCircle,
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
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import {
  listStaffUsers,
  createStaffUser,
  updateStaffUser,
  deleteStaffUser,
  type StaffUser,
} from '@/services/staff'
import { useAuth } from '@/hooks/use-auth'
import { formatDateTimeBR } from '@/lib/masks'

const userSchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  email: z.string().email('E-mail corporativo inválido'),
  role: z.enum(['admin', 'colaborador']),
  password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres').optional().or(z.literal('')),
  active: z.boolean(),
})

export default function StaffManagement() {
  const { user: currentAuthUser, isAdmin } = useAuth()
  const [staffList, setStaffList] = useState<StaffUser[]>([])
  const [loading, setLoading] = useState(true)

  // Modal create / edit
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      email: '',
      role: 'colaborador',
      password: '',
      active: true,
    },
  })

  const loadStaff = async () => {
    setLoading(true)
    try {
      const list = await listStaffUsers()
      setStaffList(list)
    } catch {
      toast.error('Erro ao carregar lista de colaboradores.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStaff()
  }, [])

  const handleOpenCreate = () => {
    setEditingUser(null)
    form.reset({
      name: '',
      email: '',
      role: 'colaborador',
      password: '',
      active: true,
    })
    setIsModalOpen(true)
  }

  const handleOpenEdit = (target: StaffUser) => {
    setEditingUser(target)
    form.reset({
      name: target.name || '',
      email: target.email || '',
      role: target.role || 'colaborador',
      password: '',
      active: target.active !== false,
    })
    setIsModalOpen(true)
  }

  const onSubmit = async (values: z.infer<typeof userSchema>) => {
    setIsSubmitting(true)
    try {
      if (editingUser) {
        // Update
        await updateStaffUser(editingUser.id, {
          name: values.name,
          email: values.email,
          role: values.role,
          active: values.active,
          password: values.password || undefined,
        })
        toast.success(`Usuário ${values.name} atualizado com sucesso.`)
      } else {
        // Create requires password
        if (!values.password) {
          toast.error('Defina uma senha provisória de no mínimo 8 caracteres.')
          setIsSubmitting(false)
          return
        }
        await createStaffUser({
          name: values.name,
          email: values.email,
          role: values.role,
          password: values.password,
          active: values.active,
        })
        toast.success(`Colaborador ${values.name} criado com sucesso.`)
      }

      setIsModalOpen(false)
      loadStaff()
    } catch (err: any) {
      toast.error(err.message || 'Falha ao salvar usuário.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (target: StaffUser) => {
    if (target.id === currentAuthUser?.id) {
      toast.error('Você não pode excluir sua própria conta conectada.')
      return
    }

    if (window.confirm(`Tem certeza que deseja desativar/excluir o colaborador ${target.name}?`)) {
      try {
        await deleteStaffUser(target.id, target.name)
        toast.success('Usuário removido.')
        loadStaff()
      } catch {
        toast.error('Erro ao remover usuário.')
      }
    }
  }

  if (!isAdmin) {
    return (
      <Card className="border-rose-200 bg-rose-50 p-6 text-center max-w-lg mx-auto">
        <h2 className="text-base font-bold text-rose-800">Acesso Restrito</h2>
        <p className="text-xs text-rose-700 mt-1">
          Apenas usuários com perfil Administrador podem gerenciar colaboradores e permissões.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gerenciamento de Colaboradores
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cadastre novos colaboradores, configure perfis de acesso (Administrador ou Colaborador)
            e status ativo/inativo.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className="bg-sky-600 hover:bg-sky-700 text-white gap-2 font-medium text-xs sm:text-sm shadow-sm h-10 px-4"
        >
          <UserPlus className="w-4 h-4" />+ Novo Colaborador
        </Button>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-900">
            Colaboradores Cadastrados ({staffList.length})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Carregando colaboradores…</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 text-xs">
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail / Login</TableHead>
                    <TableHead>Perfil de Acesso</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Última Atualização</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffList.map((st) => (
                    <TableRow key={st.id} className="text-xs hover:bg-slate-50">
                      <TableCell className="font-semibold text-slate-900">
                        {st.name || 'Sem nome'}
                      </TableCell>
                      <TableCell className="text-slate-600 font-mono">{st.email}</TableCell>
                      <TableCell>
                        {st.role === 'admin' ? (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-semibold">
                            Administrador
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-sky-100 text-sky-800 border-sky-200"
                          >
                            Colaborador
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {st.active !== false ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-medium text-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-500 font-medium text-xs">
                            <XCircle className="w-3.5 h-3.5" /> Inativo
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-500 whitespace-nowrap">
                        {formatDateTimeBR(st.updated || st.created)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(st)}
                            className="text-xs h-7 px-2 border-slate-300 text-slate-700"
                          >
                            <Edit className="w-3 h-3 mr-1" /> Editar
                          </Button>
                          {st.id !== currentAuthUser?.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(st)}
                              className="text-xs text-rose-600 hover:bg-rose-50 h-7 px-2"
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

      {/* Modal Criar / Editar Colaborador */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCog className="w-5 h-5 text-sky-600" />
              {editingUser ? 'Editar Colaborador' : 'Novo Colaborador'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingUser
                ? 'Atualize os dados, perfil ou redefina a senha deste usuário.'
                : 'Defina os dados de acesso para o novo usuário da clínica.'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">
                      Nome Completo <span className="text-rose-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Mariana Silva"
                        required
                        className="text-xs sm:text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">
                      E-mail / Usuário de Login <span className="text-rose-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="colaborador@threemedsaude.com.br"
                        required
                        className="text-xs sm:text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">
                      Perfil de Acesso <span className="text-rose-500">*</span>
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="text-xs sm:text-sm">
                          <SelectValue placeholder="Selecione o perfil" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="colaborador">
                          Colaborador (Gerencia pacientes e laudos, sem acesso a relatórios e
                          usuários)
                        </SelectItem>
                        <SelectItem value="admin">
                          Administrador (Acesso completo e irrestrito a todas as funções)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-xs text-rose-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-slate-700">
                      {editingUser ? 'Alterar Senha (opcional)' : 'Senha de Acesso *'}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={
                          editingUser
                            ? 'Deixe em branco para manter a atual'
                            : 'Mínimo 8 caracteres'
                        }
                        className="text-xs sm:text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                    <div>
                      <FormLabel className="text-xs font-semibold text-slate-800 block">
                        Status do Usuário
                      </FormLabel>
                      <span className="text-[11px] text-slate-500">
                        {field.value
                          ? 'Usuário ativo pode efetuar login'
                          : 'Usuário inativo tem acesso bloqueado'}
                      </span>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-600"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-medium"
                >
                  {isSubmitting ? 'Salvando…' : editingUser ? 'Atualizar Usuário' : 'Criar Usuário'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
