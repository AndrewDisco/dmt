const fs = require('fs');
const path = require('path');

// File parsing module
class FileParser {
  constructor() {
    this.maxFileSize = 100 * 1024 * 1024; // 100MB max file size
  }

  // Parse text from different file types
  async parseFile(filePath) {
    try {
      const ext = path.extname(filePath).toLowerCase();
      
      // Check file size
      const stats = fs.statSync(filePath);
      if (stats.size > this.maxFileSize) {
        throw new Error(`File too large: ${stats.size} bytes (max: ${this.maxFileSize} bytes)`);
      }
      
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
          return await this.parseTextFile(filePath);
        
        case '.pdf':
          // PDF files
          return await this.parsePdfFile(filePath);
        
        case '.docx':
          // Word documents
          return await this.parseDocxFile(filePath);
        
        case '.doc':
          // Legacy Word documents
          return await this.parseDocFile(filePath);
        
        case '.odt':
          // OpenDocument Text files
          return await this.parseOdtFile(filePath);
        
        default:
          // For unsupported file types, return basic file info
          return await this.parseGenericFile(filePath);
      }
    } catch (error) {
      console.error(`Error parsing file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse text file
  async parseTextFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      return {
        type: 'text',
        content: content,
        length: content.length,
        encoding: 'utf8'
      };
    } catch (error) {
      console.error(`Error parsing text file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse PDF file
  async parsePdfFile(filePath) {
    try {
      const pdfParse = require('pdf-parse');
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      
      return {
        type: 'pdf',
        content: pdfData.text,
        length: pdfData.text.length,
        pageCount: pdfData.numpages,
        info: pdfData.info
      };
    } catch (error) {
      console.error(`Error parsing PDF file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse Word document (DOCX)
  async parseDocxFile(filePath) {
    try {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      
      return {
        type: 'docx',
        content: result.value,
        length: result.value.length,
        messages: result.messages
      };
    } catch (error) {
      console.error(`Error parsing DOCX file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse legacy Word document (DOC)
  async parseDocFile(filePath) {
    try {
      // For legacy DOC files, we can't parse them directly
      // Return basic file info
      const stats = fs.statSync(filePath);
      
      return {
        type: 'doc',
        content: `Legacy Word document: ${path.basename(filePath)}`,
        length: stats.size,
        info: 'Legacy DOC format - parsing not supported'
      };
    } catch (error) {
      console.error(`Error parsing DOC file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse OpenDocument Text file (ODT)
  async parseOdtFile(filePath) {
    try {
      // For ODT files, we would need a specific library
      // Return basic file info for now
      const stats = fs.statSync(filePath);
      
      return {
        type: 'odt',
        content: `ODT document: ${path.basename(filePath)}`,
        length: stats.size,
        info: 'ODT format - parsing not fully supported'
      };
    } catch (error) {
      console.error(`Error parsing ODT file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Parse generic file
  async parseGenericFile(filePath) {
    try {
      // Return basic file info
      const stats = fs.statSync(filePath);
      
      return {
        type: 'generic',
        content: `File: ${path.basename(filePath)}
Size: ${stats.size} bytes`,
        length: stats.size,
        info: 'Generic file type - content extraction not supported'
      };
    } catch (error) {
      console.error(`Error parsing generic file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Chunk text content for large files
  chunkText(content, chunkSize = 2000) {
    const chunks = [];
    
    for (let i = 0; i < content.length; i += chunkSize) {
      chunks.push(content.substring(i, i + chunkSize));
    }
    
    return chunks;
  }

  // Get file type
  getFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    const textExtensions = [
      '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', 
      '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', 
      '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.pl', 
      '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf'
    ];
    
    const pdfExtensions = ['.pdf'];
    const documentExtensions = ['.doc', '.docx', '.odt'];
    const imageExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', 
      '.webp', '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', 
      '.orf', '.sr2'
    ];
    
    if (textExtensions.includes(ext)) return 'text';
    if (pdfExtensions.includes(ext)) return 'pdf';
    if (documentExtensions.includes(ext)) return 'document';
    if (imageExtensions.includes(ext)) return 'image';
    
    return 'unknown';
  }
}

module.exports = FileParser;