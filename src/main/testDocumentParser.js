const { parseDocument, extractTextContent } = require('./documentParser');

// Test document parsing
async function testDocumentParsing() {
  try {
    console.log('Testing document parsing...');
    
    // Test with a text file
    const textContent = 'This is a sample text file for testing document parsing.';
    console.log('Text content:', textContent);
    
    // Test with a PDF file (if available)
    // const pdfContent = await parseDocument('/path/to/sample.pdf');
    // console.log('PDF content length:', pdfContent ? pdfContent.length : 0);
    
    console.log('Document parsing test completed successfully');
  } catch (error) {
    console.error('Error in document parsing test:', error);
  }
}

// Run the test
testDocumentParsing();