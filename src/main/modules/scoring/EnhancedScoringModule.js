// Enhanced scoring module with real text quality metrics implementation
const crypto = require('crypto');
const { Cache, Quality, QualityWeights } = require('../constants');

class EnhancedScoringModule {
  constructor() {
    this.cache = new Map();
    this.cacheMaxSize = Cache.SCORING_MAX_SIZE;
  }

  // Calculate comprehensive scores for a file
  async calculateFileScores(fileData, llmResults = null) {
    try {
      const content = fileData.content || '';

      if (!content || content.length === 0) {
        return this.getDefaultScores();
      }

      // Generate cache key
      const cacheKey = this.generateCacheKey(content);
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      console.log('Calculating enhanced quality metrics...');

      // Calculate all metrics
      const metrics = {
        // Traditional readability metrics
        readability: this.calculateReadabilityMetrics(content),

        // Advanced text analysis
        perplexity: await this.calculatePerplexity(content, llmResults),
        coherence: this.calculateCoherence(content),
        lexicalDiversity: this.calculateLexicalDiversity(content),
        syntacticComplexity: this.calculateSyntacticComplexity(content),
        informationDensity: this.calculateInformationDensity(content),
        sentiment: this.analyzeSentiment(content),

        // Composite scores
        overallQuality: 0 // Will be calculated after individual metrics
      };

      // Calculate composite quality score
      metrics.overallQuality = this.calculateCompositeQuality(metrics);

      // Add LLM-based scores if available
      if (llmResults && llmResults.textQualityMetrics) {
        metrics.llmQuality = llmResults.textQualityMetrics;
        metrics.llmValue = llmResults.valueScore;
        metrics.valueComponents = llmResults.valueComponents;
      }

      // Cache results
      this.cacheResult(cacheKey, metrics);

      return metrics;

    } catch (error) {
      console.error('Error calculating enhanced file scores:', error);
      return this.getDefaultScores();
    }
  }

  // Calculate readability metrics
  calculateReadabilityMetrics(text) {
    const words = this.extractWords(text);
    const sentences = this.splitIntoSentences(text);
    const syllables = this.countSyllables(words);

    if (words.length === 0 || sentences.length === 0) {
      return {
        fleschReadingEase: 50,
        fleschKincaidGrade: 8,
        smogGrade: 8,
        colemanLiauIndex: 8,
        readabilityScore: 0.5
      };
    }

    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    // Flesch Reading Ease
    const fleschReadingEase = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);

    // Flesch-Kincaid Grade Level
    const fleschKincaidGrade = (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59;

    // SMOG Readability Formula (simplified)
    const complexWords = this.countComplexWords(words);
    const smogGrade = complexWords > 0 ?
      1.043 * Math.sqrt(complexWords * (30 / sentences.length)) + 3.1291 : 8;

    // Coleman-Liau Index
    const avgLettersPer100Words = (this.countLetters(text) / words.length) * 100;
    const avgSentencesPer100Words = (sentences.length / words.length) * 100;
    const colemanLiauIndex = (0.0588 * avgLettersPer100Words) - (0.296 * avgSentencesPer100Words) - 15.8;

    // Normalize to 0-1 scale (higher is better readability)
    const readabilityScore = this.normalizeReadability(fleschReadingEase);

    return {
      fleschReadingEase: Math.max(0, Math.min(100, fleschReadingEase)),
      fleschKincaidGrade: Math.max(0, fleschKincaidGrade),
      smogGrade: Math.max(0, smogGrade),
      colemanLiauIndex: Math.max(0, colemanLiauIndex),
      readabilityScore
    };
  }

  // Calculate perplexity estimate
  async calculatePerplexity(text, llmResults = null) {
    try {
      // If we have LLM results, use them for more accurate perplexity
      if (llmResults && llmResults.textQualityMetrics && llmResults.textQualityMetrics.overallQuality) {
        // Convert quality score to perplexity-like metric (lower is better)
        const qualityScore = llmResults.textQualityMetrics.overallQuality;
        return Math.max(10, 1000 * (1 - qualityScore));
      }

      // Estimate perplexity using statistical methods
      const words = this.extractWords(text);
      if (words.length === 0) return 500;

      // Calculate word frequency distribution
      const wordFreq = new Map();
      words.forEach(word => {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      });

      // Calculate entropy-based perplexity estimate
      let entropy = 0;
      const totalWords = words.length;

      for (const [word, freq] of wordFreq) {
        const probability = freq / totalWords;
        entropy -= probability * Math.log2(probability);
      }

      // Convert entropy to perplexity-like score
      const estimatedPerplexity = Math.pow(2, entropy);

      // Normalize to reasonable range (10-1000)
      return Math.max(10, Math.min(1000, estimatedPerplexity * 10));

    } catch (error) {
      console.error('Error calculating perplexity:', error);
      return 500;
    }
  }

  // Calculate text coherence
  calculateCoherence(text) {
    try {
      const sentences = this.splitIntoSentences(text);
      if (sentences.length < 2) return 0.5;

      // Lexical coherence - measure word overlap between sentences
      let coherenceSum = 0;
      let comparisons = 0;

      for (let i = 0; i < sentences.length - 1; i++) {
        for (let j = i + 1; j < Math.min(i + 3, sentences.length); j++) {
          const similarity = this.calculateLexicalSimilarity(sentences[i], sentences[j]);
          coherenceSum += similarity;
          comparisons++;
        }
      }

      const lexicalCoherence = comparisons > 0 ? coherenceSum / comparisons : 0.5;

      // Structural coherence - check for transition words and logical flow
      const structuralCoherence = this.calculateStructuralCoherence(sentences);

      // Combine lexical and structural coherence
      return (lexicalCoherence * 0.6) + (structuralCoherence * 0.4);

    } catch (error) {
      console.error('Error calculating coherence:', error);
      return 0.5;
    }
  }

  // Calculate lexical diversity
  calculateLexicalDiversity(text) {
    try {
      const words = this.extractWords(text);
      if (words.length === 0) return 0;

      const uniqueWords = new Set(words.map(word => word.toLowerCase()));

      // Type-Token Ratio (TTR)
      const ttr = uniqueWords.size / words.length;

      // Moving Average Type-Token Ratio (MATTR) for longer texts
      let mattr = ttr;
      if (words.length > 100) {
        const windowSize = Math.min(100, Math.floor(words.length / 10));
        let mattrSum = 0;
        let windowCount = 0;

        for (let i = 0; i <= words.length - windowSize; i += windowSize) {
          const window = words.slice(i, i + windowSize);
          const windowUnique = new Set(window.map(word => word.toLowerCase()));
          mattrSum += windowUnique.size / windowSize;
          windowCount++;
        }

        mattr = windowCount > 0 ? mattrSum / windowCount : ttr;
      }

      // Combine TTR and MATTR
      return (ttr * 0.4) + (mattr * 0.6);

    } catch (error) {
      console.error('Error calculating lexical diversity:', error);
      return 0.5;
    }
  }

  // Calculate syntactic complexity
  calculateSyntacticComplexity(text) {
    try {
      const sentences = this.splitIntoSentences(text);
      if (sentences.length === 0) return 0.5;

      let complexitySum = 0;

      sentences.forEach(sentence => {
        const words = this.extractWords(sentence);
        if (words.length === 0) return;

        // Count clauses (approximated by conjunctions and punctuation)
        const clauseIndicators = /[,;:]|\band\b|\bor\b|\bbut\b|\bif\b|\bwhen\b|\bwhile\b|\bbecause\b|\bthough\b|\balthough\b/gi;
        const clauseCount = (sentence.match(clauseIndicators) || []).length + 1;

        // Count complex sentence structures
        const complexStructures = /\b(which|that|who|whom|whose|where|when)\b/gi;
        const complexCount = (sentence.match(complexStructures) || []).length;

        // Average word length as complexity indicator
        const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / words.length;

        // Sentence length factor
        const lengthFactor = Math.min(words.length / 20, 2); // Normalize around 20 words

        // Calculate sentence complexity
        const sentenceComplexity = (
          (clauseCount / 5) * 0.3 +
          (complexCount / 3) * 0.3 +
          (avgWordLength / 8) * 0.2 +
          (lengthFactor) * 0.2
        );

        complexitySum += Math.min(sentenceComplexity, 1);
      });

      return complexitySum / sentences.length;

    } catch (error) {
      console.error('Error calculating syntactic complexity:', error);
      return 0.5;
    }
  }

  // Calculate information density
  calculateInformationDensity(text) {
    try {
      const words = this.extractWords(text);
      if (words.length === 0) return 0;

      // Count information-rich elements
      const entities = this.extractNamedEntities(text);
      const numbers = this.extractNumbers(text);
      const technicalTerms = this.extractTechnicalTerms(words);
      const properNouns = this.extractProperNouns(words);

      // Count functional vs. content words
      const functionWords = this.countFunctionWords(words);
      const contentWords = words.length - functionWords;

      // Calculate information density score
      const entityDensity = entities.length / words.length;
      const numberDensity = numbers.length / words.length;
      const technicalDensity = technicalTerms.length / words.length;
      const contentWordRatio = contentWords / words.length;

      const informationDensity = (
        entityDensity * 0.3 +
        numberDensity * 0.2 +
        technicalDensity * 0.3 +
        contentWordRatio * 0.2
      );

      return Math.min(informationDensity * 3, 1); // Scale up and cap at 1

    } catch (error) {
      console.error('Error calculating information density:', error);
      return 0.5;
    }
  }

  // Analyze sentiment
  analyzeSentiment(text) {
    try {
      // Simple lexicon-based sentiment analysis
      const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'like', 'best', 'perfect'];
      const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'hate', 'worst', 'dislike', 'poor', 'disappointing'];

      const words = this.extractWords(text).map(word => word.toLowerCase());

      let positiveCount = 0;
      let negativeCount = 0;

      words.forEach(word => {
        if (positiveWords.includes(word)) positiveCount++;
        if (negativeWords.includes(word)) negativeCount++;
      });

      const totalSentimentWords = positiveCount + negativeCount;

      if (totalSentimentWords === 0) {
        return {
          score: 0, // Neutral
          polarity: 'neutral',
          magnitude: 0
        };
      }

      const sentimentScore = (positiveCount - negativeCount) / words.length;
      const magnitude = totalSentimentWords / words.length;

      let polarity = 'neutral';
      if (sentimentScore > 0.01) polarity = 'positive';
      else if (sentimentScore < -0.01) polarity = 'negative';

      return {
        score: Math.max(-1, Math.min(1, sentimentScore * 10)), // Scale to -1 to 1
        polarity,
        magnitude: Math.min(magnitude * 5, 1) // Scale magnitude
      };

    } catch (error) {
      console.error('Error analyzing sentiment:', error);
      return {
        score: 0,
        polarity: 'neutral',
        magnitude: 0
      };
    }
  }

  // Calculate composite quality score
  calculateCompositeQuality(metrics) {
    try {
      const weights = {
        readability: QualityWeights.READABILITY,
        coherence: QualityWeights.COHERENCE,
        lexicalDiversity: QualityWeights.LEXICAL_DIVERSITY,
        syntacticComplexity: QualityWeights.SYNTACTIC_COMPLEXITY,
        informationDensity: QualityWeights.INFORMATION_DENSITY,
        perplexity: QualityWeights.PERPLEXITY // Inverted - lower perplexity is better
      };

      let compositeScore = 0;

      // Readability score (already normalized 0-1)
      compositeScore += (metrics.readability?.readabilityScore || Quality.DEFAULT_SCORE) * weights.readability;

      // Coherence score (0-1)
      compositeScore += (metrics.coherence || Quality.DEFAULT_SCORE) * weights.coherence;

      // Lexical diversity (0-1)
      compositeScore += (metrics.lexicalDiversity || Quality.DEFAULT_SCORE) * weights.lexicalDiversity;

      // Syntactic complexity (0-1, moderate complexity is good)
      const complexityScore = this.normalizeComplexity(metrics.syntacticComplexity || Quality.DEFAULT_SCORE);
      compositeScore += complexityScore * weights.syntacticComplexity;

      // Information density (0-1)
      compositeScore += (metrics.informationDensity || Quality.DEFAULT_SCORE) * weights.informationDensity;

      // Perplexity (inverted and normalized)
      const perplexityScore = this.normalizePerplexity(metrics.perplexity || Quality.DEFAULT_PERPLEXITY);
      compositeScore += perplexityScore * weights.perplexity;

      return Math.max(Quality.MIN_SCORE, Math.min(Quality.MAX_SCORE, compositeScore));

    } catch (error) {
      console.error('Error calculating composite quality:', error);
      return Quality.DEFAULT_SCORE;
    }
  }

  // Helper methods
  extractWords(text) {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }

  splitIntoSentences(text) {
    return text.split(/[.!?]+/)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0);
  }

  countSyllables(words) {
    return words.reduce((total, word) => {
      return total + this.countWordSyllables(word);
    }, 0);
  }

  countWordSyllables(word) {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;

    let syllables = word.match(/[aeiouy]+/g) || [];
    if (word.endsWith('e')) syllables = syllables.slice(0, -1);
    return Math.max(1, syllables.length);
  }

  countComplexWords(words) {
    return words.filter(word => this.countWordSyllables(word) >= 3).length;
  }

  countLetters(text) {
    return text.replace(/[^a-zA-Z]/g, '').length;
  }

  calculateLexicalSimilarity(sentence1, sentence2) {
    const words1 = new Set(this.extractWords(sentence1));
    const words2 = new Set(this.extractWords(sentence2));

    const intersection = new Set([...words1].filter(word => words2.has(word)));
    const union = new Set([...words1, ...words2]);

    return union.size > 0 ? intersection.size / union.size : 0;
  }

  calculateStructuralCoherence(sentences) {
    const transitionWords = [
      'however', 'therefore', 'furthermore', 'moreover', 'additionally',
      'consequently', 'nevertheless', 'nonetheless', 'thus', 'hence',
      'first', 'second', 'finally', 'in conclusion', 'for example'
    ];

    let transitionCount = 0;
    sentences.forEach(sentence => {
      const words = this.extractWords(sentence);
      transitionWords.forEach(transition => {
        if (words.includes(transition)) transitionCount++;
      });
    });

    return Math.min(transitionCount / Math.max(sentences.length / 3, 1), 1);
  }

  extractNamedEntities(text) {
    // Simple named entity extraction (capitalized words)
    const capitalizedWords = text.match(/\b[A-Z][a-z]+\b/g) || [];
    return [...new Set(capitalizedWords)];
  }

  extractNumbers(text) {
    return text.match(/\b\d+(?:\.\d+)?\b/g) || [];
  }

  extractTechnicalTerms(words) {
    // Simple heuristic: words with specific patterns
    return words.filter(word =>
      word.length > 6 &&
      /[A-Z]/.test(word) ||
      word.includes('_') ||
      word.includes('-')
    );
  }

  extractProperNouns(words) {
    // Approximate proper nouns as capitalized words
    return words.filter(word => /^[A-Z]/.test(word));
  }

  countFunctionWords(words) {
    const functionWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during',
      'before', 'after', 'above', 'below', 'between', 'among', 'is', 'are',
      'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
      'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can'
    ]);

    return words.filter(word => functionWords.has(word.toLowerCase())).length;
  }

  // Normalization methods
  normalizeReadability(fleschScore) {
    // Convert Flesch Reading Ease (0-100) to 0-1 scale
    return Math.max(0, Math.min(1, fleschScore / 100));
  }

  normalizeComplexity(complexity) {
    // Optimal complexity is around 0.4-0.6, too simple or too complex is bad
    if (complexity < 0.3) return complexity * 2; // Too simple
    if (complexity > 0.7) return 1 - (complexity - 0.7) * 2; // Too complex
    return 1; // Good complexity range
  }

  normalizePerplexity(perplexity) {
    // Convert perplexity (10-1000) to quality score (0-1)
    return Math.max(0, Math.min(1, (1000 - perplexity) / 990));
  }

  generateCacheKey(content) {
    return crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
  }

  cacheResult(key, result) {
    if (this.cache.size >= this.cacheMaxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, result);
  }

  getDefaultScores() {
    return {
      readability: {
        fleschReadingEase: 50,
        fleschKincaidGrade: 8,
        smogGrade: 8,
        colemanLiauIndex: 8,
        readabilityScore: 0.5
      },
      perplexity: 500,
      coherence: 0.5,
      lexicalDiversity: 0.5,
      syntacticComplexity: 0.5,
      informationDensity: 0.5,
      sentiment: {
        score: 0,
        polarity: 'neutral',
        magnitude: 0
      },
      overallQuality: 0.5
    };
  }
}

module.exports = EnhancedScoringModule;