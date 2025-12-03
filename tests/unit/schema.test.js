/**
 * Unit tests for database schema creation
 */

const mockRun = jest.fn((sql, callback) => {
  if (callback) callback(null);
});

const mockDb = {
  run: mockRun
};

const {
  createCoreTables,
  createQualityMetricsTables,
  createLicensingTables,
  createValueRatingTables
} = require('../../src/main/modules/database/schema/tables');

describe('Database Schema', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createCoreTables', () => {
    it('should create all core tables', () => {
      createCoreTables(mockDb);

      // Check that run was called for each table
      const calls = mockRun.mock.calls.map(call => call[0]);

      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS files'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS processing_queue'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS manifests'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS models'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS processing_errors'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS migrations'))).toBe(true);
    });

    it('should create index on processing_queue', () => {
      createCoreTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);
      expect(calls.some(sql => sql.includes('CREATE INDEX IF NOT EXISTS idx_processing_queue_status'))).toBe(true);
    });
  });

  describe('createQualityMetricsTables', () => {
    it('should create quality metrics tables', () => {
      createQualityMetricsTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);

      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS text_quality_metrics'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS performance_metrics'))).toBe(true);
    });

    it('should include readability score columns', () => {
      createQualityMetricsTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);
      const qualityTable = calls.find(sql => sql.includes('text_quality_metrics'));

      expect(qualityTable).toContain('flesch_reading_ease');
      expect(qualityTable).toContain('flesch_kincaid_grade');
      expect(qualityTable).toContain('perplexity');
    });
  });

  describe('createLicensingTables', () => {
    it('should create licensing tables', () => {
      createLicensingTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);

      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS ipto_licenses'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS license_transfers'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS license_usage_log'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS license_revocations'))).toBe(true);
    });

    it('should create indexes on licensing tables', () => {
      createLicensingTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);

      expect(calls.some(sql => sql.includes('CREATE INDEX IF NOT EXISTS idx_ipto_licenses_file_id'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE INDEX IF NOT EXISTS idx_ipto_licenses_tier'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE INDEX IF NOT EXISTS idx_license_usage_log_license_id'))).toBe(true);
    });
  });

  describe('createValueRatingTables', () => {
    it('should create value rating tables', () => {
      createValueRatingTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);

      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS file_value_ratings'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS content_fingerprints'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS market_indicators'))).toBe(true);
      expect(calls.some(sql => sql.includes('CREATE TABLE IF NOT EXISTS value_assessment_history'))).toBe(true);
    });

    it('should include value tier column in file_value_ratings', () => {
      createValueRatingTables(mockDb);

      const calls = mockRun.mock.calls.map(call => call[0]);
      const ratingsTable = calls.find(sql => sql.includes('file_value_ratings'));

      expect(ratingsTable).toContain('value_tier');
      expect(ratingsTable).toContain('content_value');
      expect(ratingsTable).toContain('commercial_value');
    });
  });
});
