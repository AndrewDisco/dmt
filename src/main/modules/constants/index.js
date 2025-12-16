/**
 * Application Constants
 *
 * Centralized constants for the IPTO-DMT application.
 * Import these instead of using magic numbers throughout the codebase.
 */

// Processing Configuration
const Processing = Object.freeze({
  MAX_CHUNK_SIZE: 2000,          // Max characters per chunk for LLM processing
  MAX_RECURSION_DEPTH: 3,        // Max depth for recursive text processing
  DEFAULT_TIMEOUT_MS: 30000,     // Default processing timeout
  MAX_CONCURRENT: 2,             // Max concurrent file processing
  CHUNK_SIZE_BYTES: 65536,       // File transfer chunk size
});

// Cache Configuration
const Cache = Object.freeze({
  LLM_MAX_SIZE: 1000,            // Max cached LLM results
  VLM_MAX_SIZE: 50,              // Max cached VLM results
  SCORING_MAX_SIZE: 500,         // Max cached scoring results
  DEFAULT_MAX_SIZE: 100,         // Default cache size
});

// File Watcher Configuration
const FileWatcher = Object.freeze({
  STABILITY_THRESHOLD_MS: 2000,  // Time to wait for file write stability
  DEBOUNCE_MS: 500,              // Debounce time for file change events
  MAX_DEPTH: 10,                 // Maximum directory depth to watch
});

// Database Configuration
const Database = Object.freeze({
  WRITE_STABILITY_MS: 2000,      // Wait time for DB write stability
  BATCH_SIZE: 100,               // Default batch size for bulk operations
  MAX_QUEUE_SIZE: 1000,          // Maximum processing queue size
});

// Quality Scores and Thresholds
const Quality = Object.freeze({
  DEFAULT_SCORE: 0.5,            // Default quality score
  MIN_SCORE: 0,                  // Minimum quality score
  MAX_SCORE: 1,                  // Maximum quality score
  DEFAULT_PERPLEXITY: 500,       // Default perplexity score
  MAX_PERPLEXITY: 1000,          // Maximum perplexity value
  MIN_PERPLEXITY: 10,            // Minimum perplexity value
});

// Value Assessment Weights
const ValueWeights = Object.freeze({
  CONTENT: 0.30,                 // Content value weight
  RARITY: 0.20,                  // Rarity value weight
  COMMERCIAL: 0.25,              // Commercial value weight
  EDUCATIONAL: 0.15,             // Educational value weight
  TECHNICAL: 0.10,               // Technical value weight
});

// Quality Assessment Weights
const QualityWeights = Object.freeze({
  READABILITY: 0.20,             // Readability weight
  COHERENCE: 0.25,               // Coherence weight
  LEXICAL_DIVERSITY: 0.15,       // Lexical diversity weight
  SYNTACTIC_COMPLEXITY: 0.15,    // Syntactic complexity weight
  INFORMATION_DENSITY: 0.15,     // Information density weight
  PERPLEXITY: 0.10,              // Perplexity weight (inverted)
});

// License Tiers
const LicenseTiers = Object.freeze({
  PLATINUM: { min: 0.9, label: 'Platinum' },
  GOLD: { min: 0.8, label: 'Gold' },
  SILVER: { min: 0.6, label: 'Silver' },
  BRONZE: { min: 0.4, label: 'Bronze' },
  STANDARD: { min: 0.0, label: 'Standard' },
});

// Processing Status
const ProcessingStatus = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  QUEUED: 'queued',
  PAUSED: 'paused',
});

// System States
const SystemState = Object.freeze({
  IDLE: 'idle',
  ACTIVE: 'active',
  LOCKED: 'locked',
  BUSY: 'busy',
});

// File Types
const FileType = Object.freeze({
  TEXT: 'text',
  PDF: 'pdf',
  DOCUMENT: 'document',
  IMAGE: 'image',
  CODE: 'code',
  UNKNOWN: 'unknown',
});

// Supported File Extensions
const SupportedExtensions = Object.freeze({
  TEXT: ['.txt', '.md', '.markdown', '.rtf'],
  CODE: ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.css', '.html', '.php', '.rb', '.go', '.rs'],
  DOCUMENT: ['.doc', '.docx', '.odt', '.pdf'],
  IMAGE: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.svg'],
  DATA: ['.json', '.xml', '.yaml', '.yml', '.csv'],
});

// API Configuration
const API = Object.freeze({
  DEFAULT_TIMEOUT_MS: 30000,     // Default API timeout
  RETRY_ATTEMPTS: 3,             // Number of retry attempts
  RETRY_DELAY_MS: 1000,          // Delay between retries
  MAX_OFFLINE_QUEUE: 100,        // Max offline queue size
  OFFLINE_MAX_AGE_DAYS: 7,       // Max age for offline requests
});

// UI/UX Configuration
const UI = Object.freeze({
  TOAST_DURATION_MS: 3000,       // Toast notification duration
  DEBOUNCE_INPUT_MS: 300,        // Input debounce time
  ANIMATION_DURATION_MS: 200,    // Default animation duration
});

module.exports = {
  Processing,
  Cache,
  FileWatcher,
  Database,
  Quality,
  ValueWeights,
  QualityWeights,
  LicenseTiers,
  ProcessingStatus,
  SystemState,
  FileType,
  SupportedExtensions,
  API,
  UI,
};
