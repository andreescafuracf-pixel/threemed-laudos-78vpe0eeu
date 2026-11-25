// Serve o PDF de um laudo (exams.pdf_file) de forma autenticada (NUNCA via URL pública de arquivo).
// Rotas:
//   GET    /backend/v1/exam-file/{examId}?token=<session_token do portal | token de sessão do painel>
//   OPTIONS /backend/v1/exam-file/{examId}  (preflight CORS)
// O token também pode vir no header x-patient-token ou Authorization: Bearer.
//
// IMPORTANTE (runtime Skip Cloud):
//  - A JSVM daqui NÃO expõe fsys.serve() ("TypeError: Object has no member 'serve'");
//    o envio é feito com fsys.getReader(fileKey) + e.stream(...).
//  - Toda a lógica fica INLINE no callback (declarações top-level não são visíveis
//    dentro dos callbacks nesta plataforma).
//  - Após o login (verify-code), expires_at do registro de patient_access_codes significa
//    "sessão válida até" (janela de inatividade de 30 min, estendida a cada acesso aqui).

routerAdd('GET', '/backend/v1/exam-file/{examId}', (e) => {
  // CORS: o visualizador é servido do frontend estático e busca este endpoint cross-origin
  const origin = e.request.header.get('Origin') || ''
  const rh = e.response.header()
  rh.set('Access-Control-Allow-Origin', origin || '*')
  rh.set('Vary', 'Origin')
  rh.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
  rh.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Patient-Token')
  rh.set('Access-Control-Max-Age', '86400')

  const examId = e.request.pathValue('examId')
  if (!examId) {
    return e.json(400, { error: 'Identificador do laudo ausente.' })
  }

  const query = e.requestInfo().query
  // e.request.header.get é case-insensitive (o map requestInfo().headers vem com
  // chaves canonicalizadas em formato Go, ex.: X-Patient-Token).
  let token = query['token'] || e.request.header.get('x-patient-token') || ''
  if (!token) {
    const authHeader = e.request.header.get('Authorization') || ''
    const m = authHeader.match(/^Bearer\s+(.+)$/i)
    if (m) token = m[1]
  }

  let authorized = false
  let portalPatientId = ''

  // 1. Sessão do portal do paciente (token aleatório gravado em patient_access_codes)
  if (token) {
    try {
      const pac = $app.findFirstRecordByFilter('patient_access_codes', 'session_token = {:t}', {
        t: token,
      })
      // Depois do login, expires_at é "sessão válida até" (janela de inatividade de 30 min).
      const validUntil = new Date(pac.getString('expires_at')).getTime()
      if (validUntil && validUntil < Date.now()) {
        return e.json(401, { error: 'Sessão do portal expirada. Faça um novo acesso.' })
      }
      portalPatientId = pac.getString('patient')
      authorized = true
      // Estende a janela de inatividade a cada acesso bem-sucedido
      try {
        pac.set('expires_at', new Date(Date.now() + 30 * 60 * 1000).toISOString())
        $app.save(pac)
      } catch (_) {}
    } catch (_) {}
  }

  // 2. Token de autenticação do painel (usuário admin/colaborador)
  if (!authorized && token) {
    try {
      const auth = $app.findAuthRecordByToken(token, 'auth')
      if (auth && auth.id != '') {
        authorized = true
      }
    } catch (_) {}
  }

  // 3. Middleware de autenticação padrão do PocketBase (cookie/Bearer já resolvido)
  if (!authorized) {
    try {
      const auth = e.auth
      if (auth && auth.id != '') {
        authorized = true
      }
    } catch (_) {}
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

  // Paciente do portal só pode acessar os próprios laudos
  if (portalPatientId && exam.getString('patient') != portalPatientId) {
    return e.json(403, { error: 'Este laudo não pertence ao seu acesso.' })
  }

  const filename = exam.getString('pdf_file')
  if (!filename) {
    return e.json(404, { error: 'Este laudo não possui arquivo PDF anexado.' })
  }

  const downloadName = exam.getString('file_name') || filename
  const basePath = exam.collection().id + '/' + exam.id + '/'

  // ?download=1 força Content-Disposition: attachment
  const wantDownload = query['download'] === '1' || query['download'] === 'true'
  const disposition = wantDownload ? 'attachment' : 'inline'

  const fsys = $app.newFilesystem()
  try {
    let serveName = filename
    // Prefere a cópia original preservada (filename.orig) quando existir
    // (upload original sem modificações, comum em PDFs assinados digitalmente).
    try {
      if (fsys.exists(basePath + filename + '.orig')) {
        serveName = filename + '.orig'
      }
    } catch (_) {}

    const reader = fsys.getReader(basePath + serveName)
    try {
      const h = e.response.header()
      h.set(
        'Content-Disposition',
        disposition + '; filename="' + downloadName.replace(/"/g, '') + '"',
      )
      h.set('Cache-Control', 'no-store')
      e.stream(200, 'application/pdf', reader)
    } finally {
      try {
        reader.close()
      } catch (_) {}
    }
  } catch (err) {
    console.log('Erro ao servir arquivo do laudo ' + examId + ': ' + err)
    return e.json(500, { error: 'Falha ao carregar o arquivo do laudo.' })
  } finally {
    try {
      fsys.close()
    } catch (_) {}
  }
})

// Preflight CORS para o fetch do visualizador (método OPTIONS não é coberto pelo GET)
routerAdd('OPTIONS', '/backend/v1/exam-file/{examId}', (e) => {
  const origin = e.request.header.get('Origin') || ''
  const rh = e.response.header()
  rh.set('Access-Control-Allow-Origin', origin || '*')
  rh.set('Vary', 'Origin')
  rh.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
  rh.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Patient-Token')
  rh.set('Access-Control-Max-Age', '86400')
  e.noContent(204)
})
