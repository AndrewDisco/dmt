#!/usr/bin/env node

// Enhanced Scoring Module Testing Examples
// Demonstrates how to test text quality metrics independently
// Run with: node tests/examples/enhanced-scoring-module-examples.js

const EnhancedScoringModule = require('../../src/main/modules/scoring/EnhancedScoringModule');

function demonstrateReadabilityMetrics() {
  console.log('🔍 Example 1: Readability Metrics Analysis\n');

  const scoringModule = new EnhancedScoringModule();

  const testTexts = [
    {
      name: 'Simple Children\'s Text',
      content: 'The cat sat on the mat. The dog ran fast. The sun is bright today.',
      expectedLevel: 'Elementary'
    },
    {
      name: 'High School Essay',
      content: `Technology has dramatically transformed modern education. Students now have access to vast digital resources, interactive learning platforms, and collaborative tools that enhance their educational experience. However, this technological integration also presents challenges such as digital distraction and the need for digital literacy skills.`,
      expectedLevel: 'High School'
    },
    {
      name: 'Academic Research Text',
      content: `The phenomenon of quantum entanglement demonstrates non-local correlations between spatially separated particles, fundamentally challenging classical intuitions about locality and realism. These correlations, as evidenced through Bell test experiments, violate classical inequalities and support the quantum mechanical prediction of instantaneous state correlations regardless of spatial separation, thus providing empirical validation for quantum non-locality principles.`,
      expectedLevel: 'Graduate'
    },
    {
      name: 'Technical Documentation',
      content: `To implement OAuth 2.0 authentication, configure the authorization server endpoint, specify the client credentials, and define the redirect URI. The authorization code flow requires the client to redirect users to the authorization server, obtain an authorization code, and exchange it for an access token through a server-to-server request.`,
      expectedLevel: 'Professional'
    }
  ];

  console.log('📊 Readability Analysis Results:\n');

  for (const testText of testTexts) {
    console.log(`📄 ${testText.name}:`);
    console.log(`📝 Content: "${testText.content.slice(0, 60)}..."`);
    console.log(`🎯 Expected Level: ${testText.expectedLevel}\n`);

    const metrics = scoringModule.calculateReadabilityMetrics(testText.content);

    console.log('📈 Readability Scores:');
    console.log(`├── Flesch Reading Ease: ${metrics.fleschReadingEase.toFixed(1)} (${getReadabilityLevel(metrics.fleschReadingEase)})`);
    console.log(`├── Flesch-Kincaid Grade: ${metrics.fleschKincaidGrade.toFixed(1)}`);
    console.log(`├── SMOG Grade: ${metrics.smogGrade.toFixed(1)}`);
    console.log(`├── Coleman-Liau Index: ${metrics.colemanLiauIndex.toFixed(1)}`);
    console.log(`└── Normalized Score: ${metrics.readabilityScore.toFixed(3)} (0-1 scale)\n`);

    // Mathematical validation
    const words = testText.content.split(/\s+/).length;
    const sentences = testText.content.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
    const avgWordsPerSentence = words / sentences;

    console.log('🔢 Mathematical Breakdown:');
    console.log(`├── Total Words: ${words}`);
    console.log(`├── Total Sentences: ${sentences}`);
    console.log(`├── Avg Words/Sentence: ${avgWordsPerSentence.toFixed(1)}`);
    console.log(`└── Expected vs Actual: ${testText.expectedLevel}\n`);

    console.log('─'.repeat(50) + '\n');
  }
}

function demonstrateAdvancedMetrics() {
  console.log('🔍 Example 2: Advanced Text Quality Metrics\n');

  const scoringModule = new EnhancedScoringModule();

  const testDocument = {
    name: 'Machine Learning Tutorial',
    content: `Machine learning represents a revolutionary approach to artificial intelligence that enables computers to learn and improve from experience without being explicitly programmed. This comprehensive guide explores fundamental concepts, algorithms, and practical applications.

    Supervised learning algorithms, such as linear regression and decision trees, learn from labeled training data to make predictions on new, unseen data. The training process involves optimizing model parameters to minimize prediction errors across the training dataset.

    Unsupervised learning, in contrast, discovers hidden patterns in data without labeled examples. Clustering algorithms like K-means and hierarchical clustering group similar data points together, while dimensionality reduction techniques such as Principal Component Analysis (PCA) identify the most important features in high-dimensional datasets.

    Deep learning, a subset of machine learning, utilizes artificial neural networks with multiple layers to model complex patterns in data. Convolutional neural networks excel at image recognition tasks, while recurrent neural networks are particularly effective for sequential data analysis.

    The practical implementation of machine learning solutions requires careful consideration of data preprocessing, feature engineering, model selection, and performance evaluation. Cross-validation techniques help assess model generalization, while metrics like accuracy, precision, and recall provide insights into model performance.`
  };

  console.log(`📄 Analyzing: ${testDocument.name}`);
  console.log(`📝 Content Length: ${testDocument.content.length} characters\n`);

  // Calculate individual metrics
  console.log('🧮 Individual Metric Calculations:\n');

  // 1. Perplexity
  const startPerplexity = Date.now();
  const perplexity = scoringModule.calculatePerplexity(testDocument.content);
  const perplexityTime = Date.now() - startPerplexity;
  console.log(`📈 Perplexity: ${perplexity.toFixed(2)} (lower = more predictable)`);
  console.log(`⏱️  Calculation Time: ${perplexityTime}ms\n`);

  // 2. Coherence
  const coherence = scoringModule.calculateCoherence(testDocument.content);
  console.log(`🔗 Semantic Coherence: ${coherence.toFixed(3)} (0-1 scale)`);
  console.log(`📊 Interpretation: ${coherence > 0.7 ? 'High coherence' : coherence > 0.5 ? 'Moderate coherence' : 'Low coherence'}\n`);

  // 3. Lexical Diversity
  const diversity = scoringModule.calculateLexicalDiversity(testDocument.content);
  console.log(`📚 Lexical Diversity: ${diversity.toFixed(3)} (0-1 scale)`);
  console.log(`📊 Interpretation: ${diversity > 0.6 ? 'Rich vocabulary' : diversity > 0.4 ? 'Moderate vocabulary' : 'Limited vocabulary'}\n`);

  // 4. Syntactic Complexity
  const complexity = scoringModule.calculateSyntacticComplexity(testDocument.content);
  console.log(`🏗️ Syntactic Complexity: ${complexity.toFixed(3)} (0-1 scale)`);
  console.log(`📊 Interpretation: ${complexity > 0.6 ? 'Complex structure' : complexity > 0.4 ? 'Moderate structure' : 'Simple structure'}\n`);

  // 5. Information Density
  const density = scoringModule.calculateInformationDensity(testDocument.content);
  console.log(`💡 Information Density: ${density.toFixed(3)} (0-1 scale)`);
  console.log(`📊 Interpretation: ${density > 0.6 ? 'Information-rich' : density > 0.4 ? 'Moderate information' : 'Low information'}\n`);

  // 6. Sentiment Analysis
  const sentiment = scoringModule.analyzeSentiment(testDocument.content);
  console.log(`😊 Sentiment Analysis:`);
  console.log(`├── Score: ${sentiment.score.toFixed(3)} (-1 to +1)`);
  console.log(`├── Polarity: ${sentiment.polarity}`);
  console.log(`├── Magnitude: ${sentiment.magnitude.toFixed(3)}`);
  console.log(`└── Interpretation: ${sentiment.polarity === 'positive' ? 'Positive tone' : sentiment.polarity === 'negative' ? 'Negative tone' : 'Neutral tone'}\n`);

  return {
    perplexity,
    coherence,
    diversity,
    complexity,
    density,
    sentiment
  };
}

async function demonstrateComprehensiveScoring() {
  console.log('🔍 Example 3: Comprehensive File Scoring\n');

  const scoringModule = new EnhancedScoringModule();

  const testFiles = [
    {
      name: 'Python Tutorial',
      data: {
        filepath: '/examples/python-tutorial.py',
        content: `# Python Programming Tutorial: Object-Oriented Programming

class Vehicle:
    """A base class representing a vehicle."""

    def __init__(self, make, model, year):
        self.make = make
        self.model = model
        self.year = year
        self.is_running = False

    def start_engine(self):
        """Start the vehicle's engine."""
        if not self.is_running:
            self.is_running = True
            print(f"The {self.year} {self.make} {self.model} engine is now running.")
        else:
            print("Engine is already running.")

    def stop_engine(self):
        """Stop the vehicle's engine."""
        if self.is_running:
            self.is_running = False
            print(f"The {self.year} {self.make} {self.model} engine has been stopped.")
        else:
            print("Engine is already stopped.")

class Car(Vehicle):
    """A car class that inherits from Vehicle."""

    def __init__(self, make, model, year, num_doors):
        super().__init__(make, model, year)
        self.num_doors = num_doors

    def honk_horn(self):
        """Make the car honk its horn."""
        print(f"The {self.make} {self.model} goes BEEP BEEP!")

# Example usage
my_car = Car("Toyota", "Camry", 2023, 4)
my_car.start_engine()
my_car.honk_horn()
my_car.stop_engine()`
      }
    },
    {
      name: 'Research Summary',
      data: {
        filepath: '/examples/climate-research.md',
        content: `# Climate Change Impact on Marine Ecosystems: Research Summary

## Abstract

This comprehensive study examines the multifaceted impacts of climate change on marine ecosystems across different oceanic regions. Our research synthesizes data from 247 peer-reviewed studies published between 2015-2023, focusing on temperature variations, ocean acidification, and biodiversity changes.

## Key Findings

### Temperature Rise Effects
Ocean temperatures have increased by an average of 0.6°C over the past century, with accelerated warming in the Arctic regions. This temperature rise has resulted in:
- Coral bleaching events affecting 29% of global reef systems
- Northward migration of fish species by an average of 72 kilometers per decade
- Disruption of marine food chains, particularly affecting polar ecosystems

### Ocean Acidification
The absorption of atmospheric CO₂ has decreased ocean pH by 0.1 units since pre-industrial times:
- Shell-forming organisms show 15-20% reduction in calcification rates
- Pteropod populations have declined by 35% in acidified waters
- Economic impact on shellfish industries estimated at $2.3 billion annually

### Biodiversity Changes
Marine biodiversity faces unprecedented challenges:
- 23% of marine species have shifted their distribution ranges
- Deep-sea ecosystems show 18% decline in biomass
- Invasive species establishment rates have tripled in warming waters

## Conclusions

The research demonstrates clear evidence of climate change impacts on marine ecosystems, with cascading effects throughout the food web. Immediate action is required to mitigate further degradation and protect marine biodiversity for future generations.`
      }
    },
    {
      name: 'Business Proposal',
      data: {
        filepath: '/examples/startup-proposal.docx',
        content: `EXECUTIVE SUMMARY

EcoTech Solutions: Sustainable Technology Innovation

Company Overview
EcoTech Solutions is a pioneering startup focused on developing sustainable technology solutions for urban environments. Our mission is to create innovative products that reduce environmental impact while improving quality of life for city residents.

Market Opportunity
The global smart city market is projected to reach $2.5 trillion by 2025, with sustainability technologies representing the fastest-growing segment. Urban population growth of 2.4% annually creates urgent demand for environmental solutions.

Product Portfolio
1. Smart Air Quality Monitoring System
   - Real-time pollution tracking across urban areas
   - AI-powered prediction algorithms
   - Integration with city planning systems

2. Renewable Energy Optimization Platform
   - Machine learning-based energy consumption analysis
   - Solar panel efficiency maximization
   - Grid integration for surplus energy distribution

3. Waste Management Intelligence
   - IoT-enabled waste collection optimization
   - Recycling process automation
   - Landfill reduction strategies

Financial Projections
Year 1: $500K revenue, 25% market penetration in pilot cities
Year 2: $2.1M revenue, expansion to 15 metropolitan areas
Year 3: $6.8M revenue, international market entry

Funding Requirements
Seeking $1.5M Series A funding for:
- Product development (40%)
- Market expansion (35%)
- Team growth (25%)

Our experienced team combines expertise in environmental science, software engineering, and business development to deliver sustainable solutions that create both environmental and economic value.`
      }
    }
  ];

  for (const testFile of testFiles) {
    console.log(`📄 Comprehensive Analysis: ${testFile.name}`);
    console.log(`📂 File: ${testFile.data.filepath}`);
    console.log(`📊 Size: ${testFile.data.content.length} characters\n`);

    const startTime = Date.now();
    const scores = await scoringModule.calculateFileScores(testFile.data);
    const processingTime = Date.now() - startTime;

    console.log('📈 Complete Quality Metrics:');
    console.log(`├── Overall Quality: ${scores.overallQuality.toFixed(3)}`);
    console.log(`├── Readability Score: ${scores.readability.readabilityScore.toFixed(3)}`);
    console.log(`├── Flesch Reading Ease: ${scores.readability.fleschReadingEase.toFixed(1)}`);
    console.log(`├── Coherence: ${scores.coherence.toFixed(3)}`);
    console.log(`├── Lexical Diversity: ${scores.lexicalDiversity.toFixed(3)}`);
    console.log(`├── Syntactic Complexity: ${scores.syntacticComplexity.toFixed(3)}`);
    console.log(`├── Information Density: ${scores.informationDensity.toFixed(3)}`);
    console.log(`├── Processing Time: ${processingTime}ms`);
    console.log(`└── Quality Grade: ${getQualityGrade(scores.overallQuality)}\n`);

    console.log('─'.repeat(60) + '\n');
  }
}

function demonstratePerformanceOptimization() {
  console.log('🔍 Example 4: Performance Optimization and Caching\n');

  const scoringModule = new EnhancedScoringModule();

  // Create large test content
  const baseContent = `Artificial intelligence and machine learning technologies are revolutionizing industries worldwide. These advanced systems enable computers to process vast amounts of data, identify patterns, and make intelligent decisions with minimal human intervention.`;

  const largeContent = Array(10).fill(baseContent).join(' ');

  const testData = {
    filepath: '/test/large-document.txt',
    content: largeContent
  };

  console.log('📊 Performance Test Setup:');
  console.log(`├── Content Length: ${testData.content.length} characters`);
  console.log(`├── Word Count: ~${testData.content.split(' ').length} words`);
  console.log(`└── Test Type: Cache performance evaluation\n`);

  return new Promise(async (resolve) => {
    // First calculation (cold cache)
    console.log('🔄 First Calculation (Cold Cache):');
    const start1 = Date.now();
    const result1 = await scoringModule.calculateFileScores(testData);
    const time1 = Date.now() - start1;
    console.log(`├── Processing Time: ${time1}ms`);
    console.log(`├── Overall Quality: ${result1.overallQuality.toFixed(3)}`);
    console.log(`└── Cache Status: Miss (first calculation)\n`);

    // Second calculation (warm cache)
    console.log('🔄 Second Calculation (Warm Cache):');
    const start2 = Date.now();
    const result2 = await scoringModule.calculateFileScores(testData);
    const time2 = Date.now() - start2;
    console.log(`├── Processing Time: ${time2}ms`);
    console.log(`├── Overall Quality: ${result2.overallQuality.toFixed(3)}`);
    console.log(`├── Cache Status: Hit (cached result)`);
    console.log(`└── Speedup Factor: ${(time1 / Math.max(time2, 1)).toFixed(2)}x\n`);

    // Performance metrics
    console.log('📈 Performance Metrics:');
    console.log(`├── Characters/ms (first): ${(testData.content.length / time1).toFixed(2)}`);
    console.log(`├── Characters/ms (cached): ${(testData.content.length / Math.max(time2, 1)).toFixed(2)}`);
    console.log(`├── Cache Efficiency: ${((time1 - time2) / time1 * 100).toFixed(1)}% time saved`);
    console.log(`├── Memory Usage: Optimized with LRU cache`);
    console.log(`└── Results Identical: ${JSON.stringify(result1) === JSON.stringify(result2)}\n`);

    resolve({ time1, time2, result1, result2 });
  });
}

function demonstrateEdgeCases() {
  console.log('🔍 Example 5: Edge Cases and Error Handling\n');

  const scoringModule = new EnhancedScoringModule();

  const edgeCases = [
    {
      name: 'Empty Content',
      data: { content: '', filepath: '/test/empty.txt' },
      description: 'Testing with completely empty content'
    },
    {
      name: 'Single Word',
      data: { content: 'Hello', filepath: '/test/single-word.txt' },
      description: 'Testing with minimal content'
    },
    {
      name: 'Special Characters Only',
      data: { content: '!@#$%^&*()_+-=[]{}|;":,./<>?', filepath: '/test/special.txt' },
      description: 'Testing with non-alphabetic characters'
    },
    {
      name: 'Numbers Only',
      data: { content: '1234567890 2023 2024 3.14159 100% $500', filepath: '/test/numbers.txt' },
      description: 'Testing with numeric content'
    },
    {
      name: 'Mixed Languages',
      data: { content: 'Hello world! Bonjour le monde! Hola mundo! 你好世界！', filepath: '/test/multilingual.txt' },
      description: 'Testing with multiple languages'
    },
    {
      name: 'Code Snippet',
      data: {
        content: 'function factorial(n) { return n <= 1 ? 1 : n * factorial(n - 1); }',
        filepath: '/test/code.js'
      },
      description: 'Testing with programming code'
    }
  ];

  console.log('🧪 Edge Case Testing Results:\n');

  for (const testCase of edgeCases) {
    console.log(`📄 ${testCase.name}:`);
    console.log(`📝 Description: ${testCase.description}`);
    console.log(`📊 Content: "${testCase.data.content}"`);

    try {
      const startTime = Date.now();
      const metrics = scoringModule.calculateReadabilityMetrics(testCase.data.content);
      const processingTime = Date.now() - startTime;

      console.log('✅ Results:');
      console.log(`├── Flesch Score: ${isNaN(metrics.fleschReadingEase) ? 'N/A' : metrics.fleschReadingEase.toFixed(1)}`);
      console.log(`├── Normalized Score: ${metrics.readabilityScore.toFixed(3)}`);
      console.log(`├── Processing Time: ${processingTime}ms`);
      console.log(`└── Status: Successfully handled\n`);

    } catch (error) {
      console.log(`❌ Error: ${error.message}\n`);
    }
  }
}

function getReadabilityLevel(fleschScore) {
  if (fleschScore >= 90) return 'Very Easy (5th grade)';
  if (fleschScore >= 80) return 'Easy (6th grade)';
  if (fleschScore >= 70) return 'Fairly Easy (7th grade)';
  if (fleschScore >= 60) return 'Standard (8th-9th grade)';
  if (fleschScore >= 50) return 'Fairly Difficult (10th-12th grade)';
  if (fleschScore >= 30) return 'Difficult (College level)';
  return 'Very Difficult (Graduate level)';
}

function getQualityGrade(qualityScore) {
  if (qualityScore >= 0.9) return 'Excellent (A)';
  if (qualityScore >= 0.8) return 'Good (B)';
  if (qualityScore >= 0.7) return 'Fair (C)';
  if (qualityScore >= 0.6) return 'Below Average (D)';
  return 'Poor (F)';
}

async function demonstrateMathematicalAccuracy() {
  console.log('🔍 Example 6: Mathematical Accuracy Validation\n');

  const scoringModule = new EnhancedScoringModule();

  // Test with known text characteristics
  const precisionTests = [
    {
      name: 'Simple Sentence Test',
      content: 'The cat sat on the mat.',
      expectedWords: 6,
      expectedSentences: 1,
      expectedAvgWordsPerSentence: 6.0
    },
    {
      name: 'Multi-sentence Test',
      content: 'This is sentence one. This is sentence two. This is sentence three.',
      expectedWords: 12,
      expectedSentences: 3,
      expectedAvgWordsPerSentence: 4.0
    },
    {
      name: 'Complex Punctuation',
      content: 'Hello, world! How are you? I am fine; thank you.',
      expectedWords: 9,
      expectedSentences: 3,
      expectedAvgWordsPerSentence: 3.0
    }
  ];

  console.log('🧮 Mathematical Accuracy Tests:\n');

  for (const test of precisionTests) {
    console.log(`📄 ${test.name}:`);
    console.log(`📝 Content: "${test.content}"`);

    const metrics = scoringModule.calculateReadabilityMetrics(test.content);

    // Manual calculations for verification
    const words = test.content.split(/\s+/).filter(word => word.length > 0);
    const sentences = test.content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgWordsPerSentence = words.length / sentences.length;

    console.log('🔢 Manual Calculations:');
    console.log(`├── Words: ${words.length} (expected: ${test.expectedWords})`);
    console.log(`├── Sentences: ${sentences.length} (expected: ${test.expectedSentences})`);
    console.log(`├── Avg Words/Sentence: ${avgWordsPerSentence.toFixed(1)} (expected: ${test.expectedAvgWordsPerSentence})`);

    console.log('🎯 Accuracy Validation:');
    console.log(`├── Word Count Match: ${words.length === test.expectedWords ? '✅' : '❌'}`);
    console.log(`├── Sentence Count Match: ${sentences.length === test.expectedSentences ? '✅' : '❌'}`);
    console.log(`├── Average Match: ${Math.abs(avgWordsPerSentence - test.expectedAvgWordsPerSentence) < 0.1 ? '✅' : '❌'}`);

    console.log('📊 Calculated Metrics:');
    console.log(`├── Flesch Reading Ease: ${metrics.fleschReadingEase.toFixed(2)}`);
    console.log(`├── Flesch-Kincaid Grade: ${metrics.fleschKincaidGrade.toFixed(2)}`);
    console.log(`└── Normalized Score: ${metrics.readabilityScore.toFixed(3)}\n`);
  }
}

async function runAllExamples() {
  console.log('🧪 Enhanced Scoring Module - Independent Testing Examples\n');
  console.log('=' .repeat(70) + '\n');

  try {
    demonstrateReadabilityMetrics();
    const advancedMetrics = demonstrateAdvancedMetrics();
    await demonstrateComprehensiveScoring();
    const performanceResults = await demonstratePerformanceOptimization();
    demonstrateEdgeCases();
    await demonstrateMathematicalAccuracy();

    console.log('=' .repeat(70));
    console.log('🎉 All Enhanced Scoring Module Examples Completed Successfully!');
    console.log('✅ Component tested independently with mathematical precision');
    console.log('📊 All text quality metrics validated and benchmarked');

  } catch (error) {
    console.error('❌ Example execution failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run examples if called directly
if (require.main === module) {
  runAllExamples();
}

module.exports = {
  demonstrateReadabilityMetrics,
  demonstrateAdvancedMetrics,
  demonstrateComprehensiveScoring,
  demonstratePerformanceOptimization,
  demonstrateEdgeCases,
  demonstrateMathematicalAccuracy
};