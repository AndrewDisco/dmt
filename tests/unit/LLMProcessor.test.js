/**
 * Unit tests for LLMProcessor wrapper
 */

// Mock the EnhancedLLMProcessor
jest.mock('../../src/main/modules/llm/EnhancedLLMProcessor', () => {
  return jest.fn().mockImplementation(() => ({
    processFile: jest.fn().mockResolvedValue({
      qualityScore: 0.8,
      valueScore: 0.75,
      summary: 'Test summary',
      metadata: {
        textLength: 100,
        processingTime: 50,
        method: 'enhanced-llm'
      },
      valueComponents: {
        content: 0.8,
        rarity: 0.7,
        commercial: 0.75,
        educational: 0.8,
        technical: 0.7
      },
      textQualityMetrics: {
        overallQuality: 0.8,
        grammar: 0.85,
        clarity: 0.8,
        structure: 0.75,
        style: 0.8
      }
    }),
    analyzeTextQuality: jest.fn().mockResolvedValue({
      overallQuality: 0.8,
      grammar: 0.85
    }),
    generateComprehensiveSummary: jest.fn().mockResolvedValue('Generated summary'),
    cache: new Map(),
    cacheMaxSize: 1000,
    llamaInstance: null
  }));
});

const LLMProcessor = require('../../src/main/modules/llm/LLMProcessor');
const EnhancedLLMProcessor = require('../../src/main/modules/llm/EnhancedLLMProcessor');

describe('LLMProcessor', () => {
  let llmProcessor;
  const mockLlamaInstance = { model: {}, llama: {} };

  beforeEach(() => {
    jest.clearAllMocks();
    llmProcessor = new LLMProcessor(mockLlamaInstance);
  });

  describe('constructor', () => {
    it('should create an EnhancedLLMProcessor instance', () => {
      expect(EnhancedLLMProcessor).toHaveBeenCalledWith(mockLlamaInstance);
    });

    it('should store the llama instance', () => {
      expect(llmProcessor.llamaInstance).toBe(mockLlamaInstance);
    });

    it('should create enhancedProcessor property', () => {
      expect(llmProcessor.enhancedProcessor).toBeDefined();
    });
  });

  describe('processFile', () => {
    const mockFileData = {
      filepath: '/test/file.txt',
      content: 'Test content'
    };

    it('should delegate to enhancedProcessor.processFile', async () => {
      await llmProcessor.processFile(mockFileData);

      expect(llmProcessor.enhancedProcessor.processFile).toHaveBeenCalledWith(mockFileData);
    });

    it('should return quality score from enhanced result', async () => {
      const result = await llmProcessor.processFile(mockFileData);

      expect(result.qualityScore).toBe(0.8);
    });

    it('should return value score from enhanced result', async () => {
      const result = await llmProcessor.processFile(mockFileData);

      expect(result.valueScore).toBe(0.75);
    });

    it('should return summary from enhanced result', async () => {
      const result = await llmProcessor.processFile(mockFileData);

      expect(result.summary).toBe('Test summary');
    });

    it('should include metadata with enhanced method', async () => {
      const result = await llmProcessor.processFile(mockFileData);

      expect(result.metadata.method).toBe('enhanced-llm');
    });

    it('should include enhanced data', async () => {
      const result = await llmProcessor.processFile(mockFileData);

      expect(result.enhanced).toBeDefined();
      expect(result.enhanced.valueComponents).toBeDefined();
      expect(result.enhanced.textQualityMetrics).toBeDefined();
    });

    it('should handle errors gracefully', async () => {
      llmProcessor.enhancedProcessor.processFile.mockRejectedValueOnce(new Error('Processing failed'));

      const result = await llmProcessor.processFile(mockFileData);

      expect(result.qualityScore).toBe(0.5);
      expect(result.valueScore).toBe(0.5);
      expect(result.metadata.method).toBe('enhanced-llm-fallback');
    });
  });

  describe('analyzeTextQuality', () => {
    it('should delegate to enhancedProcessor.analyzeTextQuality', async () => {
      await llmProcessor.analyzeTextQuality('test text');

      expect(llmProcessor.enhancedProcessor.analyzeTextQuality).toHaveBeenCalledWith('test text');
    });

    it('should return quality metrics', async () => {
      const result = await llmProcessor.analyzeTextQuality('test text');

      expect(result.overallQuality).toBe(0.8);
    });

    it('should return default if enhancedProcessor method not available', async () => {
      llmProcessor.enhancedProcessor.analyzeTextQuality = undefined;

      const result = await llmProcessor.analyzeTextQuality('test text');

      expect(result.overallQuality).toBe(0.5);
    });
  });

  describe('generateSummary', () => {
    it('should delegate to enhancedProcessor.generateComprehensiveSummary', async () => {
      await llmProcessor.generateSummary('test text');

      expect(llmProcessor.enhancedProcessor.generateComprehensiveSummary).toHaveBeenCalledWith('test text');
    });

    it('should return generated summary', async () => {
      const result = await llmProcessor.generateSummary('test text');

      expect(result).toBe('Generated summary');
    });

    it('should return default if enhancedProcessor method not available', async () => {
      llmProcessor.enhancedProcessor.generateComprehensiveSummary = undefined;

      const result = await llmProcessor.generateSummary('test text');

      expect(result).toBe('Summary not available');
    });
  });

  describe('setLlamaInstance', () => {
    it('should update llamaInstance', () => {
      const newInstance = { model: {}, llama: {} };

      llmProcessor.setLlamaInstance(newInstance);

      expect(llmProcessor.llamaInstance).toBe(newInstance);
    });

    it('should update enhancedProcessor.llamaInstance', () => {
      const newInstance = { model: {}, llama: {} };

      llmProcessor.setLlamaInstance(newInstance);

      expect(llmProcessor.enhancedProcessor.llamaInstance).toBe(newInstance);
    });
  });

  describe('clearCache', () => {
    it('should clear the enhanced processor cache', () => {
      llmProcessor.enhancedProcessor.cache.set('key', 'value');

      llmProcessor.clearCache();

      expect(llmProcessor.enhancedProcessor.cache.size).toBe(0);
    });

    it('should handle missing cache gracefully', () => {
      llmProcessor.enhancedProcessor.cache = undefined;

      expect(() => llmProcessor.clearCache()).not.toThrow();
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      llmProcessor.enhancedProcessor.cache.set('key1', 'value1');
      llmProcessor.enhancedProcessor.cache.set('key2', 'value2');

      const stats = llmProcessor.getStats();

      expect(stats.cacheSize).toBe(2);
      expect(stats.maxCacheSize).toBe(1000);
    });

    it('should handle missing cache gracefully', () => {
      llmProcessor.enhancedProcessor.cache = undefined;

      const stats = llmProcessor.getStats();

      expect(stats.cacheSize).toBe(0);
      expect(stats.maxCacheSize).toBe(1000);
    });
  });
});
