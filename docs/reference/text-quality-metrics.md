# Text Quality Metrics

## Overview

The Text Quality Metrics system provides comprehensive analysis of textual content using both traditional NLP techniques and advanced LLM-based assessment. This multi-layered approach ensures accurate, nuanced evaluation of text quality across multiple dimensions.

## Core Metrics

### 1. **Perplexity** (Lower is Better)
Measures how well a language model predicts the text, indicating naturalness and quality.

#### **Calculation:**
```javascript
// Using LLM token probabilities
perplexity = Math.exp(-logProbabilitySum / tokenCount)

// Normalized score (0-1, where 1 is best quality)
normalizedPerplexity = 1 - Math.min(perplexity / maxPerplexity, 1)
```

#### **Implementation:**
```javascript
async calculatePerplexity(text, llmInstance) {
  const tokens = await this.tokenize(text);
  let logProbSum = 0;

  for (let i = 1; i < tokens.length; i++) {
    const context = tokens.slice(0, i);
    const nextToken = tokens[i];
    const probability = await llmInstance.getTokenProbability(context, nextToken);
    logProbSum += Math.log(probability);
  }

  return Math.exp(-logProbSum / tokens.length);
}
```

#### **Quality Ranges:**
- **Excellent** (< 50): Natural, fluent text
- **Good** (50-100): Well-written with minor issues
- **Fair** (100-200): Readable but may have awkward phrasing
- **Poor** (200-500): Difficult to read, unnatural language
- **Very Poor** (> 500): Incoherent or machine-generated text

### 2. **Readability Indices**

#### **Flesch-Kincaid Grade Level:**
```javascript
gradeLevel = 0.39 * (totalWords / totalSentences) + 11.8 * (totalSyllables / totalWords) - 15.59
```

#### **Flesch Reading Ease:**
```javascript
fleschScore = 206.835 - 1.015 * (totalWords / totalSentences) - 84.6 * (totalSyllables / totalWords)
```
- **90-100**: Very Easy (5th grade)
- **80-90**: Easy (6th grade)
- **70-80**: Fairly Easy (7th grade)
- **60-70**: Standard (8th-9th grade)
- **50-60**: Fairly Difficult (10th-12th grade)
- **30-50**: Difficult (College level)
- **0-30**: Very Difficult (Graduate level)

#### **SMOG Readability Formula:**
```javascript
smogGrade = 1.043 * Math.sqrt(complexWords * (30 / totalSentences)) + 3.1291
```

#### **Coleman-Liau Index:**
```javascript
colemanLiau = 0.0588 * L - 0.296 * S - 15.8
// L = average letters per 100 words
// S = average sentences per 100 words
```

### 3. **Coherence Analysis**

#### **Semantic Coherence:**
Uses LLM embeddings to measure semantic consistency between sentences.

```javascript
async calculateSemanticCoherence(sentences, llmInstance) {
  const embeddings = await Promise.all(
    sentences.map(sentence => llmInstance.getEmbedding(sentence))
  );

  let coherenceSum = 0;
  let pairCount = 0;

  for (let i = 0; i < embeddings.length - 1; i++) {
    for (let j = i + 1; j < embeddings.length; j++) {
      coherenceSum += this.cosineSimilarity(embeddings[i], embeddings[j]);
      pairCount++;
    }
  }

  return coherenceSum / pairCount;
}
```

#### **Lexical Coherence:**
Measures repetition and consistency of vocabulary usage.

```javascript
calculateLexicalCoherence(text) {
  const words = this.extractWords(text);
  const uniqueWords = new Set(words);
  const typeTokenRatio = uniqueWords.size / words.length;

  // Calculate lexical chains and repetition patterns
  const lexicalChains = this.identifyLexicalChains(words);
  const coherenceScore = this.evaluateChainStrength(lexicalChains);

  return coherenceScore;
}
```

### 4. **Advanced Quality Metrics**

#### **Information Density:**
Measures the amount of meaningful information per unit of text.

```javascript
calculateInformationDensity(text) {
  const entities = this.extractNamedEntities(text);
  const concepts = this.extractKeyConcepts(text);
  const facts = this.extractFactualStatements(text);

  const totalWords = this.countWords(text);
  const informationUnits = entities.length + concepts.length + facts.length;

  return informationUnits / totalWords;
}
```

#### **Sentiment Analysis:**
Evaluates emotional tone and bias in text.

```javascript
async analyzeSentiment(text, llmInstance) {
  const prompt = `Analyze the sentiment and emotional tone of this text.
  Rate from -1 (very negative) to +1 (very positive), and identify bias.

  Text: ${text.substring(0, 1000)}

  Sentiment Score:
  Bias Level (0-1):
  Emotional Tone:`;

  const response = await llmInstance.prompt(prompt);
  return this.parseSentimentResponse(response);
}
```

#### **Lexical Diversity:**
Measures vocabulary richness and variety.

```javascript
calculateLexicalDiversity(text) {
  const words = this.extractWords(text);
  const uniqueWords = new Set(words);

  // Type-Token Ratio
  const ttr = uniqueWords.size / words.length;

  // Moving Average Type-Token Ratio (MATTR)
  const windowSize = 100;
  let mattr = 0;
  for (let i = 0; i <= words.length - windowSize; i++) {
    const window = words.slice(i, i + windowSize);
    const windowUnique = new Set(window);
    mattr += windowUnique.size / windowSize;
  }
  mattr /= (words.length - windowSize + 1);

  return { ttr, mattr };
}
```

#### **Syntactic Complexity:**
Analyzes sentence structure complexity.

```javascript
calculateSyntacticComplexity(text) {
  const sentences = this.splitIntoSentences(text);

  let complexitySum = 0;
  sentences.forEach(sentence => {
    const clauses = this.identifyClauses(sentence);
    const dependencyDepth = this.calculateDependencyDepth(sentence);
    const sentenceComplexity = (clauses.length * 0.6) + (dependencyDepth * 0.4);
    complexitySum += sentenceComplexity;
  });

  return complexitySum / sentences.length;
}
```

## LLM-Enhanced Quality Assessment

### **Holistic Quality Evaluation:**
```javascript
async evaluateOverallQuality(text, llmInstance) {
  const prompt = `Evaluate the overall quality of this text across multiple dimensions:

  1. Grammar and Language Usage (0-1)
  2. Clarity and Comprehension (0-1)
  3. Structure and Organization (0-1)
  4. Content Quality and Depth (0-1)
  5. Style and Tone Appropriateness (0-1)

  Text: ${text.substring(0, 2000)}

  Provide scores for each dimension and an overall quality score.

  Grammar Score:
  Clarity Score:
  Structure Score:
  Content Score:
  Style Score:
  Overall Quality Score:`;

  const response = await llmInstance.prompt(prompt);
  return this.parseQualityScores(response);
}
```

### **Content-Specific Analysis:**
```javascript
async analyzeContentType(text, contentType, llmInstance) {
  const prompts = {
    academic: `Evaluate this academic text for scholarly quality, citation accuracy, and research rigor.`,
    creative: `Assess this creative writing for originality, narrative flow, and artistic merit.`,
    technical: `Analyze this technical document for accuracy, completeness, and clarity of instruction.`,
    business: `Evaluate this business content for professionalism, persuasiveness, and market relevance.`
  };

  const specificPrompt = prompts[contentType] || prompts.technical;
  // Implementation continues...
}
```

## Quality Score Aggregation

### **Weighted Composite Score:**
```javascript
calculateCompositeQuality(metrics) {
  const weights = {
    perplexity: 0.25,        // Language naturalness
    readability: 0.20,       // Accessibility
    coherence: 0.20,         // Logical flow
    informationDensity: 0.15, // Content richness
    sentiment: 0.10,         // Emotional appropriateness
    lexicalDiversity: 0.10   // Vocabulary richness
  };

  let compositeScore = 0;
  Object.keys(weights).forEach(metric => {
    compositeScore += metrics[metric] * weights[metric];
  });

  return Math.max(0, Math.min(1, compositeScore));
}
```

### **Confidence Scoring:**
```javascript
calculateConfidence(metrics, textLength) {
  // Confidence decreases for very short or very long texts
  const lengthFactor = this.calculateLengthConfidence(textLength);

  // Confidence increases when multiple metrics agree
  const agreementFactor = this.calculateMetricAgreement(metrics);

  // Confidence affected by metric reliability
  const reliabilityFactor = this.calculateMetricReliability(metrics);

  return lengthFactor * agreementFactor * reliabilityFactor;
}
```

## Implementation Architecture

### **TextQualityAnalyzer Class:**
```javascript
class TextQualityAnalyzer {
  constructor(llmInstance, config = {}) {
    this.llmInstance = llmInstance;
    this.config = config;
    this.cache = new Map();
    this.nlpProcessor = new NLPProcessor();
  }

  async analyzeText(text, options = {}) {
    const cacheKey = this.generateCacheKey(text, options);
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const metrics = await this.calculateAllMetrics(text, options);
    const compositeScore = this.calculateCompositeQuality(metrics);
    const confidence = this.calculateConfidence(metrics, text.length);

    const result = {
      metrics,
      compositeScore,
      confidence,
      timestamp: Date.now(),
      textLength: text.length
    };

    this.cache.set(cacheKey, result);
    return result;
  }

  async calculateAllMetrics(text, options) {
    return {
      perplexity: await this.calculatePerplexity(text),
      readability: this.calculateReadabilityMetrics(text),
      coherence: await this.calculateCoherence(text),
      informationDensity: this.calculateInformationDensity(text),
      sentiment: await this.analyzeSentiment(text),
      lexicalDiversity: this.calculateLexicalDiversity(text),
      syntacticComplexity: this.calculateSyntacticComplexity(text),
      llmQuality: await this.evaluateOverallQuality(text)
    };
  }
}
```

### **Database Schema for Quality Metrics:**
```sql
CREATE TABLE text_quality_metrics (
  id INTEGER PRIMARY KEY,
  file_id INTEGER REFERENCES files(id),

  -- Core metrics
  perplexity REAL,
  flesch_reading_ease REAL,
  flesch_kincaid_grade REAL,
  smog_grade REAL,
  coleman_liau_index REAL,

  -- Advanced metrics
  semantic_coherence REAL,
  lexical_coherence REAL,
  information_density REAL,
  sentiment_score REAL,
  bias_level REAL,
  lexical_diversity REAL,
  syntactic_complexity REAL,

  -- LLM-based assessments
  llm_grammar_score REAL,
  llm_clarity_score REAL,
  llm_structure_score REAL,
  llm_content_score REAL,
  llm_style_score REAL,
  llm_overall_score REAL,

  -- Composite scores
  composite_quality REAL,
  confidence_score REAL,

  -- Metadata
  text_length INTEGER,
  analysis_timestamp DATETIME,
  model_version TEXT
);
```

## Performance Optimization

### **Chunked Processing:**
```javascript
async processLargeText(text, chunkSize = 2000) {
  const chunks = this.splitIntoChunks(text, chunkSize);
  const chunkResults = await Promise.all(
    chunks.map(chunk => this.analyzeText(chunk))
  );

  return this.aggregateChunkResults(chunkResults);
}
```

### **Caching Strategy:**
```javascript
class QualityMetricsCache {
  constructor(maxSize = 1000) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  generateKey(text, options) {
    const textHash = this.hashText(text);
    const optionsHash = this.hashObject(options);
    return `${textHash}_${optionsHash}`;
  }

  set(key, value) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }
}
```

## Quality Thresholds and Classifications

### **Quality Tiers:**
```javascript
const QUALITY_TIERS = {
  EXCEPTIONAL: { min: 0.9, label: 'Exceptional Quality' },
  HIGH: { min: 0.8, label: 'High Quality' },
  GOOD: { min: 0.7, label: 'Good Quality' },
  AVERAGE: { min: 0.5, label: 'Average Quality' },
  BELOW_AVERAGE: { min: 0.3, label: 'Below Average' },
  POOR: { min: 0.0, label: 'Poor Quality' }
};
```

### **Content Type Adaptations:**
```javascript
const CONTENT_TYPE_WEIGHTS = {
  academic: {
    perplexity: 0.3,
    coherence: 0.25,
    informationDensity: 0.25,
    readability: 0.2
  },
  creative: {
    sentiment: 0.3,
    lexicalDiversity: 0.25,
    coherence: 0.25,
    perplexity: 0.2
  },
  technical: {
    clarity: 0.3,
    structure: 0.25,
    accuracy: 0.25,
    readability: 0.2
  }
};
```

---

This comprehensive text quality metrics system provides detailed, multi-dimensional analysis of textual content, enabling precise quality assessment for various content types and use cases.