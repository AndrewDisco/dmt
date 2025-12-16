/**
 * Unit tests for Constants module
 */

const {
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
  UI
} = require('../../src/main/modules/constants');

describe('Constants Module', () => {
  describe('Processing Constants', () => {
    it('should have correct default values', () => {
      expect(Processing.MAX_CHUNK_SIZE).toBe(2000);
      expect(Processing.MAX_RECURSION_DEPTH).toBe(3);
      expect(Processing.DEFAULT_TIMEOUT_MS).toBe(30000);
      expect(Processing.MAX_CONCURRENT).toBe(2);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(Processing)).toBe(true);
      // In non-strict mode, assignment to frozen object silently fails
      // We verify immutability by checking value doesn't change
      const originalValue = Processing.MAX_CHUNK_SIZE;
      Processing.MAX_CHUNK_SIZE = 5000;
      expect(Processing.MAX_CHUNK_SIZE).toBe(originalValue);
    });
  });

  describe('Cache Constants', () => {
    it('should have correct cache sizes', () => {
      expect(Cache.LLM_MAX_SIZE).toBe(1000);
      expect(Cache.VLM_MAX_SIZE).toBe(50);
      expect(Cache.SCORING_MAX_SIZE).toBe(500);
      expect(Cache.DEFAULT_MAX_SIZE).toBe(100);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(Cache)).toBe(true);
    });
  });

  describe('Quality Constants', () => {
    it('should have correct score boundaries', () => {
      expect(Quality.DEFAULT_SCORE).toBe(0.5);
      expect(Quality.MIN_SCORE).toBe(0);
      expect(Quality.MAX_SCORE).toBe(1);
    });

    it('should have correct perplexity values', () => {
      expect(Quality.DEFAULT_PERPLEXITY).toBe(500);
      expect(Quality.MIN_PERPLEXITY).toBe(10);
      expect(Quality.MAX_PERPLEXITY).toBe(1000);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(Quality)).toBe(true);
    });
  });

  describe('ValueWeights Constants', () => {
    it('should have weights that sum to 1.0', () => {
      const sum = ValueWeights.CONTENT +
        ValueWeights.RARITY +
        ValueWeights.COMMERCIAL +
        ValueWeights.EDUCATIONAL +
        ValueWeights.TECHNICAL;
      expect(sum).toBeCloseTo(1.0, 5);
    });

    it('should have correct individual weights', () => {
      expect(ValueWeights.CONTENT).toBe(0.30);
      expect(ValueWeights.RARITY).toBe(0.20);
      expect(ValueWeights.COMMERCIAL).toBe(0.25);
      expect(ValueWeights.EDUCATIONAL).toBe(0.15);
      expect(ValueWeights.TECHNICAL).toBe(0.10);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(ValueWeights)).toBe(true);
    });
  });

  describe('QualityWeights Constants', () => {
    it('should have weights that sum to 1.0', () => {
      const sum = QualityWeights.READABILITY +
        QualityWeights.COHERENCE +
        QualityWeights.LEXICAL_DIVERSITY +
        QualityWeights.SYNTACTIC_COMPLEXITY +
        QualityWeights.INFORMATION_DENSITY +
        QualityWeights.PERPLEXITY;
      expect(sum).toBeCloseTo(1.0, 5);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(QualityWeights)).toBe(true);
    });
  });

  describe('LicenseTiers Constants', () => {
    it('should have correct tier definitions', () => {
      expect(LicenseTiers.PLATINUM.min).toBe(0.9);
      expect(LicenseTiers.PLATINUM.label).toBe('Platinum');
      expect(LicenseTiers.GOLD.min).toBe(0.8);
      expect(LicenseTiers.SILVER.min).toBe(0.6);
      expect(LicenseTiers.BRONZE.min).toBe(0.4);
      expect(LicenseTiers.STANDARD.min).toBe(0.0);
    });

    it('should have non-overlapping tiers in descending order', () => {
      expect(LicenseTiers.PLATINUM.min).toBeGreaterThan(LicenseTiers.GOLD.min);
      expect(LicenseTiers.GOLD.min).toBeGreaterThan(LicenseTiers.SILVER.min);
      expect(LicenseTiers.SILVER.min).toBeGreaterThan(LicenseTiers.BRONZE.min);
      expect(LicenseTiers.BRONZE.min).toBeGreaterThan(LicenseTiers.STANDARD.min);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(LicenseTiers)).toBe(true);
    });
  });

  describe('ProcessingStatus Constants', () => {
    it('should have all required statuses', () => {
      expect(ProcessingStatus.PENDING).toBe('pending');
      expect(ProcessingStatus.PROCESSING).toBe('processing');
      expect(ProcessingStatus.COMPLETED).toBe('completed');
      expect(ProcessingStatus.FAILED).toBe('failed');
      expect(ProcessingStatus.QUEUED).toBe('queued');
      expect(ProcessingStatus.PAUSED).toBe('paused');
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(ProcessingStatus)).toBe(true);
    });
  });

  describe('SystemState Constants', () => {
    it('should have all required states', () => {
      expect(SystemState.IDLE).toBe('idle');
      expect(SystemState.ACTIVE).toBe('active');
      expect(SystemState.LOCKED).toBe('locked');
      expect(SystemState.BUSY).toBe('busy');
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(SystemState)).toBe(true);
    });
  });

  describe('FileType Constants', () => {
    it('should have all required types', () => {
      expect(FileType.TEXT).toBe('text');
      expect(FileType.PDF).toBe('pdf');
      expect(FileType.DOCUMENT).toBe('document');
      expect(FileType.IMAGE).toBe('image');
      expect(FileType.CODE).toBe('code');
      expect(FileType.UNKNOWN).toBe('unknown');
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(FileType)).toBe(true);
    });
  });

  describe('SupportedExtensions Constants', () => {
    it('should have text file extensions', () => {
      expect(SupportedExtensions.TEXT).toContain('.txt');
      expect(SupportedExtensions.TEXT).toContain('.md');
    });

    it('should have code file extensions', () => {
      expect(SupportedExtensions.CODE).toContain('.js');
      expect(SupportedExtensions.CODE).toContain('.py');
      expect(SupportedExtensions.CODE).toContain('.ts');
    });

    it('should have image file extensions', () => {
      expect(SupportedExtensions.IMAGE).toContain('.jpg');
      expect(SupportedExtensions.IMAGE).toContain('.png');
      expect(SupportedExtensions.IMAGE).toContain('.gif');
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(SupportedExtensions)).toBe(true);
    });
  });

  describe('API Constants', () => {
    it('should have correct timeout values', () => {
      expect(API.DEFAULT_TIMEOUT_MS).toBe(30000);
      expect(API.RETRY_ATTEMPTS).toBe(3);
      expect(API.RETRY_DELAY_MS).toBe(1000);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(API)).toBe(true);
    });
  });

  describe('UI Constants', () => {
    it('should have correct UI timing values', () => {
      expect(UI.TOAST_DURATION_MS).toBe(3000);
      expect(UI.DEBOUNCE_INPUT_MS).toBe(300);
      expect(UI.ANIMATION_DURATION_MS).toBe(200);
    });

    it('should be frozen (immutable)', () => {
      expect(Object.isFrozen(UI)).toBe(true);
    });
  });
});
