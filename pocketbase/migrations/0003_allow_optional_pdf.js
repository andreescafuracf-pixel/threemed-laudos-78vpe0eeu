migrate(
  (app) => {
    const examsCol = app.findCollectionByNameOrId('exams')
    const pdfField = examsCol.fields.getByName('pdf_file')
    if (pdfField) {
      pdfField.required = false
      app.save(examsCol)
    }
  },
  (app) => {
    // down
  },
)
