// Enhanced LLM processing module with comprehensive value rating and quality metrics
const crypto = require('crypto');
const { Processing, Cache, Quality, ValueWeights } = require('../constants');

class EnhancedLLMProcessor {
  constructor(llamaInstance) {
    this.llamaInstance = llamaInstance;
    this.maxChunkSize = Processing.MAX_CHUNK_SIZE;
    this.maxRecursionDepth = Processing.MAX_RECURSION_DEPTH;
    this.cache = new Map();
    this.cacheMaxSize = Cache.LLM_MAX_SIZE;
  }

  // Main file processing entry point
  async processFile(fileData) {
    try {
      console.log(`Enhanced LLM processing for file: ${fileData.filepath}`);

      const content = fileData.content || '';
      if (!content || content.length === 0) {
        return this.getDefaultResults('No content available');
      }

      // Generate cache key for this content
      const cacheKey = this.generateCacheKey(content, { fullAnalysis: true });
      if (this.cache.has(cacheKey)) {
        console.log('Returning cached LLM analysis');
        return this.cache.get(cacheKey);
      }

      // Comprehensive analysis
      const results = await this.performComprehensiveAnalysis(content, fileData);

      // Cache results
      this.cacheResult(cacheKey, results);

      console.log(`Enhanced LLM processing completed for: ${fileData.filepath}`);
      return results;

    } catch (error) {
      console.error(`Error in enhanced LLM processing for ${fileData.filepath}:`, error);
      return this.getDefaultResults('Processing error occurred');
    }
  }

  // Perform comprehensive content analysis
  async performComprehensiveAnalysis(content, fileData) {
    const startTime = Date.now();

    // Parallel processing of different analysis types
    const analysisPromises = [
      this.analyzeContentValue(content),
      this.assessRarity(content),
      this.evaluateCommercialValue(content),
      this.assessEducationalValue(content),
      this.evaluateTechnicalValue(content, fileData),
      this.analyzeTextQuality(content),
      this.generateComprehensiveSummary(content)
    ];

    const [
      contentValue,
      rarityAssessment,
      commercialValue,
      educationalValue,
      technicalValue,
      textQuality,
      summary
    ] = await Promise.allSettled(analysisPromises);

    // Calculate overall value score
    const valueComponents = {
      content: this.getSettledValue(contentValue, 0.5),
      rarity: this.getSettledValue(rarityAssessment, 0.5),
      commercial: this.getSettledValue(commercialValue, 0.5),
      educational: this.getSettledValue(educationalValue, 0.5),
      technical: this.getSettledValue(technicalValue, 0.5)
    };

    const overallValue = this.calculateOverallValue(valueComponents);
    const processingTime = Date.now() - startTime;

    return {
      // Core scores
      qualityScore: this.getSettledValue(textQuality, 0.5),
      valueScore: overallValue,

      // Value breakdown
      valueComponents,

      // Text quality details
      textQualityMetrics: this.getSettledValue(textQuality, {}),

      // Summary and metadata
      summary: this.getSettledValue(summary, 'Content processed successfully'),

      // Processing metadata
      metadata: {
        method: 'enhanced-llm',
        textLength: content.length,
        processingTime,
        analysisTimestamp: new Date().toISOString(),
        modelVersion: 'enhanced-v1.0'
      }
    };
  }

  // Analyze content value using LLM
  async analyzeContentValue(content) {
    if (!this.llamaInstance) {
      return 0.5;
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Analyze the following content for its intrinsic value. Consider uniqueness, completeness, accuracy, and relevance.

Rate each dimension from 0 to 1:
- Uniqueness (how rare/original is this content):
- Completeness (how comprehensive and complete):
- Accuracy (factual correctness and reliability):
- Relevance (current relevance and usefulness):

Content (first 1500 characters):
${content.substring(0, 1500)}

Provide scores as decimal numbers between 0 and 1:
Uniqueness:
Completeness:
Accuracy:
Relevance:
Overall Content Value: `;

      const response = await session.prompt(prompt);
      return this.parseContentValueResponse(response);

    } catch (error) {
      console.error('Error analyzing content value:', error);
      return 0.5;
    }
  }

  // Assess content rarity
  async assessRarity(content) {
    if (!this.llamaInstance) {
      return 0.5;
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Assess the rarity and uniqueness of this content. Consider how commonly available this type of information is.

Factors to evaluate:
1. How common is this type of content online?
2. Does it contain unique insights or data?
3. Is this information easily available elsewhere?
4. Does it represent specialized knowledge?

Content sample:
${content.substring(0, 1000)}

Rate rarity from 0 (very common) to 1 (extremely rare):
Rarity Score: `;

      const response = await session.prompt(prompt);
      const scoreMatch = response.match(/(?:Rarity Score:|Score:)\s*(\d*\.?\d+)/i);

      if (scoreMatch) {
        const score = parseFloat(scoreMatch[1]);
        return Math.max(0, Math.min(1, score));
      }

      return 0.5;

    } catch (error) {
      console.error('Error assessing rarity:', error);
      return 0.5;
    }
  }

  // Evaluate commercial value
  async evaluateCommercialValue(content) {
    if (!this.llamaInstance) {
      return 0.5;
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Evaluate the commercial potential of this content. Consider market demand, professional quality, and monetization opportunities.

Assessment criteria:
1. Market demand for this type of content
2. Professional quality and presentation
3. Potential for revenue generation
4. Business applications and use cases
5. Competitive advantage it might provide

Content sample:
${content.substring(0, 1000)}

Rate commercial value from 0 (no commercial value) to 1 (high commercial value):
Commercial Value Score: `;

      const response = await session.prompt(prompt);
      const scoreMatch = response.match(/(?:Commercial Value Score:|Score:)\s*(\d*\.?\d+)/i);

      if (scoreMatch) {
        const score = parseFloat(scoreMatch[1]);
        return Math.max(0, Math.min(1, score));
      }

      return 0.5;

    } catch (error) {
      console.error('Error evaluating commercial value:', error);
      return 0.5;
    }
  }

  // Assess educational value
  async assessEducationalValue(content) {
    if (!this.llamaInstance) {
      return 0.5;
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Assess the educational value of this content. Consider learning potential, knowledge transfer effectiveness, and instructional quality.

Evaluation factors:
1. Clarity of explanation and presentation
2. Depth and accuracy of information
3. Learning potential for different skill levels
4. Practical applicability of knowledge
5. Pedagogical effectiveness

Content sample:
${content.substring(0, 1000)}

Rate educational value from 0 (no educational value) to 1 (exceptional educational value):
Educational Value Score: `;

      const response = await session.prompt(prompt);
      const scoreMatch = response.match(/(?:Educational Value Score:|Score:)\s*(\d*\.?\d+)/i);

      if (scoreMatch) {
        const score = parseFloat(scoreMatch[1]);
        return Math.max(0, Math.min(1, score));
      }

      return 0.5;

    } catch (error) {
      console.error('Error assessing educational value:', error);
      return 0.5;
    }
  }

  // Evaluate technical value
  async evaluateTechnicalValue(content, fileData) {
    if (!this.llamaInstance) {
      return 0.5;
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const fileType = this.determineContentType(fileData);
      const prompt = this.getTechnicalValuePrompt(content, fileType);

      const response = await session.prompt(prompt);
      const scoreMatch = response.match(/(?:Technical Value Score:|Score:)\s*(\d*\.?\d+)/i);

      if (scoreMatch) {
        const score = parseFloat(scoreMatch[1]);
        return Math.max(0, Math.min(1, score));
      }

      return 0.5;

    } catch (error) {
      console.error('Error evaluating technical value:', error);
      return 0.5;
    }
  }

  // Analyze text quality with multiple metrics
  async analyzeTextQuality(content) {
    if (!this.llamaInstance) {
      return {
        overallQuality: 0.5,
        grammar: 0.5,
        clarity: 0.5,
        structure: 0.5,
        style: 0.5
      };
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Analyze the quality of this text across multiple dimensions. Rate each from 0 to 1:

1. Grammar and Language Usage: Correct grammar, spelling, and syntax
2. Clarity and Comprehension: How easy it is to understand
3. Structure and Organization: Logical flow and organization
4. Style and Tone: Appropriateness of writing style

Content sample:
${content.substring(0, 1500)}

Provide individual scores:
Grammar Score:
Clarity Score:
Structure Score:
Style Score:
Overall Quality Score: `;

      const response = await session.prompt(prompt);
      return this.parseQualityResponse(response);

    } catch (error) {
      console.error('Error analyzing text quality:', error);
      return {
        overallQuality: 0.5,
        grammar: 0.5,
        clarity: 0.5,
        structure: 0.5,
        style: 0.5
      };
    }
  }

  // Generate comprehensive summary
  async generateComprehensiveSummary(content) {
    if (!this.llamaInstance) {
      return 'Summary not available - LLM not initialized';
    }

    try {
      const { LlamaChatSession } = await import('node-llama-cpp');
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });

      const prompt = `Provide a comprehensive summary of this content in 2-3 sentences. Focus on the main points, key insights, and overall value proposition.

Content:
${content.substring(0, 2000)}

Summary: `;

      const response = await session.prompt(prompt);
      return response.trim();

    } catch (error) {
      console.error('Error generating summary:', error);
      return 'Summary generation failed';
    }
  }

  // Helper methods
  calculateOverallValue(valueComponents) {
    const weights = {
      content: ValueWeights.CONTENT,
      rarity: ValueWeights.RARITY,
      commercial: ValueWeights.COMMERCIAL,
      educational: ValueWeights.EDUCATIONAL,
      technical: ValueWeights.TECHNICAL
    };

    let overallValue = 0;
    Object.keys(weights).forEach(component => {
      overallValue += (valueComponents[component] || Quality.DEFAULT_SCORE) * weights[component];
    });

    return Math.max(Quality.MIN_SCORE, Math.min(Quality.MAX_SCORE, overallValue));
  }

  parseContentValueResponse(response) {
    try {
      const uniquenessMatch = response.match(/Uniqueness:\s*(\d*\.?\d+)/i);
      const completenessMatch = response.match(/Completeness:\s*(\d*\.?\d+)/i);
      const accuracyMatch = response.match(/Accuracy:\s*(\d*\.?\d+)/i);
      const relevanceMatch = response.match(/Relevance:\s*(\d*\.?\d+)/i);
      const overallMatch = response.match(/Overall Content Value:\s*(\d*\.?\d+)/i);

      const uniqueness = uniquenessMatch ? parseFloat(uniquenessMatch[1]) : 0.5;
      const completeness = completenessMatch ? parseFloat(completenessMatch[1]) : 0.5;
      const accuracy = accuracyMatch ? parseFloat(accuracyMatch[1]) : 0.5;
      const relevance = relevanceMatch ? parseFloat(relevanceMatch[1]) : 0.5;

      if (overallMatch) {
        return Math.max(0, Math.min(1, parseFloat(overallMatch[1])));
      }

      // Calculate weighted average if individual scores available
      return (uniqueness * 0.3 + completeness * 0.25 + accuracy * 0.25 + relevance * 0.2);

    } catch (error) {
      console.error('Error parsing content value response:', error);
      return 0.5;
    }
  }

  parseQualityResponse(response) {
    try {
      const grammarMatch = response.match(/Grammar Score:\s*(\d*\.?\d+)/i);
      const clarityMatch = response.match(/Clarity Score:\s*(\d*\.?\d+)/i);
      const structureMatch = response.match(/Structure Score:\s*(\d*\.?\d+)/i);
      const styleMatch = response.match(/Style Score:\s*(\d*\.?\d+)/i);
      const overallMatch = response.match(/Overall Quality Score:\s*(\d*\.?\d+)/i);

      const grammar = grammarMatch ? Math.max(0, Math.min(1, parseFloat(grammarMatch[1]))) : 0.5;
      const clarity = clarityMatch ? Math.max(0, Math.min(1, parseFloat(clarityMatch[1]))) : 0.5;
      const structure = structureMatch ? Math.max(0, Math.min(1, parseFloat(structureMatch[1]))) : 0.5;
      const style = styleMatch ? Math.max(0, Math.min(1, parseFloat(styleMatch[1]))) : 0.5;

      let overallQuality = overallMatch ? Math.max(0, Math.min(1, parseFloat(overallMatch[1]))) : null;

      if (!overallQuality) {
        overallQuality = (grammar + clarity + structure + style) / 4;
      }

      return {
        overallQuality,
        grammar,
        clarity,
        structure,
        style
      };

    } catch (error) {
      console.error('Error parsing quality response:', error);
      return {
        overallQuality: 0.5,
        grammar: 0.5,
        clarity: 0.5,
        structure: 0.5,
        style: 0.5
      };
    }
  }

  getTechnicalValuePrompt(content, fileType) {
    const basePrompt = `Evaluate the technical quality of this ${fileType} content.`;

    const specificPrompts = {
      code: `${basePrompt} Consider code quality, documentation, architecture, and reusability.`,
      document: `${basePrompt} Consider structure, formatting, citations, and professional presentation.`,
      text: `${basePrompt} Consider writing quality, organization, and technical accuracy.`
    };

    const prompt = specificPrompts[fileType] || specificPrompts.text;

    return `${prompt}

Content sample:
${content.substring(0, 1000)}

Rate technical value from 0 (poor technical quality) to 1 (excellent technical quality):
Technical Value Score: `;
  }

  determineContentType(fileData) {
    const filepath = fileData.filepath || '';
    const extension = filepath.split('.').pop()?.toLowerCase();

    const codeExtensions = ['js', 'ts', 'py', 'java', 'cpp', 'c', 'css', 'html', 'php'];
    const documentExtensions = ['pdf', 'doc', 'docx', 'md', 'txt'];

    if (codeExtensions.includes(extension)) return 'code';
    if (documentExtensions.includes(extension)) return 'document';
    return 'text';
  }

  generateCacheKey(content, options = {}) {
    const hash = crypto.createHash('sha256');
    hash.update(content);
    hash.update(JSON.stringify(options));
    return hash.digest('hex').substring(0, 16);
  }

  cacheResult(key, result) {
    if (this.cache.size >= this.cacheMaxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, result);
  }

  getSettledValue(settledPromise, defaultValue) {
    return settledPromise.status === 'fulfilled' ? settledPromise.value : defaultValue;
  }

  getDefaultResults(reason) {
    return {
      qualityScore: 0.5,
      valueScore: 0.5,
      valueComponents: {
        content: 0.5,
        rarity: 0.5,
        commercial: 0.5,
        educational: 0.5,
        technical: 0.5
      },
      textQualityMetrics: {
        overallQuality: 0.5,
        grammar: 0.5,
        clarity: 0.5,
        structure: 0.5,
        style: 0.5
      },
      summary: reason,
      metadata: {
        method: 'enhanced-llm-fallback',
        textLength: 0,
        processingTime: 0,
        analysisTimestamp: new Date().toISOString(),
        modelVersion: 'enhanced-v1.0',
        note: reason
      }
    };
  }
}

module.exports = EnhancedLLMProcessor;