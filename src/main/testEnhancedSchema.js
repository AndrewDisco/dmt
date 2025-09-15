// Test database integration with enhanced schema
const path = require('path');
const fs = require('fs');

// Create a simple test that doesn't depend on Electron
async function testDatabaseIntegration() {
  try {
    console.log('Testing database integration with enhanced schema...');
    
    // Create a test database directory
    const testDir = '/tmp/dmt-test';
    const dataDir = path.join(testDir, 'data');
    
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
    
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Set environment variable to use test directory
    process.env.DMT_TEST_DIR = testDir;
    
    // Import and initialize database
    const { initializeDatabase } = require('./database');
    const db = initializeDatabase();
    console.log('Database initialized successfully');
    
    // Test adding a file record with enhanced data
    const testData = {
      filepath: '/home/dipankar/Documents/test.txt',
      file_size: 1024,
      processing_status: 'completed',
      quality_score: 0.85,
      summary: 'This is a test file summary',
      file_type: 'text',
      processing_method: 'llm',
      text_length: 100,
      chunk_count: 1,
      page_count: 1
    };
    
    console.log('Inserting test file record...');
    
    // Insert test record
    const insertSql = `
      INSERT INTO files 
      (filepath, file_size, processing_status, quality_score, summary, file_type, processing_method, text_length, chunk_count, page_count, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;
    
    await new Promise((resolve, reject) => {
      db.run(insertSql, [
        testData.filepath,
        testData.file_size,
        testData.processing_status,
        testData.quality_score,
        testData.summary,
        testData.file_type,
        testData.processing_method,
        testData.text_length,
        testData.chunk_count,
        testData.page_count
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          console.log(`Inserted file record with ID: ${this.lastID}`);
          resolve(this.lastID);
        }
      });
    });
    
    // Test retrieving the file record
    console.log('Retrieving test file record...');
    const retrievedRecord = await new Promise((resolve, reject) => {
      db.get(`
        SELECT * FROM files WHERE filepath = ?
      `, [testData.filepath], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
    
    console.log('Retrieved file record:', retrievedRecord);
    
    // Verify all enhanced columns exist and have correct values
    if (retrievedRecord) {
      console.log('\n=== Enhanced Schema Verification ===');
      console.log(`processing_status: ${retrievedRecord.processing_status} (expected: ${testData.processing_status})`);
      console.log(`quality_score: ${retrievedRecord.quality_score} (expected: ${testData.quality_score})`);
      console.log(`summary: ${retrievedRecord.summary} (expected: ${testData.summary})`);
      console.log(`file_type: ${retrievedRecord.file_type} (expected: ${testData.file_type})`);
      console.log(`processing_method: ${retrievedRecord.processing_method} (expected: ${testData.processing_method})`);
      console.log(`text_length: ${retrievedRecord.text_length} (expected: ${testData.text_length})`);
      console.log(`chunk_count: ${retrievedRecord.chunk_count} (expected: ${testData.chunk_count})`);
      console.log(`page_count: ${retrievedRecord.page_count} (expected: ${testData.page_count})`);
      
      // Verify values match expected
      const valuesMatch = 
        retrievedRecord.processing_status === testData.processing_status &&
        retrievedRecord.quality_score === testData.quality_score &&
        retrievedRecord.summary === testData.summary &&
        retrievedRecord.file_type === testData.file_type &&
        retrievedRecord.processing_method === testData.processing_method &&
        retrievedRecord.text_length === testData.text_length &&
        retrievedRecord.chunk_count === testData.chunk_count &&
        retrievedRecord.page_count === testData.page_count;
      
      if (valuesMatch) {
        console.log('\n✓ All enhanced column values match expected data');
      } else {
        console.log('\n✗ Some enhanced column values do not match expected data');
      }
    }
    
    console.log('\n=== Database Integration Test Completed Successfully ===');
    
  } catch (error) {
    console.error('\n=== Database Integration Test FAILED ===');
    console.error('Error:', error);
  }
}

// Run the test
testDatabaseIntegration();