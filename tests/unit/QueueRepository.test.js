/**
 * Unit tests for QueueRepository
 */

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
  callback(null, null); // Default: no existing record
});

const mockAll = jest.fn((sql, params, callback) => {
  callback(null, [
    { id: 1, file_id: 1, status: 'pending', filepath: '/test/file1.txt' },
    { id: 2, file_id: 2, status: 'pending', filepath: '/test/file2.txt' }
  ]);
});

const mockPrepare = jest.fn(() => ({
  run: mockRun,
  finalize: jest.fn()
}));

const mockDb = {
  run: mockRun,
  get: mockGet,
  all: mockAll,
  prepare: mockPrepare
};

const QueueRepository = require('../../src/main/modules/database/repositories/QueueRepository');

describe('QueueRepository', () => {
  let repo;

  beforeEach(() => {
    repo = new QueueRepository(mockDb);
    jest.clearAllMocks();
  });

  describe('addToQueue', () => {
    it('should insert a new queue item when not already queued', async () => {
      mockGet.mockImplementationOnce((sql, params, callback) => {
        callback(null, null); // No existing record
      });

      const result = await repo.addToQueue(1, '{"test": "metadata"}');
      expect(result).toBe(1);
      expect(mockGet).toHaveBeenCalled();
      expect(mockPrepare).toHaveBeenCalled();
    });

    it('should return existing queue id if already queued', async () => {
      mockGet.mockImplementationOnce((sql, params, callback) => {
        callback(null, { id: 5 }); // Existing record
      });

      const result = await repo.addToQueue(1);
      expect(result).toBe(5);
      expect(mockPrepare).not.toHaveBeenCalled();
    });
  });

  describe('getPending', () => {
    it('should return pending files without limit', async () => {
      const result = await repo.getPending();
      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('pending');
      expect(mockAll).toHaveBeenCalledWith(
        expect.stringContaining("WHERE pq.status = 'pending'"),
        [],
        expect.any(Function)
      );
    });

    it('should return pending files with limit', async () => {
      mockAll.mockImplementationOnce((sql, params, callback) => {
        callback(null, [{ id: 1, file_id: 1, status: 'pending' }]);
      });

      const result = await repo.getPending(1);
      expect(mockAll).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT ?'),
        [1],
        expect.any(Function)
      );
    });
  });

  describe('updateStatus', () => {
    it('should update status only', async () => {
      const result = await repo.updateStatus(1, 'completed');
      expect(result).toBe(1);
      expect(mockPrepare).toHaveBeenCalled();
    });

    it('should update status with quality score', async () => {
      const result = await repo.updateStatus(1, 'completed', 0.85);
      expect(result).toBe(1);
      expect(mockRun).toHaveBeenCalledWith(
        ['completed', 0.85, null, 1],
        expect.any(Function)
      );
    });

    it('should update status with metadata', async () => {
      const result = await repo.updateStatus(1, 'completed', null, '{"key": "value"}');
      expect(result).toBe(1);
    });
  });

  describe('logError', () => {
    it('should insert error record', async () => {
      const result = await repo.logError('/test/path', 'Test error message');
      expect(result).toBe(1);
      expect(mockPrepare).toHaveBeenCalled();
    });
  });
});
