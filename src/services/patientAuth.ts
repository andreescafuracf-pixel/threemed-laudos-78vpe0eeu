import pb from '@/lib/pocketbase/client'

export interface PatientPortalSession {
  token: string
  patient: {
    id: string
    name: string
    cpf_masked: string
    internal_code: string
    email_masked?: string
  }
}

export interface PatientExamItem {
  id: string
  exam_name: string
  exam_date: string
  file_name: string
  file_size: number
  has_pdf: boolean
  created: string
}

const STORAGE_KEY = 'threemed_patient_session'

export function getStoredPatientSession(): PatientPortalSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function savePatientSession(session: PatientPortalSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearPatientSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export async function requestPatientCode(params: {
  cpf: string
  birth_date: string
}): Promise<{ success: boolean; message: string; maskedEmail: string; demoCode?: string }> {
  return await pb.send('/backend/v1/patient-auth/request-code', {
    method: 'POST',
    body: {
      cpf: params.cpf,
      birth_date: params.birth_date,
    },
  })
}

export async function verifyPatientCode(params: {
  cpf: string
  code: string
}): Promise<PatientPortalSession> {
  const result = await pb.send<PatientPortalSession>('/backend/v1/patient-auth/verify-code', {
    method: 'POST',
    body: {
      cpf: params.cpf,
      code: params.code,
    },
  })

  savePatientSession(result)
  return result
}

export async function getPatientExams(token: string): Promise<PatientExamItem[]> {
  const res = await pb.send<{ exams: PatientExamItem[] }>('/backend/v1/patient-auth/my-exams', {
    method: 'GET',
    headers: {
      'x-patient-token': token,
    },
  })
  return res.exams || []
}

export async function logPatientExamAccess(params: {
  examId: string
  action: 'view_exam' | 'download_exam'
  token?: string
}): Promise<void> {
  try {
    await pb.send('/backend/v1/patient-auth/log-access', {
      method: 'POST',
      body: {
        exam_id: params.examId,
        action: params.action,
        token: params.token || '',
      },
      headers: params.token ? { 'x-patient-token': params.token } : undefined,
    })
  } catch (e) {
    console.error('Falha ao registrar acesso do paciente:', e)
  }
}
