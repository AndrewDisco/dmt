// Mock the Electron app object for testing
const mockApp = {
  getPath: (name) => {
    if (name === 'userData') {
      return '/tmp/dmt-test';
    }
    return '/tmp';
  }
};

// Temporarily replace the app object in utils
const originalRequire = require;
const utilsPath = require.resolve('./utils');
delete require.cache[utilsPath];
const utils = require('./utils');

// Test database integration
async function testDatabaseIntegration() {
  try {
    console.log('Testing database integration...');
    
    // Initialize database
    const { initializeDatabase } = require('./database');
    const db = initializeDatabase();
    console.log('Database initialized successfully');
    
    // Test adding a file record
    const filePath = '/home/dipankar/Documents/test.txt';
    const testData = {
      hash: 'abc123',
      size: 1024,
      processingStatus: 'completed',
      qualityScore: 0.85,
      summary: 'Test file summary',
      fileType: 'text',
      processingMethod: 'llm',
      textLength: 100,
      chunkCount: 1,
      pageCount: 1
    };
    
    console.log('Saving test file record...');
    
    // Test saving a file record
    const { saveFileProcessingRecord } = require('./database');
    const fileId = await saveFileProcessingRecord(db, filePath, testData);
    console.log(`Saved file record with ID: ${fileId}`);
    
    // Test retrieving a file record
    console.log('Retrieving test file record...');
    const { getFileProcessingRecord } = require('./database');
    const retrievedRecord = await getFileProcessingRecord(db, filePath);
    console.log('Retrieved file record:', retrievedRecord);
    
    console.log('Database integration test completed successfully');
  } catch (error) {
    console.error('Error in database integration test:', error);
  }
}

// Run the test
testDatabaseIntegration();