-- Migration: init
-- Created: 2025-01-08

-- Create files table
CREATE TABLE IF NOT EXISTS `files` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `filepath` TEXT UNIQUE,
  `parent_folder_id` INTEGER,
  `annotation` TEXT,
  `file_hash` TEXT,
  `file_size` INTEGER,
  `processing_status` TEXT,
  `quality_score` REAL,
  `summary` TEXT,
  `file_type` TEXT,
  `processing_method` TEXT,
  `text_length` INTEGER,
  `chunk_count` INTEGER,
  `page_count` INTEGER,
  `source_modified_at` INTEGER,
  `processed_at` INTEGER,
  `last_seen_at` INTEGER,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `updated_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create processing_queue table
CREATE TABLE IF NOT EXISTS `processing_queue` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`),
  `status` TEXT,
  `quality_score` REAL,
  `metadata` TEXT,
  `queued_at` INTEGER DEFAULT (strftime('%s', 'now')),
  `processed_at` INTEGER
);
CREATE INDEX IF NOT EXISTS `idx_processing_queue_status` ON `processing_queue`(`status`, `queued_at`);

-- Create manifests table
CREATE TABLE IF NOT EXISTS `manifests` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`),
  `filename` TEXT,
  `annotation` TEXT,
  `datetime` INTEGER,
  `file_hash` TEXT,
  `llm_metadata` TEXT,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create models table
CREATE TABLE IF NOT EXISTS `models` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `model_type` TEXT,
  `model_name` TEXT,
  `version` TEXT,
  `file_path` TEXT,
  `downloaded_at` INTEGER,
  `last_updated` INTEGER
);

-- Create processing_errors table
CREATE TABLE IF NOT EXISTS `processing_errors` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_path` TEXT,
  `error_message` TEXT,
  `created_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create migrations table
CREATE TABLE IF NOT EXISTS `migrations` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `version` TEXT,
  `description` TEXT,
  `applied_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create text_quality_metrics table
CREATE TABLE IF NOT EXISTS `text_quality_metrics` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`) UNIQUE,

  -- Readability metrics
  `flesch_reading_ease` REAL,
  `flesch_kincaid_grade` REAL,
  `smog_grade` REAL,
  `coleman_liau_index` REAL,
  `readability_score` REAL,

  -- Advanced text analysis
  `perplexity` REAL,
  `semantic_coherence` REAL,
  `lexical_coherence` REAL,
  `lexical_diversity` REAL,
  `syntactic_complexity` REAL,
  `information_density` REAL,

  -- Sentiment analysis
  `sentiment_score` REAL,
  `sentiment_polarity` TEXT,
  `sentiment_magnitude` REAL,

  -- LLM-based quality scores
  `llm_grammar_score` REAL,
  `llm_clarity_score` REAL,
  `llm_structure_score` REAL,
  `llm_style_score` REAL,
  `llm_overall_score` REAL,

  -- Composite scores
  `composite_quality` REAL,
  `confidence_score` REAL,

  -- Metadata
  `text_length` INTEGER,
  `analysis_method` TEXT,
  `model_version` TEXT,
  `analysis_timestamp` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create performance_metrics table
CREATE TABLE IF NOT EXISTS `performance_metrics` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`),
  `processing_stage` TEXT,
  `processing_time_ms` INTEGER,
  `memory_usage_mb` REAL,
  `cpu_usage_percent` REAL,
  `success` INTEGER,
  `error_message` TEXT,
  `timestamp` INTEGER DEFAULT (strftime('%s', 'now'))
);
CREATE INDEX IF NOT EXISTS `idx_performance_metrics_file_id` ON `performance_metrics`(`file_id`);

-- Create ipto_licenses table
CREATE TABLE IF NOT EXISTS `ipto_licenses` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `license_id` TEXT UNIQUE NOT NULL,
  `file_id` INTEGER REFERENCES `files`(`id`),

  -- License metadata
  `license_version` TEXT DEFAULT '1.0',
  `license_type` TEXT DEFAULT 'IPTO-Standard',
  `license_tier` TEXT NOT NULL,

  -- File verification
  `file_hash` TEXT NOT NULL,
  `file_size` INTEGER,
  `content_type` TEXT,

  -- Value assessment
  `value_score` REAL NOT NULL,
  `content_value` REAL,
  `rarity_score` REAL,
  `commercial_value` REAL,
  `educational_value` REAL,
  `technical_value` REAL,

  -- Quality metrics summary
  `overall_quality` REAL,
  `readability_score` REAL,
  `coherence_score` REAL,
  `complexity_score` REAL,
  `information_density` REAL,

  -- License terms
  `commercial_use` INTEGER DEFAULT 0,
  `modification_rights` TEXT,
  `distribution_rights` TEXT,
  `exclusivity_level` TEXT DEFAULT 'non-exclusive',
  `revenue_share_required` INTEGER DEFAULT 0,
  `attribution_required` INTEGER DEFAULT 1,
  `sublicensing_allowed` INTEGER DEFAULT 0,

  -- Pricing
  `base_price_usd` REAL DEFAULT 0,
  `revenue_share_percent` INTEGER DEFAULT 0,
  `pricing_tier` TEXT,
  `pricing_model` TEXT DEFAULT 'value-based',

  -- Cryptographic data
  `signature_hash` TEXT,
  `signature_algorithm` TEXT,
  `public_key_hash` TEXT,

  -- Timestamps
  `issued_at` INTEGER NOT NULL,
  `expires_at` INTEGER,
  `revoked_at` INTEGER,

  -- Status tracking
  `verification_status` TEXT DEFAULT 'valid',
  `last_verified_at` INTEGER,
  `usage_count` INTEGER DEFAULT 0,
  `last_accessed_at` INTEGER,

  UNIQUE(`file_id`, `license_version`)
);
CREATE INDEX IF NOT EXISTS `idx_ipto_licenses_file_id` ON `ipto_licenses`(`file_id`);
CREATE INDEX IF NOT EXISTS `idx_ipto_licenses_tier` ON `ipto_licenses`(`license_tier`);
CREATE INDEX IF NOT EXISTS `idx_ipto_licenses_value_score` ON `ipto_licenses`(`value_score`);

-- Create license_transfers table
CREATE TABLE IF NOT EXISTS `license_transfers` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `license_id` TEXT REFERENCES `ipto_licenses`(`license_id`),
  `transfer_id` TEXT UNIQUE NOT NULL,
  `from_address` TEXT,
  `to_address` TEXT,
  `transfer_type` TEXT,
  `transaction_amount` REAL,
  `transaction_currency` TEXT DEFAULT 'USD',
  `transfer_signature` TEXT,
  `blockchain_tx_hash` TEXT,
  `status` TEXT DEFAULT 'completed',
  `transferred_at` INTEGER NOT NULL
);

-- Create license_usage_log table
CREATE TABLE IF NOT EXISTS `license_usage_log` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `license_id` TEXT REFERENCES `ipto_licenses`(`license_id`),
  `usage_type` TEXT NOT NULL,
  `user_identifier` TEXT,
  `ip_address` TEXT,
  `user_agent` TEXT,
  `session_id` TEXT,
  `usage_duration_ms` INTEGER,
  `bytes_transferred` INTEGER,
  `usage_metadata` TEXT,
  `timestamp` INTEGER DEFAULT (strftime('%s', 'now'))
);
CREATE INDEX IF NOT EXISTS `idx_license_usage_log_license_id` ON `license_usage_log`(`license_id`);
CREATE INDEX IF NOT EXISTS `idx_license_usage_log_timestamp` ON `license_usage_log`(`timestamp`);

-- Create license_revocations table
CREATE TABLE IF NOT EXISTS `license_revocations` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `license_id` TEXT REFERENCES `ipto_licenses`(`license_id`),
  `revocation_id` TEXT UNIQUE NOT NULL,
  `reason` TEXT NOT NULL,
  `revoked_by` TEXT,
  `revocation_signature` TEXT,
  `effective_date` INTEGER,
  `revoked_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Create file_value_ratings table
CREATE TABLE IF NOT EXISTS `file_value_ratings` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`) UNIQUE,

  -- Value components (0-1 scale)
  `content_value` REAL,
  `rarity_score` REAL,
  `commercial_value` REAL,
  `educational_value` REAL,
  `technical_value` REAL,
  `overall_value` REAL,

  -- Value tier assignment
  `value_tier` TEXT,

  -- Detailed content analysis
  `uniqueness_score` REAL,
  `completeness_score` REAL,
  `accuracy_score` REAL,
  `relevance_score` REAL,

  -- Market analysis
  `market_demand_score` REAL,
  `professional_quality_score` REAL,
  `monetization_potential` REAL,
  `competitive_advantage` REAL,

  -- Educational assessment
  `learning_potential` REAL,
  `skill_development_score` REAL,
  `knowledge_transfer_score` REAL,
  `curriculum_alignment` REAL,

  -- Technical assessment
  `code_quality_score` REAL,
  `documentation_quality` REAL,
  `architecture_score` REAL,
  `reusability_score` REAL,

  -- Assessment metadata
  `assessment_method` TEXT,
  `confidence_level` REAL,
  `assessment_date` INTEGER DEFAULT (strftime('%s', 'now')),
  `assessor_version` TEXT,
  `review_required` INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS `idx_file_value_ratings_file_id` ON `file_value_ratings`(`file_id`);
CREATE INDEX IF NOT EXISTS `idx_file_value_ratings_overall_value` ON `file_value_ratings`(`overall_value`);
CREATE INDEX IF NOT EXISTS `idx_file_value_ratings_tier` ON `file_value_ratings`(`value_tier`);

-- Create content_fingerprints table
CREATE TABLE IF NOT EXISTS `content_fingerprints` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `content_hash` TEXT UNIQUE NOT NULL,
  `content_type` TEXT,
  `fingerprint_method` TEXT,
  `fingerprint_data` TEXT,
  `occurrence_count` INTEGER DEFAULT 1,
  `first_seen` INTEGER DEFAULT (strftime('%s', 'now')),
  `last_updated` INTEGER DEFAULT (strftime('%s', 'now'))
);
CREATE INDEX IF NOT EXISTS `idx_content_fingerprints_hash` ON `content_fingerprints`(`content_hash`);

-- Create market_indicators table
CREATE TABLE IF NOT EXISTS `market_indicators` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `content_category` TEXT,
  `subcategory` TEXT,
  `demand_score` REAL,
  `supply_saturation` REAL,
  `price_trend` TEXT,
  `market_size_estimate` INTEGER,
  `growth_rate` REAL,
  `seasonality_factor` REAL,
  `updated_at` INTEGER DEFAULT (strftime('%s', 'now'))
);
CREATE INDEX IF NOT EXISTS `idx_market_indicators_category` ON `market_indicators`(`content_category`);

-- Create value_assessment_history table
CREATE TABLE IF NOT EXISTS `value_assessment_history` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `file_id` INTEGER REFERENCES `files`(`id`),
  `previous_value` REAL,
  `new_value` REAL,
  `change_reason` TEXT,
  `change_magnitude` REAL,
  `assessment_method` TEXT,
  `changed_at` INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Record migration
INSERT INTO `migrations` (`version`, `description`) VALUES ('1.0', 'Initial schema');
