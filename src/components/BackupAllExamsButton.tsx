import { useState } from 'react'
import { toast } from 'sonner'
import { Archive, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { listBackupExams } from '@/services/exams'
import { buildBackupZip } from '@/lib/backupExams'
import { saveBlobUrl } from '@/lib/downloadExam'
import { formatCPF } from '@/lib/masks'

/**
 * Botão de backup completo (Administrador): gera um único ZIP com todos os
 * laudos, agrupados por paciente. Colaborador não o vê nem o aciona.
 */
export function BackupAllExamsButton() {
  const { user, isAdmin } = useAuth()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)

  if (!isAdmin) return null

  const handleBackup = async () => {
    if (busy) return
    setBusy(true)
    setProgress(0)

    try {
      const exams = await listBackupExams()
      if (exams.length === 0) {
        toast.warning('Nenhum laudo armazenado no sistema — não há o que incluir no backup.')
        return
      }

      // Token de sessão do painel: sem ele a rota protegida exam-file nega (401)
      // e só os laudos de demonstração (PDF sintético local) entrariam no ZIP.
      const { zip, included, failed } = await buildBackupZip(
        exams,
        pb.authStore.token,
        (done, total) => setProgress(Math.round((done / total) * 100)),
      )

      if (included === 0) {
        toast.error('Nenhum laudo pôde ser incluído no backup. Tente novamente mais tarde.')
        return
      }

      const stamp = new Date().toISOString().slice(0, 10)
      saveBlobUrl(URL.createObjectURL(zip), `threemed-backup-laudos-${stamp}.zip`)

      if (failed.length > 0) {
        const list = failed
          .map(
            (f) =>
              `• ${f.exam.exam_name} — ${f.exam.expand?.patient?.name || 'Paciente'}${
                f.exam.expand?.patient?.cpf ? ` (${formatCPF(f.exam.expand.patient.cpf)})` : ''
              }`,
          )
          .join('\n')
        toast.warning(
          `Backup gerado com ${included} de ${exams.length} laudos. ${failed.length} ficaram de fora:\n${list}`,
          { duration: 10000 },
        )
      } else {
        toast.success(`Backup completo gerado: ${included} laudo(s) incluídos no ZIP.`)
      }
    } catch {
      toast.error('Erro ao gerar o backup. Verifique sua conexão e tente novamente.')
    } finally {
      setBusy(false)
      setProgress(0)
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 min-w-[220px]">
      <Button
        type="button"
        onClick={handleBackup}
        disabled={busy}
        aria-busy={busy}
        aria-label="Baixar backup de todos os exames"
        title={`Backup de todos os laudos — ${user?.name || 'Administrador'}`}
        className="bg-teal-600 hover:bg-teal-700 text-white gap-2 shadow-sm text-xs sm:text-sm font-semibold h-10 px-4"
      >
        {busy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Gerando backup…
          </>
        ) : (
          <>
            <Archive className="w-4 h-4" />
            Baixar todos os exames
          </>
        )}
      </Button>
      {busy && (
        <div aria-live="polite" className="text-[11px] text-slate-500">
          <Progress value={progress} className="h-1.5" />
          <span className="block mt-1">{progress}% concluído — aguarde, pode demorar.</span>
        </div>
      )}
    </div>
  )
}
