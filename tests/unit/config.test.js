/**
 * Unit tests for config utilities
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

// The electron mock is already set up in jest.config.js via moduleNameMapper
// So we just need to require after the mock is in place

describe('Config utilities', () => {
  let testConfigDir;
  let testConfigPath;
  let loadConfig, saveConfig, getConfigPath;

  beforeAll(() => {
    // Set up test paths
    testConfigDir = path.join(os.tmpdir(), 'dmt-test');
    testConfigPath = path.join(testConfigDir, 'config.json');

    // Now require config - electron mock is already applied via moduleNameMapper
    const config = require('../../src/main/config');
    loadConfig = config.loadConfig;
    saveConfig = config.saveConfig;
    getConfigPath = config.getConfigPath;
  });

  beforeEach(() => {
    // Ensure test directory exists
    if (!fs.existsSync(testConfigDir)) {
      fs.mkdirSync(testConfigDir, { recursive: true });
    }
    // Clean up any existing test config
    if (fs.existsSync(testConfigPath)) {
      fs.unlinkSync(testConfigPath);
    }
  });

  afterAll(() => {
    // Cleanup test directory
    if (fs.existsSync(testConfigPath)) {
      fs.unlinkSync(testConfigPath);
    }
  });

  describe('getConfigPath', () => {
    it('should return a path string', () => {
      const configPath = getConfigPath();

      expect(typeof configPath).toBe('string');
    });

    it('should return path ending with config.json', () => {
      const configPath = getConfigPath();

      expect(configPath.endsWith('config.json')).toBe(true);
    });
  });

  describe('loadConfig', () => {
    it('should return default config when no file exists', () => {
      const config = loadConfig();

      expect(config).toHaveProperty('selectedFolders');
      expect(config).toHaveProperty('settings');
      expect(Array.isArray(config.selectedFolders)).toBe(true);
    });

    it('should return default settings structure', () => {
      const config = loadConfig();

      expect(config.settings).toHaveProperty('maxConcurrent');
      expect(config.settings).toHaveProperty('respectIdle');
      expect(config.settings).toHaveProperty('autoUpdateEnabled');
      expect(config.settings).toHaveProperty('processingPaused');
    });

    it('should have correct default values', () => {
      const config = loadConfig();

      expect(config.settings.maxConcurrent).toBe(2);
      expect(config.settings.respectIdle).toBe(true);
      expect(config.settings.autoUpdateEnabled).toBe(true);
      expect(config.settings.processingPaused).toBe(false);
    });

    it('should load existing config from file', () => {
      const testConfig = {
        selectedFolders: ['/test/folder'],
        settings: {
          maxConcurrent: 4,
          respectIdle: false,
          autoUpdateEnabled: false,
          processingPaused: true
        }
      };

      fs.writeFileSync(testConfigPath, JSON.stringify(testConfig), 'utf8');

      const config = loadConfig();

      expect(config.selectedFolders).toEqual(['/test/folder']);
      expect(config.settings.maxConcurrent).toBe(4);
      expect(config.settings.respectIdle).toBe(false);
    });

    it('should return default config on JSON parse error', () => {
      fs.writeFileSync(testConfigPath, 'invalid json {{{', 'utf8');

      const config = loadConfig();

      // Should return defaults on parse error
      expect(config).toHaveProperty('selectedFolders');
      expect(config).toHaveProperty('settings');
    });
  });

  describe('saveConfig', () => {
    it('should save config to file', () => {
      const testConfig = {
        selectedFolders: ['/saved/folder'],
        settings: {
          maxConcurrent: 3,
          respectIdle: true,
          autoUpdateEnabled: true,
          processingPaused: false
        }
      };

      const result = saveConfig(testConfig);

      expect(result).toBe(true);
      expect(fs.existsSync(testConfigPath)).toBe(true);
    });

    it('should create config directory if not exists', () => {
      // Remove test directory
      if (fs.existsSync(testConfigDir)) {
        fs.rmSync(testConfigDir, { recursive: true, force: true });
      }

      const testConfig = { selectedFolders: [], settings: {} };

      saveConfig(testConfig);

      expect(fs.existsSync(testConfigDir)).toBe(true);
    });

    it('should write valid JSON', () => {
      const testConfig = {
        selectedFolders: ['/test'],
        settings: { maxConcurrent: 2 }
      };

      saveConfig(testConfig);

      const content = fs.readFileSync(testConfigPath, 'utf8');
      const parsed = JSON.parse(content);

      expect(parsed.selectedFolders).toEqual(['/test']);
      expect(parsed.settings.maxConcurrent).toBe(2);
    });

    it('should format JSON with indentation', () => {
      const testConfig = { selectedFolders: [], settings: {} };

      saveConfig(testConfig);

      const content = fs.readFileSync(testConfigPath, 'utf8');

      // Check for newlines (indicates pretty printing)
      expect(content).toContain('\n');
    });

    it('should preserve existing data', () => {
      const config1 = {
        selectedFolders: ['/folder1'],
        settings: { maxConcurrent: 2 },
        customProperty: 'value'
      };

      saveConfig(config1);

      const loaded = loadConfig();

      expect(loaded.customProperty).toBe('value');
    });
  });

  describe('integration', () => {
    it('should round-trip config through save and load', () => {
      const originalConfig = {
        selectedFolders: ['/path/one', '/path/two'],
        settings: {
          maxConcurrent: 5,
          respectIdle: false,
          autoUpdateEnabled: true,
          processingPaused: false
        },
        customData: {
          nested: {
            value: 123
          }
        }
      };

      saveConfig(originalConfig);
      const loadedConfig = loadConfig();

      expect(loadedConfig.selectedFolders).toEqual(originalConfig.selectedFolders);
      expect(loadedConfig.settings.maxConcurrent).toBe(originalConfig.settings.maxConcurrent);
      expect(loadedConfig.settings.respectIdle).toBe(originalConfig.settings.respectIdle);
      expect(loadedConfig.customData.nested.value).toBe(123);
    });
  });
});
