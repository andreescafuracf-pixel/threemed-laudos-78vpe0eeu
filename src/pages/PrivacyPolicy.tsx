import { Link, useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  Database,
  Lock,
  UserCheck,
  Mail,
  Clock,
  ArrowLeft,
  AlertCircle,
  Share2,
  Scale,
  FileText,
} from 'lucide-react'

import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

import { DPO_EMAIL, DPO_NAME, DPO_NOTICE, LGPD_TERM_VERSION } from '@/lib/lgpdTerm'

/**
 * LGPD item 1: Política de Privacidade (página pública).
 * LGPD item 3: seção do Encarregado de Dados (DPO) com contato placeholder.
 */
export default function PrivacyPolicy() {
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-gradient-to-b from-sky-50 via-white to-slate-50 flex flex-col">
      {/* Header institucional */}
      <header className="w-full border-b border-sky-100 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-18 flex items-center justify-between">
          <Link to="/portal" className="flex items-center gap-3">
            <BrandLogo className="h-12 w-16" />
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                THREEMED <span className="text-sky-600 font-extrabold">LAUDOS</span>
              </span>
              <span className="text-[11px] text-teal-700 font-medium">ThreeMed Saúde</span>
            </div>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="text-xs text-sky-800 border-sky-200 hover:bg-sky-50 gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </Button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10 space-y-6">
        {/* Título */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100/80 text-sky-800 text-xs font-semibold mb-3">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            LGPD – Lei nº 13.709/2018
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Política de Privacidade
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-xl mx-auto leading-relaxed">
            Como a <strong>ThreeMed Saúde</strong> trata os dados pessoais dos pacientes no sistema
            ThreeMed Laudos.
          </p>
          <Badge variant="secondary" className="mt-3 bg-sky-50 text-sky-700 border-sky-200">
            <FileText className="w-3 h-3 mr-1" />
            Termo de consentimento – versão {LGPD_TERM_VERSION}
          </Badge>
        </div>

        {/* 1. Quais dados coletamos */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-600" />
              1. Quais dados pessoais coletamos
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2">
            <p>Para disponibilizar seus laudos médicos, coletamos apenas:</p>
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li>
                <strong>Nome completo</strong> — para identificar você na clínica;
              </li>
              <li>
                <strong>CPF</strong> — para validar sua identidade no acesso ao portal;
              </li>
              <li>
                <strong>Data de nascimento</strong> — segunda verificação de titularidade;
              </li>
              <li>
                <strong>E-mail</strong> — para enviar o código temporário de acesso;
              </li>
              <li>
                <strong>Laudos médicos em PDF</strong> — os exames realizados, disponibilizados
                apenas a você.
              </li>
            </ul>
            <p className="text-slate-500">
              Dados considerados sensíveis (informações de saúde) tratados com o nível máximo de
              proteção previsto na LGPD.
            </p>
          </CardContent>
        </Card>

        {/* 2. Finalidade */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              2. Para que usamos esses dados
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              Única finalidade: <strong>disponibilizar os seus laudos médicos a você mesmo</strong>,
              por meio deste portal, mediante acesso autenticado com CPF, data de nascimento e
              código temporário enviado ao seu e-mail.
            </p>
            <p className="mt-2">
              Não usamos seus dados para marketing, publicidade, vendas, perfis de consumo ou
              qualquer outra finalidade.
            </p>
          </CardContent>
        </Card>

        {/* 3. Base legal */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-sky-600" />
              3. Base legal do tratamento
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              O tratamento de dados de saúde se apoia na <strong>tutela da saúde</strong> (art. 11,
              inciso II, alínea “f”, da LGPD), realizada por profissionais da área da saúde da
              clínica. A disponibilização dos laudos pelo portal, por sua vez, depende do seu{' '}
              <strong>consentimento livre, informado e inequívoco</strong> (art. 7º, inciso I),
              solicitado na primeira entrada no portal e renovado sempre que a versão do termo for
              atualizada.
            </p>
          </CardContent>
        </Card>

        {/* 4. Compartilhamento */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-sky-600" />
              4. Com quem compartilhamos seus dados
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              <strong>Com ninguém.</strong> Os dados são usados de forma exclusiva pela ThreeMed
              Saúde para disponibilizar seus laudos. Não vendemos, alugamos ou cedemos seus dados a
              terceiros, não há publicidade no portal e nenhum dado é enviado a outras empresas.
            </p>
          </CardContent>
        </Card>

        {/* 5. Segurança */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-sky-600" />
              5. Como protegemos seus dados
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li>
                Armazenamento privado, sem acesso público, com acesso restrito a colaboradores
                autenticados;
              </li>
              <li>
                Acesso ao portal somente com CPF + data de nascimento + código temporário de 6
                dígitos enviado ao seu e-mail;
              </li>
              <li>
                Links de download protegidos por token de sessão temporário — ninguém consegue
                acessar seus laudos sem passar pelo login;
              </li>
              <li>
                Registro de auditoria de todos os acessos e downloads, rastreáveis pela clínica;
              </li>
              <li>
                Sessão do portal expira automaticamente após o período configurado pela clínica.
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* 6. Encarregado de Dados (DPO) — LGPD item 3 */}
        <Card className="border-teal-200 bg-teal-50/50 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-teal-600" />
              6. Encarregado de Dados (DPO)
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Pessoa responsável por receber suas solicitações sobre seus dados pessoais.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2">
            <p>
              A <strong>ThreeMed Saúde</strong> designou como Encarregado de Dados (DPO):
            </p>
            <div className="bg-white border border-teal-200 rounded-lg p-3 space-y-1">
              <p className="font-semibold text-slate-900">{DPO_NAME}</p>
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-teal-600" />
                <a href={`mailto:${DPO_EMAIL}`} className="text-sky-700 underline break-all">
                  {DPO_EMAIL}
                </a>
              </p>
            </div>
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] sm:text-xs text-amber-800">
                <strong>Atenção (contato provisório):</strong> {DPO_NOTICE}
              </p>
            </div>
            <p>
              Fale com o Encarregado para <strong>acessar, corrigir, excluir ou portar</strong> seus
              dados pessoais, revogar o consentimento ou tirar dúvidas sobre esta política. A
              resposta é dada em até 15 dias.
            </p>
          </CardContent>
        </Card>

        {/* 7. Direitos do titular */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-sky-600" />
              7. Seus direitos como titular
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>Você pode solicitar a qualquer momento, junto ao Encarregado de Dados (seção 6):</p>
            <ul className="list-disc list-inside space-y-1 pl-1 mt-2">
              <li>
                <strong>Acesso</strong> — saber exatamente quais dados seus estão armazenados;
              </li>
              <li>
                <strong>Correção</strong> — atualizar dados incompletos, incorretos ou
                desatualizados;
              </li>
              <li>
                <strong>Exclusão</strong> — pedir a eliminação de dados tratados com base no
                consentimento;
              </li>
              <li>
                <strong>Revogação do consentimento</strong> — retirar a autorização do portal a
                qualquer momento;
              </li>
              <li>
                <strong>Informação sobre compartilhamento</strong> — confirmar com quem seus dados
                foram compartilhados (nesta clínica: com ninguém).
              </li>
            </ul>
            <p className="mt-2 text-slate-500">
              A recusa do consentimento não impede o atendimento presencial na clínica — seus laudos
              poderão ser entregues por outros meios (recepção, e-mail da clínica).
            </p>
          </CardContent>
        </Card>

        {/* 8. Duração do armazenamento */}
        <Card className="border-sky-100 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-600" />
              8. Por quanto tempo armazenamos
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              Os laudos médicos seguem a <strong>política de retenção definida pela clínica</strong>
              , observando o prazo legal de guarda de documentos assistenciais de saúde (Lei nº
              12.842/2013 e regulamentações do CFM). Terminado o prazo, a clínica elimina os dados
              de forma segura. Códigos de acesso temporários e sessões do portal são descartados
              automaticamente após a expiração.
            </p>
          </CardContent>
        </Card>

        {/* Rodapé da página */}
        <div className="text-center pt-4 pb-8 space-y-3">
          <p className="text-[11px] text-slate-400 max-w-xl mx-auto">
            Esta política pode ser atualizada para refletir mudanças no serviço ou na legislação. A
            versão vigente está sempre disponível nesta página e, quando a versão do termo de
            consentimento mudar, os pacientes serão consultados novamente no próximo acesso ao
            portal.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Button
              onClick={() => navigate('/portal')}
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-2"
            >
              Ir para o Portal do Paciente
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/login')}
              className="text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              Área do Colaborador
            </Button>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-sky-100 py-5 text-center text-[11px] text-slate-400 bg-white">
        <p>
          THREEMED LAUDOS • Sistema de armazenamento e disponibilização de laudos em PDF •
          Encarregado de Dados: {DPO_EMAIL}
        </p>
      </footer>
    </div>
  )
}
