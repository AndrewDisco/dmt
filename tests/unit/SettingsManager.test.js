/**
 * Unit tests for SettingsManager
 */

// Mock the config module
jest.mock('../../src/main/config', () => ({
  loadConfig: jest.fn(() => ({
    settings: {
      maxConcurrent: 2,
      respectIdle: true,
      autoUpdateEnabled: true,
      processingPaused: false
    }
  })),
  saveConfig: jest.fn()
}));

const { SettingsManager, getSettingsManager } = require('../../src/main/modules/settings/SettingsManager');
const { loadConfig, saveConfig } = require('../../src/main/config');

describe('SettingsManager', () => {
  let settingsManager;
  let mockOrchestrator;
  let mockAutoUpdater;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock orchestrator
    mockOrchestrator = {
      getSettings: jest.fn(() => ({
        respectIdle: true,
        maxConcurrent: 2,
        paused: false
      })),
      updateSettings: jest.fn(),
      pauseProcessing: jest.fn().mockResolvedValue(),
      resumeProcessing: jest.fn().mockResolvedValue(),
      startBackgroundProcessing: jest.fn().mockResolvedValue()
    };

    // Create mock auto-updater
    mockAutoUpdater = {
      checkForUpdatesAndNotify: jest.fn().mockResolvedValue()
    };

    // Create new instance for each test
    settingsManager = new SettingsManager();
  });

  describe('initialization', () => {
    it('should start uninitialized', () => {
      expect(settingsManager.orchestrator).toBeNull();
      expect(settingsManager.autoUpdater).toBeNull();
    });

    it('should initialize with orchestrator and autoUpdater', () => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);

      expect(settingsManager.orchestrator).toBe(mockOrchestrator);
      expect(settingsManager.autoUpdater).toBe(mockAutoUpdater);
    });

    it('should work without autoUpdater', () => {
      settingsManager.initialize(mockOrchestrator);

      expect(settingsManager.orchestrator).toBe(mockOrchestrator);
      expect(settingsManager.autoUpdater).toBeNull();
    });
  });

  describe('getProcessingSettings', () => {
    beforeEach(() => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);
    });

    it('should throw if not initialized', () => {
      const uninitializedManager = new SettingsManager();

      expect(() => uninitializedManager.getProcessingSettings()).toThrow('SettingsManager not initialized');
    });

    it('should return combined settings from orchestrator and config', () => {
      const settings = settingsManager.getProcessingSettings();

      expect(settings).toHaveProperty('respectIdle');
      expect(settings).toHaveProperty('maxConcurrent');
      expect(settings).toHaveProperty('paused');
      expect(settings).toHaveProperty('autoUpdateEnabled');
    });

    it('should call loadConfig', () => {
      settingsManager.getProcessingSettings();

      expect(loadConfig).toHaveBeenCalled();
    });

    it('should call orchestrator.getSettings', () => {
      settingsManager.getProcessingSettings();

      expect(mockOrchestrator.getSettings).toHaveBeenCalled();
    });
  });

  describe('updateProcessingSettings', () => {
    beforeEach(() => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);
    });

    it('should throw if not initialized', async () => {
      const uninitializedManager = new SettingsManager();

      await expect(uninitializedManager.updateProcessingSettings({}))
        .rejects.toThrow('SettingsManager not initialized');
    });

    it('should update orchestrator settings', async () => {
      const settings = { maxConcurrent: 4 };

      await settingsManager.updateProcessingSettings(settings);

      expect(mockOrchestrator.updateSettings).toHaveBeenCalledWith(settings);
    });

    it('should persist settings to config file', async () => {
      const settings = { maxConcurrent: 4, respectIdle: false };

      await settingsManager.updateProcessingSettings(settings);

      expect(saveConfig).toHaveBeenCalled();
    });

    it('should trigger auto-update check when enabled', async () => {
      const settings = { autoUpdateEnabled: true };

      await settingsManager.updateProcessingSettings(settings);

      expect(mockAutoUpdater.checkForUpdatesAndNotify).toHaveBeenCalled();
    });

    it('should not trigger auto-update when disabled', async () => {
      const settings = { autoUpdateEnabled: false };

      await settingsManager.updateProcessingSettings(settings);

      expect(mockAutoUpdater.checkForUpdatesAndNotify).not.toHaveBeenCalled();
    });

    it('should return success object', async () => {
      const result = await settingsManager.updateProcessingSettings({});

      expect(result).toEqual({ success: true });
    });
  });

  describe('pauseProcessing', () => {
    beforeEach(() => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);
    });

    it('should throw if not initialized', async () => {
      const uninitializedManager = new SettingsManager();

      await expect(uninitializedManager.pauseProcessing())
        .rejects.toThrow('SettingsManager not initialized');
    });

    it('should call orchestrator.pauseProcessing', async () => {
      await settingsManager.pauseProcessing();

      expect(mockOrchestrator.pauseProcessing).toHaveBeenCalled();
    });

    it('should persist paused state', async () => {
      await settingsManager.pauseProcessing();

      expect(saveConfig).toHaveBeenCalled();
      const savedConfig = saveConfig.mock.calls[0][0];
      expect(savedConfig.settings.processingPaused).toBe(true);
    });

    it('should return success object', async () => {
      const result = await settingsManager.pauseProcessing();

      expect(result).toEqual({ success: true });
    });
  });

  describe('resumeProcessing', () => {
    beforeEach(() => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);
    });

    it('should throw if not initialized', async () => {
      const uninitializedManager = new SettingsManager();

      await expect(uninitializedManager.resumeProcessing())
        .rejects.toThrow('SettingsManager not initialized');
    });

    it('should call orchestrator.resumeProcessing', async () => {
      await settingsManager.resumeProcessing();

      expect(mockOrchestrator.resumeProcessing).toHaveBeenCalled();
    });

    it('should persist resumed state', async () => {
      await settingsManager.resumeProcessing();

      expect(saveConfig).toHaveBeenCalled();
      const savedConfig = saveConfig.mock.calls[0][0];
      expect(savedConfig.settings.processingPaused).toBe(false);
    });

    it('should return success object', async () => {
      const result = await settingsManager.resumeProcessing();

      expect(result).toEqual({ success: true });
    });
  });

  describe('subscribeToProcessingUpdates', () => {
    beforeEach(() => {
      settingsManager.initialize(mockOrchestrator, mockAutoUpdater);
    });

    it('should throw if not initialized', async () => {
      const uninitializedManager = new SettingsManager();

      await expect(uninitializedManager.subscribeToProcessingUpdates())
        .rejects.toThrow('SettingsManager not initialized');
    });

    it('should start background processing if not paused', async () => {
      await settingsManager.subscribeToProcessingUpdates();

      expect(mockOrchestrator.startBackgroundProcessing).toHaveBeenCalled();
    });

    it('should not start background processing if paused', async () => {
      mockOrchestrator.getSettings.mockReturnValue({
        respectIdle: true,
        maxConcurrent: 2,
        paused: true
      });

      await settingsManager.subscribeToProcessingUpdates();

      expect(mockOrchestrator.startBackgroundProcessing).not.toHaveBeenCalled();
    });

    it('should return success object', async () => {
      const result = await settingsManager.subscribeToProcessingUpdates();

      expect(result).toEqual({ success: true });
    });
  });

  describe('getSettingsManager singleton', () => {
    it('should return the same instance', () => {
      const instance1 = getSettingsManager();
      const instance2 = getSettingsManager();

      expect(instance1).toBe(instance2);
    });

    it('should return a SettingsManager instance', () => {
      const instance = getSettingsManager();

      expect(instance).toBeInstanceOf(SettingsManager);
    });
  });
});
