import JSZip from 'jszip'
import { getExamFileUrl, getDemoPdfBlob, type Exam } from '@/services/exams'

/** Resultado do backup: quantos PDFs entraram e quais ficaram de fora (com o motivo). */
export interface BackupResult {
  zip: Blob
  included: number
  failed: Array<{ exam: Exam; reason: string }>
}

/** Sanitiza um trecho de nome para uso em caminho de arquivo (remove caracteres inválidos). */
function sanitizeName(value: string, fallback: string): string {
  const clean = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean || fallback
}

/** Nome da pasta do paciente no ZIP: "Nome do Paciente - CPF". */
function patientFolder(patientName: string | undefined, cpf: string | undefined): string {
  const name = sanitizeName(patientName || '', 'Paciente sem nome')
  const digits = (cpf || '').replace(/\D/g, '')
  return digits.length === 11 ? `${name} - CPF ${digits}` : name
}

/** Nome legível do PDF: "Nome do Exame - DD-MM-YYYY.pdf". */
function examFileName(exam: Exam): string {
  const examName = sanitizeName(exam.exam_name || '', 'Laudo')
  const date = (exam.exam_date || '').split('T')[0].split('-').reverse().join('-')
  return date ? `${examName} - ${date}.pdf` : `${examName}.pdf`
}

/** Garante caminho único dentro do ZIP (dois exames com mesmo nome/data não se sobrescrevem). */
function uniquePath(used: Set<string>, folder: string, fileName: string): string {
  let path = `${folder}/${fileName}`
  let n = 2
  while (used.has(path)) {
    path = `${folder}/${fileName.replace(/(\.pdf)?$/i, '')} (${n}).pdf`
    n += 1
  }
  used.add(path)
  return path
}

/**
 * Baixa todos os laudos PDF pela rota protegida (getExamFileUrl, token do painel)
 * e monta um único ZIP agrupado por paciente. Um PDF que falhar não aborta o
 * backup: fica listado em `failed` e os demais entram normalmente.
 */
export async function buildBackupZip(
  exams: Exam[],
  authToken: string,
  onProgress?: (done: number, total: number) => void,
): Promise<BackupResult> {
  const zip = new JSZip()
  const used = new Set<string>()
  const failed: BackupResult['failed'] = []
  let included = 0
  let done = 0

  for (const exam of exams) {
    const folder = patientFolder(exam.expand?.patient?.name, exam.expand?.patient?.cpf)
    const path = uniquePath(used, folder, examFileName(exam))

    try {
      if (!exam.pdf_file) {
        // Laudo de demonstração sem binário anexado: gera o PDF sintético localmente
        zip.file(path, getDemoPdfBlob(exam.exam_name, exam.expand?.patient?.name, exam.exam_date))
        included += 1
      } else {
        const url = getExamFileUrl(exam, authToken)
        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        if (blob.size === 0) throw new Error('Arquivo vazio')
        zip.file(path, blob)
        included += 1
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'erro desconhecido'
      failed.push({ exam, reason })
    } finally {
      done += 1
      onProgress?.(done, exams.length)
    }
  }

  return { zip: await zip.generateAsync({ type: 'blob' }), included, failed }
}
