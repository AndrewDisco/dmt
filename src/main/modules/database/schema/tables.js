/**
 * Database schema definitions and table creation
 */

function addColumnIfMissing(db, table, column, type) {
  db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`, (err) => {
    if (err && !String(err.message).includes('duplicate column name')) {
      console.error(`Failed adding column ${column} to ${table}:`, err.message);
    }
  });
}

function createCoreTables(db) {
  // Files table with all required columns
  db.run(`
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
  addColumnIfMissing(db, 'files', 'source_modified_at', 'DATETIME');
  addColumnIfMissing(db, 'files', 'processed_at', 'DATETIME');
  addColumnIfMissing(db, 'files', 'last_seen_at', 'DATETIME');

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

  db.run(`CREATE INDEX IF NOT EXISTS idx_processing_queue_status ON processing_queue(status, queued_at)`);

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

  // Migrations table
  db.run(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT,
      description TEXT,
      applied_at DATETIME
    )
  `);

  console.log('Core database tables created successfully');
}

function createQualityMetricsTables(db) {
  // Text quality metrics table
  db.run(`
    CREATE TABLE IF NOT EXISTS text_quality_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id INTEGER REFERENCES files(id),
      flesch_reading_ease REAL,
      flesch_kincaid_grade REAL,
      smog_grade REAL,
      coleman_liau_index REAL,
      readability_score REAL,
      perplexity REAL,
      semantic_coherence REAL,
      lexical_coherence REAL,
      lexical_diversity REAL,
      syntactic_complexity REAL,
      information_density REAL,
      sentiment_score REAL,
      sentiment_polarity TEXT,
      sentiment_magnitude REAL,
      llm_grammar_score REAL,
      llm_clarity_score REAL,
      llm_structure_score REAL,
      llm_style_score REAL,
      llm_overall_score REAL,
      composite_quality REAL,
      confidence_score REAL,
      text_length INTEGER,
      analysis_method TEXT,
      model_version TEXT,
      analysis_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(file_id)
    )
  `);

  // Performance metrics table
  db.run(`
    CREATE TABLE IF NOT EXISTS performance_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id INTEGER REFERENCES files(id),
      processing_stage TEXT,
      processing_time_ms INTEGER,
      memory_usage_mb REAL,
      cpu_usage_percent REAL,
      success BOOLEAN,
      error_message TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('Quality metrics tables created successfully');
}

function createLicensingTables(db) {
  // IPTO licenses table
  db.run(`
    CREATE TABLE IF NOT EXISTS ipto_licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id TEXT UNIQUE NOT NULL,
      file_id INTEGER REFERENCES files(id),
      license_version TEXT DEFAULT '1.0',
      license_type TEXT DEFAULT 'IPTO-Standard',
      license_tier TEXT NOT NULL,
      file_hash TEXT NOT NULL,
      file_size INTEGER,
      content_type TEXT,
      value_score REAL NOT NULL,
      content_value REAL,
      rarity_score REAL,
      commercial_value REAL,
      educational_value REAL,
      technical_value REAL,
      overall_quality REAL,
      readability_score REAL,
      coherence_score REAL,
      complexity_score REAL,
      information_density REAL,
      commercial_use BOOLEAN DEFAULT FALSE,
      modification_rights TEXT,
      distribution_rights TEXT,
      exclusivity_level TEXT DEFAULT 'non-exclusive',
      revenue_share_required BOOLEAN DEFAULT FALSE,
      attribution_required BOOLEAN DEFAULT TRUE,
      sublicensing_allowed BOOLEAN DEFAULT FALSE,
      base_price_usd REAL DEFAULT 0,
      revenue_share_percent INTEGER DEFAULT 0,
      pricing_tier TEXT,
      pricing_model TEXT DEFAULT 'value-based',
      signature_hash TEXT,
      signature_algorithm TEXT,
      public_key_hash TEXT,
      issued_at DATETIME NOT NULL,
      expires_at DATETIME,
      revoked_at DATETIME,
      verification_status TEXT DEFAULT 'valid',
      last_verified_at DATETIME,
      usage_count INTEGER DEFAULT 0,
      last_accessed_at DATETIME,
      UNIQUE(file_id, license_version)
    )
  `);

  // License transfers table
  db.run(`
    CREATE TABLE IF NOT EXISTS license_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id TEXT REFERENCES ipto_licenses(license_id),
      transfer_id TEXT UNIQUE NOT NULL,
      from_address TEXT,
      to_address TEXT,
      transfer_type TEXT,
      transaction_amount REAL,
      transaction_currency TEXT DEFAULT 'USD',
      transfer_signature TEXT,
      blockchain_tx_hash TEXT,
      status TEXT DEFAULT 'completed',
      transferred_at DATETIME NOT NULL
    )
  `);

  // License usage log table
  db.run(`
    CREATE TABLE IF NOT EXISTS license_usage_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id TEXT REFERENCES ipto_licenses(license_id),
      usage_type TEXT NOT NULL,
      user_identifier TEXT,
      ip_address TEXT,
      user_agent TEXT,
      session_id TEXT,
      usage_duration_ms INTEGER,
      bytes_transferred INTEGER,
      usage_metadata TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // License revocations table
  db.run(`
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

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_file_id ON ipto_licenses(file_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_tier ON ipto_licenses(license_tier)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_ipto_licenses_value_score ON ipto_licenses(value_score)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_license_usage_log_license_id ON license_usage_log(license_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_license_usage_log_timestamp ON license_usage_log(timestamp)`);

  console.log('Licensing tables created successfully');
}

function createValueRatingTables(db) {
  // File value ratings table
  db.run(`
    CREATE TABLE IF NOT EXISTS file_value_ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id INTEGER REFERENCES files(id),
      content_value REAL,
      rarity_score REAL,
      commercial_value REAL,
      educational_value REAL,
      technical_value REAL,
      overall_value REAL,
      value_tier TEXT,
      uniqueness_score REAL,
      completeness_score REAL,
      accuracy_score REAL,
      relevance_score REAL,
      market_demand_score REAL,
      professional_quality_score REAL,
      monetization_potential REAL,
      competitive_advantage REAL,
      learning_potential REAL,
      skill_development_score REAL,
      knowledge_transfer_score REAL,
      curriculum_alignment REAL,
      code_quality_score REAL,
      documentation_quality REAL,
      architecture_score REAL,
      reusability_score REAL,
      assessment_method TEXT,
      confidence_level REAL,
      assessment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      assessor_version TEXT,
      review_required BOOLEAN DEFAULT FALSE,
      UNIQUE(file_id)
    )
  `);

  // Content fingerprints for rarity assessment
  db.run(`
    CREATE TABLE IF NOT EXISTS content_fingerprints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content_hash TEXT UNIQUE NOT NULL,
      content_type TEXT,
      fingerprint_method TEXT,
      fingerprint_data TEXT,
      occurrence_count INTEGER DEFAULT 1,
      first_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Market indicators for commercial value assessment
  db.run(`
    CREATE TABLE IF NOT EXISTS market_indicators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content_category TEXT,
      subcategory TEXT,
      demand_score REAL,
      supply_saturation REAL,
      price_trend TEXT,
      market_size_estimate INTEGER,
      growth_rate REAL,
      seasonality_factor REAL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Value assessment history
  db.run(`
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

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_file_id ON file_value_ratings(file_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_overall_value ON file_value_ratings(overall_value)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_file_value_ratings_tier ON file_value_ratings(value_tier)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_content_fingerprints_hash ON content_fingerprints(content_hash)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_market_indicators_category ON market_indicators(content_category)`);

  console.log('Value rating tables created successfully');
}

module.exports = {
  addColumnIfMissing,
  createCoreTables,
  createQualityMetricsTables,
  createLicensingTables,
  createValueRatingTables
};
