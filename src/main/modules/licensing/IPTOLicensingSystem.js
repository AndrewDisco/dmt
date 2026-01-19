// IPTO Licensing System - Digital Rights Management with AI-based Value Assessment
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

class IPTOLicensingSystem extends EventEmitter {
  constructor(config = {}) {
    super();

    this.config = {
      enableCryptographicSigning: true,
      enableBlockchainIntegration: false,
      defaultLicenseVersion: '1.0',
      keySize: 2048,
      signatureAlgorithm: 'RSA-SHA256',
      hashAlgorithm: 'sha256',
      ...config
    };

    this.keyPair = null;
    this.initializeKeyPair();
  }

  // Initialize cryptographic key pair for signing
  async initializeKeyPair() {
    try {
      if (this.config.enableCryptographicSigning) {
        const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
          modulusLength: this.config.keySize,
          publicKeyEncoding: {
            type: 'spki',
            format: 'pem'
          },
          privateKeyEncoding: {
            type: 'pkcs8',
            format: 'pem'
          }
        });

        this.keyPair = { publicKey, privateKey };
        console.log('IPTO licensing cryptographic keys initialized');
      }
    } catch (error) {
      console.error('Error initializing IPTO licensing keys:', error);
    }
  }

  // Generate comprehensive IPTO license for a file
  async generateLicense(fileData, valueAssessment, qualityMetrics) {
    try {
      console.log(`Generating IPTO license for: ${fileData.filepath}`);

      // Calculate file hash for integrity verification
      const fileHash = await this.calculateFileHash(fileData);

      // Determine license tier based on value assessment
      const licenseTier = this.determineLicenseTier(valueAssessment.valueScore || 0.5);

      // Generate unique license ID
      const licenseId = this.generateLicenseId();

      // Create comprehensive license metadata
      const licenseData = {
        // Core identification
        licenseId,
        version: this.config.defaultLicenseVersion,
        licenseType: 'IPTO-Standard',

        // File identification
        fileHash,
        fileName: path.basename(fileData.filepath),
        filePath: fileData.filepath,
        fileSize: this.getFileSize(fileData),
        contentType: this.determineContentType(fileData),

        // Value assessment
        valueAssessment: {
          overallValue: valueAssessment.valueScore || 0.5,
          contentValue: valueAssessment.valueComponents?.content || 0.5,
          rarityScore: valueAssessment.valueComponents?.rarity || 0.5,
          commercialValue: valueAssessment.valueComponents?.commercial || 0.5,
          educationalValue: valueAssessment.valueComponents?.educational || 0.5,
          technicalValue: valueAssessment.valueComponents?.technical || 0.5
        },

        // Quality metrics
        qualityMetrics: {
          overallQuality: qualityMetrics?.overallQuality || 0.5,
          readabilityScore: qualityMetrics?.readability?.readabilityScore || 0.5,
          coherenceScore: qualityMetrics?.coherence || 0.5,
          complexityScore: qualityMetrics?.syntacticComplexity || 0.5,
          informationDensity: qualityMetrics?.informationDensity || 0.5
        },

        // License tier and terms
        licenseTier,
        licenseTerms: this.generateLicenseTerms(licenseTier, valueAssessment),

        // Pricing information
        pricingInfo: this.calculatePricing(licenseTier, valueAssessment),

        // Issuer information
        issuerInfo: {
          issuer: 'IPTO.AI System',
          issuerVersion: '1.0',
          issuedAt: new Date().toISOString(),
          expiresAt: null, // Perpetual license by default
          jurisdiction: 'International'
        },

        // Usage tracking
        usageTracking: {
          allowedUses: this.getAllowedUses(licenseTier),
          trackingEnabled: true,
          usageCount: 0,
          lastAccessed: null
        }
      };

      // Generate cryptographic signature
      const signature = await this.signLicense(licenseData);

      // Complete license with signature
      const completeLicense = {
        ...licenseData,
        cryptographicSignature: signature,
        signatureAlgorithm: this.config.signatureAlgorithm,
        publicKeyHash: this.getPublicKeyHash()
      };

      // Emit license generation event
      this.emit('license-generated', {
        licenseId,
        filePath: fileData.filepath,
        tier: licenseTier,
        valueScore: valueAssessment.valueScore
      });

      console.log(`IPTO license generated: ${licenseId} (${licenseTier} tier)`);
      return completeLicense;

    } catch (error) {
      console.error('Error generating IPTO license:', error);
      throw error;
    }
  }

  // Verify license authenticity and integrity
  async verifyLicense(license, fileData = null) {
    try {
      console.log(`Verifying IPTO license: ${license.licenseId}`);

      const verification = {
        isValid: false,
        signatureValid: false,
        fileIntegrityValid: false,
        licenseExpired: false,
        errors: []
      };

      // Verify cryptographic signature
      if (license.cryptographicSignature && this.keyPair) {
        verification.signatureValid = await this.verifySignature(license);
        if (!verification.signatureValid) {
          verification.errors.push('Invalid cryptographic signature');
        }
      }

      // Verify file integrity if file data provided
      if (fileData) {
        const currentFileHash = await this.calculateFileHash(fileData);
        verification.fileIntegrityValid = (currentFileHash === license.fileHash);
        if (!verification.fileIntegrityValid) {
          verification.errors.push('File has been modified since license generation');
        }
      } else {
        verification.fileIntegrityValid = true; // Cannot verify without file
      }

      // Check license expiration
      if (license.issuerInfo.expiresAt) {
        const now = new Date();
        const expirationDate = new Date(license.issuerInfo.expiresAt);
        verification.licenseExpired = now > expirationDate;
        if (verification.licenseExpired) {
          verification.errors.push('License has expired');
        }
      }

      // Overall validity
      verification.isValid = verification.signatureValid &&
                           verification.fileIntegrityValid &&
                           !verification.licenseExpired;

      // Emit verification event
      this.emit('license-verified', {
        licenseId: license.licenseId,
        isValid: verification.isValid,
        errors: verification.errors
      });

      return verification;

    } catch (error) {
      console.error('Error verifying IPTO license:', error);
      return {
        isValid: false,
        signatureValid: false,
        fileIntegrityValid: false,
        licenseExpired: false,
        errors: ['Verification failed: ' + error.message]
      };
    }
  }

  // Log license usage
  async logUsage(licenseId, usageType, userInfo = {}) {
    try {
      const usageLog = {
        licenseId,
        usageType, // 'view', 'download', 'modify', 'distribute', 'commercial-use'
        timestamp: new Date().toISOString(),
        userIdentifier: userInfo.userId || 'anonymous',
        ipAddress: userInfo.ipAddress || null,
        userAgent: userInfo.userAgent || null,
        metadata: userInfo.metadata || {}
      };

      // Emit usage event
      this.emit('license-usage', usageLog);

      console.log(`License usage logged: ${licenseId} - ${usageType}`);
      return usageLog;

    } catch (error) {
      console.error('Error logging license usage:', error);
      throw error;
    }
  }

  // Transfer license ownership
  async transferLicense(licenseId, fromAddress, toAddress, transferType = 'assignment') {
    try {
      const transferRecord = {
        licenseId,
        fromAddress,
        toAddress,
        transferType, // 'sale', 'assignment', 'sublicense', 'inheritance'
        transferId: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        status: 'completed'
      };

      // Generate transfer signature
      if (this.keyPair) {
        const transferData = `${licenseId}:${fromAddress}:${toAddress}:${transferRecord.timestamp}`;
        transferRecord.transferSignature = this.signData(transferData);
      }

      // Emit transfer event
      this.emit('license-transferred', transferRecord);

      console.log(`License transferred: ${licenseId} from ${fromAddress} to ${toAddress}`);
      return transferRecord;

    } catch (error) {
      console.error('Error transferring license:', error);
      throw error;
    }
  }

  // Revoke license
  async revokeLicense(licenseId, reason, revokedBy) {
    try {
      const revocationRecord = {
        licenseId,
        reason,
        revokedBy,
        revokedAt: new Date().toISOString(),
        revocationId: crypto.randomUUID()
      };

      // Generate revocation signature
      if (this.keyPair) {
        const revocationData = `${licenseId}:${reason}:${revocationRecord.revokedAt}`;
        revocationRecord.revocationSignature = this.signData(revocationData);
      }

      // Emit revocation event
      this.emit('license-revoked', revocationRecord);

      console.log(`License revoked: ${licenseId} - ${reason}`);
      return revocationRecord;

    } catch (error) {
      console.error('Error revoking license:', error);
      throw error;
    }
  }

  // Cloud sync methods

  // Register license globally (requires authentication + Pro subscription for Gold/Platinum)
  async registerLicenseGlobally(license, options = {}) {
    const { getApiClient } = require('../api/ApiClient');
    const { getAuthService } = require('../auth/AuthService');

    try {
      const authService = getAuthService();
      await authService.requireAuth();

      // Check subscription tier for Gold/Platinum
      if (license.licenseTier === 'Gold' || license.licenseTier === 'Platinum') {
        await authService.requireSubscription('pro');
      }

      const apiClient = getApiClient();
      const response = await apiClient.post('/api/v1/licenses/register', {
        license_data: license,
        options
      });

      if (response.success) {
        this.emit('license-registered-globally', {
          licenseId: license.licenseId,
          globalLicenseId: response.global_license_id
        });
      }

      return response;
    } catch (error) {
      console.error('Error registering license globally:', error);
      return { success: false, error: error.message };
    }
  }

  // Sync licenses from cloud (requires authentication)
  async syncLicenses() {
    const { getApiClient } = require('../api/ApiClient');
    const { getAuthService } = require('../auth/AuthService');

    try {
      const authService = getAuthService();
      await authService.requireAuth();

      const apiClient = getApiClient();
      const response = await apiClient.get('/api/v1/licenses');

      if (response.success) {
        this.emit('licenses-synced', {
          count: response.licenses.length
        });
        return response;
      }

      return { success: false, error: 'Failed to sync licenses' };
    } catch (error) {
      console.error('Error syncing licenses:', error);
      return { success: false, error: error.message };
    }
  }

  // Verify license online (public endpoint, no auth required)
  async verifyLicenseOnline(licenseId, fileHash) {
    const { getApiClient } = require('../api/ApiClient');

    try {
      const apiClient = getApiClient();
      const response = await apiClient.post('/api/v1/licenses/verify', {
        license_key: licenseId,
        file_hash: fileHash
      });

      return response;
    } catch (error) {
      console.error('Error verifying license online:', error);
      return { success: false, error: error.message };
    }
  }

  // Helper methods

  determineLicenseTier(valueScore) {
    if (valueScore >= 0.9) return 'Platinum';
    if (valueScore >= 0.8) return 'Gold';
    if (valueScore >= 0.6) return 'Silver';
    if (valueScore >= 0.4) return 'Bronze';
    return 'Standard';
  }

  generateLicenseTerms(tier, valueAssessment) {
    const tierTerms = {
      'Platinum': {
        commercialUse: true,
        modificationRights: 'attribution-required',
        distributionRights: 'controlled',
        exclusivityLevel: 'non-exclusive',
        revenueShareRequired: true,
        attributionRequired: true,
        sublicensingAllowed: true
      },
      'Gold': {
        commercialUse: true,
        modificationRights: 'attribution-required',
        distributionRights: 'standard',
        exclusivityLevel: 'non-exclusive',
        revenueShareRequired: true,
        attributionRequired: true,
        sublicensingAllowed: false
      },
      'Silver': {
        commercialUse: 'limited',
        modificationRights: 'attribution-required',
        distributionRights: 'standard',
        exclusivityLevel: 'non-exclusive',
        revenueShareRequired: false,
        attributionRequired: true,
        sublicensingAllowed: false
      },
      'Bronze': {
        commercialUse: false,
        modificationRights: 'free-with-attribution',
        distributionRights: 'open',
        exclusivityLevel: 'non-exclusive',
        revenueShareRequired: false,
        attributionRequired: true,
        sublicensingAllowed: false
      },
      'Standard': {
        commercialUse: false,
        modificationRights: 'free',
        distributionRights: 'open',
        exclusivityLevel: 'non-exclusive',
        revenueShareRequired: false,
        attributionRequired: false,
        sublicensingAllowed: false
      }
    };

    return tierTerms[tier] || tierTerms['Standard'];
  }

  calculatePricing(tier, valueAssessment) {
    const basePrices = {
      'Platinum': 500,
      'Gold': 250,
      'Silver': 100,
      'Bronze': 25,
      'Standard': 0
    };

    const basePrice = basePrices[tier] || 0;
    const valueMultiplier = 1 + (valueAssessment.valueScore || 0.5);

    return {
      basePriceUSD: Math.round(basePrice * valueMultiplier),
      currency: 'USD',
      pricingModel: 'value-based',
      revenueSharePercent: tier === 'Platinum' || tier === 'Gold' ? 70 : 0,
      pricingTier: tier.toLowerCase()
    };
  }

  getAllowedUses(tier) {
    const uses = {
      'Platinum': ['view', 'download', 'modify', 'distribute', 'commercial-use', 'sublicense'],
      'Gold': ['view', 'download', 'modify', 'distribute', 'commercial-use'],
      'Silver': ['view', 'download', 'modify', 'distribute'],
      'Bronze': ['view', 'download', 'modify'],
      'Standard': ['view', 'download']
    };

    return uses[tier] || uses['Standard'];
  }

  async calculateFileHash(fileData) {
    try {
      let content;

      if (fileData.content) {
        content = fileData.content;
      } else if (fileData.filepath && fs.existsSync(fileData.filepath)) {
        content = fs.readFileSync(fileData.filepath);
      } else {
        content = JSON.stringify(fileData);
      }

      return crypto.createHash(this.config.hashAlgorithm)
        .update(content)
        .digest('hex');

    } catch (error) {
      console.error('Error calculating file hash:', error);
      return crypto.createHash(this.config.hashAlgorithm)
        .update(JSON.stringify(fileData))
        .digest('hex');
    }
  }

  getFileSize(fileData) {
    try {
      if (fileData.size) return fileData.size;
      if (fileData.content) return Buffer.byteLength(fileData.content, 'utf8');
      if (fileData.filepath && fs.existsSync(fileData.filepath)) {
        return fs.statSync(fileData.filepath).size;
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  determineContentType(fileData) {
    const filepath = fileData.filepath || '';
    const extension = path.extname(filepath).toLowerCase();

    const contentTypes = {
      '.txt': 'text/plain',
      '.md': 'text/markdown',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.js': 'application/javascript',
      '.ts': 'application/typescript',
      '.py': 'text/x-python',
      '.java': 'text/x-java-source',
      '.cpp': 'text/x-c++src',
      '.c': 'text/x-csrc',
      '.html': 'text/html',
      '.css': 'text/css',
      '.json': 'application/json',
      '.xml': 'application/xml',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.mp4': 'video/mp4',
      '.mp3': 'audio/mpeg'
    };

    return contentTypes[extension] || 'application/octet-stream';
  }

  generateLicenseId() {
    const timestamp = Date.now().toString(36);
    const randomBytes = crypto.randomBytes(8).toString('hex');
    return `IPTO-${timestamp}-${randomBytes}`.toUpperCase();
  }

  async signLicense(licenseData) {
    if (!this.keyPair || !this.config.enableCryptographicSigning) {
      return null;
    }

    try {
      const { cryptographicSignature, signatureAlgorithm, publicKeyHash, ...dataToSign } = licenseData;
      const dataString = JSON.stringify(dataToSign, Object.keys(dataToSign).sort());

      return crypto.sign(this.config.signatureAlgorithm, Buffer.from(dataString))
        .update(dataString)
        .sign(this.keyPair.privateKey, 'hex');

    } catch (error) {
      console.error('Error signing license:', error);
      return null;
    }
  }

  async verifySignature(license) {
    if (!this.keyPair || !license.cryptographicSignature) {
      return false;
    }

    try {
      const { cryptographicSignature, signatureAlgorithm, publicKeyHash, ...dataToVerify } = license;
      const dataString = JSON.stringify(dataToVerify, Object.keys(dataToVerify).sort());

      return crypto.verify(
        this.config.signatureAlgorithm,
        Buffer.from(dataString),
        this.keyPair.publicKey,
        Buffer.from(cryptographicSignature, 'hex')
      );

    } catch (error) {
      console.error('Error verifying signature:', error);
      return false;
    }
  }

  signData(data) {
    if (!this.keyPair) return null;

    try {
      return crypto.sign(this.config.signatureAlgorithm, Buffer.from(data))
        .update(data)
        .sign(this.keyPair.privateKey, 'hex');
    } catch (error) {
      console.error('Error signing data:', error);
      return null;
    }
  }

  getPublicKeyHash() {
    if (!this.keyPair) return null;

    return crypto.createHash('sha256')
      .update(this.keyPair.publicKey)
      .digest('hex');
  }

  // Export public key for external verification
  getPublicKey() {
    return this.keyPair ? this.keyPair.publicKey : null;
  }

  // Get licensing statistics
  getLicensingStats() {
    return {
      systemVersion: '1.0',
      keyPairInitialized: !!this.keyPair,
      cryptographicSigning: this.config.enableCryptographicSigning,
      blockchainIntegration: this.config.enableBlockchainIntegration,
      supportedTiers: ['Platinum', 'Gold', 'Silver', 'Bronze', 'Standard'],
      signatureAlgorithm: this.config.signatureAlgorithm,
      hashAlgorithm: this.config.hashAlgorithm
    };
  }
}

module.exports = IPTOLicensingSystem;