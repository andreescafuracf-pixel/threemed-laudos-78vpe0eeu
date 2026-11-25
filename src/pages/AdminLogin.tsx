import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  RefreshCw,
  UserCheck,
  AlertCircle,
  ArrowLeft,
  KeyRound,
} from 'lucide-react'
import { toast } from 'sonner'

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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

import { useAuth } from '@/hooks/use-auth'
import { BrandLogo } from '@/components/BrandLogo'

const loginSchema = z.object({
  emailOrUser: z.string().min(1, 'Informe seu e-mail ou nome de usuário'),
  password: z.string().min(1, 'Informe sua senha de acesso'),
})

const forgotSchema = z.object({
  email: z.string().email('Informe um e-mail válido'),
})

export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, requestPasswordReset } = useAuth()

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isForgotOpen, setIsForgotOpen] = useState(false)
  const [forgotLoading, setForgotLoading] = useState(false)

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      emailOrUser: '',
      password: '',
    },
  })

  const formForgot = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsSubmitting(true)
    try {
      const { error } = await signIn(values.emailOrUser, values.password)
      if (error) {
        toast.error(error.message || 'Credenciais inválidas. Verifique seu e-mail e senha.')
        return
      }
      toast.success('Login administrativo realizado com sucesso!')
      const from = (location.state as any)?.from?.pathname || '/admin/dashboard'
      navigate(from, { replace: true })
    } catch {
      toast.error('Erro de conexão ao efetuar login.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onForgotSubmit = async (values: z.infer<typeof forgotSchema>) => {
    setForgotLoading(true)
    try {
      const { error } = await requestPasswordReset(values.email)
      if (error) {
        toast.error('Não foi possível enviar o e-mail de recuperação.')
      } else {
        toast.success('Link de recuperação enviado para o seu e-mail.')
        setIsForgotOpen(false)
        formForgot.reset()
      }
    } finally {
      setForgotLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 flex flex-col justify-between text-slate-100">
      {/* Top Header */}
      <header className="p-4 sm:p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo variant="dark" className="h-12 w-16" />
          <div>
            <span className="text-xl font-bold tracking-tight text-white block leading-tight">
              THREEMED <span className="text-sky-400 font-extrabold">LAUDOS</span>
            </span>
            <span className="text-[11px] text-teal-300 font-medium">Área Administrativa</span>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/portal')}
          className="text-xs bg-white/5 border-sky-400/30 text-sky-200 hover:bg-sky-500/20"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Portal do Paciente
        </Button>
      </header>

      {/* Center login box */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="border-sky-500/20 bg-slate-900/90 backdrop-blur shadow-2xl text-slate-100">
            <CardHeader className="text-center pb-6 border-b border-slate-800">
              <div className="mx-auto w-12 h-12 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center mb-2">
                <Lock className="w-6 h-6" />
              </div>
              <CardTitle className="text-xl font-bold text-white tracking-tight">
                Acesso de Colaboradores
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Entre com seu usuário/e-mail e senha corporativa da ThreeMed Saúde.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-6">
              <Form {...form}>
                <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="emailOrUser"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-slate-300">
                          E-mail ou Usuário <span className="text-rose-400">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="email"
                              autoComplete="username"
                              placeholder="seu.email@threemedsaude.com.br"
                              required
                              className="bg-slate-950/60 border-slate-700 text-white placeholder:text-slate-500 pr-10 text-base sm:text-sm"
                              {...field}
                            />
                            <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs text-rose-400" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs font-semibold text-slate-300">
                            Senha <span className="text-rose-400">*</span>
                          </FormLabel>
                          <button
                            type="button"
                            onClick={() => setIsForgotOpen(true)}
                            className="text-[11px] text-sky-400 hover:text-sky-300 underline"
                          >
                            Esqueci minha senha
                          </button>
                        </div>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              placeholder="••••••••"
                              required
                              className="bg-slate-950/60 border-slate-700 text-white placeholder:text-slate-500 pr-10 text-base sm:text-sm"
                              {...field}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-3 text-slate-400 hover:text-white"
                              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs text-rose-400" />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-medium py-2.5 mt-2 gap-2 shadow-md shadow-sky-600/30"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Autenticando…
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        ENTRAR NO PAINEL
                      </>
                    )}
                  </Button>
                </form>
              </Form>

              {/* Dica de credenciais de teste para demonstração */}
              <div className="mt-6 pt-5 border-t border-slate-800 text-xs text-slate-400 space-y-1.5">
                <p className="font-semibold text-sky-300 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" /> Contas de demonstração pré-configuradas:
                </p>
                <div className="bg-slate-950/70 p-2.5 rounded border border-slate-800 text-[11px] font-mono space-y-1">
                  <p>
                    <span className="text-emerald-400 font-bold">Admin:</span>{' '}
                    andre_scafuracf@hotmail.com | <span className="text-slate-300">Skip@Pass</span>
                  </p>
                  <p>
                    <span className="text-sky-400 font-bold">Colaborador:</span>{' '}
                    colaborador@threemedsaude.com.br |{' '}
                    <span className="text-slate-300">Skip@Pass</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Forgot Password Dialog */}
      <Dialog open={isForgotOpen} onOpenChange={setIsForgotOpen}>
        <DialogContent className="max-w-md bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-sky-400" />
              Recuperação de Senha
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Informe seu e-mail cadastrado. Enviaremos as instruções para definição de uma nova
              senha.
            </DialogDescription>
          </DialogHeader>

          <Form {...formForgot}>
            <form
              noValidate
              onSubmit={formForgot.handleSubmit(onForgotSubmit)}
              className="space-y-4 pt-2"
            >
              <FormField
                control={formForgot.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-slate-300">Seu e-mail cadastrado</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="seu.email@threemedsaude.com.br"
                        required
                        className="bg-slate-950 border-slate-700 text-white placeholder:text-slate-500"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-rose-400" />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsForgotOpen(false)}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={forgotLoading}
                  className="bg-sky-600 hover:bg-sky-500 text-white"
                >
                  {forgotLoading ? 'Enviando…' : 'Enviar Link'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-slate-500 border-t border-slate-800/80">
        <p>THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.</p>
        <p className="text-[11px] text-slate-600 mt-0.5">
          Painel restrito a colaboradores autorizados da ThreeMed Saúde • Todas as ações são
          auditadas
        </p>
        <p className="text-[11px] text-slate-600 mt-0.5">
          <Link to="/politica-de-privacidade" className="text-sky-400 underline hover:text-sky-300">
            Política de Privacidade
          </Link>
        </p>
      </footer>
    </div>
  )
}
