// Migration: add extended columns to files table used by processing

function addColumnIfNotExists(db, table, column, type) {
  return new Promise((resolve) => {
    db.get(`PRAGMA table_info(${table})`, (err) => {
      // Even if PRAGMA fails, attempt ALTER and ignore duplicate errors
      db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`, function(e) {
        if (e && !(String(e.message).includes('duplicate column name'))) {
          console.error(`Migration: failed adding ${column} to ${table}:`, e.message);
        }
        resolve();
      });
    });
  });
}

async function up(db) {
  // Add all columns used by saveFileProcessingRecord
  const cols = [
    ['processing_status', 'TEXT'],
    ['quality_score', 'REAL'],
    ['summary', 'TEXT'],
    ['file_type', 'TEXT'],
    ['processing_method', 'TEXT'],
    ['text_length', 'INTEGER'],
    ['chunk_count', 'INTEGER'],
    ['page_count', 'INTEGER'],
    ['processed_at', 'DATETIME']
  ];
  for (const [name, type] of cols) {
    // eslint-disable-next-line no-await-in-loop
    await addColumnIfNotExists(db, 'files', name, type);
  }
}

module.exports = {
  id: '001_files_extra_columns',
  description: 'Add extended processing columns to files table',
  up
};

