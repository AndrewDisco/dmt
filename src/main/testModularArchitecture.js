// Test the modular architecture
const DatabaseManager = require('./modules/database/DatabaseManager');
const FileWatcher = require('./modules/filewatch/FileWatcher');
const ProcessingQueue = require('./modules/queue/ProcessingQueue');
const FileParser = require('./modules/parsing/FileParser');
const LLMProcessor = require('./modules/llm/LLMProcessor');
const VLMProcessor = require('./modules/vlm/VLMProcessor');
const ScoringModule = require('./modules/scoring/ScoringModule');

async function testModularArchitecture() {
  try {
    console.log('Testing modular architecture...');
    
    // Test database manager
    console.log('Testing database manager...');
    const dbManager = new DatabaseManager();
    const db = dbManager.initialize();
    console.log('Database manager initialized successfully');
    
    // Test file watcher
    console.log('Testing file watcher...');
    const fileWatcher = new FileWatcher();
    console.log('File watcher initialized successfully');
    
    // Test processing queue
    console.log('Testing processing queue...');
    const processingQueue = new ProcessingQueue(db);
    console.log('Processing queue initialized successfully');
    
    // Test file parser
    console.log('Testing file parser...');
    const fileParser = new FileParser();
    console.log('File parser initialized successfully');
    
    // Test LLM processor
    console.log('Testing LLM processor...');
    const llmProcessor = new LLMProcessor(null); // Pass null for now
    console.log('LLM processor initialized successfully');
    
    // Test VLM processor
    console.log('Testing VLM processor...');
    const vlmProcessor = new VLMProcessor(null); // Pass null for now
    console.log('VLM processor initialized successfully');
    
    // Test scoring module
    console.log('Testing scoring module...');
    const scoringModule = new ScoringModule();
    console.log('Scoring module initialized successfully');
    
    console.log('All modules initialized successfully!');
    console.log('Modular architecture test completed successfully');
    
  } catch (error) {
    console.error('Error testing modular architecture:', error);
  }
}

// Run the test
testModularArchitecture();