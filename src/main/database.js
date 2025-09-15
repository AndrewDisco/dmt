const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { getDatabasePath } = require('./utils');

// Initialize the database
function initializeDatabase() {
  const dbPath = getDatabasePath();
  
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
    
    // Migrations table to track schema version
    db.run(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version TEXT,
        description TEXT,
        applied_at DATETIME
      )
    `);
    
    // Check current schema version and apply migrations
    setTimeout(() => {
      checkAndApplyMigrations(db);
    }, 0);
  });
  
  return db;
}

// Function to check current schema version and apply migrations
async function checkAndApplyMigrations(db) {
  try {
    // Get current app version
    const packageJson = require('../../package.json');
    const appVersion = packageJson.version;
    
    // Get last applied migration version
    const lastMigrationVersion = await getLastMigrationVersion(db);
    
    console.log(`Current app version: ${appVersion}`);
    console.log(`Last migration version: ${lastMigrationVersion}`);
    
    // Apply migrations if needed
    if (needsMigration(lastMigrationVersion, appVersion)) {
      console.log('Applying database migrations...');
      applyMigrations(db, lastMigrationVersion, appVersion);
    } else {
      console.log('Database schema is up to date');
    }
  } catch (error) {
    console.error('Error checking database migrations:', error);
  }
}

// Function to get the last applied migration version
function getLastMigrationVersion(db) {
  return new Promise((resolve, reject) => {
    db.get(`
      SELECT version FROM migrations 
      ORDER BY applied_at DESC 
      LIMIT 1
    `, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row ? row.version : '0.0.0');
      }
    });
  });
}

// Function to check if migration is needed
function needsMigration(lastVersion, currentVersion) {
  // Simple version comparison (major.minor.patch)
  const lastParts = lastVersion.split('.').map(Number);
  const currentParts = currentVersion.split('.').map(Number);
  
  // Compare major version
  if (lastParts[0] < currentParts[0]) return true;
  if (lastParts[0] > currentParts[0]) return false;
  
  // Compare minor version
  if (lastParts[1] < currentParts[1]) return true;
  if (lastParts[1] > currentParts[1]) return false;
  
  // Compare patch version
  if (lastParts[2] < currentParts[2]) return true;
  
  return false;
}

// Function to apply migrations
function applyMigrations(db, fromVersion, toVersion) {
  try {
    // Migration for version 1.0.0 - add enhanced columns to files table
    if (needsMigration(fromVersion, '1.0.0')) {
      console.log('Applying migration for version 1.0.0');
      
      // Add missing columns to files table
      addMissingColumnsSync(db);
      
      // Record migration
      db.run(`
        INSERT INTO migrations (version, description, applied_at)
        VALUES ('1.0.0', 'Add enhanced file processing columns', datetime('now'))
      `);
      
      console.log('Migration for version 1.0.0 applied successfully');
    }
    
    // Add more migrations for future versions as needed
    // ...
    
  } catch (error) {
    console.error('Error applying migrations:', error);
  }
}

// Synchronous version of addMissingColumns for use in migrations
function addMissingColumnsSync(db) {
  try {
    const columnsToAdd = [
      { name: 'processing_status', type: 'TEXT' },
      { name: 'quality_score', type: 'REAL' },
      { name: 'summary', type: 'TEXT' },
      { name: 'file_type', type: 'TEXT' },
      { name: 'processing_method', type: 'TEXT' },
      { name: 'text_length', type: 'INTEGER' },
      { name: 'chunk_count', type: 'INTEGER' },
      { name: 'page_count', type: 'INTEGER' }
    ];
    
    for (const column of columnsToAdd) {
      try {
        db.run(`ALTER TABLE files ADD COLUMN ${column.name} ${column.type}`);
        console.log(`Added column ${column.name} to files table`);
      } catch (error) {
        // Column may already exist, continue silently
        if (!error.message.includes('duplicate column name')) {
          console.error(`Error adding column ${column.name}:`, error.message);
        }
      }
    }
  } catch (error) {
    console.error('Error adding missing columns:', error);
  }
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

module.exports = {
  initializeDatabase,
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