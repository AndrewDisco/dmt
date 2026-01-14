const Database = require('better-sqlite3');
const { drizzle } = require('drizzle-orm/better-sqlite3');
const { migrate } = require('drizzle-orm/better-sqlite3/migrator');
const path = require('path');
const fs = require('fs');
const schema = require('./schema');

// Current app version - increment when schema changes
const APP_VERSION = '1.0.0';

// Database path helper - same logic as before
function getDatabasePath() {
  try {
    const { app } = require('electron');
    const userDataPath = app.getPath('userData');
    return path.join(userDataPath, 'data', 'dmt.db');
  } catch (error) {
    // Fallback for non-Electron environments
    const os = require('os');
    const tempPath = path.join(os.tmpdir(), 'dmt');
    return path.join(tempPath, 'data', 'dmt.db');
  }
}

// Database singleton
let _db = null;
let _sqlite = null;

function getDatabase() {
  if (!_db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return _db;
}

function getRawDatabase() {
  if (!_sqlite) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return _sqlite;
}

function initializeDatabase() {
  if (_db) {
    return _db;
  }

  const dbPath = getDatabasePath();
  const dbDir = path.dirname(dbPath);

  // Ensure directory exists
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Development: reset database if requested
  if (process.env.NODE_ENV === 'development' && process.env.RECREATE_DB === '1') {
    console.log('Recreating database (development mode)...');
    if (fs.existsSync(dbPath)) {
      const oldDb = _sqlite;
      if (oldDb) {
        oldDb.close();
      }
      fs.unlinkSync(dbPath);
    }
  }

  // Open database connection
  _sqlite = new Database(dbPath);
  _sqlite.pragma('journal_mode = WAL');
  _db = drizzle(_sqlite, { schema });

  // Check if migrations need to run based on app version
  const needsMigration = checkIfMigrationNeeded(_db);

  if (needsMigration) {
    console.log(`Running database migrations for version ${APP_VERSION}...`);
    try {
      migrate(_db, {
        migrationsFolder: path.join(__dirname, 'migrations'),
      });
      console.log('Database migrations completed successfully');

      // Record the app version after successful migration
      _sqlite.prepare(`
        INSERT OR IGNORE INTO migrations (version, description, applied_at)
        VALUES ('app_version', ?, strftime('%s', 'now'))
      `).run(APP_VERSION);
    } catch (error) {
      console.error('Error running migrations:', error);
      throw error;
    }
  } else {
    console.log('Database schema is up to date');
  }

  console.log(`Database initialized at: ${dbPath}`);
  return _db;
}

function checkIfMigrationNeeded(db) {
  try {
    // Check if this app version has been applied
    const { eq } = require('drizzle-orm');
    const { migrations } = require('./schema');

    const result = db.query.migrations.findFirst({
      where: (migrations, { eq }) => eq(migrations.version, 'app_version')
    });

    if (!result) {
      // First install or migration table doesn't exist yet
      const sqlite = getRawDatabase();
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS migrations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          version TEXT,
          description TEXT,
          applied_at INTEGER DEFAULT (strftime('%s', 'now'))
        )
      `);
      return true; // Need to run migrations
    }

    // Check if the stored version matches current app version
    if (result.description !== APP_VERSION) {
      console.log(`Database version ${result.description} differs from app version ${APP_VERSION}, running migrations...`);
      return true; // Version mismatch, need to run migrations
    }

    return false; // Version matches, no migration needed
  } catch (error) {
    console.error('Error checking migration status:', error);
    return true; // Assume migration needed on error
  }
}

// Initialize on module load
let _initialized = false;
function requireDatabase() {
  if (!_initialized) {
    initializeDatabase();
    _initialized = true;
  }
  return getDatabase();
}

function closeDatabase() {
  if (_sqlite) {
    _sqlite.close();
    _sqlite = null;
    _db = null;
    _initialized = false;
    console.log('Database connection closed');
  }
}

// Export schema for queries
module.exports = {
  getDatabasePath,
  getDatabase,
  getRawDatabase,
  initializeDatabase,
  requireDatabase,
  closeDatabase,
  ...schema
};
