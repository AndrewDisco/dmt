// Scoring module - Updated to use Enhanced Scoring Module
const EnhancedScoringModule = require('./EnhancedScoringModule');

/**
 * ScoringModule - Legacy compatibility wrapper
 *
 * This class maintains backward compatibility while providing access to
 * the Enhanced Scoring Module with real text quality metrics implementation.
 */
class ScoringModule {
  constructor() {
    console.log('ScoringModule: Initializing Enhanced Scoring Module');
    this.enhancedScoring = new EnhancedScoringModule();
  }

  /**
   * Calculate comprehensive scores for a file
   * Now uses the Enhanced Scoring Module for real analysis
   */
  async calculateFileScores(fileData, llmResults = null) {
    try {
      // Use the enhanced scoring module for real metrics
      const scores = await this.enhancedScoring.calculateFileScores(fileData, llmResults);

      // Return with backward compatibility format
      return {
        perplexity: scores.perplexity,
        readability: scores.readability?.readabilityScore || 0.5,
        coherence: scores.coherence,
        overallQuality: scores.overallQuality,
        // Enhanced metrics
        enhanced: {
          readabilityMetrics: scores.readability,
          lexicalDiversity: scores.lexicalDiversity,
          syntacticComplexity: scores.syntacticComplexity,
          informationDensity: scores.informationDensity,
          sentiment: scores.sentiment,
          llmQuality: scores.llmQuality,
          llmValue: scores.llmValue,
          valueComponents: scores.valueComponents
        }
      };
    } catch (error) {
      console.error('Error calculating file scores:', error);
      return this.getDefaultScores();
    }
  }

  /**
   * Calculate perplexity score for text
   */
  async calculatePerplexity(text, llmResults = null) {
    try {
      return await this.enhancedScoring.calculatePerplexity(text, llmResults);
    } catch (error) {
      console.error('Error calculating perplexity:', error);
      return 500;
    }
  }

  /**
   * Calculate readability score for text
   */
  async calculateReadability(text) {
    try {
      const metrics = this.enhancedScoring.calculateReadabilityMetrics(text);
      return metrics.readabilityScore;
    } catch (error) {
      console.error('Error calculating readability:', error);
      return 0.5;
    }
  }

  /**
   * Calculate coherence score for text
   */
  async calculateCoherence(text) {
    try {
      return this.enhancedScoring.calculateCoherence(text);
    } catch (error) {
      console.error('Error calculating coherence:', error);
      return 0.5;
    }
  }

  /**
   * Calculate overall quality score combining multiple metrics
   */
  async calculateOverallQuality(text, llmResults = null) {
    try {
      const fileData = { content: text };
      const scores = await this.enhancedScoring.calculateFileScores(fileData, llmResults);
      return scores.overallQuality;
    } catch (error) {
      console.error('Error calculating overall quality:', error);
      return 0.5;
    }
  }

  /**
   * Get default scores for error cases
   */
  getDefaultScores() {
    return {
      perplexity: 500,
      readability: 0.5,
      coherence: 0.5,
      overallQuality: 0.5,
      enhanced: {
        readabilityMetrics: {
          fleschReadingEase: 50,
          fleschKincaidGrade: 8,
          readabilityScore: 0.5
        },
        lexicalDiversity: 0.5,
        syntacticComplexity: 0.5,
        informationDensity: 0.5,
        sentiment: { score: 0, polarity: 'neutral', magnitude: 0 }
      }
    };
  }

  /**
   * Clear the scoring cache
   */
  clearCache() {
    if (this.enhancedScoring && this.enhancedScoring.cache) {
      this.enhancedScoring.cache.clear();
    }
  }

  /**
   * Get scoring statistics
   */
  getStats() {
    if (this.enhancedScoring && this.enhancedScoring.cache) {
      return {
        cacheSize: this.enhancedScoring.cache.size,
        maxCacheSize: this.enhancedScoring.cacheMaxSize || 500
      };
    }
    return { cacheSize: 0, maxCacheSize: 500 };
  }
}

module.exports = ScoringModule;
