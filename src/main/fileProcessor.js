/**
 * File Processor Utilities
 *
 * Provides file system scanning and processing utilities.
 */
const fs = require('fs');
const path = require('path');

// Supported file extensions for processing
const SUPPORTED_EXTENSIONS = new Set([
  // Text files
  '.txt', '.md', '.markdown', '.rtf',
  // Documents
  '.pdf', '.doc', '.docx', '.odt',
  // Code files
  '.js', '.ts', '.py', '.java', '.cpp', '.c', '.css', '.html', '.php', '.rb', '.go', '.rs',
  // Data files
  '.json', '.xml', '.yaml', '.yml', '.csv',
  // Images
  '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.svg'
]);

// Directories to ignore
const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.svn',
  '__pycache__',
  '.cache',
  'dist',
  'build',
  '.next',
  '.nuxt',
  'coverage',
  '.nyc_output'
]);

/**
 * Check if a file should be processed based on its extension
 */
function shouldProcessFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return SUPPORTED_EXTENSIONS.has(ext);
}

/**
 * Check if a directory should be scanned
 */
function shouldScanDirectory(dirName) {
  return !IGNORED_DIRS.has(dirName) && !dirName.startsWith('.');
}

/**
 * Scan a directory recursively for processable files
 * @param {string} dirPath - Directory path to scan
 * @param {Object} options - Scan options
 * @param {number} options.maxDepth - Maximum recursion depth (default: 10)
 * @param {number} options.currentDepth - Current recursion depth (internal)
 * @returns {string[]} Array of file paths
 */
function scanDirectory(dirPath, options = {}) {
  const { maxDepth = 10, currentDepth = 0 } = options;
  const files = [];

  if (currentDepth > maxDepth) {
    return files;
  }

  try {
    if (!fs.existsSync(dirPath)) {
      return files;
    }

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        if (shouldScanDirectory(entry.name)) {
          const subFiles = scanDirectory(fullPath, {
            maxDepth,
            currentDepth: currentDepth + 1
          });
          files.push(...subFiles);
        }
      } else if (entry.isFile()) {
        if (shouldProcessFile(fullPath)) {
          files.push(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error.message);
  }

  return files;
}

<<<<<<< HEAD
/**
 * Get file type category based on extension
 */
=======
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

// Function to generate SHA-256 hash of a file
function generateFileHash(filePath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
function getFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  const typeMap = {
    // Text
    '.txt': 'text',
    '.md': 'text',
    '.markdown': 'text',
    '.rtf': 'text',
    // Documents
    '.pdf': 'pdf',
    '.doc': 'document',
    '.docx': 'document',
    '.odt': 'document',
    // Code
    '.js': 'code',
    '.ts': 'code',
    '.py': 'code',
    '.java': 'code',
    '.cpp': 'code',
    '.c': 'code',
    '.css': 'code',
    '.html': 'code',
    '.php': 'code',
    '.rb': 'code',
    '.go': 'code',
    '.rs': 'code',
    // Data
    '.json': 'data',
    '.xml': 'data',
    '.yaml': 'data',
    '.yml': 'data',
    '.csv': 'data',
    // Images
    '.jpg': 'image',
    '.jpeg': 'image',
    '.png': 'image',
    '.gif': 'image',
    '.bmp': 'image',
    '.webp': 'image',
    '.tiff': 'image',
    '.svg': 'image'
  };

  return typeMap[ext] || 'unknown';
}

module.exports = {
  scanDirectory,
<<<<<<< HEAD
  shouldProcessFile,
  shouldScanDirectory,
=======
  generateFileHash,
  getFileMetadata,
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  getFileType,
  SUPPORTED_EXTENSIONS,
  IGNORED_DIRS
};
