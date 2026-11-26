import pb from '@/lib/pocketbase/client'
import { logAuditEvent } from './audit'
import type { Patient } from './patients'

export interface Exam {
  id: string
  patient: string // Patient ID
  exam_name: string
  exam_date: string // YYYY-MM-DD
  pdf_file?: string
  file_name?: string
  file_size?: number
  created_by?: string
  created: string
  updated: string
  // Expanded relation
  expand?: {
    patient?: Patient
    created_by?: {
      id: string
      name: string
      email: string
    }
  }
}

export async function listExamsByPatient(patientId: string): Promise<Exam[]> {
  const result = await pb.collection('exams').getFullList<Exam>({
    filter: `patient = "${patientId}"`,
    sort: '-exam_date,-created',
    expand: 'patient,created_by',
  })
  return result
}

export async function listAllExams(params?: {
  cpf?: string
  patientName?: string
  examName?: string
  examDate?: string
  startDate?: string
  endDate?: string
  page?: number
  perPage?: number
}): Promise<{ items: Exam[]; totalItems: number; totalPages: number }> {
  const page = params?.page || 1
  const perPage = params?.perPage || 30
  const filters: string[] = []

  if (params?.cpf) {
    const clean = params.cpf.replace(/\D/g, '')
    if (clean) filters.push(`patient.cpf ~ "${clean}"`)
  }
  if (params?.patientName) {
    filters.push(`patient.name ~ "${params.patientName.trim()}"`)
  }
  if (params?.examName) {
    filters.push(`exam_name ~ "${params.examName.trim()}"`)
  }
  if (params?.examDate) {
    filters.push(`exam_date = "${params.examDate}"`)
  }
  if (params?.startDate) {
    filters.push(`created >= "${params.startDate} 00:00:00"`)
  }
  if (params?.endDate) {
    filters.push(`created <= "${params.endDate} 23:59:59"`)
  }

  const result = await pb.collection('exams').getList<Exam>(page, perPage, {
    filter: filters.join(' && '),
    sort: '-created',
    expand: 'patient,created_by',
  })

  return {
    items: result.items,
    totalItems: result.totalItems,
    totalPages: result.totalPages,
  }
}

/**
 * Lista TODOS os exames do sistema, percorrendo as páginas da API (usado pelo
 * backup do Administrador, que precisa de tudo, não só da página atual).
 */
export async function listBackupExams(): Promise<Exam[]> {
  return await pb.collection('exams').getFullList<Exam>({
    sort: '-created',
    expand: 'patient,created_by',
  })
}

export async function createExam(params: {
  patientId: string
  patientName: string
  examName: string
  examDate: string
  file: File
}): Promise<Exam> {
  const formData = new FormData()
  formData.append('patient', params.patientId)
  formData.append('exam_name', params.examName.trim())
  formData.append('exam_date', params.examDate)
  formData.append('pdf_file', params.file)
  formData.append('file_name', params.file.name)
  formData.append('file_size', String(params.file.size))

  const authUser = pb.authStore.record
  if (authUser) {
    formData.append('created_by', authUser.id)
  }

  const record = await pb.collection('exams').create<Exam>(formData)

  await logAuditEvent({
    action: 'upload_exam',
    entity_type: 'exam',
    entity_id: record.id,
    description: `Inclusão de laudo médico: ${params.examName} (${params.file.name})`,
    patient_id: params.patientId,
    patient_name: params.patientName,
  })

  return record
}

export async function deleteExam(
  examId: string,
  examName: string,
  patientId?: string,
  patientName?: string,
): Promise<void> {
  await pb.collection('exams').delete(examId)

  await logAuditEvent({
    action: 'delete_exam',
    entity_type: 'exam',
    entity_id: examId,
    description: `Exclusão de laudo médico: ${examName}`,
    patient_id: patientId,
    patient_name: patientName,
  })
}

/**
 * Returns the PROTECTED server URL for a PDF (never the public file URL).
 * The file is served by the authenticated pb_hook route (exam_file.pb.js):
 *   GET /backend/v1/exam-file/{examId}?token=<patient session token>
 * Panel users authenticate via their PocketBase session cookie; patient-portal
 * callers must pass their session token as `?token=` or `x-patient-token`.
 */
export function getExamFileUrl(exam: Exam, token?: string): string {
  if (!exam.pdf_file) return ''
  const base = `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/exam-file/${exam.id}`
  return token ? `${base}?token=${encodeURIComponent(token)}` : base
}
