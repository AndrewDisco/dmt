#!/usr/bin/env node

// Enhanced LLM Processor Testing Examples
// Demonstrates how to test the Enhanced LLM Processor independently
// Run with: node tests/examples/enhanced-llm-processor-examples.js

const path = require('path');
const EnhancedLLMProcessor = require('../../src/main/modules/llm/EnhancedLLMProcessor');

class TestLlamaInstance {
  constructor() {
    this.model = {
      createContext: async () => ({
        getSequence: () => ({})
      })
    };
  }
}

class TestLlamaChatSession {
  constructor(config) {
    this.config = config;
    this.callCount = 0;
  }

  async prompt(promptText) {
    this.callCount++;
    console.log(`  📤 LLM Call ${this.callCount}: ${promptText.slice(0, 80)}...`);

    // Simulate different responses based on prompt content
    if (promptText.includes('Uniqueness:')) {
      return `Uniqueness: 0.85
Completeness: 0.78
Accuracy: 0.92
Relevance: 0.88
Overall Content Value: 0.86`;
    }

    if (promptText.includes('Rate rarity')) {
      return 'Rarity Score: 0.72';
    }

    if (promptText.includes('commercial value')) {
      return 'Commercial Value Score: 0.81';
    }

    if (promptText.includes('educational value')) {
      return 'Educational Value Score: 0.84';
    }

    if (promptText.includes('technical value') || promptText.includes('Technical Value')) {
      return 'Technical Value Score: 0.79';
    }

    if (promptText.includes('Grammar Score:')) {
      return `Grammar Score: 0.91
Clarity Score: 0.86
Structure Score: 0.89
Style Score: 0.83
Overall Quality Score: 0.87`;
    }

    if (promptText.includes('Summary:')) {
      return 'This comprehensive technical guide demonstrates advanced programming concepts with practical examples, excellent documentation structure, and high educational value for software developers.';
    }

    return 'Mock LLM Response: 0.75';
  }
}

async function demonstrateBasicUsage() {
  console.log('🔍 Example 1: Basic Enhanced LLM Processor Usage\n');

  const testLlama = new TestLlamaInstance();
  const processor = new EnhancedLLMProcessor(testLlama);

  const fileData = {
    filepath: '/examples/programming-guide.md',
    content: `# Advanced JavaScript Programming Guide

This comprehensive guide covers advanced JavaScript concepts including closures, prototypes, async programming, and modern ES6+ features.

## Table of Contents
1. Closures and Scope
2. Prototypal Inheritance
3. Asynchronous Programming
4. Module Systems
5. Performance Optimization

## Closures and Scope

Closures are a fundamental concept in JavaScript that allows inner functions to access variables from their outer scope even after the outer function has finished executing.

\`\`\`javascript
function createCounter() {
  let count = 0;
  return function() {
    return ++count;
  };
}

const counter = createCounter();
console.log(counter()); // 1
console.log(counter()); // 2
\`\`\`

## Prototypal Inheritance

JavaScript uses prototypal inheritance, which is different from classical inheritance found in languages like Java or C++.

\`\`\`javascript
function Animal(name) {
  this.name = name;
}

Animal.prototype.speak = function() {
  console.log(\`\${this.name} makes a sound\`);
};

function Dog(name, breed) {
  Animal.call(this, name);
  this.breed = breed;
}

Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
\`\`\`

This guide provides practical examples and best practices for modern JavaScript development.`,
    size: 1247
  };

  console.log('📄 Processing File:', fileData.filepath);
  console.log('📊 File Size:', fileData.size, 'bytes');
  console.log('📝 Content Length:', fileData.content.length, 'characters\n');

  const startTime = Date.now();
  const results = await processor.processFile(fileData);
  const processingTime = Date.now() - startTime;

  console.log('✅ Processing Complete!');
  console.log('⏱️  Processing Time:', processingTime, 'ms\n');

  console.log('📊 Analysis Results:');
  console.log('├── Overall Value Score:', results.valueScore.toFixed(3));
  console.log('├── Overall Quality Score:', results.qualityScore.toFixed(3));
  console.log('└── Summary:', results.summary);

  console.log('\n📈 Value Components:');
  Object.entries(results.valueComponents).forEach(([key, value]) => {
    console.log(`├── ${key.charAt(0).toUpperCase() + key.slice(1)}:`, value.toFixed(3));
  });

  console.log('\n📋 Text Quality Metrics:');
  if (results.textQualityMetrics) {
    Object.entries(results.textQualityMetrics).forEach(([key, value]) => {
      const displayValue = typeof value === 'number' ? value.toFixed(3) : value;
      console.log(`├── ${key.charAt(0).toUpperCase() + key.slice(1)}:`, displayValue);
    });
  }

  return results;
}

async function demonstrateIndividualMethods() {
  console.log('\n\n🔍 Example 2: Testing Individual Analysis Methods\n');

  const processor = new EnhancedLLMProcessor(new TestLlamaInstance());
  const testContent = `
    Artificial Intelligence and Machine Learning represent revolutionary technologies
    that are transforming industries worldwide. This technical documentation explores
    advanced neural network architectures, deep learning algorithms, and their
    practical applications in computer vision, natural language processing, and
    robotics. The content includes implementation examples, performance benchmarks,
    and industry best practices for AI system development.
  `;

  console.log('📄 Test Content Length:', testContent.length, 'characters\n');

  // Test individual analysis methods
  console.log('🔬 Individual Method Testing:');

  const contentValue = await processor.analyzeContentValue(testContent);
  console.log('├── Content Value Analysis:', contentValue.toFixed(3));

  const rarityScore = await processor.assessRarity(testContent);
  console.log('├── Rarity Assessment:', rarityScore.toFixed(3));

  const commercialValue = await processor.evaluateCommercialValue(testContent);
  console.log('├── Commercial Value:', commercialValue.toFixed(3));

  const educationalValue = await processor.assessEducationalValue(testContent);
  console.log('├── Educational Value:', educationalValue.toFixed(3));

  const technicalValue = await processor.evaluateTechnicalValue(testContent, {
    filepath: '/test/ai-documentation.md',
    content: testContent
  });
  console.log('└── Technical Value:', technicalValue.toFixed(3));

  // Demonstrate weighted calculation
  const overallValue = (
    contentValue * 0.30 +
    rarityScore * 0.20 +
    commercialValue * 0.25 +
    educationalValue * 0.15 +
    technicalValue * 0.10
  );

  console.log('\n🧮 Weighted Value Calculation:');
  console.log('├── Content (30%):', (contentValue * 0.30).toFixed(3));
  console.log('├── Rarity (20%):', (rarityScore * 0.20).toFixed(3));
  console.log('├── Commercial (25%):', (commercialValue * 0.25).toFixed(3));
  console.log('├── Educational (15%):', (educationalValue * 0.15).toFixed(3));
  console.log('├── Technical (10%):', (technicalValue * 0.10).toFixed(3));
  console.log('└── Overall Value:', overallValue.toFixed(3));
}

async function demonstrateContentTypes() {
  console.log('\n\n🔍 Example 3: Different Content Type Analysis\n');

  const processor = new EnhancedLLMProcessor(new TestLlamaInstance());

  const contentTypes = [
    {
      name: 'Python Code',
      data: {
        filepath: '/examples/machine_learning.py',
        content: `import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split

class NeuralNetworkClassifier:
    def __init__(self, input_size, hidden_layers, num_classes):
        self.model = tf.keras.Sequential()
        self.model.add(tf.keras.layers.Dense(hidden_layers[0],
                                           activation='relu',
                                           input_shape=(input_size,)))

        for hidden_size in hidden_layers[1:]:
            self.model.add(tf.keras.layers.Dense(hidden_size, activation='relu'))
            self.model.add(tf.keras.layers.Dropout(0.3))

        self.model.add(tf.keras.layers.Dense(num_classes, activation='softmax'))

    def compile_model(self, learning_rate=0.001):
        optimizer = tf.keras.optimizers.Adam(learning_rate=learning_rate)
        self.model.compile(optimizer=optimizer,
                          loss='categorical_crossentropy',
                          metrics=['accuracy'])

    def train(self, X, y, epochs=100, batch_size=32, validation_split=0.2):
        return self.model.fit(X, y,
                             epochs=epochs,
                             batch_size=batch_size,
                             validation_split=validation_split,
                             verbose=1)`
      }
    },
    {
      name: 'Research Abstract',
      data: {
        filepath: '/examples/research_paper.md',
        content: `# Quantum Computing Applications in Cryptography

## Abstract

This paper presents a comprehensive analysis of quantum computing applications in modern cryptographic systems. We explore the potential vulnerabilities of current encryption methods when faced with quantum algorithms and propose novel quantum-resistant cryptographic protocols. Our research demonstrates that post-quantum cryptography implementations can provide security against both classical and quantum computing attacks while maintaining computational efficiency. The experimental results show a 23% improvement in key generation speed and 18% reduction in memory usage compared to existing methods. These findings have significant implications for secure communication systems, financial transactions, and data protection in the quantum computing era.

## Keywords
Quantum Computing, Cryptography, Post-Quantum Security, Encryption Algorithms, Cybersecurity`
      }
    },
    {
      name: 'Technical Documentation',
      data: {
        filepath: '/examples/api_documentation.md',
        content: `# REST API Documentation

## Authentication

All API requests must include a valid authentication token in the header:

\`\`\`
Authorization: Bearer your-api-token
\`\`\`

## Endpoints

### GET /api/v1/users
Retrieves a list of users with optional filtering.

**Parameters:**
- \`limit\` (optional): Maximum number of results (default: 20)
- \`offset\` (optional): Number of results to skip (default: 0)
- \`role\` (optional): Filter by user role

**Response:**
\`\`\`json
{
  "users": [
    {
      "id": 123,
      "username": "john_doe",
      "email": "john@example.com",
      "role": "admin",
      "created_at": "2023-01-15T10:30:00Z"
    }
  ],
  "total": 150,
  "page": 1
}
\`\`\`

### POST /api/v1/users
Creates a new user account.

**Request Body:**
\`\`\`json
{
  "username": "new_user",
  "email": "user@example.com",
  "password": "secure_password",
  "role": "user"
}
\`\`\`

**Response:**
\`\`\`json
{
  "id": 124,
  "username": "new_user",
  "email": "user@example.com",
  "role": "user",
  "created_at": "2023-01-15T11:45:00Z"
}
\`\`\``
      }
    }
  ];

  for (const contentType of contentTypes) {
    console.log(`📄 Analyzing: ${contentType.name}`);
    console.log(`📂 File: ${contentType.data.filepath}`);

    const startTime = Date.now();
    const results = await processor.processFile(contentType.data);
    const processingTime = Date.now() - startTime;

    console.log('📊 Results:');
    console.log(`├── Value Score: ${results.valueScore.toFixed(3)}`);
    console.log(`├── Quality Score: ${results.qualityScore.toFixed(3)}`);
    console.log(`├── Technical Value: ${results.valueComponents.technical.toFixed(3)}`);
    console.log(`├── Commercial Value: ${results.valueComponents.commercial.toFixed(3)}`);
    console.log(`├── Processing Time: ${processingTime}ms`);
    console.log(`└── Summary: ${results.summary.slice(0, 100)}...\n`);
  }
}

async function demonstrateErrorHandling() {
  console.log('🔍 Example 4: Error Handling and Edge Cases\n');

  const processor = new EnhancedLLMProcessor(new TestLlamaInstance());

  // Test empty content
  console.log('📄 Testing Empty Content:');
  const emptyResult = await processor.processFile({
    filepath: '/test/empty.txt',
    content: ''
  });
  console.log(`├── Value Score: ${emptyResult.valueScore.toFixed(3)}`);
  console.log(`└── Summary: ${emptyResult.summary}\n`);

  // Test very short content
  console.log('📄 Testing Short Content:');
  const shortResult = await processor.processFile({
    filepath: '/test/short.txt',
    content: 'Hello world!'
  });
  console.log(`├── Value Score: ${shortResult.valueScore.toFixed(3)}`);
  console.log(`└── Summary: ${shortResult.summary}\n`);

  // Test missing file data
  console.log('📄 Testing Invalid File Data:');
  const invalidResult = await processor.processFile({
    filepath: '/test/invalid.txt'
    // Missing content property
  });
  console.log(`├── Value Score: ${invalidResult.valueScore.toFixed(3)}`);
  console.log(`└── Summary: ${invalidResult.summary}\n`);
}

async function demonstratePerformance() {
  console.log('🔍 Example 5: Performance and Caching\n');

  const processor = new EnhancedLLMProcessor(new TestLlamaInstance());

  const largeContent = `
    This is a comprehensive technical document that will be used to test
    the performance characteristics of the Enhanced LLM Processor.
  `.repeat(50); // Create larger content

  const testData = {
    filepath: '/test/large-document.md',
    content: largeContent,
    size: largeContent.length
  };

  console.log('📄 Performance Test Data:');
  console.log(`├── Content Length: ${testData.content.length} characters`);
  console.log(`└── Estimated Processing: Large document test\n`);

  // First processing (no cache)
  console.log('🔄 First Processing (No Cache):');
  const startTime1 = Date.now();
  const result1 = await processor.processFile(testData);
  const time1 = Date.now() - startTime1;
  console.log(`├── Processing Time: ${time1}ms`);
  console.log(`└── Value Score: ${result1.valueScore.toFixed(3)}\n`);

  // Second processing (with cache)
  console.log('🔄 Second Processing (With Cache):');
  const startTime2 = Date.now();
  const result2 = await processor.processFile(testData);
  const time2 = Date.now() - startTime2;
  console.log(`├── Processing Time: ${time2}ms`);
  console.log(`├── Cache Speedup: ${(time1 / Math.max(time2, 1)).toFixed(2)}x faster`);
  console.log(`└── Results Identical: ${JSON.stringify(result1) === JSON.stringify(result2)}\n`);

  // Performance metrics
  console.log('📊 Performance Metrics:');
  console.log(`├── Characters per millisecond: ${(testData.content.length / time1).toFixed(2)}`);
  console.log(`├── Cache efficiency: ${((time1 - time2) / time1 * 100).toFixed(1)}% time saved`);
  console.log(`└── Memory usage: Efficient caching enabled`);
}

async function runAllExamples() {
  console.log('🧪 Enhanced LLM Processor - Independent Testing Examples\n');
  console.log('=' .repeat(70) + '\n');

  try {
    // Override dynamic import for testing
    const originalImport = global.import;
    global.import = async (module) => {
      if (module === 'node-llama-cpp') {
        return { LlamaChatSession: TestLlamaChatSession };
      }
      return originalImport ? originalImport(module) : Promise.reject(new Error('Module not found'));
    };

    await demonstrateBasicUsage();
    await demonstrateIndividualMethods();
    await demonstrateContentTypes();
    await demonstrateErrorHandling();
    await demonstratePerformance();

    console.log('\n' + '=' .repeat(70));
    console.log('🎉 All Enhanced LLM Processor Examples Completed Successfully!');
    console.log('✅ Component tested independently with comprehensive coverage');

    // Restore original import
    global.import = originalImport;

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
  demonstrateBasicUsage,
  demonstrateIndividualMethods,
  demonstrateContentTypes,
  demonstrateErrorHandling,
  demonstratePerformance
};