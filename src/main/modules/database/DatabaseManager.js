const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const {
  createCoreTables,
  createQualityMetricsTables,
  createLicensingTables,
  createValueRatingTables
} = require('./schema/tables');

const FileRepository = require('./repositories/FileRepository');
const QueueRepository = require('./repositories/QueueRepository');

// Helper function to get database path
function getDatabasePath() {
  try {
    if (typeof process !== 'undefined' && process.type === 'renderer') {
      const userDataPath = path.join(require('os').homedir(), '.dmt');
      return path.join(userDataPath, 'data', 'dmt.db');
    } else if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
      const { app } = require('electron');
      const userDataPath = app.getPath('userData');
      return path.join(userDataPath, 'data', 'dmt.db');
    } else {
      const tempPath = path.join(require('os').tmpdir(), 'dmt');
      return path.join(tempPath, 'data', 'dmt.db');
    }
  } catch (error) {
    const defaultPath = path.join(require('os').homedir(), '.dmt');
    return path.join(defaultPath, 'data', 'dmt.db');
  }
}

/**
 * Database manager with migrations and schema validation
 */
class DatabaseManager {
  constructor() {
    this.db = null;
    this.schemaVersion = '1.0.0';
    this.fileRepository = null;
    this.queueRepository = null;
  }

  initialize() {
    try {
      const dbPath = getDatabasePath();
      console.log(`Initializing database at: ${dbPath}`);

      const dbDir = path.dirname(dbPath);
      if (!fs.existsSync(dbDir)) {
        console.log(`Creating database directory: ${dbDir}`);
        fs.mkdirSync(dbDir, { recursive: true });
        console.log(`Database directory created successfully`);
      } else {
        console.log(`Database directory already exists: ${dbDir}`);
      }

      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          throw err;
        }
        console.log('Database connection established');
      });

      // Initialize repositories
      this.fileRepository = new FileRepository(this.db);
      this.queueRepository = new QueueRepository(this.db);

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

  createTables() {
    try {
      createCoreTables(this.db);
      console.log('Database tables created successfully');
    } catch (error) {
      console.error('Error creating database tables:', error);
      throw error;
    }
  }

  applyMigrations() {
    try {
      console.log('Applying database migrations...');
      this.applyMigration_v1_1_EnhancedMetrics();
      this.applyMigration_v1_2_IPTOLicensing();
      this.applyMigration_v1_3_ValueRating();
      console.log('Database migrations queued successfully');
    } catch (error) {
      console.error('Error applying database migrations:', error);
      throw error;
    }
  }

  applyMigration_v1_1_EnhancedMetrics() {
    console.log('Applying migration v1.1: Enhanced Quality Metrics...');
    createQualityMetricsTables(this.db);
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.1', 'Enhanced Quality Metrics Tables', datetime('now'))
    `);
  }

  applyMigration_v1_2_IPTOLicensing() {
    console.log('Applying migration v1.2: IPTO Licensing System...');
    createLicensingTables(this.db);
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.2', 'IPTO Licensing System Tables', datetime('now'))
    `);
  }

  applyMigration_v1_3_ValueRating() {
    console.log('Applying migration v1.3: File Value Rating System...');
    createValueRatingTables(this.db);
    this.db.run(`
      INSERT OR IGNORE INTO migrations (version, description, applied_at)
      VALUES ('1.3', 'File Value Rating System Tables', datetime('now'))
    `);
  }

  // Delegate methods to repositories for backward compatibility
  addFileToDatabase(db, filePath) {
    return this.fileRepository.addFile(filePath);
  }

  updateFileHashAndMetadata(db, fileId, sha3Hash, fileSize) {
    return this.fileRepository.updateHashAndMetadata(fileId, sha3Hash, fileSize);
  }

  addFileToProcessingQueue(db, fileId, metadata = null) {
    return this.queueRepository.addToQueue(fileId, metadata);
  }

  getPendingFiles(db, limit = null) {
    return this.queueRepository.getPending(limit);
  }

  updateProcessingStatus(db, queueId, status, qualityScore = null, metadata = null) {
    return this.queueRepository.updateStatus(queueId, status, qualityScore, metadata);
  }

  saveFileProcessingRecord(db, filePath, data) {
    return this.fileRepository.saveProcessingRecord(filePath, data);
  }

  getFileProcessingRecord(db, filePath) {
    return this.fileRepository.getByPath(filePath);
  }

  updateFileProcessingRecord(db, fileId, data) {
    return this.fileRepository.updateRecord(fileId, data);
  }

  logFileProcessingError(db, filePath, errorMessage) {
    return this.queueRepository.logError(filePath, errorMessage);
  }

  getFileRecordByPath(db, filePath) {
    return this.fileRepository.getByPath(filePath);
  }

  async setFileAnnotation(db, filePath, annotation) {
    return this.fileRepository.setAnnotation(filePath, annotation);
  }

  getFileAnnotation(db, filePath) {
    return this.fileRepository.getAnnotation(filePath);
  }

  markFileSeen(db, filePath, seenAt = new Date().toISOString()) {
    return this.fileRepository.markSeen(filePath, seenAt);
  }

  updateFileProcessingStatus(db, filePath, status) {
    return this.fileRepository.updateProcessingStatus(filePath, status);
  }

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
