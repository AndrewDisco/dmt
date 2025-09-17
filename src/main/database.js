const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { getDatabasePath } = require('./utils');

let migrationsPromise = null;

// Initialize the database
function initializeDatabase() {
  const dbPath = getDatabasePath();
  // In development, allow optional DB reset to ensure migrations are cleanly applied
  if (process.env.NODE_ENV === 'development' && process.env.RECREATE_DB === '1') {
    try { if (fs.existsSync(dbPath)) fs.rmSync(dbPath); } catch (e) { console.warn('Dev DB reset failed:', e.message); }
  }
  
  // Ensure the directory exists
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  const db = new sqlite3.Database(dbPath);
  
  // Create tables if they don't exist
  db.serialize(() => {
    // Files table
    db.run(`
      CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filepath TEXT UNIQUE,
        parent_folder_id INTEGER,
        annotation TEXT,
        sha3_hash TEXT,
        file_size INTEGER,
        created_at DATETIME,
        updated_at DATETIME
      )
    `);
    
    // Processing queue table
    db.run(`
      CREATE TABLE IF NOT EXISTS processing_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER,
        status TEXT, -- pending, processing, completed, failed
        quality_score REAL,
        metadata TEXT,
        queued_at DATETIME,
        processed_at DATETIME,
        FOREIGN KEY(file_id) REFERENCES files(id)
      )
    `);
    
    // Manifest table
    db.run(`
      CREATE TABLE IF NOT EXISTS manifests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER,
        filename TEXT,
        annotation TEXT,
        datetime DATETIME,
        sha3_hash TEXT,
        llm_metadata TEXT,
        created_at DATETIME,
        FOREIGN KEY(file_id) REFERENCES files(id)
      )
    `);
    
    // Models table
    db.run(`
      CREATE TABLE IF NOT EXISTS models (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_type TEXT, -- 'llm' or 'vlm'
        model_name TEXT,
        version TEXT,
        file_path TEXT,
        downloaded_at DATETIME,
        last_updated DATETIME
      )
    `);
    
    // Processing errors table
    db.run(`
      CREATE TABLE IF NOT EXISTS processing_errors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT,
        error_message TEXT,
        created_at DATETIME
      )
    `);
    
    // Migrations table to track applied migrations
    db.run(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version TEXT,
        description TEXT,
        applied_at DATETIME
      )
    `);

    // Apply pending migrations
    migrationsPromise = applyPendingMigrations(db);
  });
  
  return db;
}

// Migration runner: applies versioned migration files in src/main/migrations
async function applyPendingMigrations(db) {
  try {
    const migrationsDir = path.join(__dirname, 'migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found.');
      return;
    }
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.js'))
      .sort(); // lexicographic sort like 001_*, 002_*

    const applied = await getAppliedMigrations(db);
    for (const file of files) {
      const mod = require(path.join(migrationsDir, file));
      const version = mod.id || path.basename(file, '.js');
      if (applied.has(version)) {
        continue;
      }
      console.log(`Applying migration ${version}: ${mod.description || ''}`);
      if (typeof mod.up === 'function') {
        // eslint-disable-next-line no-await-in-loop
        await mod.up(db);
      }
      await recordMigration(db, version, mod.description || '');
      console.log(`Migration ${version} applied.`);
    }
  } catch (error) {
    console.error('Error applying pending migrations:', error);
  }
}

function getAppliedMigrations(db) {
  return new Promise((resolve, reject) => {
    db.all('SELECT version FROM migrations ORDER BY applied_at ASC', (err, rows) => {
      if (err) return reject(err);
      const set = new Set((rows || []).map(r => r.version));
      resolve(set);
    });
  });
}

function recordMigration(db, version, description) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare('INSERT INTO migrations (version, description, applied_at) VALUES (?, ?, datetime(\'now\'))');
    stmt.run([version, description], function(err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
    stmt.finalize();
  });
}

function waitForMigrations() {
  return migrationsPromise || Promise.resolve();
}

// Add a file to the database
function addFileToDatabase(db, filePath, parentFolderId = null, annotation = null) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO files 
      (filepath, parent_folder_id, annotation, sha3_hash, file_size, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `);
    
    stmt.run([
      filePath,
      parentFolderId,
      annotation,
      null, // SHA-3 hash will be calculated later
      null  // File size will be calculated later
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
    
    stmt.finalize();
  });
}

// Update file hash and metadata
function updateFileHashAndMetadata(db, fileId, sha3Hash, fileSize) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      UPDATE files 
      SET sha3_hash = ?, file_size = ?, updated_at = datetime('now')
      WHERE id = ?
    `);
    
    stmt.run([sha3Hash, fileSize, fileId], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes);
      }
    });
    
    stmt.finalize();
  });
}

// Add file to processing queue
function addFileToProcessingQueue(db, fileId) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO processing_queue 
      (file_id, status, queued_at)
      VALUES (?, 'pending', datetime('now'))
    `);
    
    stmt.run([fileId], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
    
    stmt.finalize();
  });
}

// Get pending files from processing queue
function getPendingFiles(db) {
  return new Promise((resolve, reject) => {
    db.all(`
      SELECT pq.id, pq.file_id, f.filepath, f.sha3_hash
      FROM processing_queue pq
      JOIN files f ON pq.file_id = f.id
      WHERE pq.status = 'pending'
      ORDER BY pq.queued_at ASC
    `, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// Update processing status
function updateProcessingStatus(db, queueId, status, qualityScore = null, metadata = null) {
  return new Promise((resolve, reject) => {
    let stmt;
    
    if (qualityScore !== null || metadata !== null) {
      stmt = db.prepare(`
        UPDATE processing_queue 
        SET status = ?, quality_score = ?, metadata = ?, processed_at = datetime('now')
        WHERE id = ?
      `);
      stmt.run([status, qualityScore, metadata, queueId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes);
        }
      });
    } else {
      stmt = db.prepare(`
        UPDATE processing_queue 
        SET status = ?, processed_at = datetime('now')
        WHERE id = ?
      `);
      stmt.run([status, queueId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes);
        }
      });
    }
    
    stmt.finalize();
  });
}

// Save file processing record
function saveFileProcessingRecord(db, filePath, data) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO files 
      (filepath, sha3_hash, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, processed_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), COALESCE((SELECT created_at FROM files WHERE filepath = ?), datetime('now')), datetime('now'))
    `);
    
    stmt.run([
      filePath,
      data.hash || null,
      data.size || null,
      data.processingStatus || 'pending',
      data.qualityScore || null,
      data.summary || null,
      data.fileType || null,
      data.processingMethod || null,
      data.textLength || null,
      data.chunkCount || null,
      data.pageCount || null,
      filePath
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
    
    stmt.finalize();
  });
}

// Get file processing record by file path
function getFileProcessingRecord(db, filePath) {
  return new Promise((resolve, reject) => {
    db.get(`
      SELECT * FROM files WHERE filepath = ?
    `, [filePath], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

// Get file record by file path
function getFileRecordByPath(db, filePath) {
  return new Promise((resolve, reject) => {
    db.get(`
      SELECT * FROM files WHERE filepath = ?
    `, [filePath], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

// Update file processing record
function updateFileProcessingRecord(db, fileId, data) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      UPDATE files 
      SET sha3_hash = ?, file_size = ?, processing_status = ?, quality_score = ?, summary = ?, file_type = ?, processing_method = ?, text_length = ?, chunk_count = ?, page_count = ?, updated_at = datetime('now')
      WHERE id = ?
    `);
    
    stmt.run([
      data.hash || null,
      data.size || null,
      data.processingStatus || null,
      data.qualityScore || null,
      data.summary || null,
      data.fileType || null,
      data.processingMethod || null,
      data.textLength || null,
      data.chunkCount || null,
      data.pageCount || null,
      fileId
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes);
      }
    });
    
    stmt.finalize();
  });
}

// Log file processing error
function logFileProcessingError(db, filePath, errorMessage) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`
      INSERT INTO processing_errors 
      (file_path, error_message, created_at)
      VALUES (?, ?, datetime('now'))
    `);
    
    stmt.run([filePath, errorMessage], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
    
    stmt.finalize();
  });
}

module.exports = {
  initializeDatabase,
  waitForMigrations,
  addFileToDatabase,
  updateFileHashAndMetadata,
  addFileToProcessingQueue,
  getPendingFiles,
  updateProcessingStatus,
  
  // New functions for FileProcessingManager
  saveFileProcessingRecord,
  getFileProcessingRecord,
  updateFileProcessingRecord,
  logFileProcessingError,
  getFileRecordByPath
};
