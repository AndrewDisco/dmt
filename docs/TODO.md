# DMT Project TODO List

## Project Overview
DMT (Data Management Tool) is an Electron.js application built with Vue.js and TailwindCSS that processes local files using local LLMs and VLMs to generate quality scores and metadata.

## Phase 1: Project Setup and Core Architecture
- [ ] Initialize Electron.js project with Vue.js and TailwindCSS
- [ ] Set up project structure and directory organization
- [ ] Configure build system and development environment
- [ ] Implement basic file explorer UI component
- [ ] Add folder selection functionality
- [ ] Implement file/folder annotation feature

## Phase 2: Local AI Integration
- [ ] Integrate node-llama-cpp for local LLM support
- [ ] Implement local VLM (Vision Language Model) integration
- [ ] Create background processing system
- [ ] Implement document parsing for LLM quality scoring
- [ ] Implement image processing pipeline for VLM analysis
- [ ] Implement initial model file download on first run
- [ ] Set up local model storage and management
- [ ] Implement model version checking via remote API

## Phase 3: Data Management and Storage
- [ ] Set up SQLite database integration
- [ ] Design database schema for file metadata and processing state
- [ ] Implement SHA-3 hash generation for files
- [ ] Create manifest generation system (filename, annotation, datetime, SHA-3, LLM metadata)
- [ ] Build database storage for processing results

## Phase 4: UI/UX Implementation
- [ ] Create file explorer with processing status indicators
- [ ] Implement processing table view in file explorer
- [ ] Add real-time status updates for background processes
- [ ] Design intuitive annotation interface
- [ ] Implement modular configuration for LLM/VLM model selection

## Phase 5: Background Processing Optimization
- [ ] Implement idle detection system
- [ ] Configure processing to run only when machine is idle
- [ ] Add system tray integration for all platforms
- [ ] Implement background processing controls
- [ ] Optimize resource usage during processing

## Phase 6: Remote Features Integration
- [ ] Implement optional login using remote API
- [ ] Implement user registration using remote API
- [ ] Enable P2P connectivity using WebRTC for file transfer
- [ ] Implement STUN/TURN server hosting for WebRTC
- [ ] Add anonymized data sharing of metadata to remote API
- [ ] Implement remote API for version checking and upgrade notifications
- [ ] Ensure all messaging is privacy-first with no file access

## Phase 7: Testing and Optimization
- [ ] Write unit tests for core components
- [ ] Implement end-to-end testing
- [ ] Optimize background processing performance
- [ ] Add error handling and recovery mechanisms
- [ ] Conduct user acceptance testing

## Phase 8: Documentation and Deployment
- [ ] Create user documentation
- [ ] Write developer setup guide
- [ ] Prepare deployment package
- [ ] Create configuration documentation
- [ ] Final testing and quality assurance

## Future Enhancements
- [ ] Cloud synchronization option
- [ ] Advanced search and filtering capabilities
- [ ] Export functionality for processed data
- [ ] Plugin system for additional AI models
- [ ] Multi-language UI support