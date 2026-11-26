import { useEffect, useState } from 'react'
import { KeyRound, RefreshCw, ShieldAlert, Eye, EyeOff, Clock } from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getMasterCode, type MasterCodeInfo } from '@/services/masterCode'

/**
 * Código master do dia — suporte de acesso ao portal do paciente.
 *
 * Exibido no Dashboard do painel para TODOS os perfis (Administrador e
 * Colaborador): é a ferramenta de suporte quando o paciente não recebe o
 * código por e-mail. Renova automaticamente todos os dias (à meia-noite UTC);
 * o código do dia anterior deixa de funcionar.
 */
export function MasterCodeCard() {
  const [info, setInfo] = useState<MasterCodeInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setInfo(await getMasterCode())
    } catch {
      toast.error('Não foi possível carregar o código master do dia.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCopy = async () => {
    if (!info) return
    try {
      await navigator.clipboard.writeText(info.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Sem permissão de clipboard: o código permanece visível na tela
    }
  }

  return (
    <Card className="border-sky-200 bg-gradient-to-r from-sky-50 to-teal-50 shadow-sm">
      <CardHeader className="p-5 pb-2 border-b border-sky-100 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
            <KeyRound className="w-4.5 h-4.5" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">
              Código master do dia — suporte de acesso ao portal
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" /> Renova todos os dias. Use quando o paciente não receber
              o código por e-mail.
            </CardDescription>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={load}
          disabled={loading}
          className="text-xs text-sky-700 hover:bg-sky-100 gap-1 h-8 flex-shrink-0"
          aria-label="Atualizar código master"
        >
          <RefreshCw className={'w-3.5 h-3.5' + (loading ? ' animate-spin' : '')} />
          Atualizar
        </Button>
      </CardHeader>

      <CardContent className="p-5 pt-4">
        {loading && !info ? (
          <p className="text-xs text-slate-500">Carregando código master…</p>
        ) : info ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={
                  'font-mono font-extrabold tracking-[0.3em] text-2xl px-4 py-2 rounded-lg border-2 border-dashed border-sky-300 bg-white text-sky-800 select-all transition' +
                  (visible ? '' : ' blur-sm')
                }
                aria-label={
                  visible
                    ? 'Código master do dia: ' + info.code
                    : 'Código master oculto; use o botão Mostrar para revelar'
                }
              >
                {info.code}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Ocultar código master' : 'Mostrar código master'}
                className="text-slate-500 hover:text-slate-800 hover:bg-white"
              >
                {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="text-xs text-sky-700 border-sky-200 hover:bg-sky-50 h-8"
              >
                {copied ? 'Copiado!' : 'Copiar'}
              </Button>
            </div>

            <div className="sm:ml-auto flex flex-col gap-1 text-xs text-slate-600">
              <span>
                Válido até:{' '}
                <strong className="text-slate-800">
                  {info.expires_at
                    ? new Date(info.expires_at).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—'}
                </strong>
              </span>
              {info.locked_until && (
                <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5" /> Temporariamente bloqueado por tentativas
                  incorretas no portal
                </span>
              )}
              <Badge variant="outline" className="text-[10px] text-slate-500 w-fit">
                Uso registrado na auditoria
              </Badge>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Código master indisponível no momento.</p>
        )}
      </CardContent>
    </Card>
  )
}
