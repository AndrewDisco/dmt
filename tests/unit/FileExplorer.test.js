/**
 * Unit tests for FileExplorer Vue component
 */

const fs = require('fs');
const path = require('path');

// Read and parse the component file
const componentCode = fs.readFileSync(
  path.join(__dirname, '../../src/renderer/components/FileExplorer.js'),
  'utf8'
);

// Extract the FileExplorer object using Function constructor instead of eval
// This avoids issues with const reassignment
const getFileExplorer = new Function(`
  ${componentCode}
  return FileExplorer;
`);

const FileExplorer = getFileExplorer();

describe('FileExplorer Component', () => {
  describe('Component Definition', () => {
    it('should have required template', () => {
      expect(FileExplorer.template).toBeDefined();
      expect(typeof FileExplorer.template).toBe('string');
      expect(FileExplorer.template.length).toBeGreaterThan(0);
    });

    it('should have required data function', () => {
      expect(FileExplorer.data).toBeDefined();
      expect(typeof FileExplorer.data).toBe('function');
    });

    it('should have initial data state', () => {
      const data = FileExplorer.data();

      expect(data.folders).toEqual([]);
      expect(data.folderContents).toEqual({});
      expect(data.currentPath).toBe('');
      expect(data.currentItems).toEqual([]);
      expect(data.showAnnotationModal).toBe(false);
      expect(data.showFileMetadataModal).toBe(false);
      expect(data.isLoadingFolder).toBe(false);
    });

    it('should emit correct events', () => {
      expect(FileExplorer.emits).toContain('folders-updated');
      expect(FileExplorer.emits).toContain('show-toast');
      expect(FileExplorer.emits).toContain('file-shared');
    });

    it('should have computed isAtRoot property', () => {
      expect(FileExplorer.computed).toBeDefined();
      expect(FileExplorer.computed.isAtRoot).toBeDefined();
    });
  });

  describe('Methods', () => {
    it('should have getFolderName method', () => {
      expect(FileExplorer.methods.getFolderName).toBeDefined();

      // Test the method
      const result = FileExplorer.methods.getFolderName('/home/user/documents');
      expect(result).toBe('documents');
    });

    it('should have formatFileSize method', () => {
      expect(FileExplorer.methods.formatFileSize).toBeDefined();

      // Test various sizes
      expect(FileExplorer.methods.formatFileSize(0)).toBe('0 Bytes');
      expect(FileExplorer.methods.formatFileSize(1024)).toBe('1 KB');
      expect(FileExplorer.methods.formatFileSize(1048576)).toBe('1 MB');
      expect(FileExplorer.methods.formatFileSize(1073741824)).toBe('1 GB');
    });

    it('should have formatDate method', () => {
      expect(FileExplorer.methods.formatDate).toBeDefined();

      const date = '2024-01-15T10:30:00.000Z';
      const result = FileExplorer.methods.formatDate(date);
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });

    it('should have isDocumentOrImage method', () => {
      expect(FileExplorer.methods.isDocumentOrImage).toBeDefined();

      // Test document extensions
      expect(FileExplorer.methods.isDocumentOrImage('test.txt')).toBe(true);
      expect(FileExplorer.methods.isDocumentOrImage('test.pdf')).toBe(true);
      expect(FileExplorer.methods.isDocumentOrImage('test.md')).toBe(true);
      expect(FileExplorer.methods.isDocumentOrImage('test.js')).toBe(true);

      // Test image extensions
      expect(FileExplorer.methods.isDocumentOrImage('test.jpg')).toBe(true);
      expect(FileExplorer.methods.isDocumentOrImage('test.png')).toBe(true);
      expect(FileExplorer.methods.isDocumentOrImage('test.gif')).toBe(true);

      // Test non-document/image extensions
      expect(FileExplorer.methods.isDocumentOrImage('test.mp4')).toBe(false);
      expect(FileExplorer.methods.isDocumentOrImage('test.exe')).toBe(false);
    });

    it('should have required navigation methods', () => {
      expect(FileExplorer.methods.navigateToFolder).toBeDefined();
      expect(FileExplorer.methods.goUp).toBeDefined();
      expect(FileExplorer.methods.loadFolderContents).toBeDefined();
      expect(FileExplorer.methods.refreshCurrentFolder).toBeDefined();
    });

    it('should have required folder management methods', () => {
      expect(FileExplorer.methods.selectFolder).toBeDefined();
      expect(FileExplorer.methods.removeFolder).toBeDefined();
      expect(FileExplorer.methods.getSubfolders).toBeDefined();
    });

    it('should have required annotation methods', () => {
      expect(FileExplorer.methods.getAnnotation).toBeDefined();
      expect(FileExplorer.methods.setAnnotation).toBeDefined();
      expect(FileExplorer.methods.openAnnotationModal).toBeDefined();
      expect(FileExplorer.methods.closeAnnotationModal).toBeDefined();
      expect(FileExplorer.methods.saveAnnotation).toBeDefined();
    });

    it('should have required metadata methods', () => {
      expect(FileExplorer.methods.showFileMetadata).toBeDefined();
      expect(FileExplorer.methods.closeFileMetadataModal).toBeDefined();
    });

    it('should have file sharing method', () => {
      expect(FileExplorer.methods.sendFileFromExplorer).toBeDefined();
    });
  });

  describe('Template Structure', () => {
    it('should include folder list section', () => {
      expect(FileExplorer.template).toContain('Watched folders');
      expect(FileExplorer.template).toContain('Add folder');
    });

    it('should include file browser section', () => {
      expect(FileExplorer.template).toContain('Active path');
      expect(FileExplorer.template).toContain('currentItems');
    });

    it('should include annotation modal', () => {
      expect(FileExplorer.template).toContain('showAnnotationModal');
      expect(FileExplorer.template).toContain('Add annotation');
      expect(FileExplorer.template).toContain('Save annotation');
    });

    it('should include file metadata modal', () => {
      expect(FileExplorer.template).toContain('showFileMetadataModal');
      expect(FileExplorer.template).toContain('File metadata');
    });

    it('should include action buttons', () => {
      expect(FileExplorer.template).toContain('Info');
      expect(FileExplorer.template).toContain('Send');
      expect(FileExplorer.template).toContain('Annotate');
    });
  });

  describe('getSubfolders method', () => {
    it('should return empty array when no contents', () => {
      const context = {
        folderContents: {}
      };

      const result = FileExplorer.methods.getSubfolders.call(context, '/test/path');
      expect(result).toEqual([]);
    });

    it('should filter only folders from contents', () => {
      const context = {
        folderContents: {
          '/test/path': [
            { name: 'folder1', type: 'folder', path: '/test/path/folder1' },
            { name: 'file1.txt', type: 'file', path: '/test/path/file1.txt' },
            { name: 'folder2', type: 'folder', path: '/test/path/folder2' }
          ]
        }
      };

      const result = FileExplorer.methods.getSubfolders.call(context, '/test/path');
      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('folder');
      expect(result[1].type).toBe('folder');
    });
  });

  describe('isAtRoot computed property', () => {
    it('should return true when currentPath is empty', () => {
      const context = { currentPath: '' };
      const result = FileExplorer.computed.isAtRoot.call(context);
      expect(result).toBe(true);
    });

    it('should return false when currentPath has value', () => {
      const context = { currentPath: '/some/path' };
      const result = FileExplorer.computed.isAtRoot.call(context);
      expect(result).toBe(false);
    });
  });
});
