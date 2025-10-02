// Token Manager - Encrypted storage for JWT tokens and user data
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class TokenManager {
  constructor() {
    this.tokensFilePath = this.getTokensFilePath();
    this.encryptionKey = this.getOrCreateEncryptionKey();
    this.algorithm = 'aes-256-gcm';
  }

  // Get tokens file path
  getTokensFilePath() {
    try {
      const userDataPath = app.getPath('userData');
      return path.join(userDataPath, 'data', 'tokens.enc');
    } catch (error) {
      // Fallback for testing/non-electron environment
      const os = require('os');
      const fallbackPath = path.join(os.homedir(), '.ipto-dmt');
      return path.join(fallbackPath, 'data', 'tokens.enc');
    }
  }

  // Get or create encryption key
  getOrCreateEncryptionKey() {
    try {
      const userDataPath = app.getPath('userData');
      const keyPath = path.join(userDataPath, 'data', '.key');

      // Ensure directory exists
      const dir = path.dirname(keyPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Check if key exists
      if (fs.existsSync(keyPath)) {
        const keyData = fs.readFileSync(keyPath, 'utf8');
        return Buffer.from(keyData, 'hex');
      }

      // Generate new key
      const key = crypto.randomBytes(32); // 256 bits
      fs.writeFileSync(keyPath, key.toString('hex'), 'utf8');

      // Set restrictive permissions (owner read/write only)
      try {
        fs.chmodSync(keyPath, 0o600);
      } catch (error) {
        console.warn('Unable to set file permissions:', error.message);
      }

      return key;
    } catch (error) {
      console.error('Error managing encryption key:', error);
      // Fallback to session-only key (not persisted)
      return crypto.randomBytes(32);
    }
  }

  // Encrypt data
  encrypt(data) {
    try {
      const iv = crypto.randomBytes(16); // Initialization vector
      const cipher = crypto.createCipheriv(this.algorithm, this.encryptionKey, iv);

      const encrypted = Buffer.concat([
        cipher.update(JSON.stringify(data), 'utf8'),
        cipher.final()
      ]);

      const authTag = cipher.getAuthTag();

      // Return IV + authTag + encrypted data
      return Buffer.concat([iv, authTag, encrypted]).toString('base64');
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt token data');
    }
  }

  // Decrypt data
  decrypt(encryptedData) {
    try {
      const buffer = Buffer.from(encryptedData, 'base64');

      // Extract IV (16 bytes), authTag (16 bytes), and encrypted data
      const iv = buffer.slice(0, 16);
      const authTag = buffer.slice(16, 32);
      const encrypted = buffer.slice(32);

      const decipher = crypto.createDecipheriv(this.algorithm, this.encryptionKey, iv);
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);

      return JSON.parse(decrypted.toString('utf8'));
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt token data');
    }
  }

  // Save tokens to encrypted file
  async saveTokens(accessToken, refreshToken, user = null) {
    try {
      const tokenData = {
        accessToken,
        refreshToken,
        user,
        savedAt: new Date().toISOString()
      };

      const encrypted = this.encrypt(tokenData);

      // Ensure directory exists
      const dir = path.dirname(this.tokensFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write encrypted file
      fs.writeFileSync(this.tokensFilePath, encrypted, 'utf8');

      // Set restrictive permissions
      try {
        fs.chmodSync(this.tokensFilePath, 0o600);
      } catch (error) {
        console.warn('Unable to set file permissions:', error.message);
      }

      console.log('Tokens saved securely');
      return true;
    } catch (error) {
      console.error('Error saving tokens:', error);
      return false;
    }
  }

  // Load tokens from encrypted file
  async loadTokens() {
    try {
      if (!fs.existsSync(this.tokensFilePath)) {
        return null;
      }

      const encrypted = fs.readFileSync(this.tokensFilePath, 'utf8');
      const tokenData = this.decrypt(encrypted);

      // Validate token data
      if (!tokenData.accessToken || !tokenData.refreshToken) {
        console.warn('Invalid token data found');
        return null;
      }

      return tokenData;
    } catch (error) {
      console.error('Error loading tokens:', error);
      // If we can't decrypt, remove the corrupted file
      try {
        fs.unlinkSync(this.tokensFilePath);
      } catch (unlinkError) {
        console.error('Error removing corrupted tokens file:', unlinkError);
      }
      return null;
    }
  }

  // Get access token
  async getAccessToken() {
    const tokenData = await this.loadTokens();
    return tokenData?.accessToken || null;
  }

  // Get refresh token
  async getRefreshToken() {
    const tokenData = await this.loadTokens();
    return tokenData?.refreshToken || null;
  }

  // Get user data
  async getUser() {
    const tokenData = await this.loadTokens();
    return tokenData?.user || null;
  }

  // Update user data (keep tokens)
  async updateUser(user) {
    try {
      const tokenData = await this.loadTokens();
      if (!tokenData) {
        console.warn('No tokens found, cannot update user');
        return false;
      }

      tokenData.user = user;
      const encrypted = this.encrypt(tokenData);
      fs.writeFileSync(this.tokensFilePath, encrypted, 'utf8');

      console.log('User data updated');
      return true;
    } catch (error) {
      console.error('Error updating user:', error);
      return false;
    }
  }

  // Clear tokens (logout)
  async clearTokens() {
    try {
      if (fs.existsSync(this.tokensFilePath)) {
        fs.unlinkSync(this.tokensFilePath);
        console.log('Tokens cleared');
      }
      return true;
    } catch (error) {
      console.error('Error clearing tokens:', error);
      return false;
    }
  }

  // Check if tokens are valid (basic check)
  async areTokensValid() {
    try {
      const tokenData = await this.loadTokens();
      if (!tokenData) {
        return false;
      }

      // Check if tokens are too old (basic validation)
      const savedAt = new Date(tokenData.savedAt);
      const now = new Date();
      const daysSince = (now - savedAt) / (1000 * 60 * 60 * 24);

      // If tokens are older than 30 days, consider them invalid
      if (daysSince > 30) {
        console.log('Tokens expired (too old)');
        await this.clearTokens();
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating tokens:', error);
      return false;
    }
  }

  // Decode JWT token (without verification, just for info)
  decodeToken(token) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      const payload = Buffer.from(parts[1], 'base64').toString('utf8');
      return JSON.parse(payload);
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }

  // Get token expiry
  async getTokenExpiry() {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        return null;
      }

      const decoded = this.decodeToken(accessToken);
      if (decoded && decoded.exp) {
        return new Date(decoded.exp * 1000);
      }

      return null;
    } catch (error) {
      console.error('Error getting token expiry:', error);
      return null;
    }
  }

  // Check if token is expired
  async isTokenExpired() {
    try {
      const expiry = await this.getTokenExpiry();
      if (!expiry) {
        return true;
      }

      return new Date() > expiry;
    } catch (error) {
      console.error('Error checking token expiry:', error);
      return true;
    }
  }
}

module.exports = TokenManager;
