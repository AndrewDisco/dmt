/**
 * Integration tests for IPC handlers
 * Tests the handler registration and basic functionality
 */

// Mock electron before importing handlers
jest.mock('electron', () => require('../mocks/electron'));

// Mock fs module
jest.mock('fs', () => ({
  readdirSync: jest.fn(() => ['file1.txt', 'folder1']),
  statSync: jest.fn((itemPath) => ({
    isDirectory: () => itemPath.includes('folder'),
    size: 1024
  })),
  writeFileSync: jest.fn()
}));

// Track registered handlers
const registeredHandlers = {};
const registeredListeners = {};

// Mock ipcMain to capture handler registrations
jest.mock('electron', () => {
  const originalModule = jest.requireActual('../mocks/electron');
  return {
    ...originalModule,
    ipcMain: {
      handle: jest.fn((channel, handler) => {
        registeredHandlers[channel] = handler;
      }),
      on: jest.fn((channel, handler) => {
        registeredListeners[channel] = handler;
      })
    },
    dialog: {
      showOpenDialog: jest.fn()
    },
    app: {
      getPath: jest.fn(() => '/tmp/downloads')
    }
  };
});

// Import handlers after mocking
const { registerFolderHandlers } = require('../../src/main/ipc/folderHandlers');
const { registerProcessingHandlers } = require('../../src/main/ipc/processingHandlers');
const { registerSystemHandlers } = require('../../src/main/ipc/systemHandlers');

describe('IPC Handlers Integration', () => {
  // Mock orchestrator
  const mockOrchestrator = {
    getPendingItems: jest.fn().mockResolvedValue([]),
    getSettings: jest.fn().mockReturnValue({ respectIdle: true, maxConcurrent: 2, paused: false }),
    updateSettings: jest.fn(),
    pauseProcessing: jest.fn().mockResolvedValue(),
    resumeProcessing: jest.fn().mockResolvedValue(),
    startBackgroundProcessing: jest.fn().mockResolvedValue(),
    getAnnotation: jest.fn().mockResolvedValue('Test annotation'),
    setAnnotation: jest.fn().mockResolvedValue(),
    getFileMetadata: jest.fn().mockResolvedValue({ name: 'test.txt', size: 1024 }),
    startWatchingFolder: jest.fn().mockResolvedValue(),
    removeFolder: jest.fn().mockResolvedValue()
  };

  const getOrchestrator = () => mockOrchestrator;
  const getLlamaInstance = () => null;
  const getAutoUpdater = () => null;
  const getSystemTrayManager = () => null;
  const runBootstrapChecks = jest.fn();

  beforeAll(() => {
    // Register all handlers
    registerFolderHandlers(getOrchestrator);
    registerProcessingHandlers(getOrchestrator, getLlamaInstance, getAutoUpdater);
    registerSystemHandlers(getOrchestrator, getSystemTrayManager, getAutoUpdater, runBootstrapChecks);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Folder Handlers', () => {
    it('should register get-folder-contents handler', () => {
      expect(registeredHandlers['get-folder-contents']).toBeDefined();
    });

    it('should return folder contents', async () => {
      const handler = registeredHandlers['get-folder-contents'];
      const result = await handler({}, '/test/path');

      expect(result.success).toBe(true);
      expect(result.contents).toBeDefined();
      expect(Array.isArray(result.contents)).toBe(true);
    });

    it('should register get-annotation handler', () => {
      expect(registeredHandlers['get-annotation']).toBeDefined();
    });

    it('should return annotation from orchestrator', async () => {
      const handler = registeredHandlers['get-annotation'];
      const result = await handler({}, '/test/file.txt');

      expect(result.success).toBe(true);
      expect(result.annotation).toBe('Test annotation');
      expect(mockOrchestrator.getAnnotation).toHaveBeenCalledWith('/test/file.txt');
    });

    it('should register set-annotation handler', () => {
      expect(registeredHandlers['set-annotation']).toBeDefined();
    });

    it('should set annotation via orchestrator', async () => {
      const handler = registeredHandlers['set-annotation'];
      const result = await handler({}, '/test/file.txt', 'New annotation');

      expect(result.success).toBe(true);
      expect(mockOrchestrator.setAnnotation).toHaveBeenCalledWith('/test/file.txt', 'New annotation');
    });

    it('should register get-file-metadata handler', () => {
      expect(registeredHandlers['get-file-metadata']).toBeDefined();
    });

    it('should return file metadata', async () => {
      const handler = registeredHandlers['get-file-metadata'];
      const result = await handler({}, '/test/file.txt');

      expect(result.success).toBe(true);
      expect(result.metadata).toBeDefined();
      expect(result.metadata.name).toBe('test.txt');
    });
  });

  describe('Processing Handlers', () => {
    it('should register get-processing-status handler', () => {
      expect(registeredHandlers['get-processing-status']).toBeDefined();
    });

    it('should return processing status', async () => {
      const handler = registeredHandlers['get-processing-status'];
      const result = await handler();

      expect(result.success).toBe(true);
      expect(result.pendingFiles).toBeDefined();
      expect(mockOrchestrator.getPendingItems).toHaveBeenCalled();
    });

    it('should register get-llm-status handler', () => {
      expect(registeredHandlers['get-llm-status']).toBeDefined();
    });

    it('should return LLM status', () => {
      const handler = registeredHandlers['get-llm-status'];
      const result = handler();

      expect(result.success).toBe(true);
      expect(result.isInitialized).toBe(false); // getLlamaInstance returns null
    });

    it('should register get-processing-settings handler', () => {
      expect(registeredHandlers['get-processing-settings']).toBeDefined();
    });

    it('should return processing settings', () => {
      const handler = registeredHandlers['get-processing-settings'];
      const result = handler();

      expect(result.success).toBe(true);
      expect(result.respectIdle).toBe(true);
      expect(result.maxConcurrent).toBe(2);
      expect(result.paused).toBe(false);
    });

    it('should register pause-processing handler', () => {
      expect(registeredHandlers['pause-processing']).toBeDefined();
    });

    it('should pause processing', async () => {
      const handler = registeredHandlers['pause-processing'];
      const result = await handler();

      expect(result.success).toBe(true);
      expect(mockOrchestrator.pauseProcessing).toHaveBeenCalled();
    });

    it('should register resume-processing handler', () => {
      expect(registeredHandlers['resume-processing']).toBeDefined();
    });

    it('should resume processing', async () => {
      const handler = registeredHandlers['resume-processing'];
      const result = await handler();

      expect(result.success).toBe(true);
      expect(mockOrchestrator.resumeProcessing).toHaveBeenCalled();
    });
  });

  describe('System Handlers', () => {
    it('should register ping handler', () => {
      expect(registeredHandlers['ping']).toBeDefined();
    });

    it('should respond to ping', () => {
      const handler = registeredHandlers['ping'];
      const result = handler();

      expect(result).toBe('pong');
    });

    it('should register load-config handler', () => {
      expect(registeredHandlers['load-config']).toBeDefined();
    });

    it('should register get-app-version handler', () => {
      expect(registeredHandlers['get-app-version']).toBeDefined();
    });

    it('should register trigger-update-check handler', () => {
      expect(registeredHandlers['trigger-update-check']).toBeDefined();
    });

    it('should trigger update check', async () => {
      const handler = registeredHandlers['trigger-update-check'];
      const result = await handler();

      expect(result.success).toBe(true);
      expect(runBootstrapChecks).toHaveBeenCalled();
    });
  });

  describe('Handler Error Handling', () => {
    it('should handle orchestrator not ready for get-annotation', async () => {
      const getOrchestratorNull = () => null;

      // Clear and re-register with null orchestrator
      const { ipcMain } = require('electron');
      const tempHandlers = {};
      ipcMain.handle.mockImplementation((channel, handler) => {
        tempHandlers[channel] = handler;
      });

      registerFolderHandlers(getOrchestratorNull);

      const handler = tempHandlers['get-annotation'];
      const result = await handler({}, '/test/file.txt');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });
});
