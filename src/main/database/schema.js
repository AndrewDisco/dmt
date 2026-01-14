const { sqliteTable, text, integer, real } = require('drizzle-orm/sqlite-core');
const { relations } = require('drizzle-orm');
const { sql } = require('drizzle-orm');

// ============== Core Tables ==============

const files = sqliteTable('files', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  filepath: text('filepath').unique(),
  parentFolderId: integer('parent_folder_id'),
  annotation: text('annotation'),
  fileHash: text('file_hash'),
  fileSize: integer('file_size'),
  processingStatus: text('processing_status'),
  qualityScore: real('quality_score'),
  summary: text('summary'),
  fileType: text('file_type'),
  processingMethod: text('processing_method'),
  textLength: integer('text_length'),
  chunkCount: integer('chunk_count'),
  pageCount: integer('page_count'),
  sourceModifiedAt: integer('source_modified_at', { mode: 'timestamp' }),
  processedAt: integer('processed_at', { mode: 'timestamp' }),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const processingQueue = sqliteTable('processing_queue', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id),
  status: text('status'), // pending, processing, completed, failed
  qualityScore: real('quality_score'),
  metadata: text('metadata'),
  queuedAt: integer('queued_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  processedAt: integer('processed_at', { mode: 'timestamp' }),
});

const processingQueueRelations = relations(processingQueue, ({ one }) => ({
  file: one(files, {
    fields: [processingQueue.fileId],
    references: [files.id]
  })
}));

const manifests = sqliteTable('manifests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id),
  filename: text('filename'),
  annotation: text('annotation'),
  datetime: integer('datetime', { mode: 'timestamp' }),
  fileHash: text('file_hash'),
  llmMetadata: text('llm_metadata'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const models = sqliteTable('models', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  modelType: text('model_type'), // 'llm' or 'vlm'
  modelName: text('model_name'),
  version: text('version'),
  filePath: text('file_path'),
  downloadedAt: integer('downloaded_at', { mode: 'timestamp' }),
  lastUpdated: integer('last_updated', { mode: 'timestamp' }),
});

const processingErrors = sqliteTable('processing_errors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  filePath: text('file_path'),
  errorMessage: text('error_message'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const migrations = sqliteTable('migrations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  version: text('version'),
  description: text('description'),
  appliedAt: integer('applied_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// ============== Quality Metrics Tables ==============

const textQualityMetrics = sqliteTable('text_quality_metrics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id).unique(),

  // Readability metrics
  fleschReadingEase: real('flesch_reading_ease'),
  fleschKincaidGrade: real('flesch_kincaid_grade'),
  smogGrade: real('smog_grade'),
  colemanLiauIndex: real('coleman_liau_index'),
  readabilityScore: real('readability_score'),

  // Advanced text analysis
  perplexity: real('perplexity'),
  semanticCoherence: real('semantic_coherence'),
  lexicalCoherence: real('lexical_coherence'),
  lexicalDiversity: real('lexical_diversity'),
  syntacticComplexity: real('syntactic_complexity'),
  informationDensity: real('information_density'),

  // Sentiment analysis
  sentimentScore: real('sentiment_score'),
  sentimentPolarity: text('sentiment_polarity'),
  sentimentMagnitude: real('sentiment_magnitude'),

  // LLM-based quality scores
  llmGrammarScore: real('llm_grammar_score'),
  llmClarityScore: real('llm_clarity_score'),
  llmStructureScore: real('llm_structure_score'),
  llmStyleScore: real('llm_style_score'),
  llmOverallScore: real('llm_overall_score'),

  // Composite scores
  compositeQuality: real('composite_quality'),
  confidenceScore: real('confidence_score'),

  // Metadata
  textLength: integer('text_length'),
  analysisMethod: text('analysis_method'),
  modelVersion: text('model_version'),
  analysisTimestamp: integer('analysis_timestamp', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const performanceMetrics = sqliteTable('performance_metrics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id),
  processingStage: text('processing_stage'), // 'parsing', 'llm-analysis', 'vlm-analysis', 'scoring', 'licensing'
  processingTimeMs: integer('processing_time_ms'),
  memoryUsageMb: real('memory_usage_mb'),
  cpuUsagePercent: real('cpu_usage_percent'),
  success: integer('success', { mode: 'boolean' }),
  errorMessage: text('error_message'),
  timestamp: integer('timestamp', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// ============== Licensing Tables ==============

const iptoLicenses = sqliteTable('ipto_licenses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  licenseId: text('license_id').unique().notNull(),
  fileId: integer('file_id').references(() => files.id),

  // License metadata
  licenseVersion: text('license_version').default('1.0'),
  licenseType: text('license_type').default('IPTO-Standard'),
  licenseTier: text('license_tier').notNull(),

  // File verification
  hash: text('file_hash').notNull(),
  fileSize: integer('file_size'),
  contentType: text('content_type'),

  // Value assessment
  valueScore: real('value_score').notNull(),
  contentValue: real('content_value'),
  rarityScore: real('rarity_score'),
  commercialValue: real('commercial_value'),
  educationalValue: real('educational_value'),
  technicalValue: real('technical_value'),

  // Quality metrics summary
  overallQuality: real('overall_quality'),
  readabilityScore: real('readability_score'),
  coherenceScore: real('coherence_score'),
  complexityScore: real('complexity_score'),
  informationDensity: real('information_density'),

  // License terms
  commercialUse: integer('commercial_use', { mode: 'boolean' }).default(false),
  modificationRights: text('modification_rights'),
  distributionRights: text('distribution_rights'),
  exclusivityLevel: text('exclusivity_level').default('non-exclusive'),
  revenueShareRequired: integer('revenue_share_required', { mode: 'boolean' }).default(false),
  attributionRequired: integer('attribution_required', { mode: 'boolean' }).default(true),
  sublicensingAllowed: integer('sublicensing_allowed', { mode: 'boolean' }).default(false),

  // Pricing
  basePriceUsd: real('base_price_usd').default(0),
  revenueSharePercent: integer('revenue_share_percent').default(0),
  pricingTier: text('pricing_tier'),
  pricingModel: text('pricing_model').default('value-based'),

  // Cryptographic data
  signatureHash: text('signature_hash'),
  signatureAlgorithm: text('signature_algorithm'),
  publicKeyHash: text('public_key_hash'),

  // Timestamps
  issuedAt: integer('issued_at', { mode: 'timestamp' }).notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),

  // Status tracking
  verificationStatus: text('verification_status').default('valid'),
  lastVerifiedAt: integer('last_verified_at', { mode: 'timestamp' }),
  usageCount: integer('usage_count').default(0),
  lastAccessedAt: integer('last_accessed_at', { mode: 'timestamp' }),
}, (table) => ({
  fileVersionIdx: { columns: [table.fileId, table.licenseVersion] },
}));

const licenseTransfers = sqliteTable('license_transfers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  licenseId: text('license_id').references(() => iptoLicenses.licenseId),
  transferId: text('transfer_id').unique().notNull(),
  fromAddress: text('from_address'),
  toAddress: text('to_address'),
  transferType: text('transfer_type'), // 'sale', 'assignment', 'sublicense', 'inheritance'
  transactionAmount: real('transaction_amount'),
  transactionCurrency: text('transaction_currency').default('USD'),
  transferSignature: text('transfer_signature'),
  blockchainTxHash: text('blockchain_tx_hash'),
  status: text('status').default('completed'),
  transferredAt: integer('transferred_at', { mode: 'timestamp' }).notNull(),
});

const licenseUsageLog = sqliteTable('license_usage_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  licenseId: text('license_id').references(() => iptoLicenses.licenseId),
  usageType: text('usage_type').notNull(), // 'view', 'download', 'modify', 'distribute', 'commercial-use'
  userIdentifier: text('user_identifier'),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  sessionId: text('session_id'),
  usageDurationMs: integer('usage_duration_ms'),
  bytesTransferred: integer('bytes_transferred'),
  usageMetadata: text('usage_metadata'), // JSON metadata
  timestamp: integer('timestamp', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const licenseRevocations = sqliteTable('license_revocations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  licenseId: text('license_id').references(() => iptoLicenses.licenseId),
  revocationId: text('revocation_id').unique().notNull(),
  reason: text('reason').notNull(),
  revokedBy: text('revoked_by'),
  revocationSignature: text('revocation_signature'),
  effectiveDate: integer('effective_date', { mode: 'timestamp' }),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// ============== Value Rating Tables ==============

const fileValueRatings = sqliteTable('file_value_ratings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id).unique(),

  // Value components (0-1 scale)
  contentValue: real('content_value'),
  rarityScore: real('rarity_score'),
  commercialValue: real('commercial_value'),
  educationalValue: real('educational_value'),
  technicalValue: real('technical_value'),
  overallValue: real('overall_value'),

  // Value tier assignment
  valueTier: text('value_tier'), // 'Platinum', 'Gold', 'Silver', 'Bronze', 'Standard'

  // Detailed content analysis
  uniquenessScore: real('uniqueness_score'),
  completenessScore: real('completeness_score'),
  accuracyScore: real('accuracy_score'),
  relevanceScore: real('relevance_score'),

  // Market analysis
  marketDemandScore: real('market_demand_score'),
  professionalQualityScore: real('professional_quality_score'),
  monetizationPotential: real('monetization_potential'),
  competitiveAdvantage: real('competitive_advantage'),

  // Educational assessment
  learningPotential: real('learning_potential'),
  skillDevelopmentScore: real('skill_development_score'),
  knowledgeTransferScore: real('knowledge_transfer_score'),
  curriculumAlignment: real('curriculum_alignment'),

  // Technical assessment
  codeQualityScore: real('code_quality_score'),
  documentationQuality: real('documentation_quality'),
  architectureScore: real('architecture_score'),
  reusabilityScore: real('reusability_score'),

  // Assessment metadata
  assessmentMethod: text('assessment_method'), // 'llm-based', 'hybrid', 'manual'
  confidenceLevel: real('confidence_level'),
  assessmentDate: integer('assessment_date', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  assessorVersion: text('assessor_version'),
  reviewRequired: integer('review_required', { mode: 'boolean' }).default(false),
});

const contentFingerprints = sqliteTable('content_fingerprints', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  contentHash: text('content_hash').unique().notNull(),
  contentType: text('content_type'),
  fingerprintMethod: text('fingerprint_method'), // 'semantic', 'syntactic', 'lexical'
  fingerprintData: text('fingerprint_data'), // JSON data
  occurrenceCount: integer('occurrence_count').default(1),
  firstSeen: integer('first_seen', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
  lastUpdated: integer('last_updated', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const marketIndicators = sqliteTable('market_indicators', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  contentCategory: text('content_category'), // 'code', 'documentation', 'research', 'creative', 'business'
  subcategory: text('subcategory'),
  demandScore: real('demand_score'), // 0-1 scale
  supplySaturation: real('supply_saturation'), // 0-1 scale
  priceTrend: text('price_trend'), // 'increasing', 'stable', 'decreasing'
  marketSizeEstimate: integer('market_size_estimate'),
  growthRate: real('growth_rate'),
  seasonalityFactor: real('seasonality_factor'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

const valueAssessmentHistory = sqliteTable('value_assessment_history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileId: integer('file_id').references(() => files.id),
  previousValue: real('previous_value'),
  newValue: real('new_value'),
  changeReason: text('change_reason'),
  changeMagnitude: real('change_magnitude'),
  assessmentMethod: text('assessment_method'),
  changedAt: integer('changed_at', { mode: 'timestamp' }).default(sql`(strftime('%s', 'now'))`),
});

// ============== Export all tables ==============

module.exports = {
  files,
  processingQueue,
  manifests,
  models,
  processingErrors,
  migrations,
  textQualityMetrics,
  performanceMetrics,
  iptoLicenses,
  licenseTransfers,
  licenseUsageLog,
  licenseRevocations,
  fileValueRatings,
  contentFingerprints,
  marketIndicators,
  valueAssessmentHistory,
  processingQueueRelations,
};
