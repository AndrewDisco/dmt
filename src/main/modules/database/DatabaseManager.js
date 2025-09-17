const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

function addColumnIfMissing(db, table, column, type) {
  db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`, (err) => {
    if (err && !String(err.message).includes('duplicate column name')) {
      console.error(`Failed adding column ${column} to ${table}:`, err.message);
    }
  });
}

// Helper function to get database path
function getDatabasePath() {
  try {
    // Check if we're in an Electron environment
    if (typeof process !== 'undefined' && process.type === 'renderer') {
      // In renderer process, we can't access app directly
      // We would need to get this from the main process via IPC
      const userDataPath = path.join(require('os').homedir(), '.dmt');
      return path.join(userDataPath, 'data', 'dmt.db');
    } else if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
      // In main process, we can access app
      const { app } = require('electron');
      const userDataPath = app.getPath('userData');
      return path.join(userDataPath, 'data', 'dmt.db');
    } else {
      // In non-Electron environment (like testing), use a temporary directory
      const tempPath = path.join(require('os').tmpdir(), 'dmt');
      return path.join(tempPath, 'data', 'dmt.db');
    }
  } catch (error) {
    // Fallback to a default path
    const defaultPath = path.join(require('os').homedir(), '.dmt');
    return path.join(defaultPath, 'data', 'dmt.db');
  }
}

// Database manager with migrations and schema validation
class DatabaseManager {
  constructor() {
    this.db = null;
    this.schemaVersion = '1.0.0';
  }

  // Initialize database with migrations
  initialize() {
    try {
      const dbPath = getDatabasePath();
      
      // Ensure the directory exists
      const dbDir = path.dirname(dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }
      
      this.db = new sqlite3.Database(dbPath);
      
      // Create tables and apply migrations
      this.db.serialize(() => {
        this.createTables();
        this.applyMigrations();
      });
      
      console.log(`Database initialized successfully at ${dbPath}`);
      return this.db;
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  // Create initial tables
  createTables() {
    try {
      // Files table with all required columns
      this.db.run(`
        CREATE TABLE IF NOT EXISTS files (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          filepath TEXT UNIQUE,
          parent_folder_id INTEGER,
          annotation TEXT,
          sha3_hash TEXT,
          file_size INTEGER,
          processing_status TEXT,
          quality_score REAL,
          summary TEXT,
          file_type TEXT,
          processing_method TEXT,
          text_length INTEGER,
          chunk_count INTEGER,
          page_count INTEGER,
          source_modified_at DATETIME,
          processed_at DATETIME,
          last_seen_at DATETIME,
          created_at DATETIME,
          updated_at DATETIME
        )
      `);

      // Ensure newer columns exist when upgrading from older schema
      addColumnIfMissing(this.db, 'files', 'source_modified_at', 'DATETIME');
      addColumnIfMissing(this.db, 'files', 'processed_at', 'DATETIME');
      addColumnIfMissing(this.db, 'files', 'last_seen_at', 'DATETIME');
      
      // Processing queue table
      this.db.run(`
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

      this.db.run(`CREATE INDEX IF NOT EXISTS idx_processing_queue_status ON processing_queue(status, queued_at)`);
      
      // Manifest table
      this.db.run(`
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
      this.db.run(`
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
      this.db.run(`
        CREATE TABLE IF NOT EXISTS processing_errors (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          file_path TEXT,
          error_message TEXT,
          created_at DATETIME
        )
      `);
      
      // Migrations table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS migrations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          version TEXT,
          description TEXT,
          applied_at DATETIME
        )
      `);
      
      console.log('Database tables created successfully');
    } catch (error) {
      console.error('Error creating database tables:', error);
      throw error;
    }
  }

  // Apply database migrations
  applyMigrations() {
    try {
      // For now, we'll just log that migrations are being applied
      console.log('Applying database migrations...');
      
      // In a real implementation, we would check the current schema version
      // and apply any necessary migrations
      
      console.log('Database migrations applied successfully');
    } catch (error) {
      console.error('Error applying database migrations:', error);
      throw error;
    }
  }

  // Add file to database
  addFileToDatabase(db, filePath) {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT OR IGNORE INTO files 
        (filepath, parent_folder_id, annotation, sha3_hash, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, source_modified_at, processed_at, last_seen_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now'))
      `);

      stmt.run([
        filePath,
        null, // parent_folder_id
        null, // annotation
        null, // sha3_hash
        null, // file_size
        null, // processing_status
        null, // quality_score
        null, // summary
        null, // file_type
        null, // processing_method
        null, // text_length
        null, // chunk_count
        null, // page_count
        null, // source_modified_at
        null  // processed_at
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
  updateFileHashAndMetadata(db, fileId, sha3Hash, fileSize) {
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
  addFileToProcessingQueue(db, fileId, metadata = null) {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT id FROM processing_queue WHERE file_id = ? AND status IN ('pending','processing')`,
        [fileId],
        (selectErr, row) => {
          if (selectErr) {
            return reject(selectErr);
          }
          if (row) {
            return resolve(row.id);
          }

          const stmt = db.prepare(`
            INSERT INTO processing_queue 
            (file_id, status, metadata, queued_at)
            VALUES (?, 'pending', ?, datetime('now'))
          `);

          stmt.run([fileId, metadata], function(err) {
            if (err) {
              reject(err);
            } else {
              resolve(this.lastID);
            }
          });

          stmt.finalize();
        }
      );
    });
  }

  // Get pending files from processing queue
  getPendingFiles(db, limit = null) {
    return new Promise((resolve, reject) => {
      const limitClause = typeof limit === 'number' ? ' LIMIT ?' : '';
      const sql = `
        SELECT pq.id, pq.file_id, pq.status, pq.quality_score, pq.metadata, pq.queued_at, pq.processed_at,
               f.filepath, f.annotation, f.sha3_hash, f.file_size, f.created_at, f.updated_at,
               f.processing_status, f.quality_score as file_quality_score, f.summary, f.file_type,
               f.processing_method, f.text_length, f.chunk_count, f.page_count,
               f.source_modified_at, f.processed_at as file_processed_at, f.last_seen_at
        FROM processing_queue pq
        JOIN files f ON pq.file_id = f.id
        WHERE pq.status = 'pending'
        ORDER BY pq.queued_at ASC${limitClause}
      `;
      const params = typeof limit === 'number' ? [limit] : [];
      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Update processing status
  updateProcessingStatus(db, queueId, status, qualityScore = null, metadata = null) {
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
  saveFileProcessingRecord(db, filePath, data) {
    return new Promise((resolve, reject) => {
      const nowIso = new Date().toISOString();
      const processedAt = data.processedAt || nowIso;
      const lastSeenAt = data.lastSeenAt || nowIso;
      const updateSql = `
        UPDATE files
        SET sha3_hash = ?,
            file_size = ?,
            processing_status = ?,
            quality_score = ?,
            summary = ?,
            file_type = ?,
            processing_method = ?,
            text_length = ?,
            chunk_count = ?,
            page_count = ?,
            source_modified_at = ?,
            processed_at = ?,
            last_seen_at = ?,
            updated_at = datetime('now')
        WHERE filepath = ?
      `;

      const params = [
        data.hash || null,
        data.size || null,
        data.processingStatus || 'completed',
        typeof data.qualityScore === 'number' ? data.qualityScore : null,
        data.summary || null,
        data.fileType || null,
        data.processingMethod || null,
        data.textLength || null,
        data.chunkCount || null,
        data.pageCount || null,
        data.sourceModifiedAt || null,
        processedAt,
        lastSeenAt,
        filePath
      ];

      db.run(updateSql, params, function(updateErr) {
        if (updateErr) {
          return reject(updateErr);
        }

        if (this.changes && this.changes > 0) {
          return resolve(this.changes);
        }

        const insertSql = `
          INSERT INTO files
          (filepath, parent_folder_id, annotation, sha3_hash, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, source_modified_at, processed_at, last_seen_at, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `;

        const annotation = Object.prototype.hasOwnProperty.call(data, 'annotation') ? data.annotation : null;

        db.run(
          insertSql,
          [
            filePath,
            null,
            annotation,
            data.hash || null,
            data.size || null,
            data.processingStatus || 'completed',
            typeof data.qualityScore === 'number' ? data.qualityScore : null,
            data.summary || null,
            data.fileType || null,
            data.processingMethod || null,
            data.textLength || null,
            data.chunkCount || null,
            data.pageCount || null,
            data.sourceModifiedAt || null,
            processedAt,
            lastSeenAt
          ],
          function(insertErr) {
            if (insertErr) {
              reject(insertErr);
            } else {
              resolve(this.lastID);
            }
          }
        );
      });
    });
  }

  // Get file processing record by file path
  getFileProcessingRecord(db, filePath) {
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
  updateFileProcessingRecord(db, fileId, data) {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        UPDATE files 
        SET annotation = ?, sha3_hash = ?, file_size = ?, processing_status = ?, quality_score = ?, summary = ?, file_type = ?, processing_method = ?, text_length = ?, chunk_count = ?, page_count = ?, updated_at = datetime('now')
        WHERE id = ?
      `);
      
      stmt.run([
        data.annotation || null,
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
  logFileProcessingError(db, filePath, errorMessage) {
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

  // Get file record by file path
  getFileRecordByPath(db, filePath) {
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

  async setFileAnnotation(db, filePath, annotation) {
    await this.addFileToDatabase(db, filePath);
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE files SET annotation = ?, updated_at = datetime('now') WHERE filepath = ?`,
        [annotation, filePath],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  }

  getFileAnnotation(db, filePath) {
    return new Promise((resolve, reject) => {
      db.get(`SELECT annotation FROM files WHERE filepath = ?`, [filePath], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row ? row.annotation : null);
        }
      });
    });
  }

  markFileSeen(db, filePath, seenAt = new Date().toISOString()) {
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE files SET last_seen_at = ?, updated_at = datetime('now') WHERE filepath = ?`,
        [seenAt, filePath],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  }

  updateFileProcessingStatus(db, filePath, status) {
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE files SET processing_status = ?, updated_at = datetime('now') WHERE filepath = ?`,
        [status, filePath],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  }

  // Close database connection
  close() {
    try {
      if (this.db) {
        this.db.close();
        console.log('Database connection closed');
      }
    } catch (error) {
      console.error('Error closing database connection:', error);
    }
  }
}

module.exports = DatabaseManager;
