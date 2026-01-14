// VLM processing module - Updated to use Enhanced VLM Processor
const EnhancedVLMProcessor = require('./EnhancedVLMProcessor');

/**
 * VLMProcessor - Legacy compatibility wrapper
 *
 * This class maintains backward compatibility while providing access to
 * the new Enhanced VLM Processor with real vision-language model capabilities.
 */
class VLMProcessor {
  constructor(options = {}) {
    console.log('⚠️ VLMProcessor: Initializing Enhanced VLM with real model support');
    const { llamaInstance = null, vlmInstance = null, onStatus = null } = options || {};
    // Create enhanced processor instead of using placeholder
    this.enhancedProcessor = new EnhancedVLMProcessor({ llamaInstance, onStatus });
    this.vlmInstance = vlmInstance; // Keep for compatibility
  }

  isReady() {
    return !!(this.enhancedProcessor && this.enhancedProcessor.isInitialized);
  }

  /**
   * Process an image file with real VLM capabilities
   * Now uses the Enhanced VLM Processor with LFM2-VL-450M model
   */
  async processFile(fileData) {
    try {
      console.log(`🖼️ Processing image file with Enhanced VLM: ${fileData.filepath}`);

      // Use the enhanced processor for real VLM analysis
      const result = await this.enhancedProcessor.processFile(fileData);

      // Transform result to match legacy format for backward compatibility
      return {
        qualityScore: result.qualityScore,
        valueScore: result.valueScore || result.qualityScore, // Fallback for legacy
        summary: result.summary,
        metadata: {
          method: 'enhanced-vlm',
          modelUsed: 'LFM2-VL-450M',
          fileType: 'image',
          processingTime: result.metadata.processingTime,
          imageType: result.imageType,
          hasText: result.hasText
        },
        // Include enhanced data for new integrations
        enhanced: {
          contentAnalysis: result.contentAnalysis,
          qualityAssessment: result.qualityAssessment,
          valueEvaluation: result.valueEvaluation,
          textContent: result.textContent,
          technicalAnalysis: result.technicalAnalysis,
          qualityMetrics: result.qualityMetrics,
          valueMetrics: result.valueMetrics
        }
      };
    } catch (error) {
      console.error(`❌ Error processing image file with Enhanced VLM ${fileData.filepath}:`, error);

      // Fallback to basic response if VLM fails
      return {
        qualityScore: 0.5,
        valueScore: 0.5,
        summary: `Enhanced VLM processing failed: ${error.message}`,
        metadata: {
          method: 'enhanced-vlm-fallback',
          fileType: 'image',
          processingTime: 0,
          error: error.message
        }
      };
    }
  }

  /**
   * Get processing statistics from enhanced processor
   */
  getStats() {
    return this.enhancedProcessor.getStats();
  }

  /**
   * Clear processing cache
   */
  clearCache() {
    return this.enhancedProcessor.clearCache();
  }

  /**
   * Dispose of resources
   */
  async dispose() {
    if (this.enhancedProcessor) {
      await this.enhancedProcessor.dispose();
    }
  }
}

module.exports = VLMProcessor;
