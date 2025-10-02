const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

// WebRTC File Transfer Manager
class WebRTCFileTransfer extends EventEmitter {
  constructor() {
    super();
    this.connections = new Map(); // key -> RTCPeerConnection
    this.fileShares = new Map(); // hash -> file info
    this.pendingTransfers = new Map(); // transferId -> transfer info
    this.chunkSize = 64 * 1024; // 64KB chunks

    // Will be populated from API
    this.rtcConfig = null;
    this.credentialsExpiry = null;
  }

  // Get ICE configuration (STUN/TURN) from API with caching
  async getICEConfiguration() {
    const { getApiClient } = require('../api/ApiClient');
    const { getAuthService } = require('../auth/AuthService');

    try {
      // Check cache
      if (this.rtcConfig && this.credentialsExpiry && Date.now() < this.credentialsExpiry) {
        return this.rtcConfig;
      }

      const authService = getAuthService();
      const isAuthenticated = await authService.getAuthStatus();

      if (isAuthenticated.isAuthenticated) {
        // Fetch real credentials from API
        const apiClient = getApiClient();
        const response = await apiClient.get('/api/v1/stun-turn/config');

        if (response.success) {
          this.rtcConfig = {
            iceServers: response.ice_servers,
            iceCandidatePoolSize: 10
          };
          this.credentialsExpiry = new Date(response.expires_at).getTime();

          console.log('Fetched STUN/TURN credentials from API');
          return this.rtcConfig;
        }
      }

      // Fallback to public STUN only
      console.log('Using fallback STUN configuration');
      this.rtcConfig = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ],
        iceCandidatePoolSize: 10
      };

      return this.rtcConfig;
    } catch (error) {
      console.error('Error fetching ICE configuration:', error);

      // Return public STUN as fallback
      return {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' }
        ],
        iceCandidatePoolSize: 10
      };
    }
  }

  // Generate a unique hash for file sharing
  generateFileHash(filePath, fileName) {
    const timestamp = Date.now().toString();
    const random = crypto.randomBytes(16).toString('hex');
    const fileInfo = `${filePath}-${fileName}-${timestamp}`;

    return crypto
      .createHash('sha256')
      .update(fileInfo + random)
      .digest('hex')
      .substring(0, 16); // 16 character hash
  }

  // Share a file and get a hash key
  async shareFile(filePath) {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error('File does not exist');
      }

      const stats = fs.statSync(filePath);
      const fileName = path.basename(filePath);
      const fileSize = stats.size;
      const hash = this.generateFileHash(filePath, fileName);

      const fileInfo = {
        hash,
        filePath,
        fileName,
        fileSize,
        mimeType: this.getMimeType(fileName),
        createdAt: Date.now(),
        downloads: 0,
        maxDownloads: 10, // Limit downloads
        expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
      };

      this.fileShares.set(hash, fileInfo);

      console.log(`File shared: ${fileName} with hash: ${hash}`);
      this.emit('file-shared', fileInfo);

      return {
        success: true,
        hash,
        fileName,
        fileSize,
        expiresAt: fileInfo.expiresAt
      };

    } catch (error) {
      console.error('Error sharing file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get file info by hash (for receiving)
  getFileInfo(hash) {
    const fileInfo = this.fileShares.get(hash);

    if (!fileInfo) {
      return { success: false, error: 'File not found' };
    }

    if (Date.now() > fileInfo.expiresAt) {
      this.fileShares.delete(hash);
      return { success: false, error: 'File share has expired' };
    }

    if (fileInfo.downloads >= fileInfo.maxDownloads) {
      return { success: false, error: 'Download limit exceeded' };
    }

    return {
      success: true,
      fileName: fileInfo.fileName,
      fileSize: fileInfo.fileSize,
      mimeType: fileInfo.mimeType
    };
  }

  // Create peer connection for file transfer
  async createPeerConnection(hash, isInitiator = false) {
    try {
      const rtcConfig = await this.getICEConfiguration();
      const pc = new RTCPeerConnection(rtcConfig);
      const connectionId = crypto.randomUUID();

      // Setup data channel for file transfer
      let dataChannel;

      if (isInitiator) {
        dataChannel = pc.createDataChannel('fileTransfer', {
          ordered: true,
          maxRetransmits: 3
        });
        this.setupDataChannel(dataChannel, hash, connectionId);
      } else {
        pc.addEventListener('datachannel', (event) => {
          dataChannel = event.channel;
          this.setupDataChannel(dataChannel, hash, connectionId);
        });
      }

      // Handle ICE candidates
      pc.addEventListener('icecandidate', (event) => {
        if (event.candidate) {
          this.emit('ice-candidate', {
            connectionId,
            candidate: event.candidate
          });
        }
      });

      // Handle connection state
      pc.addEventListener('connectionstatechange', () => {
        console.log(`Connection state: ${pc.connectionState}`);
        this.emit('connection-state-change', {
          connectionId,
          state: pc.connectionState
        });

        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          this.connections.delete(connectionId);
        }
      });

      this.connections.set(connectionId, {
        pc,
        dataChannel,
        hash,
        isInitiator,
        createdAt: Date.now()
      });

      return {
        success: true,
        connectionId,
        peerConnection: pc
      };

    } catch (error) {
      console.error('Error creating peer connection:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Setup data channel for file transfer
  setupDataChannel(dataChannel, hash, connectionId) {
    const transferId = crypto.randomUUID();

    dataChannel.addEventListener('open', () => {
      console.log('Data channel opened');
      this.emit('data-channel-open', { connectionId, transferId });
    });

    dataChannel.addEventListener('close', () => {
      console.log('Data channel closed');
      this.emit('data-channel-close', { connectionId, transferId });
    });

    dataChannel.addEventListener('error', (error) => {
      console.error('Data channel error:', error);
      this.emit('data-channel-error', { connectionId, transferId, error });
    });

    dataChannel.addEventListener('message', (event) => {
      this.handleDataChannelMessage(event, hash, transferId, connectionId);
    });

    // Store data channel reference
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.dataChannel = dataChannel;
      connection.transferId = transferId;
    }
  }

  // Handle incoming data channel messages
  async handleDataChannelMessage(event, hash, transferId, connectionId) {
    try {
      const message = JSON.parse(event.data);

      switch (message.type) {
        case 'request-file':
          await this.handleFileRequest(message, hash, transferId, connectionId);
          break;

        case 'file-info':
          this.handleFileInfo(message, transferId);
          break;

        case 'file-chunk':
          this.handleFileChunk(message, transferId);
          break;

        case 'transfer-complete':
          this.handleTransferComplete(message, transferId);
          break;

        case 'transfer-error':
          this.handleTransferError(message, transferId);
          break;
      }
    } catch (error) {
      console.error('Error handling data channel message:', error);
    }
  }

  // Handle file request
  async handleFileRequest(message, hash, transferId, connectionId) {
    const fileInfo = this.fileShares.get(hash);
    const connection = this.connections.get(connectionId);

    if (!fileInfo || !connection) {
      this.sendMessage(connection.dataChannel, {
        type: 'transfer-error',
        error: 'File not found or connection invalid'
      });
      return;
    }

    // Check if file still exists
    if (!fs.existsSync(fileInfo.filePath)) {
      this.sendMessage(connection.dataChannel, {
        type: 'transfer-error',
        error: 'File no longer exists'
      });
      return;
    }

    // Send file info
    this.sendMessage(connection.dataChannel, {
      type: 'file-info',
      fileName: fileInfo.fileName,
      fileSize: fileInfo.fileSize,
      mimeType: fileInfo.mimeType,
      transferId
    });

    // Start sending file chunks
    await this.sendFileInChunks(fileInfo.filePath, transferId, connection.dataChannel);
  }

  // Send file in chunks
  async sendFileInChunks(filePath, transferId, dataChannel) {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      const totalChunks = Math.ceil(fileBuffer.length / this.chunkSize);

      this.pendingTransfers.set(transferId, {
        totalChunks,
        sentChunks: 0,
        totalSize: fileBuffer.length
      });

      for (let i = 0; i < totalChunks; i++) {
        const start = i * this.chunkSize;
        const end = Math.min(start + this.chunkSize, fileBuffer.length);
        const chunk = fileBuffer.slice(start, end);

        // Convert chunk to base64 for JSON transmission
        const chunkData = chunk.toString('base64');

        this.sendMessage(dataChannel, {
          type: 'file-chunk',
          transferId,
          chunkIndex: i,
          totalChunks,
          data: chunkData,
          isLastChunk: i === totalChunks - 1
        });

        // Update progress
        const transfer = this.pendingTransfers.get(transferId);
        transfer.sentChunks = i + 1;

        this.emit('transfer-progress', {
          transferId,
          progress: (transfer.sentChunks / transfer.totalChunks) * 100,
          sentChunks: transfer.sentChunks,
          totalChunks: transfer.totalChunks
        });

        // Small delay to prevent overwhelming the connection
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      // Send completion message
      this.sendMessage(dataChannel, {
        type: 'transfer-complete',
        transferId
      });

      this.pendingTransfers.delete(transferId);

      // Update download count
      const hash = [...this.fileShares.entries()]
        .find(([, info]) => info.filePath === filePath)?.[0];
      if (hash) {
        const fileInfo = this.fileShares.get(hash);
        fileInfo.downloads++;
      }

    } catch (error) {
      console.error('Error sending file chunks:', error);
      this.sendMessage(dataChannel, {
        type: 'transfer-error',
        transferId,
        error: error.message
      });
    }
  }

  // Handle file info received
  handleFileInfo(message, transferId) {
    this.pendingTransfers.set(transferId, {
      fileName: message.fileName,
      fileSize: message.fileSize,
      mimeType: message.mimeType,
      receivedChunks: [],
      totalChunks: 0,
      receivedSize: 0
    });

    this.emit('file-info-received', {
      transferId,
      fileName: message.fileName,
      fileSize: message.fileSize,
      mimeType: message.mimeType
    });
  }

  // Handle file chunk received
  handleFileChunk(message, transferId) {
    const transfer = this.pendingTransfers.get(transferId);
    if (!transfer) return;

    // Store chunk
    transfer.receivedChunks[message.chunkIndex] = message.data;
    transfer.totalChunks = message.totalChunks;
    transfer.receivedSize += Buffer.from(message.data, 'base64').length;

    const progress = (Object.keys(transfer.receivedChunks).length / transfer.totalChunks) * 100;

    this.emit('transfer-progress', {
      transferId,
      progress,
      receivedChunks: Object.keys(transfer.receivedChunks).length,
      totalChunks: transfer.totalChunks
    });

    // Check if transfer is complete
    if (message.isLastChunk && Object.keys(transfer.receivedChunks).length === transfer.totalChunks) {
      this.completeFileReceive(transferId);
    }
  }

  // Complete file receive
  completeFileReceive(transferId) {
    const transfer = this.pendingTransfers.get(transferId);
    if (!transfer) return;

    try {
      // Reconstruct file from chunks
      const chunks = [];
      for (let i = 0; i < transfer.totalChunks; i++) {
        if (transfer.receivedChunks[i]) {
          chunks.push(Buffer.from(transfer.receivedChunks[i], 'base64'));
        }
      }

      const fileBuffer = Buffer.concat(chunks);

      this.emit('file-received', {
        transferId,
        fileName: transfer.fileName,
        fileSize: transfer.fileSize,
        mimeType: transfer.mimeType,
        fileBuffer
      });

      this.pendingTransfers.delete(transferId);

    } catch (error) {
      console.error('Error completing file receive:', error);
      this.emit('transfer-error', { transferId, error: error.message });
    }
  }

  // Handle transfer complete
  handleTransferComplete(message, transferId) {
    this.emit('transfer-complete', { transferId });
    this.pendingTransfers.delete(transferId);
  }

  // Handle transfer error
  handleTransferError(message, transferId) {
    this.emit('transfer-error', {
      transferId,
      error: message.error
    });
    this.pendingTransfers.delete(transferId);
  }

  // Send message through data channel
  sendMessage(dataChannel, message) {
    if (dataChannel && dataChannel.readyState === 'open') {
      dataChannel.send(JSON.stringify(message));
    }
  }

  // Request file download by hash
  async requestFile(hash, connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.dataChannel) {
      return { success: false, error: 'Invalid connection' };
    }

    this.sendMessage(connection.dataChannel, {
      type: 'request-file',
      hash
    });

    return { success: true };
  }

  // Create offer for WebRTC connection
  async createOffer(connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      return { success: false, error: 'Connection not found' };
    }

    try {
      const offer = await connection.pc.createOffer();
      await connection.pc.setLocalDescription(offer);

      return {
        success: true,
        offer: offer
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Create answer for WebRTC connection
  async createAnswer(connectionId, offer) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      return { success: false, error: 'Connection not found' };
    }

    try {
      await connection.pc.setRemoteDescription(offer);
      const answer = await connection.pc.createAnswer();
      await connection.pc.setLocalDescription(answer);

      return {
        success: true,
        answer: answer
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Set remote description
  async setRemoteDescription(connectionId, description) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      return { success: false, error: 'Connection not found' };
    }

    try {
      await connection.pc.setRemoteDescription(description);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Add ICE candidate
  async addIceCandidate(connectionId, candidate) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      return { success: false, error: 'Connection not found' };
    }

    try {
      await connection.pc.addIceCandidate(candidate);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get mime type from file extension
  getMimeType(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const mimeTypes = {
      '.txt': 'text/plain',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.mp4': 'video/mp4',
      '.mp3': 'audio/mpeg',
      '.zip': 'application/zip',
      '.json': 'application/json'
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }

  // Get active shares
  getActiveShares() {
    const now = Date.now();
    const activeShares = [];

    for (const [hash, fileInfo] of this.fileShares) {
      if (now <= fileInfo.expiresAt && fileInfo.downloads < fileInfo.maxDownloads) {
        activeShares.push({
          hash,
          fileName: fileInfo.fileName,
          fileSize: fileInfo.fileSize,
          downloads: fileInfo.downloads,
          maxDownloads: fileInfo.maxDownloads,
          expiresAt: fileInfo.expiresAt,
          createdAt: fileInfo.createdAt
        });
      }
    }

    return activeShares;
  }

  // Cleanup expired shares
  cleanupExpiredShares() {
    const now = Date.now();

    for (const [hash, fileInfo] of this.fileShares) {
      if (now > fileInfo.expiresAt || fileInfo.downloads >= fileInfo.maxDownloads) {
        this.fileShares.delete(hash);
        this.emit('share-expired', { hash, fileName: fileInfo.fileName });
      }
    }
  }

  // Close connection
  closeConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      if (connection.dataChannel) {
        connection.dataChannel.close();
      }
      connection.pc.close();
      this.connections.delete(connectionId);
    }
  }

  // Cleanup all connections and shares
  cleanup() {
    for (const [connectionId] of this.connections) {
      this.closeConnection(connectionId);
    }

    this.fileShares.clear();
    this.pendingTransfers.clear();
  }
}

module.exports = WebRTCFileTransfer;