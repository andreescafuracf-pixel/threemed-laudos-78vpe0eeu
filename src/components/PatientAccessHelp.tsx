import { useState } from 'react'
import { HelpCircle, ShieldCheck } from 'lucide-react'

import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface PatientAccessHelpProps {
  /** Classes extras para o botão que abre a ajuda */
  className?: string
  /** Rótulo visível do botão (padrão: "Preciso de ajuda?") */
  label?: string
}

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: 'Acesse o site',
    body: (
      <>
        Abra o link que a clínica enviou por e-mail, ou digite no navegador o endereço{' '}
        <strong>laudo.threemed.com.br</strong>.
      </>
    ),
  },
  {
    title: 'Identifique-se',
    body: (
      <>
        Digite seu CPF e sua data de nascimento e toque em <strong>ACESSAR MEUS EXAMES</strong>.
      </>
    ),
  },
  {
    title: 'Verifique seu e-mail',
    body: (
      <>
        A clínica envia um código de 6 dígitos para o seu e-mail. Ele{' '}
        <strong>vale 15 minutos</strong>. Não recebeu? Verifique a caixa de spam ou lixo eletrônico.
        Se o e-mail não chegar, ligue para a clínica: a equipe tem um código de suporte para liberar
        o seu acesso.
      </>
    ),
  },
  {
    title: 'Digite o código',
    body: (
      <>
        Na tela "Código de Confirmação", digite os 6 números e toque em{' '}
        <strong>CONFIRMAR E VISUALIZAR EXAMES</strong>.
      </>
    ),
  },
  {
    title: 'Aceite o termo (só na primeira vez)',
    body: (
      <>
        Leia o termo de consentimento sobre o uso dos seus dados e toque em{' '}
        <strong>Concordo e autorizo</strong>. Sem o aceite, a lista de exames não é liberada.
      </>
    ),
  },
  {
    title: 'Veja seus exames',
    body: (
      <>
        A lista aparece do exame mais recente ao mais antigo. Toque em <strong>Baixar PDF</strong>{' '}
        para salvar o laudo no seu dispositivo, onde você pode visualizá-lo ou imprimi-lo.
      </>
    ),
  },
  {
    title: 'Aviso de novo laudo',
    body: (
      <>
        Quando a clínica incluir um novo exame, você recebe um e-mail avisando. O e-mail{' '}
        <strong>não traz o laudo em anexo</strong>. Para baixar o laudo, entre no portal com o seu
        CPF e o código de acesso.
      </>
    ),
  },
]

/**
 * Botão de ajuda do portal do paciente: abre um modal com o passo a passo de
 * acesso. Estado próprio (não compartilha nada com o formulário), então fechar
 * devolve a tela exatamente ao estado anterior. O Dialog cuida do foco e da
 * tecla Escape.
 */
export function PatientAccessHelp({
  className,
  label = 'Preciso de ajuda?',
}: PatientAccessHelpProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className={cn(
          'text-xs text-sky-700 hover:text-sky-900 hover:bg-sky-50 gap-1.5 h-8 px-2',
          className,
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <HelpCircle className="w-4 h-4" aria-hidden="true" />
        {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <BrandLogo className="h-10 w-14" />
              <span className="text-xs font-semibold text-teal-700">Portal do Paciente</span>
            </div>
            <DialogTitle className="text-lg text-slate-900">Como acessar seus exames</DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              Siga o passo a passo abaixo. São poucos toques.
            </DialogDescription>
          </DialogHeader>

          <ol className="space-y-4 mt-2">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex-shrink-0 w-7 h-7 rounded-full bg-sky-100 text-sky-800 text-sm font-bold flex items-center justify-center"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">
                    <span className="sr-only">Passo {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed mt-0.5">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 rounded-xl bg-teal-50 border border-teal-100 p-3 text-xs text-teal-900 flex gap-2">
            <ShieldCheck
              className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Seus documentos são só seus. O acesso exige CPF, data de nascimento e código, e a
              clínica registra cada consulta para proteger os seus dados.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
