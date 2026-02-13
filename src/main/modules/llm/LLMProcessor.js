// LLM processing module - Updated to use Enhanced LLM Processor
const EnhancedLLMProcessor = require('./EnhancedLLMProcessor');

/**
 * LLMProcessor - Legacy compatibility wrapper
 *
 * This class maintains backward compatibility while providing access to
 * the Enhanced LLM Processor with comprehensive value rating and quality metrics.
 */
class LLMProcessor {
  constructor(llamaInstance) {
    console.log('LLMProcessor: Initializing Enhanced LLM Processor');
    // Create enhanced processor with the llama instance
    this.enhancedProcessor = new EnhancedLLMProcessor(llamaInstance);
    this.llamaInstance = llamaInstance;
  }

  /**
   * Process a file with comprehensive LLM analysis
   * Now uses the Enhanced LLM Processor for real analysis
   */
  async processFile(fileData) {
    try {
<<<<<<< HEAD
      console.log(`Processing file with Enhanced LLM: ${fileData.filepath}`);

      // Use the enhanced processor for real LLM analysis
      const result = await this.enhancedProcessor.processFile(fileData);

      // Return enhanced results with backward compatibility
=======
      console.log(`Processing file with LLM: ${fileData.filepath}`);
      
      const content = fileData.content || '';
      if (!content) {
        return {
          qualityScore: 0.5,
          summary: 'Summary not available',
          metadata: {
            method: 'missing-content'
          }
        };
      }
      
      // Process content based on size
      let qualityScore = 0.5;
      let summary = '';
      let metadata = {};
      
      if (content.length <= this.maxChunkSize) {
        // Small file - process directly
        qualityScore = await this.analyzeTextQuality(content);
        summary = await this.generateSummary(content);
        metadata = {
          method: 'direct',
          textLength: content.length
        };
      } else {
        // Large file - chunk and process recursively
        qualityScore = await this.processLargeText(content);
        summary = await this.generateSummary(content.substring(0, 1000));
        metadata = {
          method: 'chunked',
          textLength: content.length,
          chunkCount: Math.ceil(content.length / this.maxChunkSize)
        };
      }
      
      console.log(`Completed LLM processing for file: ${fileData.filepath} with score: ${qualityScore}`);
      
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      return {
        qualityScore: result.qualityScore,
        valueScore: result.valueScore || result.qualityScore,
        summary: result.summary,
        metadata: {
          method: 'enhanced-llm',
          textLength: result.metadata?.textLength || 0,
          processingTime: result.metadata?.processingTime || 0,
          ...result.metadata
        },
        // Include enhanced data for new integrations
        enhanced: {
          valueComponents: result.valueComponents,
          textQualityMetrics: result.textQualityMetrics
        }
      };
    } catch (error) {
      console.error(`Error processing file with Enhanced LLM ${fileData.filepath}:`, error);

      // Fallback response
      return {
        qualityScore: 0.5,
        valueScore: 0.5,
        summary: `Enhanced LLM processing failed: ${error.message}`,
        metadata: {
          method: 'enhanced-llm-fallback',
          textLength: 0,
          processingTime: 0,
          error: error.message
        }
      };
    }
  }

  /**
   * Analyze text quality using the enhanced processor
   */
  async analyzeTextQuality(text) {
    if (this.enhancedProcessor && this.enhancedProcessor.analyzeTextQuality) {
      return await this.enhancedProcessor.analyzeTextQuality(text);
    }
    return { overallQuality: 0.5 };
  }

  /**
   * Generate summary using the enhanced processor
   */
  async generateSummary(text) {
    if (this.enhancedProcessor && this.enhancedProcessor.generateComprehensiveSummary) {
      return await this.enhancedProcessor.generateComprehensiveSummary(text);
    }
    return 'Summary not available';
  }

  /**
   * Update the llama instance
   */
  setLlamaInstance(llamaInstance) {
    this.llamaInstance = llamaInstance;
    if (this.enhancedProcessor) {
      this.enhancedProcessor.llamaInstance = llamaInstance;
    }
  }

  /**
   * Clear the processing cache
   */
  clearCache() {
    if (this.enhancedProcessor && this.enhancedProcessor.cache) {
      this.enhancedProcessor.cache.clear();
    }
  }

  /**
   * Get processing statistics
   */
  getStats() {
    if (this.enhancedProcessor && this.enhancedProcessor.cache) {
      return {
        cacheSize: this.enhancedProcessor.cache.size,
        maxCacheSize: this.enhancedProcessor.cacheMaxSize || 1000
      };
    }
    return { cacheSize: 0, maxCacheSize: 1000 };
  }
}

module.exports = LLMProcessor;
