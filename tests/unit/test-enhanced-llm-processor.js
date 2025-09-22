#!/usr/bin/env node

// Independent test for Enhanced LLM Processor
// Run with: node tests/unit/test-enhanced-llm-processor.js

const path = require('path');
const EnhancedLLMProcessor = require('../../src/main/modules/llm/EnhancedLLMProcessor');

class MockLlamaInstance {
  constructor() {
    this.model = {
      createContext: async () => ({
        getSequence: () => ({})
      })
    };
  }
}

class MockLlamaChatSession {
  constructor(config) {
    this.config = config;
  }

  async prompt(promptText) {
    // Mock responses based on prompt type
    if (promptText.includes('Uniqueness:')) {
      return `Uniqueness: 0.8
Completeness: 0.7
Accuracy: 0.9
Relevance: 0.8
Overall Content Value: 0.8`;
    }

    if (promptText.includes('Rate rarity')) {
      return 'Rarity Score: 0.6';
    }

    if (promptText.includes('commercial value')) {
      return 'Commercial Value Score: 0.7';
    }

    if (promptText.includes('educational value')) {
      return 'Educational Value Score: 0.8';
    }

    if (promptText.includes('technical value') || promptText.includes('Technical Value')) {
      return 'Technical Value Score: 0.9';
    }

    if (promptText.includes('Grammar Score:')) {
      return `Grammar Score: 0.9
Clarity Score: 0.8
Structure Score: 0.85
Style Score: 0.8
Overall Quality Score: 0.84`;
    }

    if (promptText.includes('Summary:')) {
      return 'This is a comprehensive test document that demonstrates high-quality technical writing with excellent structure and clear explanations.';
    }

    return 'Mock response: 0.75';
  }
}

async function testEnhancedLLMProcessor() {
  console.log('🧪 Testing Enhanced LLM Processor...\n');

  // Mock the dynamic import
  const originalImport = global.import || (() => {
    throw new Error('Dynamic import not supported in test environment');
  });

  // Override dynamic import for testing
  global.import = async (module) => {
    if (module === 'node-llama-cpp') {
      return {
        LlamaChatSession: MockLlamaChatSession
      };
    }
    return originalImport(module);
  };

  try {
    // Initialize processor with mock LLM instance
    const mockLlama = new MockLlamaInstance();
    const processor = new EnhancedLLMProcessor(mockLlama);

    // Test data
    const testFileData = {
      filepath: '/test/sample-document.md',
      content: `# Advanced Machine Learning Techniques

This document explores cutting-edge machine learning algorithms and their applications in modern data science. The content includes detailed explanations of neural network architectures, optimization techniques, and practical implementation strategies.

## Introduction

Machine learning has revolutionized how we approach complex data analysis problems. This comprehensive guide examines various methodologies and provides practical insights for implementation.

## Key Concepts

1. **Deep Learning**: Neural networks with multiple hidden layers
2. **Feature Engineering**: The process of selecting and transforming variables
3. **Model Validation**: Techniques for assessing model performance
4. **Hyperparameter Tuning**: Optimization of model parameters

## Implementation Examples

The following code demonstrates a basic neural network implementation:

\`\`\`python
import tensorflow as tf

def create_model():
    model = tf.keras.Sequential([
        tf.keras.layers.Dense(128, activation='relu'),
        tf.keras.layers.Dropout(0.2),
        tf.keras.layers.Dense(10, activation='softmax')
    ])
    return model
\`\`\`

## Conclusion

This document provides a comprehensive overview of machine learning techniques with practical applications and implementation guidance.`,
      size: 1247
    };

    console.log('📄 Test File Data:');
    console.log(`- Path: ${testFileData.filepath}`);
    console.log(`- Size: ${testFileData.size} bytes`);
    console.log(`- Content Length: ${testFileData.content.length} characters\n`);

    // Test 1: Complete file processing
    console.log('🔍 Test 1: Complete File Processing');
    const startTime = Date.now();
    const results = await processor.processFile(testFileData);
    const processingTime = Date.now() - startTime;

    console.log('✅ Processing Results:');
    console.log(`- Quality Score: ${results.qualityScore}`);
    console.log(`- Value Score: ${results.valueScore}`);
    console.log(`- Processing Time: ${processingTime}ms`);

    // Verify value components
    console.log('\n📊 Value Components:');
    Object.entries(results.valueComponents).forEach(([key, value]) => {
      console.log(`- ${key.charAt(0).toUpperCase() + key.slice(1)}: ${value.toFixed(3)}`);
    });

    // Verify text quality metrics
    console.log('\n📈 Text Quality Metrics:');
    if (results.textQualityMetrics) {
      Object.entries(results.textQualityMetrics).forEach(([key, value]) => {
        console.log(`- ${key.charAt(0).toUpperCase() + key.slice(1)}: ${typeof value === 'number' ? value.toFixed(3) : value}`);
      });
    }

    console.log(`\n📝 Summary: ${results.summary}\n`);

    // Test 2: Individual component testing
    console.log('🔍 Test 2: Individual Component Analysis');

    const contentValue = await processor.analyzeContentValue(testFileData.content);
    console.log(`✅ Content Value: ${contentValue.toFixed(3)}`);

    const rarityScore = await processor.assessRarity(testFileData.content);
    console.log(`✅ Rarity Score: ${rarityScore.toFixed(3)}`);

    const commercialValue = await processor.evaluateCommercialValue(testFileData.content);
    console.log(`✅ Commercial Value: ${commercialValue.toFixed(3)}`);

    const educationalValue = await processor.assessEducationalValue(testFileData.content);
    console.log(`✅ Educational Value: ${educationalValue.toFixed(3)}`);

    const technicalValue = await processor.evaluateTechnicalValue(testFileData.content, testFileData);
    console.log(`✅ Technical Value: ${technicalValue.toFixed(3)}`);

    // Test 3: Cache testing
    console.log('\n🔍 Test 3: Cache Performance');
    const cacheStartTime = Date.now();
    const cachedResults = await processor.processFile(testFileData);
    const cacheTime = Date.now() - cacheStartTime;

    console.log(`✅ Cached Processing Time: ${cacheTime}ms (should be much faster)`);
    console.log(`✅ Cache Hit: ${cacheTime < processingTime / 2 ? 'YES' : 'NO'}`);

    // Test 4: Error handling
    console.log('\n🔍 Test 4: Error Handling');

    const emptyFileData = { filepath: '/test/empty.txt', content: '' };
    const emptyResults = await processor.processFile(emptyFileData);
    console.log(`✅ Empty File Handling: ${emptyResults.summary}`);

    const invalidFileData = { filepath: '/test/invalid.txt' };
    const invalidResults = await processor.processFile(invalidFileData);
    console.log(`✅ Invalid File Handling: ${invalidResults.summary}`);

    // Test 5: Performance metrics
    console.log('\n📊 Performance Metrics:');
    console.log(`- Average Processing Speed: ${(testFileData.content.length / processingTime).toFixed(2)} chars/ms`);
    console.log(`- Cache Efficiency: ${((processingTime - cacheTime) / processingTime * 100).toFixed(1)}% time saved`);
    console.log(`- Value Score Range: 0-1 (Current: ${results.valueScore.toFixed(3)})`);
    console.log(`- Quality Score Range: 0-1 (Current: ${results.qualityScore.toFixed(3)})`);

    console.log('\n🎉 Enhanced LLM Processor Tests Completed Successfully!');
    return true;

  } catch (error) {
    console.error('❌ Test Failed:', error.message);
    console.error(error.stack);
    return false;

  } finally {
    // Restore original import
    global.import = originalImport;
  }
}

// Test different content types
async function testContentTypes() {
  console.log('\n🔍 Testing Different Content Types...\n');

  const processor = new EnhancedLLMProcessor(new MockLlamaInstance());

  const testCases = [
    {
      name: 'Code File',
      data: {
        filepath: '/test/algorithm.py',
        content: `def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)`
      }
    },
    {
      name: 'Research Paper',
      data: {
        filepath: '/test/research.md',
        content: `Abstract: This paper presents a novel approach to quantum computing optimization using machine learning techniques. Our methodology demonstrates significant improvements in computational efficiency compared to traditional algorithms.`
      }
    },
    {
      name: 'Business Document',
      data: {
        filepath: '/test/business-plan.docx',
        content: `Executive Summary: Our innovative SaaS platform targets the growing market for automated data analysis solutions. With projected revenues of $2M in year one, we seek $500K in seed funding to accelerate development and market penetration.`
      }
    }
  ];

  for (const testCase of testCases) {
    console.log(`📄 Testing: ${testCase.name}`);
    const results = await processor.processFile(testCase.data);
    console.log(`- Value Score: ${results.valueScore.toFixed(3)}`);
    console.log(`- Technical Value: ${results.valueComponents.technical.toFixed(3)}`);
    console.log(`- Commercial Value: ${results.valueComponents.commercial.toFixed(3)}\n`);
  }
}

// Run tests
if (require.main === module) {
  (async () => {
    const success = await testEnhancedLLMProcessor();
    await testContentTypes();
    process.exit(success ? 0 : 1);
  })();
}

module.exports = { testEnhancedLLMProcessor };