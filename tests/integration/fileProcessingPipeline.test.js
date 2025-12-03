/**
 * Integration tests for file processing pipeline
 * Tests the flow from file discovery to processing completion
 */

// Mock sqlite3 before importing
jest.mock('sqlite3', () => ({
  verbose: () => ({
    Database: jest.fn().mockImplementation(() => ({
      run: jest.fn((sql, params, callback) => {
        if (typeof params === 'function') {
          callback = params;
        }
        if (callback) callback.call({ lastID: 1, changes: 1 }, null);
      }),
      get: jest.fn((sql, params, callback) => {
        callback(null, { id: 1, filepath: '/test/path', status: 'pending' });
      }),
      all: jest.fn((sql, params, callback) => {
        if (typeof params === 'function') {
          callback = params;
          params = [];
        }
        callback(null, []);
      }),
      prepare: jest.fn(() => ({
        run: jest.fn((params, callback) => {
          if (callback) callback.call({ lastID: 1, changes: 1 }, null);
        }),
        finalize: jest.fn()
      })),
      serialize: jest.fn((callback) => callback()),
      close: jest.fn()
    }))
  })
}));

// Mock electron
jest.mock('electron', () => require('../mocks/electron'));

// Mock fs
jest.mock('fs', () => ({
  existsSync: jest.fn(() => true),
  mkdirSync: jest.fn(),
  readdirSync: jest.fn(() => ['test.txt']),
  statSync: jest.fn(() => ({
    isDirectory: () => false,
    size: 1024,
    mtime: new Date()
  })),
  readFileSync: jest.fn(() => Buffer.from('test content'))
}));

const FileRepository = require('../../src/main/modules/database/repositories/FileRepository');
const QueueRepository = require('../../src/main/modules/database/repositories/QueueRepository');

describe('File Processing Pipeline Integration', () => {
  let mockDb;
  let fileRepo;
  let queueRepo;

  beforeEach(() => {
    // Create mock database
    mockDb = {
      run: jest.fn((sql, params, callback) => {
        if (typeof params === 'function') {
          callback = params;
        }
        if (callback) callback.call({ lastID: 1, changes: 1 }, null);
      }),
      get: jest.fn((sql, params, callback) => {
        callback(null, { id: 1, filepath: '/test/file.txt', status: 'pending' });
      }),
      all: jest.fn((sql, params, callback) => {
        if (typeof params === 'function') {
          callback = params;
          params = [];
        }
        callback(null, [
          { id: 1, file_id: 1, status: 'pending', filepath: '/test/file.txt' }
        ]);
      }),
      prepare: jest.fn(() => ({
        run: jest.fn((params, callback) => {
          if (callback) callback.call({ lastID: 1, changes: 1 }, null);
        }),
        finalize: jest.fn()
      }))
    };

    fileRepo = new FileRepository(mockDb);
    queueRepo = new QueueRepository(mockDb);
  });

  describe('File Discovery to Queue', () => {
    it('should add discovered file to database', async () => {
      const filePath = '/test/documents/report.pdf';
      const fileId = await fileRepo.addFile(filePath);

      expect(fileId).toBe(1);
      expect(mockDb.prepare).toHaveBeenCalled();
    });

    it('should queue file for processing', async () => {
      const fileId = 1;
      const queueId = await queueRepo.addToQueue(fileId);

      expect(queueId).toBe(1);
    });

    it('should retrieve pending files from queue', async () => {
      const pendingFiles = await queueRepo.getPending();

      expect(Array.isArray(pendingFiles)).toBe(true);
    });
  });

  describe('File Processing Flow', () => {
    it('should update file hash and metadata after processing', async () => {
      const fileId = 1;
      const hash = 'abc123sha3hash';
      const size = 2048;

      const changes = await fileRepo.updateHashAndMetadata(fileId, hash, size);

      expect(changes).toBe(1);
    });

    it('should update queue status to processing', async () => {
      const queueId = 1;
      const changes = await queueRepo.updateStatus(queueId, 'processing');

      expect(changes).toBe(1);
    });

    it('should update queue status to completed with quality score', async () => {
      const queueId = 1;
      const qualityScore = 0.85;
      const changes = await queueRepo.updateStatus(queueId, 'completed', qualityScore);

      expect(changes).toBe(1);
    });

    it('should save complete processing record', async () => {
      const filePath = '/test/documents/report.pdf';
      const processingData = {
        hash: 'sha3hashvalue',
        size: 2048,
        processingStatus: 'completed',
        qualityScore: 0.85,
        fileType: 'application/pdf',
        textLength: 5000,
        summary: 'Test document summary'
      };

      const result = await fileRepo.saveProcessingRecord(filePath, processingData);

      expect(result).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should log errors for failed processing', async () => {
      const filePath = '/test/failed.txt';
      const errorMessage = 'File parsing failed: invalid format';

      const errorId = await queueRepo.logError(filePath, errorMessage);

      expect(errorId).toBe(1);
    });

    it('should update status to failed on error', async () => {
      const queueId = 1;
      const changes = await queueRepo.updateStatus(queueId, 'failed');

      expect(changes).toBe(1);
    });
  });

  describe('Annotation Workflow', () => {
    it('should save annotation for file', async () => {
      const filePath = '/test/document.pdf';
      const annotation = 'Important quarterly report - needs review';

      const changes = await fileRepo.setAnnotation(filePath, annotation);

      expect(changes).toBeDefined();
    });

    it('should retrieve annotation for file', async () => {
      mockDb.get = jest.fn((sql, params, callback) => {
        callback(null, { annotation: 'Test annotation' });
      });

      const annotation = await fileRepo.getAnnotation('/test/document.pdf');

      expect(annotation).toBe('Test annotation');
    });
  });

  describe('File Tracking', () => {
    it('should mark file as seen', async () => {
      const filePath = '/test/document.pdf';
      const seenAt = new Date().toISOString();

      const changes = await fileRepo.markSeen(filePath, seenAt);

      expect(changes).toBe(1);
    });

    it('should update processing status directly', async () => {
      const filePath = '/test/document.pdf';

      const changes = await fileRepo.updateProcessingStatus(filePath, 'processing');

      expect(changes).toBe(1);
    });
  });

  describe('Complete Pipeline Simulation', () => {
    it('should process file through complete pipeline', async () => {
      // Step 1: File discovered
      const filePath = '/test/new-document.pdf';
      const fileId = await fileRepo.addFile(filePath);
      expect(fileId).toBe(1);

      // Step 2: Add to queue
      const queueId = await queueRepo.addToQueue(fileId);
      expect(queueId).toBe(1);

      // Step 3: Start processing
      await queueRepo.updateStatus(queueId, 'processing');

      // Step 4: Process and update metadata
      await fileRepo.updateHashAndMetadata(fileId, 'sha3hash123', 4096);

      // Step 5: Save complete record
      await fileRepo.saveProcessingRecord(filePath, {
        hash: 'sha3hash123',
        size: 4096,
        processingStatus: 'completed',
        qualityScore: 0.92,
        fileType: 'application/pdf',
        textLength: 10000
      });

      // Step 6: Complete queue item
      await queueRepo.updateStatus(queueId, 'completed', 0.92);

      // Verify all operations completed
      expect(mockDb.prepare).toHaveBeenCalled();
      expect(mockDb.run).toHaveBeenCalled();
    });
  });
});
