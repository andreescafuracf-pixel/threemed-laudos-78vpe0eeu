import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, FileText, ExternalLink, Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { recordPatientLgpdConsent } from '@/services/lgpdConsent'
import { LGPD_TERM_VERSION } from '@/lib/lgpdTerm'

interface LgpdConsentGateProps {
  token: string
  onAccepted: () => void
  onRefused: () => void
}

/**
 * LGPD item 2: termo de consentimento exibido na primeira entrada do paciente
 * no portal (e novamente quando a versão do termo mudar). Bloqueia a lista de
 * exames até o aceite; a recusa encerra o acesso com orientação de contato.
 */
export function LgpdConsentGate({ token, onAccepted, onRefused }: LgpdConsentGateProps) {
  const [confirmingRefusal, setConfirmingRefusal] = useState(false)
  const [submitting, setSubmitting] = useState<'accept' | 'refuse' | null>(null)

  const handleAccept = async () => {
    setSubmitting('accept')
    try {
      await recordPatientLgpdConsent({ token, accepted: true })
      toast.success('Autorização registrada. Bem-vindo(a) ao Portal do Paciente!')
      onAccepted()
    } catch {
      toast.error('Não foi possível registrar a autorização. Tente novamente.')
    } finally {
      setSubmitting(null)
    }
  }

  const handleRefuse = async () => {
    setSubmitting('refuse')
    try {
      // A recusa também é registrada (na trilha de auditoria) — mas o acesso
      // aos exames permanece bloqueado.
      await recordPatientLgpdConsent({ token, accepted: false }).catch(() => undefined)
    } finally {
      setSubmitting(null)
      onRefused()
    }
  }

  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent
        className="max-w-lg max-h-[90dvh] overflow-y-auto bg-white"
        aria-describedby="lgpd-term-description"
      >
        <DialogHeader>
          <div className="mx-auto w-12 h-12 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center mb-2">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-slate-900 text-center">
            Termo de Consentimento LGPD
          </DialogTitle>
          <DialogDescription
            id="lgpd-term-description"
            className="text-xs text-slate-500 text-center"
          >
            Antes de acessar seus laudos, leia e autorize o tratamento dos seus dados.
          </DialogDescription>
        </DialogHeader>

        <Card className="border-sky-100 bg-sky-50/50 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              Autorização de tratamento de dados
            </CardTitle>
            <CardDescription className="text-[11px] text-slate-500">
              Versão do termo: {LGPD_TERM_VERSION}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-slate-700 leading-relaxed space-y-2.5">
            <p>
              Eu, paciente da <strong>ThreeMed Saúde</strong>, declaro estar ciente de que meus
              dados pessoais (nome, CPF, data de nascimento e e-mail) e meus laudos médicos em PDF
              estão armazenados no sistema ThreeMed Laudos, mantido pela clínica.
            </p>
            <p>
              Autorizo o tratamento desses dados para a finalidade específica de{' '}
              <strong>disponibilizar meus próprios laudos médicos a mim mesmo</strong>, por meio
              deste portal, mediante acesso autenticado com CPF, data de nascimento e código
              temporário enviado ao meu e-mail.
            </p>
            <p>
              Meus dados <strong>não são compartilhados com terceiros</strong>: o uso é exclusivo da
              ThreeMed Saúde para essa finalidade. Posso revogar esta autorização ou solicitar meus
              direitos de acesso, correção e exclusão junto ao Encarregado de Dados da clínica,
              conforme a{' '}
              <Link
                to="/politica-de-privacidade"
                className="text-sky-700 font-medium underline inline-flex items-center gap-0.5"
              >
                Política de Privacidade
                <ExternalLink className="w-3 h-3" />
              </Link>
              .
            </p>
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Button
            onClick={handleAccept}
            disabled={submitting !== null}
            className="flex-1 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white font-medium gap-2"
          >
            {submitting === 'accept' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Registrando…
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" /> Concordo e autorizo
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={() => setConfirmingRefusal(true)}
            disabled={submitting !== null}
            className="flex-1 text-rose-700 border-rose-200 hover:bg-rose-50"
          >
            Não autorizo
          </Button>
        </div>
      </DialogContent>

      <Dialog open={confirmingRefusal} onOpenChange={setConfirmingRefusal}>
        <DialogContent className="max-w-sm bg-white" aria-describedby="lgpd-refusal-description">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600" />
              Confirmar recusa
            </DialogTitle>
            <DialogDescription id="lgpd-refusal-description" className="text-xs text-slate-600">
              Sem a autorização, não é possível exibir seus laudos neste portal. Deseja confirmar a
              recusa?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setConfirmingRefusal(false)}
              className="text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={handleRefuse}
              disabled={submitting !== null}
              className="gap-2"
            >
              {submitting === 'refuse' && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirmar recusa
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}

interface LgpdRefusalScreenProps {
  onLogout: () => void
}

/**
 * LGPD item 2: tela de recusa — o paciente não acessa os exames e recebe
 * orientação de contato com a clínica.
 */
export function LgpdRefusalScreen({ onLogout }: LgpdRefusalScreenProps) {
  return (
    <main className="flex-1 flex items-center justify-center p-4 py-10">
      <Card className="w-full max-w-md border-amber-200 bg-white shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-2">
            <AlertCircle className="w-6 h-6" />
          </div>
          <CardTitle className="text-lg font-bold text-slate-900">Acesso não autorizado</CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Para proteger seus dados, o portal só exibe laudos com a sua autorização.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-slate-700 leading-relaxed space-y-3 text-center">
          <p>
            Você optou por <strong>não autorizar</strong> o tratamento dos seus dados, então não é
            possível exibir seus laudos médicos neste portal.
          </p>
          <p>
            Se mudou de ideia, entre novamente pelo login (o termo será exibido de novo) ou entre em
            contato com a recepção da <strong>ThreeMed Saúde</strong> para receber seus laudos por
            outros meios.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              onClick={onLogout}
              className="bg-sky-600 hover:bg-sky-700 text-white font-medium"
            >
              Voltar ao login
            </Button>
            <Link
              to="/politica-de-privacidade"
              className="text-xs text-sky-700 underline inline-flex items-center justify-center gap-1"
            >
              Ler a Política de Privacidade
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
