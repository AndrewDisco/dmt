/**
 * Unit tests for FileRepository
 */

// Mock sqlite3 before importing the module
const mockRun = jest.fn((sql, params, callback) => {
  if (typeof params === 'function') {
    callback = params;
    params = [];
  }
  if (callback) {
    callback.call({ lastID: 1, changes: 1 }, null);
  }
});

const mockGet = jest.fn((sql, params, callback) => {
  callback(null, { id: 1, filepath: '/test/path', annotation: 'test annotation' });
});

const mockPrepare = jest.fn(() => ({
  run: mockRun,
  finalize: jest.fn()
}));

const mockDb = {
  run: mockRun,
  get: mockGet,
  prepare: mockPrepare
};

const FileRepository = require('../../src/main/modules/database/repositories/FileRepository');

describe('FileRepository', () => {
  let repo;

  beforeEach(() => {
    repo = new FileRepository(mockDb);
    jest.clearAllMocks();
  });

  describe('addFile', () => {
    it('should insert a file and return the lastID', async () => {
      const result = await repo.addFile('/test/path/file.txt');
      expect(result).toBe(1);
      expect(mockPrepare).toHaveBeenCalled();
      expect(mockRun).toHaveBeenCalled();
    });
  });

  describe('getByPath', () => {
    it('should return file record for given path', async () => {
      const result = await repo.getByPath('/test/path');
      expect(result).toEqual({ id: 1, filepath: '/test/path', annotation: 'test annotation' });
      expect(mockGet).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM files WHERE filepath = ?'),
        ['/test/path'],
        expect.any(Function)
      );
    });
  });

  describe('getAnnotation', () => {
    it('should return annotation for given path', async () => {
      mockGet.mockImplementationOnce((sql, params, callback) => {
        callback(null, { annotation: 'test annotation' });
      });

      const result = await repo.getAnnotation('/test/path');
      expect(result).toBe('test annotation');
    });

    it('should return null if no record found', async () => {
      mockGet.mockImplementationOnce((sql, params, callback) => {
        callback(null, null);
      });

      const result = await repo.getAnnotation('/nonexistent/path');
      expect(result).toBeNull();
    });
  });

  describe('updateHashAndMetadata', () => {
    it('should update file hash and size', async () => {
      const result = await repo.updateHashAndMetadata(1, 'sha3hash123', 1024);
      expect(result).toBe(1);
      expect(mockPrepare).toHaveBeenCalled();
    });
  });

  describe('updateProcessingStatus', () => {
    it('should update processing status', async () => {
      const result = await repo.updateProcessingStatus('/test/path', 'completed');
      expect(result).toBe(1);
      expect(mockRun).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE files SET processing_status'),
        ['completed', '/test/path'],
        expect.any(Function)
      );
    });
  });

  describe('markSeen', () => {
    it('should update last_seen_at timestamp', async () => {
      const timestamp = '2024-01-01T00:00:00.000Z';
      const result = await repo.markSeen('/test/path', timestamp);
      expect(result).toBe(1);
      expect(mockRun).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE files SET last_seen_at'),
        [timestamp, '/test/path'],
        expect.any(Function)
      );
    });
  });

  describe('saveProcessingRecord', () => {
    it('should update existing record when changes > 0', async () => {
      mockRun.mockImplementationOnce((sql, params, callback) => {
        callback.call({ changes: 1 }, null);
      });

      const data = {
        hash: 'sha3hash',
        size: 1024,
        processingStatus: 'completed',
        qualityScore: 0.85,
        fileType: 'text/plain'
      };

      const result = await repo.saveProcessingRecord('/test/path', data);
      expect(result).toBe(1);
    });

    it('should insert new record when update has no changes', async () => {
      // First call (update) returns no changes
      mockDb.run = jest.fn((sql, params, callback) => {
        if (sql.includes('UPDATE')) {
          callback.call({ changes: 0 }, null);
        } else {
          callback.call({ lastID: 5 }, null);
        }
      });

      const data = {
        hash: 'sha3hash',
        size: 1024,
        processingStatus: 'completed'
      };

      const result = await repo.saveProcessingRecord('/new/path', data);
      expect(result).toBe(5);
    });
  });
});
