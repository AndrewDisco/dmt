/**
 * Unit tests for ScoringModule wrapper
 */

// Mock the EnhancedScoringModule
jest.mock('../../src/main/modules/scoring/EnhancedScoringModule', () => {
  return jest.fn().mockImplementation(() => ({
    calculateFileScores: jest.fn().mockResolvedValue({
      readability: {
        fleschReadingEase: 60,
        fleschKincaidGrade: 8,
        readabilityScore: 0.7
      },
      perplexity: 300,
      coherence: 0.75,
      lexicalDiversity: 0.65,
      syntacticComplexity: 0.6,
      informationDensity: 0.55,
      sentiment: {
        score: 0.1,
        polarity: 'positive',
        magnitude: 0.3
      },
      overallQuality: 0.72,
      llmQuality: { overallQuality: 0.8 },
      llmValue: 0.75,
      valueComponents: { content: 0.8, rarity: 0.7 }
    }),
    calculatePerplexity: jest.fn().mockResolvedValue(300),
    calculateReadabilityMetrics: jest.fn().mockReturnValue({
      fleschReadingEase: 60,
      fleschKincaidGrade: 8,
      readabilityScore: 0.7
    }),
    calculateCoherence: jest.fn().mockReturnValue(0.75),
    cache: new Map(),
    cacheMaxSize: 500
  }));
});

const ScoringModule = require('../../src/main/modules/scoring/ScoringModule');
const EnhancedScoringModule = require('../../src/main/modules/scoring/EnhancedScoringModule');

describe('ScoringModule', () => {
  let scoringModule;

  beforeEach(() => {
    jest.clearAllMocks();
    scoringModule = new ScoringModule();
  });

  describe('constructor', () => {
    it('should create an EnhancedScoringModule instance', () => {
      expect(EnhancedScoringModule).toHaveBeenCalled();
    });

    it('should create enhancedScoring property', () => {
      expect(scoringModule.enhancedScoring).toBeDefined();
    });
  });

  describe('calculateFileScores', () => {
    const mockFileData = {
      filepath: '/test/file.txt',
      content: 'Test content for scoring'
    };

    it('should delegate to enhancedScoring.calculateFileScores', async () => {
      await scoringModule.calculateFileScores(mockFileData);

      expect(scoringModule.enhancedScoring.calculateFileScores).toHaveBeenCalledWith(mockFileData, null);
    });

    it('should pass llmResults when provided', async () => {
      const llmResults = { qualityScore: 0.8 };

      await scoringModule.calculateFileScores(mockFileData, llmResults);

      expect(scoringModule.enhancedScoring.calculateFileScores).toHaveBeenCalledWith(mockFileData, llmResults);
    });

    it('should return perplexity score', async () => {
      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.perplexity).toBe(300);
    });

    it('should return readability score', async () => {
      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.readability).toBe(0.7);
    });

    it('should return coherence score', async () => {
      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.coherence).toBe(0.75);
    });

    it('should return overall quality score', async () => {
      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.overallQuality).toBe(0.72);
    });

    it('should include enhanced metrics', async () => {
      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.enhanced).toBeDefined();
      expect(result.enhanced.readabilityMetrics).toBeDefined();
      expect(result.enhanced.lexicalDiversity).toBe(0.65);
      expect(result.enhanced.syntacticComplexity).toBe(0.6);
      expect(result.enhanced.informationDensity).toBe(0.55);
      expect(result.enhanced.sentiment).toBeDefined();
    });

    it('should handle errors gracefully', async () => {
      scoringModule.enhancedScoring.calculateFileScores.mockRejectedValueOnce(new Error('Scoring failed'));

      const result = await scoringModule.calculateFileScores(mockFileData);

      expect(result.overallQuality).toBe(0.5);
      expect(result.perplexity).toBe(500);
    });
  });

  describe('calculatePerplexity', () => {
    it('should delegate to enhancedScoring.calculatePerplexity', async () => {
      await scoringModule.calculatePerplexity('test text');

      expect(scoringModule.enhancedScoring.calculatePerplexity).toHaveBeenCalledWith('test text', null);
    });

    it('should pass llmResults when provided', async () => {
      const llmResults = { qualityScore: 0.8 };

      await scoringModule.calculatePerplexity('test text', llmResults);

      expect(scoringModule.enhancedScoring.calculatePerplexity).toHaveBeenCalledWith('test text', llmResults);
    });

    it('should return perplexity score', async () => {
      const result = await scoringModule.calculatePerplexity('test text');

      expect(result).toBe(300);
    });

    it('should return default on error', async () => {
      scoringModule.enhancedScoring.calculatePerplexity.mockRejectedValueOnce(new Error('Failed'));

      const result = await scoringModule.calculatePerplexity('test text');

      expect(result).toBe(500);
    });
  });

  describe('calculateReadability', () => {
    it('should delegate to enhancedScoring.calculateReadabilityMetrics', async () => {
      await scoringModule.calculateReadability('test text');

      expect(scoringModule.enhancedScoring.calculateReadabilityMetrics).toHaveBeenCalledWith('test text');
    });

    it('should return readability score', async () => {
      const result = await scoringModule.calculateReadability('test text');

      expect(result).toBe(0.7);
    });

    it('should return default on error', async () => {
      scoringModule.enhancedScoring.calculateReadabilityMetrics.mockImplementationOnce(() => {
        throw new Error('Failed');
      });

      const result = await scoringModule.calculateReadability('test text');

      expect(result).toBe(0.5);
    });
  });

  describe('calculateCoherence', () => {
    it('should delegate to enhancedScoring.calculateCoherence', async () => {
      await scoringModule.calculateCoherence('test text');

      expect(scoringModule.enhancedScoring.calculateCoherence).toHaveBeenCalledWith('test text');
    });

    it('should return coherence score', async () => {
      const result = await scoringModule.calculateCoherence('test text');

      expect(result).toBe(0.75);
    });

    it('should return default on error', async () => {
      scoringModule.enhancedScoring.calculateCoherence.mockImplementationOnce(() => {
        throw new Error('Failed');
      });

      const result = await scoringModule.calculateCoherence('test text');

      expect(result).toBe(0.5);
    });
  });

  describe('calculateOverallQuality', () => {
    it('should calculate overall quality using file scores', async () => {
      const result = await scoringModule.calculateOverallQuality('test text');

      expect(result).toBe(0.72);
    });

    it('should pass llmResults when provided', async () => {
      const llmResults = { qualityScore: 0.8 };

      await scoringModule.calculateOverallQuality('test text', llmResults);

      expect(scoringModule.enhancedScoring.calculateFileScores).toHaveBeenCalledWith(
        { content: 'test text' },
        llmResults
      );
    });

    it('should return default on error', async () => {
      scoringModule.enhancedScoring.calculateFileScores.mockRejectedValueOnce(new Error('Failed'));

      const result = await scoringModule.calculateOverallQuality('test text');

      expect(result).toBe(0.5);
    });
  });

  describe('getDefaultScores', () => {
    it('should return default scores structure', () => {
      const defaults = scoringModule.getDefaultScores();

      expect(defaults.perplexity).toBe(500);
      expect(defaults.readability).toBe(0.5);
      expect(defaults.coherence).toBe(0.5);
      expect(defaults.overallQuality).toBe(0.5);
      expect(defaults.enhanced).toBeDefined();
    });

    it('should include enhanced defaults', () => {
      const defaults = scoringModule.getDefaultScores();

      expect(defaults.enhanced.readabilityMetrics).toBeDefined();
      expect(defaults.enhanced.lexicalDiversity).toBe(0.5);
      expect(defaults.enhanced.syntacticComplexity).toBe(0.5);
      expect(defaults.enhanced.informationDensity).toBe(0.5);
      expect(defaults.enhanced.sentiment).toBeDefined();
    });
  });

  describe('clearCache', () => {
    it('should clear the enhanced scoring cache', () => {
      scoringModule.enhancedScoring.cache.set('key', 'value');

      scoringModule.clearCache();

      expect(scoringModule.enhancedScoring.cache.size).toBe(0);
    });

    it('should handle missing cache gracefully', () => {
      scoringModule.enhancedScoring.cache = undefined;

      expect(() => scoringModule.clearCache()).not.toThrow();
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      scoringModule.enhancedScoring.cache.set('key1', 'value1');
      scoringModule.enhancedScoring.cache.set('key2', 'value2');

      const stats = scoringModule.getStats();

      expect(stats.cacheSize).toBe(2);
      expect(stats.maxCacheSize).toBe(500);
    });

    it('should handle missing cache gracefully', () => {
      scoringModule.enhancedScoring.cache = undefined;

      const stats = scoringModule.getStats();

      expect(stats.cacheSize).toBe(0);
      expect(stats.maxCacheSize).toBe(500);
    });
  });
});
