# DMT Technical Specifications

## Project Overview
DMT (Data Management Tool) is an Electron.js desktop application that uses Vue.js for the frontend and TailwindCSS for styling. The application processes local files using locally running LLMs (Large Language Models) and VLMs (Vision Language Models) to generate quality scores and metadata.

## Architecture Overview

### Frontend Stack
- **Electron.js**: Desktop application framework
- **Vue.js**: Progressive JavaScript framework for building user interfaces
- **TailwindCSS**: Utility-first CSS framework for styling

### Backend/Processing Stack
- **node-llama-cpp**: For local LLM integration (as per https://node-llama-cpp.withcat.ai/guide/electron)
- **Local VLM**: Vision Language Model for image processing
- **SQLite**: Local database for storing processing state and metadata
- **Node.js**: Runtime environment for backend processes
- **WebRTC**: For P2P connectivity and file transfer

### Remote Services Stack
- **Remote API**: For user authentication, registration, and metadata sharing
- **STUN/TURN Servers**: For WebRTC connectivity
- **Version Checking Service**: For application updates
- **Model Download Service**: For initial model downloads and updates

## System Components

### 1. File Explorer Module
- Folder selection interface
- File/Folder annotation system
- Processing status visualization
- Basic file management capabilities

### 2. AI Processing Module
- Local LLM integration using node-llama-cpp
- Local VLM integration for image analysis
- Background processing queue system
- Document parsing for text files
- Image processing pipeline

### 3. Data Management Module
- SQLite database for:
  - Processing state tracking
  - Metadata storage
  - File manifest generation
- SHA-3 hash generation for all processed files
- Manifest creation containing:
  - Filename
  - Annotations (from file/folder)
  - Datetime
  - SHA-3 hash
  - LLM-generated metadata

### 4. Configuration Module
- Modular LLM/VLM model selection
- Processing preferences
- Annotation templates

### 5. Remote Features Module
- User authentication and registration
- WebRTC-based P2P file transfer
- Anonymized metadata sharing
- Version checking and update notifications
- Model download and update management

### 6. System Integration Module
- Idle detection system
- System tray integration (cross-platform)
- Background processing optimization

## Technical Requirements

### Electron.js Application Structure
```
src/
├── main/              # Main Electron process
├── renderer/          # Renderer process (Vue.js app)
├── preload/           # Preload scripts
└── assets/            # Static assets

models/                # Local AI model files
├── llm/               # LLM model files
└── vlm/               # VLM model files

data/                  # Local data storage
└── database.db        # SQLite database
```

### Database Schema
```sql
-- Files table
CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filepath TEXT UNIQUE,
  parent_folder_id INTEGER,
  annotation TEXT,
  sha3_hash TEXT,
  created_at DATETIME,
  updated_at DATETIME
);

-- Processing queue table
CREATE TABLE processing_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER,
  status TEXT, -- pending, processing, completed, failed
  quality_score REAL,
  metadata TEXT,
  queued_at DATETIME,
  processed_at DATETIME,
  FOREIGN KEY(file_id) REFERENCES files(id)
);

-- Manifest table
CREATE TABLE manifests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id INTEGER,
  filename TEXT,
  annotation TEXT,
  datetime DATETIME,
  sha3_hash TEXT,
  llm_metadata TEXT,
  created_at DATETIME,
  FOREIGN KEY(file_id) REFERENCES files(id)
);

-- User table (for remote features)
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT UNIQUE, -- Remote user ID
  username TEXT,
  email TEXT,
  auth_token TEXT,
  created_at DATETIME,
  last_login DATETIME
);

-- Models table (for model management)
CREATE TABLE models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  model_type TEXT, -- 'llm' or 'vlm'
  model_name TEXT,
  version TEXT,
  file_path TEXT,
  downloaded_at DATETIME,
  last_updated DATETIME
);
```

### File Processing Pipeline
1. User selects folder for processing
2. System scans folder for files
3. Files added to processing queue in database
4. Background process:
   a. Generates SHA-3 hash for each file
   b. Routes file based on type:
      - Text documents → LLM for quality scoring
      - Images → VLM for analysis, then LLM for scoring
   c. Creates manifest with all metadata
   d. Updates processing status in database
5. UI updates in real-time to show processing status

### Local AI Integration
- **LLM Integration**: node-llama-cpp as per official documentation
- **VLM Integration**: To be determined based on research
- **Model Configuration**: Modular system to specify model files
- **Resource Management**: Efficient memory usage for local AI models
- **Model Download**: Automatic download of initial models on first run
- **Model Updates**: Check for model updates via remote API

### Remote Features Integration
- **User Authentication**: OAuth2-based authentication with remote API
- **User Registration**: Registration flow with email verification
- **WebRTC Connectivity**: 
  - STUN/TURN server configuration
  - Peer connection establishment
  - Secure file transfer implementation
- **Metadata Sharing**: 
  - Anonymization of metadata before sharing
  - Opt-in consent mechanism
  - Secure transmission to remote API
- **Version Checking**: 
  - Periodic checks with remote API
  - Automatic update notifications
  - Download links for new versions
- **Model Management**:
  - Initial model download on first run
  - Model version checking via remote API
  - Automatic model updates

### Idle Processing System
- **Idle Detection**: Monitor system activity to determine idle state
- **Processing Scheduling**: Queue processing tasks for idle periods
- **Resource Throttling**: Adjust CPU/memory usage based on system load
- **Pause/Resume**: Ability to pause processing when user becomes active

### System Tray Integration
- **Cross-platform Support**: Consistent system tray functionality on Windows, macOS, and Linux
- **Background Processing**: Application continues to run in system tray when minimized
- **Status Indicators**: Visual indicators for processing status in system tray
- **Quick Actions**: Menu options for common actions directly from system tray

## UI/UX Design

### Main Window Components
1. **Folder Selection Panel**
   - Browse button for folder selection
   - Path display
   - Process folder button

2. **File Explorer View**
   - Tree view of selected folder
   - File/folder annotations
   - Processing status indicators

3. **Processing Table**
   - Real-time processing status
   - Quality scores
   - Processing time

4. **Annotation Panel**
   - Text area for file/folder annotations
   - Save annotations functionality

5. **Configuration Panel**
   - LLM/VLM model selection
   - Processing preferences
   - Idle processing settings

6. **User Account Panel**
   - Login/Registration interface
   - Account settings
   - Privacy controls for metadata sharing

7. **Model Management Panel**
   - Model download status
   - Model version information
   - Update notifications

## Security Considerations
- All processing happens locally (no data sent to external servers)
- Secure file hashing (SHA-3)
- Database encryption for sensitive metadata (if needed)
- Proper file system access permissions
- End-to-end encryption for WebRTC file transfers
- HTTPS for all remote API communications
- OAuth2 for secure authentication
- Granular privacy controls for metadata sharing
- Secure storage of model files

## Performance Considerations
- Background processing to avoid UI blocking
- Efficient database queries
- Memory management for local AI models
- Progress indicators for long-running operations
- WebRTC connection optimization
- Bandwidth management for P2P transfers
- Idle-based processing to minimize impact on user activities
- Cross-platform system tray optimization

## Error Handling
- Graceful handling of unsupported file types
- Retry mechanisms for failed processing
- Detailed error logging
- User-friendly error messages
- Network failure handling for remote features
- Fallback mechanisms for WebRTC connectivity
- Model download failure recovery
- Idle detection fallbacks

## Privacy and Data Protection
- Zero-access to user files (files never leave the local machine)
- Explicit opt-in for metadata sharing
- Anonymization of shared metadata
- Clear privacy policy and user controls
- GDPR-compliant data handling
- Local storage of sensitive user information
- Transparent model download and update process

## Future Extensibility
- Plugin architecture for additional AI models
- Cloud synchronization options
- Advanced search and filtering capabilities
- Export functionality for processed data
- Additional WebRTC features (voice/video calling)
- Multi-user collaboration features
- Advanced idle detection algorithms
- Enhanced system tray interactions