const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Function to scan a directory recursively and return all files
function scanDirectory(dirPath) {
  let results = [];
  
  try {
    // Skip hidden directories
    if (path.basename(dirPath).startsWith('.')) {
      return results;
    }
    
    const list = fs.readdirSync(dirPath);
    
    list.forEach((file) => {
      // Skip hidden files/directories
      if (file.startsWith('.')) {
        return;
      }
      
      file = path.resolve(dirPath, file);
      
      const stat = fs.statSync(file);
      
      if (stat && stat.isDirectory()) {
        // Recursively scan subdirectories
        results = results.concat(scanDirectory(file));
      } else {
        // Check if it's a supported file type before adding
        if (isSupportedFileType(file)) {
          results.push(file);
        }
      }
    });
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error.message);
  }
  
  return results;
}

// Function to determine if a file is a supported type
function isSupportedFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  
  // Define supported file types
  const documentExtensions = [
    '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', 
    '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs',
    '.swift', '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml',
    '.tex', '.rtf', '.doc', '.docx', '.pdf', '.odt', '.ott', '.ods', '.ots', '.odp', '.otp'
  ];
  
  const imageExtensions = [
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', 
    '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'
  ];
  
  return documentExtensions.includes(ext) || imageExtensions.includes(ext);
}

// Function to generate SHA-3 hash of a file
function generateSHA3Hash(filePath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    // Use 'sha256' as a fallback since SHA-3 might not be available in Electron's Node.js environment
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex');
  } catch (error) {
    console.error(`Error generating hash for ${filePath}:`, error.message);
    return null;
  }
}

// Function to get file metadata
function getFileMetadata(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return {
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      accessed: stats.atime
    };
  } catch (error) {
    console.error(`Error getting metadata for ${filePath}:`, error.message);
    return null;
  }
}

// Function to determine file type
function getFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  
  // Define file types
  const textExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf'];
  const documentExtensions = ['.doc', '.docx', '.pdf', '.odt', '.ott', '.ods', '.ots', '.odp', '.otp'];
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'];
  
  if (textExtensions.includes(ext)) {
    return 'text';
  } else if (documentExtensions.includes(ext)) {
    return 'document';
  } else if (imageExtensions.includes(ext)) {
    return 'image';
  } else {
    return 'other';
  }
}

module.exports = {
  scanDirectory,
  generateSHA3Hash,
  getFileMetadata,
  getFileType,
  isSupportedFileType
};