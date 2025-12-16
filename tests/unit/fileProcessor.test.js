/**
 * Unit tests for fileProcessor utilities
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const {
  scanDirectory,
  shouldProcessFile,
  shouldScanDirectory,
  getFileType,
  SUPPORTED_EXTENSIONS,
  IGNORED_DIRS
} = require('../../src/main/fileProcessor');

describe('fileProcessor utilities', () => {
  let testDir;

  beforeAll(() => {
    // Create a temporary test directory
    testDir = path.join(os.tmpdir(), 'fileProcessor-test-' + Date.now());
    fs.mkdirSync(testDir, { recursive: true });
  });

  afterAll(() => {
    // Cleanup test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('shouldProcessFile', () => {
    it('should return true for supported text files', () => {
      expect(shouldProcessFile('/path/to/file.txt')).toBe(true);
      expect(shouldProcessFile('/path/to/file.md')).toBe(true);
      expect(shouldProcessFile('/path/to/file.markdown')).toBe(true);
    });

    it('should return true for supported code files', () => {
      expect(shouldProcessFile('/path/to/file.js')).toBe(true);
      expect(shouldProcessFile('/path/to/file.ts')).toBe(true);
      expect(shouldProcessFile('/path/to/file.py')).toBe(true);
      expect(shouldProcessFile('/path/to/file.java')).toBe(true);
    });

    it('should return true for supported document files', () => {
      expect(shouldProcessFile('/path/to/file.pdf')).toBe(true);
      expect(shouldProcessFile('/path/to/file.doc')).toBe(true);
      expect(shouldProcessFile('/path/to/file.docx')).toBe(true);
    });

    it('should return true for supported image files', () => {
      expect(shouldProcessFile('/path/to/file.jpg')).toBe(true);
      expect(shouldProcessFile('/path/to/file.jpeg')).toBe(true);
      expect(shouldProcessFile('/path/to/file.png')).toBe(true);
      expect(shouldProcessFile('/path/to/file.gif')).toBe(true);
    });

    it('should return false for unsupported files', () => {
      expect(shouldProcessFile('/path/to/file.exe')).toBe(false);
      expect(shouldProcessFile('/path/to/file.dll')).toBe(false);
      expect(shouldProcessFile('/path/to/file.zip')).toBe(false);
      expect(shouldProcessFile('/path/to/file.unknown')).toBe(false);
    });

    it('should handle case insensitivity', () => {
      expect(shouldProcessFile('/path/to/file.TXT')).toBe(true);
      expect(shouldProcessFile('/path/to/file.JS')).toBe(true);
      expect(shouldProcessFile('/path/to/file.PDF')).toBe(true);
    });
  });

  describe('shouldScanDirectory', () => {
    it('should return false for ignored directories', () => {
      expect(shouldScanDirectory('node_modules')).toBe(false);
      expect(shouldScanDirectory('.git')).toBe(false);
      expect(shouldScanDirectory('__pycache__')).toBe(false);
      expect(shouldScanDirectory('dist')).toBe(false);
      expect(shouldScanDirectory('build')).toBe(false);
    });

    it('should return false for hidden directories', () => {
      expect(shouldScanDirectory('.hidden')).toBe(false);
      expect(shouldScanDirectory('.svn')).toBe(false);
      expect(shouldScanDirectory('.cache')).toBe(false);
    });

    it('should return true for regular directories', () => {
      expect(shouldScanDirectory('src')).toBe(true);
      expect(shouldScanDirectory('lib')).toBe(true);
      expect(shouldScanDirectory('documents')).toBe(true);
      expect(shouldScanDirectory('images')).toBe(true);
    });
  });

  describe('getFileType', () => {
    it('should return correct type for text files', () => {
      expect(getFileType('/path/to/file.txt')).toBe('text');
      expect(getFileType('/path/to/file.md')).toBe('text');
    });

    it('should return correct type for PDF files', () => {
      expect(getFileType('/path/to/file.pdf')).toBe('pdf');
    });

    it('should return correct type for document files', () => {
      expect(getFileType('/path/to/file.doc')).toBe('document');
      expect(getFileType('/path/to/file.docx')).toBe('document');
    });

    it('should return correct type for code files', () => {
      expect(getFileType('/path/to/file.js')).toBe('code');
      expect(getFileType('/path/to/file.py')).toBe('code');
      expect(getFileType('/path/to/file.ts')).toBe('code');
    });

    it('should return correct type for image files', () => {
      expect(getFileType('/path/to/file.jpg')).toBe('image');
      expect(getFileType('/path/to/file.png')).toBe('image');
      expect(getFileType('/path/to/file.gif')).toBe('image');
    });

    it('should return correct type for data files', () => {
      expect(getFileType('/path/to/file.json')).toBe('data');
      expect(getFileType('/path/to/file.xml')).toBe('data');
      expect(getFileType('/path/to/file.yaml')).toBe('data');
    });

    it('should return unknown for unsupported files', () => {
      expect(getFileType('/path/to/file.exe')).toBe('unknown');
      expect(getFileType('/path/to/file.bin')).toBe('unknown');
    });
  });

  describe('scanDirectory', () => {
    beforeEach(() => {
      // Create test file structure
      const subDir = path.join(testDir, 'subdir');
      const nodeModules = path.join(testDir, 'node_modules');

      fs.mkdirSync(subDir, { recursive: true });
      fs.mkdirSync(nodeModules, { recursive: true });

      // Create test files
      fs.writeFileSync(path.join(testDir, 'test.txt'), 'test content');
      fs.writeFileSync(path.join(testDir, 'test.js'), 'console.log("test");');
      fs.writeFileSync(path.join(testDir, 'test.exe'), 'binary');
      fs.writeFileSync(path.join(subDir, 'nested.md'), '# Nested');
      fs.writeFileSync(path.join(nodeModules, 'ignored.js'), 'ignored');
    });

    afterEach(() => {
      // Clean up test files
      const files = [
        path.join(testDir, 'test.txt'),
        path.join(testDir, 'test.js'),
        path.join(testDir, 'test.exe'),
        path.join(testDir, 'subdir', 'nested.md'),
        path.join(testDir, 'node_modules', 'ignored.js')
      ];

      files.forEach(file => {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      });

      const dirs = [
        path.join(testDir, 'subdir'),
        path.join(testDir, 'node_modules')
      ];

      dirs.forEach(dir => {
        if (fs.existsSync(dir)) {
          fs.rmdirSync(dir);
        }
      });
    });

    it('should find supported files', () => {
      const files = scanDirectory(testDir);

      expect(files).toContain(path.join(testDir, 'test.txt'));
      expect(files).toContain(path.join(testDir, 'test.js'));
    });

    it('should exclude unsupported files', () => {
      const files = scanDirectory(testDir);

      expect(files).not.toContain(path.join(testDir, 'test.exe'));
    });

    it('should find files in subdirectories', () => {
      const files = scanDirectory(testDir);

      expect(files).toContain(path.join(testDir, 'subdir', 'nested.md'));
    });

    it('should ignore node_modules', () => {
      const files = scanDirectory(testDir);

      expect(files).not.toContain(path.join(testDir, 'node_modules', 'ignored.js'));
    });

    it('should return empty array for non-existent directory', () => {
      const files = scanDirectory('/non/existent/path');

      expect(files).toEqual([]);
    });

    it('should respect maxDepth option', () => {
      // Create deep nested structure
      const deepDir = path.join(testDir, 'level1', 'level2', 'level3');
      fs.mkdirSync(deepDir, { recursive: true });
      fs.writeFileSync(path.join(deepDir, 'deep.txt'), 'deep content');

      const filesWithDepth = scanDirectory(testDir, { maxDepth: 2 });
      const filesNoLimit = scanDirectory(testDir, { maxDepth: 10 });

      // With depth 2, we shouldn't reach level3
      expect(filesWithDepth).not.toContain(path.join(deepDir, 'deep.txt'));
      // With depth 10, we should find it
      expect(filesNoLimit).toContain(path.join(deepDir, 'deep.txt'));

      // Cleanup
      fs.rmSync(path.join(testDir, 'level1'), { recursive: true, force: true });
    });
  });

  describe('SUPPORTED_EXTENSIONS', () => {
    it('should be a Set', () => {
      expect(SUPPORTED_EXTENSIONS).toBeInstanceOf(Set);
    });

    it('should contain common text extensions', () => {
      expect(SUPPORTED_EXTENSIONS.has('.txt')).toBe(true);
      expect(SUPPORTED_EXTENSIONS.has('.md')).toBe(true);
    });

    it('should contain common code extensions', () => {
      expect(SUPPORTED_EXTENSIONS.has('.js')).toBe(true);
      expect(SUPPORTED_EXTENSIONS.has('.py')).toBe(true);
    });
  });

  describe('IGNORED_DIRS', () => {
    it('should be a Set', () => {
      expect(IGNORED_DIRS).toBeInstanceOf(Set);
    });

    it('should contain common ignored directories', () => {
      expect(IGNORED_DIRS.has('node_modules')).toBe(true);
      expect(IGNORED_DIRS.has('.git')).toBe(true);
      expect(IGNORED_DIRS.has('dist')).toBe(true);
    });
  });
});
