// Serve o PDF de um laudo (exames.pdf_file) de forma autenticada (NUNCA via URL pública de arquivo).
// Rotas:
//   GET /backend/v1/exam-file/{examId}?token=<session_token do portal do paciente>
//       (ou com o header x-patient-token, ou autenticado como usuário admin/colaborador)
//
// Se existir a cópia preservada "<arquivo>.orig" (upload original sem modificações
// do PocketBase, comum em PDFs assinados digitalmente), ela é servida no lugar.

routerAdd('GET', '/backend/v1/exam-file/{examId}', (e) => {
  const examId = e.request.pathValue('examId')
  if (!examId) {
    return e.json(400, { error: 'Identificador do laudo ausente.' })
  }

  const query = e.requestInfo().query
  // e.request.header.get é case-insensitive (o map requestInfo().headers vem com
  // chaves canonicalizadas em formato Go, ex.: X-Patient-Token).
  let token = e.request.header.get('x-patient-token') || ''
  if (!token) {
    token = query['token'] || ''
  }

  let authorized = false

  // 1. Sessão do portal do paciente (token aleatório gravado em patient_access_codes)
  if (token) {
    try {
      $app.findFirstRecordByFilter('patient_access_codes', 'session_token = {:t}', { t: token })
      authorized = true
    } catch (_) {}
  }

  // 2. Usuário autenticado do painel (admin/colaborador) via Bearer token
  if (!authorized) {
    let auth = null
    try {
      auth = e.auth
    } catch (_) {}
    if (!auth) {
      const authHeader = e.request.header.get('Authorization') || ''
      const m = authHeader.match(/^Bearer\s+(.+)$/i)
      if (m) {
        try {
          auth = $app.findAuthRecordByToken(m[1], 'auth')
        } catch (_) {}
      }
    }
    if (auth && auth.id != '') {
      authorized = true
    }
  }

  if (!authorized) {
    return e.json(401, { error: 'Acesso não autorizado a este laudo.' })
  }

  let exam
  try {
    exam = $app.findRecordById('exams', examId)
  } catch (_) {
    return e.json(404, { error: 'Laudo não encontrado.' })
  }

  const filename = exam.getString('pdf_file')
  if (!filename) {
    return e.json(404, { error: 'Este laudo não possui arquivo PDF anexado.' })
  }

  // Prefere a cópia original preservada (filename.orig) quando existir.
  try {
    const origName = filename + '.orig'
    const fsys = $app.newFilesystem()
    const exists = fsys.exists(origName)
    fsys.close()
    if (exists) {
      exam.set('pdf_file', origName)
    }
  } catch (_) {}

  // serve(e, '', false) => envia inline (sem Content-Disposition: attachment)
  try {
    exam.serve(e, '', false)
  } catch (err) {
    console.log('Erro ao servir arquivo do laudo ' + examId + ': ' + err)
    return e.json(500, { error: 'Falha ao carregar o arquivo do laudo.' })
  }
})
