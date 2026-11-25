import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, Mail, Database, Lock, Server } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'

export default function SettingsSimple() {
  const { user } = useAuth()

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Configurações do Sistema
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Parâmetros operacionais e status do ambiente ThreeMed Laudos.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Identidade Visual e Políticas */}
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              Identidade Visual & Diretrizes
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-800 block">Slogan Oficial da Marca:</span>
              <p className="p-2.5 rounded bg-sky-50 text-sky-900 font-medium italic mt-1 border border-sky-100">
                &ldquo;THREEMED LAUDOS – Seus exames disponíveis com segurança, praticidade e
                cuidado.&rdquo;
              </p>
            </div>
            <div>
              <span className="font-semibold text-slate-800 block">Restrições de Escopo:</span>
              <p className="text-slate-500 mt-0.5 leading-relaxed">
                Sistema exclusivo de armazenamento, gerenciamento e disponibilização de laudos
                médicos em PDF. Módulos clínicos, agendamento e prontuários estão desabilitados
                conforme plano v1 aprovado.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Políticas de Segurança e Acesso */}
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-teal-600" />
              Políticas de Segurança Ativas
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-700">Autenticação do Paciente</span>
              <Badge className="bg-sky-100 text-sky-800 border-sky-200 font-normal">
                CPF + Nasc + OTP por E-mail
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-700">Validade do Código OTP</span>
              <Badge variant="outline" className="text-slate-700">
                15 minutos
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-700">Limite de Tentativas de OTP</span>
              <Badge variant="outline" className="text-slate-700">
                5 tentativas por emissão
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-700">Encerramento por Inatividade</span>
              <Badge variant="outline" className="text-slate-700">
                30 minutos timeout
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="font-medium text-slate-700">Armazenamento de Laudos</span>
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-normal">
                PDF Seguro com Magic Bytes
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Sessão Conectada */}
        <Card className="border-slate-200 bg-white shadow-sm md:col-span-2">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-600" />
              Informações do Usuário Conectado
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div>
              <span className="text-slate-400 block">Nome do Usuário</span>
              <strong className="text-slate-900 text-sm">{user?.name || 'Administrador'}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">E-mail Corporativo</span>
              <strong className="text-slate-900 text-sm">{user?.email}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Perfil de Acesso</span>
              <Badge
                className={
                  user?.role === 'admin'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-sky-100 text-sky-800'
                }
              >
                {user?.role === 'admin' ? 'Administrador' : 'Colaborador'}
              </Badge>
            </div>
            <div>
              <span className="text-slate-400 block">Backend</span>
              <span className="font-mono text-slate-700">Skip Cloud (PocketBase v0.36)</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
