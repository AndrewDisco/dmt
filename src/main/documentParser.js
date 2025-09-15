const fs = require('fs');
const path = require('path');

// Function to parse text from different file types
async function parseDocument(filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    
    // Handle different file types
    switch (ext) {
      case '.txt':
      case '.md':
      case '.csv':
      case '.json':
      case '.xml':
      case '.html':
      case '.htm':
      case '.css':
      case '.js':
      case '.ts':
      case '.py':
      case '.java':
      case '.c':
      case '.cpp':
      case '.h':
      case '.hpp':
      case '.cs':
      case '.php':
      case '.rb':
      case '.go':
      case '.rs':
      case '.swift':
      case '.kt':
      case '.scala':
      case '.pl':
      case '.sh':
      case '.bat':
      case '.ps1':
      case '.sql':
      case '.yaml':
      case '.yml':
      case '.tex':
      case '.rtf':
        // Text-based files
        return fs.readFileSync(filePath, 'utf8');
      
      case '.pdf':
        // For PDF files, use pdf-parse
        try {
          const pdfParse = require('pdf-parse');
          const dataBuffer = fs.readFileSync(filePath);
          const pdfData = await pdfParse(dataBuffer);
          return pdfData.text;
        } catch (pdfError) {
          console.error(`Error parsing PDF file ${filePath}:`, pdfError.message);
          // Fallback to basic file info
          const stats = fs.statSync(filePath);
          return `PDF file: ${path.basename(filePath)}\nSize: ${stats.size} bytes`;
        }
      
      case '.docx':
        // For Word documents, use mammoth
        try {
          const mammoth = require('mammoth');
          const result = await mammoth.extractRawText({ path: filePath });
          return result.value;
        } catch (docxError) {
          console.error(`Error parsing DOCX file ${filePath}:`, docxError.message);
          // Fallback to basic file info
          const stats = fs.statSync(filePath);
          return `Word document: ${path.basename(filePath)}\nSize: ${stats.size} bytes`;
        }
      
      case '.doc':
        // For older Word documents, we can't parse them directly
        // Return basic file info
        const stats = fs.statSync(filePath);
        return `Word document (legacy format): ${path.basename(filePath)}\nSize: ${stats.size} bytes`;
      
      case '.odt':
        // For OpenDocument Text files, we would need a specific library
        // For now, return basic file info
        const odtStats = fs.statSync(filePath);
        return `ODT document: ${path.basename(filePath)}\nSize: ${odtStats.size} bytes`;
      
      default:
        // For unsupported file types, return basic file info
        const defaultStats = fs.statSync(filePath);
        return `File: ${path.basename(filePath)}\nSize: ${defaultStats.size} bytes\nType: ${ext}`;
    }
  } catch (error) {
    console.error(`Error parsing document ${filePath}:`, error.message);
    return `Error parsing document: ${path.basename(filePath)}`;
  }
}

// Function to extract text content from a file
async function extractTextContent(filePath) {
  try {
    const content = await parseDocument(filePath);
    
    // If content is already text, return it
    if (typeof content === 'string') {
      return content;
    }
    
    // If content is an object (from libraries that return objects), convert to string
    return JSON.stringify(content, null, 2);
  } catch (error) {
    console.error(`Error extracting text content from ${filePath}:`, error.message);
    return `Error extracting content from: ${path.basename(filePath)}`;
  }
}

module.exports = {
  parseDocument,
  extractTextContent
};