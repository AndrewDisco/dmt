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
      console.log(`Initializing database at: ${dbPath}`);

      // Ensure the directory exists
      const dbDir = path.dirname(dbPath);
      if (!fs.existsSync(dbDir)) {
        console.log(`Creating database directory: ${dbDir}`);
        fs.mkdirSync(dbDir, { recursive: true });
        console.log(`Database directory created successfully`);
      } else {
        console.log(`Database directory already exists: ${dbDir}`);
      }

      // Create/open database
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          throw err;
        }
        console.log('Database connection established');
      });

      // Create tables and apply migrations synchronously
      this.db.serialize(() => {
        console.log('Running database schema creation and migrations...');
        this.createTables();
        this.applyMigrations();
        console.log('Database schema and migrations completed');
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
      console.log('Applying database migrations...');

      // Run migrations synchronously within serialize
      // Migration 1: Enhanced quality metrics tables
      this.applyMigration_v1_1_EnhancedMetrics();

      // Migration 2: IPTO licensing system tables
      this.applyMigration_v1_2_IPTOLicensing();

      // Migration 3: File value rating tables
      this.applyMigration_v1_3_ValueRating();

      console.log('Database migrations queued successfully');
    } catch (error) {
      console.error('Error applying database migrations:', error);
      throw error;
    }
  }

  // Migration v1.1: Enhanced Quality Metrics
  applyMigration_v1_1_EnhancedMetrics() {
    console.log('Applying migration v1.1: Enhanced Quality Metrics...');

    // Text quality metrics table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS text_quality_metrics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER REFERENCES files(id),

            -- Readability metrics
            flesch_reading_ease REAL,
            flesch_kincaid_grade REAL,
            smog_grade REAL,
            coleman_liau_index REAL,
            readability_score REAL,

            -- Advanced text analysis
            perplexity REAL,
            semantic_coherence REAL,
            lexical_coherence REAL,
            lexical_diversity REAL,
            syntactic_complexity REAL,
            information_density REAL,

            -- Sentiment analysis
            sentiment_score REAL,
            sentiment_polarity TEXT,
            sentiment_magnitude REAL,

            -- LLM-based quality scores
            llm_grammar_score REAL,
            llm_clarity_score REAL,
            llm_structure_score REAL,
            llm_style_score REAL,
            llm_overall_score REAL,

            -- Composite scores
            composite_quality REAL,
            confidence_score REAL,

            -- Metadata
            text_length INTEGER,
            analysis_method TEXT,
            model_version TEXT,
            analysis_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,

            UNIQUE(file_id)
          )
        `);

    // Performance metrics table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS performance_metrics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER REFERENCES files(id),
            processing_stage TEXT, -- 'parsing', 'llm-analysis', 'vlm-analysis', 'scoring', 'licensing'
            processing_time_ms INTEGER,
            memory_usage_mb REAL,
            cpu_usage_percent REAL,
            success BOOLEAN,
            error_message TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // Record migration (only if not already recorded)
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.1', 'Enhanced Quality Metrics Tables', datetime('now'))
    `);
  }

  // Migration v1.2: IPTO Licensing System
  applyMigration_v1_2_IPTOLicensing() {
    console.log('Applying migration v1.2: IPTO Licensing System...');

    // IPTO licenses table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS ipto_licenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_id TEXT UNIQUE NOT NULL,
            file_id INTEGER REFERENCES files(id),

            -- License metadata
            license_version TEXT DEFAULT '1.0',
            license_type TEXT DEFAULT 'IPTO-Standard',
            license_tier TEXT NOT NULL,

            -- File verification
            file_hash TEXT NOT NULL,
            file_size INTEGER,
            content_type TEXT,

            -- Value assessment
            value_score REAL NOT NULL,
            content_value REAL,
            rarity_score REAL,
            commercial_value REAL,
            educational_value REAL,
            technical_value REAL,

            -- Quality metrics summary
            overall_quality REAL,
            readability_score REAL,
            coherence_score REAL,
            complexity_score REAL,
            information_density REAL,

            -- License terms
            commercial_use BOOLEAN DEFAULT FALSE,
            modification_rights TEXT,
            distribution_rights TEXT,
            exclusivity_level TEXT DEFAULT 'non-exclusive',
            revenue_share_required BOOLEAN DEFAULT FALSE,
            attribution_required BOOLEAN DEFAULT TRUE,
            sublicensing_allowed BOOLEAN DEFAULT FALSE,

            -- Pricing
            base_price_usd REAL DEFAULT 0,
            revenue_share_percent INTEGER DEFAULT 0,
            pricing_tier TEXT,
            pricing_model TEXT DEFAULT 'value-based',

            -- Cryptographic data
            signature_hash TEXT,
            signature_algorithm TEXT,
            public_key_hash TEXT,

            -- Timestamps
            issued_at DATETIME NOT NULL,
            expires_at DATETIME,
            revoked_at DATETIME,

            -- Status tracking
            verification_status TEXT DEFAULT 'valid',
            last_verified_at DATETIME,
            usage_count INTEGER DEFAULT 0,
            last_accessed_at DATETIME,

            UNIQUE(file_id, license_version)
          )
        `);

    // License transfers table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS license_transfers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_id TEXT REFERENCES ipto_licenses(license_id),
            transfer_id TEXT UNIQUE NOT NULL,
            from_address TEXT,
            to_address TEXT,
            transfer_type TEXT, -- 'sale', 'assignment', 'sublicense', 'inheritance'
            transaction_amount REAL,
            transaction_currency TEXT DEFAULT 'USD',
            transfer_signature TEXT,
            blockchain_tx_hash TEXT,
            status TEXT DEFAULT 'completed',
            transferred_at DATETIME NOT NULL
          )
        `);

    // License usage log table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS license_usage_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_id TEXT REFERENCES ipto_licenses(license_id),
            usage_type TEXT NOT NULL, -- 'view', 'download', 'modify', 'distribute', 'commercial-use'
            user_identifier TEXT,
            ip_address TEXT,
            user_agent TEXT,
            session_id TEXT,
            usage_duration_ms INTEGER,
            bytes_transferred INTEGER,
            usage_metadata TEXT, -- JSON metadata
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // License revocations table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS license_revocations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license_id TEXT REFERENCES ipto_licenses(license_id),
            revocation_id TEXT UNIQUE NOT NULL,
            reason TEXT NOT NULL,
            revoked_by TEXT,
            revocation_signature TEXT,
            effective_date DATETIME,
            revoked_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // Create indexes for performance
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_file_id ON ipto_licenses(file_id)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_tier ON ipto_licenses(license_tier)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_value_score ON ipto_licenses(value_score)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_license_usage_log_license_id ON license_usage_log(license_id)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_license_usage_log_timestamp ON license_usage_log(timestamp)`);

    // Record migration (only if not already recorded)
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.2', 'IPTO Licensing System Tables', datetime('now'))
    `);
  }

  // Migration v1.3: File Value Rating System
  applyMigration_v1_3_ValueRating() {
    console.log('Applying migration v1.3: File Value Rating System...');

    // File value ratings table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS file_value_ratings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER REFERENCES files(id),

            -- Value components (0-1 scale)
            content_value REAL,
            rarity_score REAL,
            commercial_value REAL,
            educational_value REAL,
            technical_value REAL,
            overall_value REAL,

            -- Value tier assignment
            value_tier TEXT, -- 'Platinum', 'Gold', 'Silver', 'Bronze', 'Standard'

            -- Detailed content analysis
            uniqueness_score REAL,
            completeness_score REAL,
            accuracy_score REAL,
            relevance_score REAL,

            -- Market analysis
            market_demand_score REAL,
            professional_quality_score REAL,
            monetization_potential REAL,
            competitive_advantage REAL,

            -- Educational assessment
            learning_potential REAL,
            skill_development_score REAL,
            knowledge_transfer_score REAL,
            curriculum_alignment REAL,

            -- Technical assessment
            code_quality_score REAL,
            documentation_quality REAL,
            architecture_score REAL,
            reusability_score REAL,

            -- Assessment metadata
            assessment_method TEXT, -- 'llm-based', 'hybrid', 'manual'
            confidence_level REAL,
            assessment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            assessor_version TEXT,
            review_required BOOLEAN DEFAULT FALSE,

            UNIQUE(file_id)
          )
        `);

    // Content fingerprints for rarity assessment
    this.db.run(`
      CREATE TABLE IF NOT EXISTS content_fingerprints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content_hash TEXT UNIQUE NOT NULL,
            content_type TEXT,
            fingerprint_method TEXT, -- 'semantic', 'syntactic', 'lexical'
            fingerprint_data TEXT, -- JSON data
            occurrence_count INTEGER DEFAULT 1,
            first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // Market indicators for commercial value assessment
    this.db.run(`
      CREATE TABLE IF NOT EXISTS market_indicators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content_category TEXT, -- 'code', 'documentation', 'research', 'creative', 'business'
            subcategory TEXT,
            demand_score REAL, -- 0-1 scale
            supply_saturation REAL, -- 0-1 scale
            price_trend TEXT, -- 'increasing', 'stable', 'decreasing'
            market_size_estimate INTEGER,
            growth_rate REAL,
            seasonality_factor REAL,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // Value assessment history for tracking changes over time
    this.db.run(`
      CREATE TABLE IF NOT EXISTS value_assessment_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER REFERENCES files(id),
            previous_value REAL,
            new_value REAL,
            change_reason TEXT,
            change_magnitude REAL,
            assessment_method TEXT,
            changed_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

    // Create indexes for performance
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_file_id ON file_value_ratings(file_id)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_overall_value ON file_value_ratings(overall_value)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_tier ON file_value_ratings(value_tier)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_content_fingerprints_hash ON content_fingerprints(content_hash)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_market_indicators_category ON market_indicators(content_category)`);

    // Record migration (only if not already recorded)
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.3', 'File Value Rating System Tables', datetime('now'))
    `);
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
