import pb from '@/lib/pocketbase/client'

export interface AuditLogItem {
  id: string
  action:
    | 'create_patient'
    | 'update_patient'
    | 'delete_patient'
    | 'upload_exam'
    | 'view_exam'
    | 'download_exam'
    | 'delete_exam'
    | 'login_admin'
    | 'login_patient'
    | 'create_user'
    | 'update_user'
    | 'lgpd_consent'
    | 'lgpd_refusal'
    | 'login_patient_master'
    | 'new_exam_notification'
    | 'resend_patient_access'
  entity_type: string
  entity_id: string
  description: string
  user?: string
  user_name?: string
  user_role?: string
  via_master?: boolean
  patient_id?: string
  patient_name?: string
  ip_address?: string
  created: string
}

export async function logAuditEvent(params: {
  action: AuditLogItem['action']
  entity_type: string
  entity_id?: string
  description: string
  patient_id?: string
  patient_name?: string
}) {
  try {
    const authRecord = pb.authStore.record
    const data: Record<string, any> = {
      action: params.action,
      entity_type: params.entity_type,
      entity_id: params.entity_id || '',
      description: params.description,
      patient_id: params.patient_id || '',
      patient_name: params.patient_name || '',
      ip_address: 'painel-web',
    }

    if (authRecord) {
      data.user = authRecord.id
      data.user_name = authRecord.name || authRecord.email
      data.user_role = authRecord.role || 'colaborador'
    }

    await pb.collection('audit_logs').create(data)
  } catch (err) {
    console.error('Falha ao registrar auditoria:', err)
  }
}

export async function fetchAuditLogs(filter?: string, page = 1, perPage = 50) {
  return await pb.collection('audit_logs').getList<AuditLogItem>(page, perPage, {
    filter: filter || '',
    sort: '-created',
  })
}
