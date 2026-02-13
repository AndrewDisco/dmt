// DeviceIdentifier - Cross-platform device identification for API requests
const crypto = require('crypto');
const os = require('os');
const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

class DeviceIdentifier {
  constructor() {
    this.cachedHardwareId = null;
    this.installationId = null;
  }

  /**
   * Get hardware ID - SHA256 hash of hardware characteristics
   * This identifies the physical device and persists across reinstalls
   */
  async getHardwareId() {
    if (this.cachedHardwareId) {
      return this.cachedHardwareId;
    }

    try {
      const cpuId = await this.getCpuId();
      const diskSerial = await this.getDiskSerial();
      const macAddress = this.getMacAddress();

      // Combine and hash
      const combined = `${cpuId}|${diskSerial}|${macAddress}`;
      this.cachedHardwareId = crypto
        .createHash('sha256')
        .update(combined)
        .digest('hex');

      console.log('Hardware ID generated successfully');
      return this.cachedHardwareId;
    } catch (error) {
      console.error('Error generating hardware ID:', error);
      // Fallback to a deterministic but less unique ID
      const fallback = `${os.hostname()}|${os.cpus()[0]?.model || 'unknown'}|${os.platform()}`;
      this.cachedHardwareId = crypto
        .createHash('sha256')
        .update(fallback)
        .digest('hex');
      return this.cachedHardwareId;
    }
  }

  /**
   * Get CPU identifier - platform specific
   */
  async getCpuId() {
    const platform = process.platform;
    try {
      if (platform === 'win32') {
        // Windows: WMIC command for processor ID
        const { stdout } = await execAsync(
          'wmic cpu get ProcessorId /format:value',
          { timeout: 5000 }
        );
        const match = stdout.match(/ProcessorId=(\w+)/);
        return match ? match[1] : os.cpus()[0]?.model || 'unknown-cpu';
      } else if (platform === 'darwin') {
        // macOS: system_profiler for hardware serial
        const { stdout } = await execAsync(
          'system_profiler SPHardwareDataType | grep "Serial Number"',
          { timeout: 5000 }
        );
        const match = stdout.match(/Serial Number.*:\s*(\S+)/);
        return match ? match[1] : os.cpus()[0]?.model || 'unknown-cpu';
      } else {
        // Linux: machine-id is the most reliable
        try {
          const { stdout } = await execAsync(
            'cat /var/lib/dbus/machine-id 2>/dev/null || cat /etc/machine-id 2>/dev/null',
            { timeout: 5000 }
          );
          return stdout.trim() || os.cpus()[0]?.model || 'unknown-cpu';
        } catch {
          return os.cpus()[0]?.model || 'unknown-cpu';
        }
      }
    } catch (error) {
      console.warn('Failed to get CPU ID:', error.message);
      return os.cpus()[0]?.model || 'unknown-cpu';
    }
  }

  /**
   * Get disk serial number - platform specific
   */
  async getDiskSerial() {
    const platform = process.platform;
    try {
      if (platform === 'win32') {
        // Windows: WMIC command for disk serial
        const { stdout } = await execAsync(
          'wmic diskdrive get SerialNumber /format:value',
          { timeout: 5000 }
        );
        const match = stdout.match(/SerialNumber=(\S+)/);
        return match ? match[1] : 'unknown-disk';
      } else if (platform === 'darwin') {
        // macOS: Volume UUID from system_profiler
        const { stdout } = await execAsync(
          'system_profiler SPStorageDataType | grep "Volume UUID" | head -1',
          { timeout: 5000 }
        );
        const match = stdout.match(/Volume UUID:\s*(\S+)/);
        return match ? match[1] : 'unknown-disk';
      } else {
        // Linux: /dev/disk/by-id
        try {
          const { stdout } = await execAsync(
            'ls -la /dev/disk/by-id/ 2>/dev/null | grep -v part | head -2 | tail -1',
            { timeout: 5000 }
          );
          const match = stdout.match(/([a-zA-Z0-9_-]+)\s*->/);
          return match ? match[1] : 'unknown-disk';
        } catch {
          return 'unknown-disk';
        }
      }
    } catch (error) {
      console.warn('Failed to get disk serial:', error.message);
      return 'unknown-disk';
    }
  }

  /**
   * Get first non-internal MAC address
   */
  getMacAddress() {
    const interfaces = os.networkInterfaces();
    for (const [name, addrs] of Object.entries(interfaces)) {
      for (const addr of addrs) {
        // Skip internal and loopback interfaces
        if (!addr.internal && addr.mac && addr.mac !== '00:00:00:00:00:00') {
          return addr.mac.replace(/:/g, '').toLowerCase();
        }
      }
    }
    return 'unknown-mac';
  }

  /**
   * Get installation ID - UUID generated on first install
   * This identifies the app installation and changes on reinstall
   */
  getInstallationId() {
    if (this.installationId) {
      return this.installationId;
    }

    const { loadConfig, saveConfig } = require('../../config');
    const config = loadConfig();

    if (config.installation_id) {
      this.installationId = config.installation_id;
    } else {
      // Generate new UUID v4
      this.installationId = crypto.randomUUID();
      config.installation_id = this.installationId;
      saveConfig(config);
      console.log('Installation ID generated:', this.installationId);
    }

    return this.installationId;
  }

  /**
   * Get device name (hostname)
   */
  getDeviceName() {
    return os.hostname();
  }

  /**
   * Get platform string for API
   */
  getPlatform() {
    const platformMap = {
      'darwin': 'macos',
      'win32': 'windows',
      'linux': 'linux'
    };
    return platformMap[process.platform] || process.platform;
  }

  /**
   * Get platform version
   */
  getPlatformVersion() {
    return os.release();
  }

  /**
   * Get app version
   */
  getAppVersion() {
    try {
      const pkg = require('../../../../package.json');
      return pkg.version || '1.0.0';
    } catch (error) {
      return '1.0.0';
    }
  }

  /**
   * Get HTTP headers for API requests
   */
  async getDeviceHeaders() {
    const hardwareId = await this.getHardwareId();
    const installationId = this.getInstallationId();

    return {
      'X-Hardware-ID': hardwareId,
      'X-Installation-ID': installationId,
      'X-Platform': this.getPlatform(),
      'X-App-Version': this.getAppVersion()
    };
  }

  /**
   * Get device payload for API request body
   */
  async getDevicePayload() {
    const hardwareId = await this.getHardwareId();
    const installationId = this.getInstallationId();

    return {
      hardware_id: hardwareId,
      installation_id: installationId,
      device_name: this.getDeviceName(),
      platform: this.getPlatform(),
      platform_version: this.getPlatformVersion(),
      app_version: this.getAppVersion()
    };
  }

  /**
   * Get full device info for magic link request
   */
  async getFullDeviceInfo() {
    const payload = await this.getDevicePayload();
    return {
      ...payload,
      arch: process.arch,
      hostname: os.hostname(),
      os_version: os.release()
    };
  }
}

// Singleton instance
let deviceIdentifierInstance = null;

function getDeviceIdentifier() {
  if (!deviceIdentifierInstance) {
    deviceIdentifierInstance = new DeviceIdentifier();
  }
  return deviceIdentifierInstance;
}

module.exports = {
  DeviceIdentifier,
  getDeviceIdentifier
};
