import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import {
  ShieldCheck,
  Mail,
  Calendar,
  Lock,
  ArrowRight,
  RefreshCw,
  HelpCircle,
  LogIn,
  KeyRound,
} from 'lucide-react'
import { toast } from 'sonner'

import { BrandLogo } from '@/components/BrandLogo'
import { PatientAccessHelp } from '@/components/PatientAccessHelp'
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
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

import { applyMask, CPF_MASK, isValidCPF, cleanCPF } from '@/lib/masks'
import { DPO_EMAIL } from '@/lib/lgpdTerm'
import { requestPatientCode, verifyPatientCode } from '@/services/patientAuth'
import { verifyMasterCode } from '@/services/masterCode'

// O código master tem 6 dígitos numéricos, como o OTP do e-mail: o MESMO campo
// do portal aceita os dois (o backend /patient-auth/verify-code reconhece cada um).
const MASTER_CODE_LENGTH = 6

const requestSchema = z.object({
  cpf: z
    .string()
    .min(1, 'Informe seu CPF')
    .refine((val) => isValidCPF(val), 'CPF inválido. Verifique os 11 dígitos.'),
  birth_date: z.string().min(1, 'Informe sua data de nascimento'),
})

export default function PatientLogin() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'identify' | 'verify'>('identify')
  const [patientData, setPatientData] = useState<{ cpf: string; birth_date: string } | null>(null)
  const [maskedEmail, setMaskedEmail] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  const formIdentify = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    mode: 'onTouched',
    defaultValues: {
      cpf: '',
      birth_date: '',
    },
  })

  // O código é controlado por estado local (e não pelo react-hook-form):
  // o onChange do input-otp emite uma STRING, e não um evento — passar
  // field.onChange diretamente quebrava a digitação (nada era digitado).
  const [code, setCode] = useState('')

  const onIdentifySubmit = async (values: z.infer<typeof requestSchema>) => {
    setIsSubmitting(true)
    try {
      const res = await requestPatientCode({
        cpf: values.cpf,
        birth_date: values.birth_date,
      })

      setPatientData({
        cpf: cleanCPF(values.cpf),
        birth_date: values.birth_date,
      })
      setMaskedEmail(res.maskedEmail)
      setStep('verify')
      toast.success('Código temporário enviado para o seu e-mail!')
    } catch (err: any) {
      const msg =
        err?.data?.error || err?.message || 'Falha ao validar paciente. Verifique os dados.'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // O MESMO campo "Código Temporário de Acesso" aceita o OTP do e-mail OU o
  // código master do dia (o backend /patient-auth/verify-code reconhece cada um
  // e responde com a mensagem/contagem de tentativas certa para o fluxo usado).
  const onVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patientData) return
    if (!/^\d{6}$/.test(code)) {
      toast.error('Digite os 6 dígitos do código de acesso.')
      return
    }
    setIsSubmitting(true)
    try {
      await verifyPatientCode({
        cpf: patientData.cpf,
        code,
      })

      toast.success('Identidade confirmada com sucesso!')
      navigate('/portal/meus-exames')
    } catch (err: any) {
      const msg = err?.data?.error || err?.message || 'Código incorreto ou expirado.'
      toast.error(msg)
      setCode('')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Acesso de suporte via código master do dia (equipe ThreeMed): valida na
  // rota dedicada, com data de nascimento, sem consumir as tentativas do OTP.
  const handleMasterCode = async () => {
    if (!patientData) return
    if (!/^\d{6}$/.test(code)) {
      toast.error('Digite os 6 dígitos do código master.')
      return
    }
    setIsSubmitting(true)
    try {
      await verifyMasterCode({
        cpf: patientData.cpf,
        birth_date: patientData.birth_date,
        code,
      })
      toast.success('Acesso de suporte autorizado pelo código master.')
      navigate('/portal/meus-exames')
    } catch (err: any) {
      const msg =
        err?.data?.error ||
        err?.message ||
        'Código master incorreto ou expirado (renova todos os dias).'
      toast.error(msg)
      setCode('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendCode = async () => {
    if (!patientData || resendCooldown > 0) return
    setIsSubmitting(true)
    try {
      const res = await requestPatientCode({
        cpf: patientData.cpf,
        birth_date: patientData.birth_date,
      })
      setCode('')
      toast.success('Novo código enviado com sucesso!')
      setResendCooldown(60)
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err: any) {
      toast.error('Erro ao reenviar código.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-sky-50 via-white to-slate-50 flex flex-col justify-between">
      {/* Header institucional */}
      <header className="w-full border-b border-sky-100 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-12 w-16" />
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                THREEMED <span className="text-sky-600 font-extrabold">LAUDOS</span>
              </span>
              <span className="text-[11px] text-teal-700 font-medium">ThreeMed Saúde</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/login')}
              className="text-xs text-sky-800 border-sky-200 hover:bg-sky-50"
            >
              <LogIn className="w-3.5 h-3.5 mr-1 text-sky-600" />
              Área do Colaborador
            </Button>
          </div>
        </div>
      </header>

      {/* Main card */}
      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md">
          {/* Banner de Slogan */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100/80 text-sky-800 text-xs font-semibold mb-3">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              Portal do Paciente 100% Seguro
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Consulte seus exames
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-sm mx-auto">
              Seus exames disponíveis com segurança, praticidade e cuidado.
            </p>
          </div>

          <Card className="border-sky-100 shadow-xl shadow-sky-100/50 bg-white">
            <CardHeader className="pb-4 border-b border-slate-50">
              <CardTitle className="text-lg text-slate-900">
                {step === 'identify' ? 'Identificação do Paciente' : 'Código de Confirmação'}
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                {step === 'identify'
                  ? 'Informe seu CPF e data de nascimento cadastrados na clínica.'
                  : `Enviamos um código temporário de 6 dígitos para o e-mail: ${maskedEmail}`}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-6">
              {step === 'identify' ? (
                <Form {...formIdentify}>
                  <form
                    noValidate
                    onSubmit={formIdentify.handleSubmit(onIdentifySubmit)}
                    className="space-y-4"
                  >
                    <FormField
                      control={formIdentify.control}
                      name="cpf"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-slate-700">
                            CPF do Paciente <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="text"
                              inputMode="numeric"
                              placeholder="000.000.000-00"
                              autoComplete="off"
                              required
                              className="text-base sm:text-sm"
                              value={field.value}
                              onChange={(e) => field.onChange(applyMask(e.target.value, CPF_MASK))}
                            />
                          </FormControl>
                          <FormMessage className="text-xs" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={formIdentify.control}
                      name="birth_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-slate-700">
                            Data de Nascimento <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type="date"
                                required
                                className="text-base sm:text-sm"
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormDescription className="text-[11px] text-slate-500">
                            Utilizada para validar sua titularidade e proteção de dados.
                          </FormDescription>
                          <FormMessage className="text-xs" />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white font-medium py-2.5 mt-2 gap-2 shadow-sm"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Validando dados…
                        </>
                      ) : (
                        <>
                          ACESSAR MEUS EXAMES
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              ) : (
                <form noValidate onSubmit={onVerifySubmit} className="space-y-5">
                  <div className="flex flex-col items-center">
                    <label
                      htmlFor="patient-otp-code"
                      className="text-xs font-semibold text-slate-700 mb-2"
                    >
                      Código de Acesso (6 dígitos)
                    </label>
                    <InputOTP
                      id="patient-otp-code"
                      maxLength={6}
                      pattern={REGEXP_ONLY_DIGITS}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      autoFocus
                      value={code}
                      onChange={setCode}
                      pasteTransformer={(pasted) => pasted.replace(/\s+/g, '')}
                      aria-label="Código de acesso de 6 dígitos"
                      containerClassName="flex items-center justify-center"
                    >
                      <InputOTPGroup className="gap-2">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <InputOTPSlot
                            key={i}
                            index={i}
                            className="w-11 h-12 text-lg font-bold border-slate-300"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium py-2.5 gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Verificando código…
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          CONFIRMAR E VISUALIZAR EXAMES
                        </>
                      )}
                    </Button>

                    {/* Acesso de suporte (discreto, para a equipe com o código master do dia) */}
                    <div className="pt-1 border-t border-dashed border-slate-200 mt-1">
                      <details className="group">
                        <summary className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer select-none pt-2 list-none">
                          <KeyRound className="w-3 h-3" />
                          Acesso de suporte (código master)
                        </summary>
                        <p className="text-[10px] text-slate-400 text-center mt-1.5 mb-2 px-4">
                          Digite o código master do dia (Dashboard do painel) e entre sem depender
                          do código enviado por e-mail. O acesso é registrado na auditoria.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isSubmitting}
                          onClick={handleMasterCode}
                          className="w-full border-slate-200 text-slate-600 hover:bg-slate-50 text-xs h-8"
                        >
                          Entrar com o código master
                        </Button>
                      </details>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2">
                      <button
                        type="button"
                        onClick={() => setStep('identify')}
                        className="text-slate-500 hover:text-slate-800 underline"
                      >
                        Alterar CPF ou data
                      </button>

                      <button
                        type="button"
                        disabled={resendCooldown > 0 || isSubmitting}
                        onClick={handleResendCode}
                        className="text-sky-600 hover:text-sky-800 font-medium disabled:opacity-50"
                      >
                        {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar código'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Informações de auxílio */}
              <div className="mt-6 pt-5 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                <HelpCircle className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                <span>
                  Não recebeu o código? Verifique sua caixa de spam ou entre em contato com a
                  recepção da ThreeMed Saúde.
                </span>
              </div>

              <div className="mt-3 flex justify-center">
                <PatientAccessHelp />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-sky-100 py-6 text-center text-xs text-slate-500 bg-white">
        <p className="max-w-md mx-auto px-4">
          THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e cuidado.
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          <Link to="/politica-de-privacidade" className="text-sky-700 underline font-medium">
            Política de Privacidade
          </Link>{' '}
          • Encarregado de Dados (DPO): {DPO_EMAIL}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          ThreeMed Saúde • Sistema exclusivo de armazenamento e disponibilização de laudos em PDF
        </p>
      </footer>
    </div>
  )
}
