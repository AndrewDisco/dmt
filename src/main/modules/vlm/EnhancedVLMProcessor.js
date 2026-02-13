const path = require('path');
const fs = require('fs');
const fsPromises = fs.promises;
const { getModelsPath } = require('../../utils');

// Async version for non-blocking file header reading
async function readGgufHeaderAsync(filePath) {
  let fd;
  try {
    fd = await fsPromises.open(filePath, 'r');
    const buf = Buffer.alloc(4);
    const { bytesRead } = await fd.read(buf, 0, 4, 0);
    if (bytesRead < 4) {
      return null;
    }
    return buf.toString('utf8');
  } catch (error) {
    return null;
  } finally {
    if (fd) await fd.close();
  }
}

// Sync version kept for compatibility
function readGgufHeader(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) {
      return null;
    }
    return buf.toString('utf8');
  } catch (error) {
    return null;
  }
}

// Async version for non-blocking LFS pointer check
async function isGitLfsPointerAsync(filePath) {
  try {
    const content = await fsPromises.readFile(filePath, 'utf8');
    const firstLine = content.split('\n')[0];
    return firstLine.trim() === 'version https://git-lfs.github.com/spec/v1';
  } catch (error) {
    return false;
  }
}

// Sync version kept for compatibility
function isGitLfsPointer(filePath) {
  try {
    const firstLine = fs.readFileSync(filePath, 'utf8').split('\n')[0];
    return firstLine.trim() === 'version https://git-lfs.github.com/spec/v1';
  } catch (error) {
    return false;
  }
}

/**
 * Enhanced VLM (Vision-Language Model) Processor
 *
 * This class provides advanced image processing and analysis capabilities using
 * local vision-language models. It supports the LFM2-VL-450M model and provides
 * comprehensive image content analysis, quality assessment, and value estimation.
 *
 * Features:
 * - Real VLM integration with LFM2-VL-450M model
 * - Advanced image analysis and understanding
 * - Content quality assessment for images
 * - Commercial and educational value estimation
 * - Caching for performance optimization
 * - Support for multiple image formats
 * - Batch processing capabilities
 *
 * @author IPTO-DMT Development Team
 * @version 1.0.0
 */
class EnhancedVLMProcessor {
  constructor({ llamaInstance = null, onStatus = null } = {}) {
    this.llamaInstance = llamaInstance;
    this.onStatus = typeof onStatus === 'function' ? onStatus : null;
    this.vlmModel = null;
    this.vlmContext = null;
    this.vlmSession = null;
    this.isInitialized = false;
    this.cache = new Map();
    this.maxCacheSize = 50;
    this.supportedFormats = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.svg'];

    // Performance metrics
    this.stats = {
      totalProcessed: 0,
      cacheHits: 0,
      averageProcessingTime: 0,
      lastProcessedAt: null
    };

    // Initialize automatically
    this.initializeVLM().catch(error => {
      console.error('VLM initialization failed:', error.message);
    });
  }

  emitStatus(state, message = null) {
    if (!this.onStatus) {
      return;
    }
    this.onStatus({
      state,
      message
    });
  }

  /**
   * Initialize the VLM system with LFM2-VL model
   */
  async initializeVLM() {
    if (this.isInitialized) return;

    try {
      console.log('🚀 Initializing Enhanced VLM Processor...');
      this.emitStatus('loading');

      // Yield to event loop so renderer can display loading UI before sync operations
      await new Promise(resolve => setImmediate(resolve));

      // Dynamic import of node-llama-cpp
      const {
        getLlama,
        LlamaMultimodalModel,
        LlamaMultimodalChatSession
      } = await import('node-llama-cpp');

      // Get Llama instance (shared if provided)
      if (!this.llamaInstance) {
        this.llamaInstance = await getLlama({
          build: 'never',
          usePrebuiltBinaries: true,
          skipDownload: true,
          progressLogs: true
        });
      }
      const llama = this.llamaInstance.llama ? this.llamaInstance.llama : this.llamaInstance;

      // Yield before model path discovery
      await new Promise(resolve => setImmediate(resolve));

      // Get model paths (using async version to keep UI responsive)
      const modelPath = await this.getVLMModelPathAsync();
      const projectorPath = await this.getVLMProjectorPathAsync();

      // Yield before file validation
      await new Promise(resolve => setImmediate(resolve));

      if (!modelPath) {
        throw new Error('VLM model not found');
      }
      try {
        await fsPromises.access(modelPath);
      } catch {
        throw new Error(`VLM model not found at path: ${modelPath}`);
      }

      if (!projectorPath) {
        throw new Error('VLM projector not found');
      }
      try {
        await fsPromises.access(projectorPath);
      } catch {
        throw new Error(`VLM projector not found at path: ${projectorPath}`);
      }

      if (await isGitLfsPointerAsync(modelPath) || await isGitLfsPointerAsync(projectorPath)) {
        throw new Error('VLM model/projector is a Git LFS pointer. Download the actual GGUF files.');
      }
      const modelHeader = await readGgufHeaderAsync(modelPath);
      const projectorHeader = await readGgufHeaderAsync(projectorPath);
      if (modelHeader !== 'GGUF' || projectorHeader !== 'GGUF') {
        throw new Error('VLM model/projector does not appear to be a valid GGUF file.');
      }

      // Yield before heavy model loading
      await new Promise(resolve => setImmediate(resolve));

      console.log(`📁 Loading VLM model: ${path.basename(modelPath)}`);

      // Load the multimodal model
      this.vlmModel = await LlamaMultimodalModel.create({
        _llama: llama,
        modelPath: modelPath,
        mmprojPath: projectorPath,
        enableVision: true,
        enableAudio: false, // Focus on vision for now
        maxImageCache: this.maxCacheSize,
        contextSize: 4096,
        gpuLayers: -1 // Use GPU if available
      });

      await this.runSelfTest();

      console.log('🔍 VLM Model capabilities:', this.vlmModel.getVisionCapabilities());

      // Create context
      this.vlmContext = await this.vlmModel.createContext({
        contextSize: 4096,
        maxImagesInContext: 3
      });

      // Create chat session
      this.vlmSession = await LlamaMultimodalChatSession.create({
        context: this.vlmContext,
        systemPrompt: `You are an expert image analyst and content evaluator. You have advanced capabilities to:

1. **Visual Content Analysis**: Describe images in detail, identifying objects, people, text, scenes, and activities
2. **Quality Assessment**: Evaluate technical quality, composition, clarity, and professional standards
3. **Content Value Estimation**: Assess educational, commercial, artistic, and informational value
4. **Text Recognition**: Read and transcribe any text visible in images
5. **Technical Analysis**: Analyze charts, diagrams, screenshots, and technical content

When analyzing images:
- Be thorough and accurate in your descriptions
- Provide specific details about visual elements
- Assess both aesthetic and functional qualities
- Consider commercial and educational applications
- Identify any text or technical content
- Rate overall quality and value objectively

Respond with detailed, structured analysis that can be used for content management and licensing decisions.`,
        autoProcessImages: true,
        temperature: 0.3 // Lower temperature for more consistent analysis
      });

      this.isInitialized = true;
      this.emitStatus('ready');
      console.log('✅ Enhanced VLM Processor initialized successfully!');

    } catch (error) {
      console.error('❌ Failed to initialize VLM Processor:', error);
      this.emitStatus('error', error.message || String(error));
      this.isInitialized = false;
      throw error;
    }
  }

  async runSelfTest() {
    if (!this.vlmModel) {
      throw new Error('VLM model is not loaded');
    }

    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
    const buffer = Buffer.from(pngBase64, 'base64');
    const embedding = await this.vlmModel.processImage({
      buffer,
      mimeType: 'image/png'
    });

    if (!embedding || !embedding.embedding || embedding.embedding.length === 0) {
      throw new Error('VLM self-test failed to produce embeddings');
    }
  }

  /**
   * Get the path to the VLM model file (async version)
   */
  async getVLMModelPathAsync() {
    const modelsDir = path.join(getModelsPath(), 'vlm');
    try {
      await fsPromises.access(modelsDir);
      const files = await fsPromises.readdir(modelsDir);
      const candidates = files
        .filter((file) => file.toLowerCase().endsWith('.gguf') && !file.toLowerCase().includes('mmproj'));
      if (candidates.length > 0) {
        return path.join(modelsDir, candidates[0]);
      }
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Get the path to the VLM model file (sync version for compatibility)
   */
  getVLMModelPath() {
    const modelsDir = path.join(getModelsPath(), 'vlm');
    if (fs.existsSync(modelsDir)) {
      const candidates = fs.readdirSync(modelsDir)
        .filter((file) => file.toLowerCase().endsWith('.gguf') && !file.toLowerCase().includes('mmproj'));
      if (candidates.length > 0) {
        return path.join(modelsDir, candidates[0]);
      }
    }

    return null;
  }

  /**
   * Get the path to the VLM projector file (async version)
   */
  async getVLMProjectorPathAsync() {
    const modelsDir = path.join(getModelsPath(), 'vlm');
    try {
      await fsPromises.access(modelsDir);
      const files = await fsPromises.readdir(modelsDir);
      const candidates = files
        .filter((file) => file.toLowerCase().endsWith('.gguf') && file.toLowerCase().includes('mmproj'));
      if (candidates.length > 0) {
        return path.join(modelsDir, candidates[0]);
      }
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Get the path to the VLM projector file (sync version for compatibility)
   */
  getVLMProjectorPath() {
    const modelsDir = path.join(getModelsPath(), 'vlm');
    if (fs.existsSync(modelsDir)) {
      const candidates = fs.readdirSync(modelsDir)
        .filter((file) => file.toLowerCase().endsWith('.gguf') && file.toLowerCase().includes('mmproj'));
      if (candidates.length > 0) {
        return path.join(modelsDir, candidates[0]);
      }
    }

    return null;
  }

  /**
   * Process an image file with comprehensive VLM analysis
   *
   * @param {Object} fileData - File data object with path and metadata
   * @param {Object} options - Processing options
   * @returns {Object} Comprehensive analysis results
   */
  async processFile(fileData, options = {}) {
    if (!this.isInitialized) {
      await this.initializeVLM();
    }

    if (!fileData || !fileData.filepath) {
      return this.createErrorResponse('Invalid file data provided', fileData);
    }

    // Check if it's an image file
    const fileExtension = path.extname(fileData.filepath).toLowerCase();
    if (!this.supportedFormats.includes(fileExtension)) {
      return this.createErrorResponse(`Unsupported image format: ${fileExtension}`, fileData);
    }

    const startTime = Date.now();

    try {
      // Check cache first
      const cacheKey = this.generateCacheKey(fileData);
      if (this.cache.has(cacheKey) && !options.skipCache) {
        this.stats.cacheHits++;
        console.log(`⚡ Using cached analysis for: ${path.basename(fileData.filepath)}`);
        return this.cache.get(cacheKey);
      }

      console.log(`🖼️ Processing image: ${path.basename(fileData.filepath)}`);

      // Perform comprehensive image analysis
      const analysis = await this.performComprehensiveImageAnalysis(fileData, options);

      // Calculate processing time
      const processingTime = Date.now() - startTime;
      analysis.metadata.processingTime = processingTime;

      // Update statistics
      this.updateStats(processingTime);

      // Cache the result
      this.cacheResult(cacheKey, analysis);

      console.log(`✅ Image analysis complete: ${analysis.qualityScore.toFixed(3)} quality, ${analysis.valueScore.toFixed(3)} value`);

      return analysis;

    } catch (error) {
      console.error(`❌ Error processing image ${fileData.filepath}:`, error);
      return this.createErrorResponse(error.message, fileData, Date.now() - startTime);
    }
  }

  /**
   * Perform comprehensive image analysis using VLM
   */
  async performComprehensiveImageAnalysis(fileData, options = {}) {
    const imagePath = fileData.filepath;

    // Prepare image input
    const imageInput = { path: imagePath };

    // Perform multi-stage analysis
    const analysisPromises = [
      this.analyzeImageContent(imageInput, options),
      this.assessImageQuality(imageInput, options),
      this.evaluateImageValue(imageInput, options),
      this.extractTextContent(imageInput, options),
      this.analyzeTechnicalAspects(imageInput, options)
    ];

    const [
      contentAnalysis,
      qualityAssessment,
      valueEvaluation,
      textExtraction,
      technicalAnalysis
    ] = await Promise.all(analysisPromises);

    // Combine all analyses into comprehensive result
    return this.synthesizeAnalysisResults({
      fileData,
      contentAnalysis,
      qualityAssessment,
      valueEvaluation,
      textExtraction,
      technicalAnalysis,
      options
    });
  }

  /**
   * Analyze image content and visual elements
   */
  async analyzeImageContent(imageInput, options = {}) {
    const prompt = {
      text: `Analyze this image in detail. Provide a comprehensive description including:

1. **Main Subject**: What is the primary focus or subject of the image?
2. **Visual Elements**: Describe objects, people, scenes, colors, and composition
3. **Context**: What setting, situation, or context is depicted?
4. **Style**: Is this a photograph, artwork, screenshot, diagram, or other type?
5. **Purpose**: What might be the intended purpose or use of this image?

Be specific and thorough in your analysis.`,
      images: [imageInput]
    };

    const response = await this.vlmSession.prompt(prompt, {
      maxTokens: 300,
      temperature: 0.3
    });

    return {
      description: response,
      timestamp: new Date().toISOString(),
      type: 'content_analysis'
    };
  }

  /**
   * Assess image quality and technical aspects
   */
  async assessImageQuality(imageInput, options = {}) {
    const prompt = {
      text: `Evaluate the technical and aesthetic quality of this image. Rate each aspect from 0-10 and provide your assessment:

1. **Resolution & Clarity**: How sharp and clear is the image?
2. **Composition**: How well composed is the image (rule of thirds, balance, framing)?
3. **Lighting**: How is the lighting quality (exposure, contrast, shadows)?
4. **Color Quality**: How natural and well-balanced are the colors?
5. **Professional Quality**: Does this meet professional standards?
6. **Overall Technical Quality**: Your overall technical assessment

Provide numerical scores (0-10) for each category and explain your reasoning.`,
      images: [imageInput]
    };

    const response = await this.vlmSession.prompt(prompt, {
      maxTokens: 250,
      temperature: 0.2
    });

    return {
      assessment: response,
      timestamp: new Date().toISOString(),
      type: 'quality_assessment',
      scores: this.extractQualityScores(response)
    };
  }

  /**
   * Evaluate commercial and educational value
   */
  async evaluateImageValue(imageInput, options = {}) {
    const prompt = {
      text: `Evaluate the commercial and educational value of this image. Consider:

1. **Commercial Value** (0-10):
   - Market demand and appeal
   - Professional/business applications
   - Licensing potential
   - Stock photo value

2. **Educational Value** (0-10):
   - Learning and teaching potential
   - Informational content
   - Demonstration value
   - Academic usefulness

3. **Artistic/Creative Value** (0-10):
   - Aesthetic appeal
   - Creative merit
   - Artistic composition

4. **Uniqueness** (0-10):
   - How rare or unique is this content?
   - Originality and distinctiveness

Provide numerical scores and brief explanations for each category.`,
      images: [imageInput]
    };

    const response = await this.vlmSession.prompt(prompt, {
      maxTokens: 300,
      temperature: 0.3
    });

    return {
      evaluation: response,
      timestamp: new Date().toISOString(),
      type: 'value_evaluation',
      scores: this.extractValueScores(response)
    };
  }

  /**
   * Extract any text content from the image
   */
  async extractTextContent(imageInput, options = {}) {
    const prompt = {
      text: `Carefully examine this image for any text content. If you find text:

1. **Transcribe all visible text** accurately
2. **Identify the type of text** (labels, captions, titles, body text, etc.)
3. **Note the text quality** (clear, blurry, handwritten, printed)
4. **Describe text placement** and context within the image

If there's no text, simply state "No text detected in this image."`,
      images: [imageInput]
    };

    const response = await this.vlmSession.prompt(prompt, {
      maxTokens: 200,
      temperature: 0.1
    });

    return {
      textContent: response,
      timestamp: new Date().toISOString(),
      type: 'text_extraction',
      hasText: !response.toLowerCase().includes('no text detected')
    };
  }

  /**
   * Analyze technical aspects and identify image type
   */
  async analyzeTechnicalAspects(imageInput, options = {}) {
    const prompt = {
      text: `Analyze the technical aspects of this image:

1. **Image Type**: Is this a photograph, screenshot, diagram, chart, artwork, etc.?
2. **Technical Content**: Any technical diagrams, code, interfaces, or specialized content?
3. **Format Suitability**: What would this image be best used for?
4. **Target Audience**: Who would be most interested in this content?
5. **Recommended Uses**: What are the best applications for this image?

Focus on technical classification and practical applications.`,
      images: [imageInput]
    };

    const response = await this.vlmSession.prompt(prompt, {
      maxTokens: 200,
      temperature: 0.3
    });

    return {
      technicalAnalysis: response,
      timestamp: new Date().toISOString(),
      type: 'technical_analysis'
    };
  }

  /**
   * Synthesize all analysis results into a comprehensive assessment
   */
  synthesizeAnalysisResults(data) {
    const {
      fileData,
      contentAnalysis,
      qualityAssessment,
      valueEvaluation,
      textExtraction,
      technicalAnalysis
    } = data;

    // Calculate overall scores
    const qualityScores = qualityAssessment.scores || {};
    const valueScores = valueEvaluation.scores || {};

    const qualityScore = this.calculateOverallQuality(qualityScores);
    const valueScore = this.calculateOverallValue(valueScores);

    // Generate comprehensive summary
    const summary = this.generateImageSummary({
      contentAnalysis,
      qualityAssessment,
      valueEvaluation,
      textExtraction,
      technicalAnalysis,
      qualityScore,
      valueScore
    });

    return {
      filepath: fileData.filepath,
      fileSize: fileData.size || (fs.existsSync(fileData.filepath) ? fs.statSync(fileData.filepath).size : 0),

      // Overall scores
      qualityScore: qualityScore,
      valueScore: valueScore,

      // Detailed analysis
      contentAnalysis: contentAnalysis.description,
      qualityAssessment: qualityAssessment.assessment,
      valueEvaluation: valueEvaluation.evaluation,
      textContent: textExtraction.textContent,
      technicalAnalysis: technicalAnalysis.technicalAnalysis,

      // Structured data
      qualityMetrics: {
        resolution: qualityScores.resolution || 0.5,
        composition: qualityScores.composition || 0.5,
        lighting: qualityScores.lighting || 0.5,
        colorQuality: qualityScores.colorQuality || 0.5,
        professionalQuality: qualityScores.professionalQuality || 0.5,
        overallTechnical: qualityScores.overallTechnical || 0.5
      },

      valueMetrics: {
        commercial: valueScores.commercial || 0.5,
        educational: valueScores.educational || 0.5,
        artistic: valueScores.artistic || 0.5,
        uniqueness: valueScores.uniqueness || 0.5
      },

      // Content flags
      hasText: textExtraction.hasText,
      imageType: this.extractImageType(technicalAnalysis.technicalAnalysis),

      // Summary and metadata
      summary: summary,
      metadata: {
        processedAt: new Date().toISOString(),
        processingMethod: 'vlm-analysis',
        modelUsed: 'LFM2-VL-450M',
        analysisVersion: '1.0',
        processingTime: null // Will be set by caller
      }
    };
  }

  /**
   * Extract quality scores from VLM response
   */
  extractQualityScores(response) {
    const scores = {};
    const scoreRegexes = {
      resolution: /resolution[:\s]+(\d+(?:\.\d+)?)/i,
      composition: /composition[:\s]+(\d+(?:\.\d+)?)/i,
      lighting: /lighting[:\s]+(\d+(?:\.\d+)?)/i,
      colorQuality: /color[:\s]+(\d+(?:\.\d+)?)/i,
      professionalQuality: /professional[:\s]+(\d+(?:\.\d+)?)/i,
      overallTechnical: /overall[:\s]+(\d+(?:\.\d+)?)/i
    };

    for (const [key, regex] of Object.entries(scoreRegexes)) {
      const match = response.match(regex);
      if (match) {
        scores[key] = Math.min(parseFloat(match[1]) / 10, 1.0); // Normalize to 0-1
      }
    }

    return scores;
  }

  /**
   * Extract value scores from VLM response
   */
  extractValueScores(response) {
    const scores = {};
    const scoreRegexes = {
      commercial: /commercial[:\s]+(\d+(?:\.\d+)?)/i,
      educational: /educational[:\s]+(\d+(?:\.\d+)?)/i,
      artistic: /artistic[:\s]+(\d+(?:\.\d+)?)/i,
      uniqueness: /uniqueness[:\s]+(\d+(?:\.\d+)?)/i
    };

    for (const [key, regex] of Object.entries(scoreRegexes)) {
      const match = response.match(regex);
      if (match) {
        scores[key] = Math.min(parseFloat(match[1]) / 10, 1.0); // Normalize to 0-1
      }
    }

    return scores;
  }

  /**
   * Calculate overall quality score
   */
  calculateOverallQuality(qualityScores) {
    if (Object.keys(qualityScores).length === 0) {
      return 0.5; // Default neutral score
    }

    const weights = {
      resolution: 0.25,
      composition: 0.20,
      lighting: 0.20,
      colorQuality: 0.15,
      professionalQuality: 0.15,
      overallTechnical: 0.05
    };

    let weightedSum = 0;
    let totalWeight = 0;

    for (const [metric, weight] of Object.entries(weights)) {
      if (qualityScores[metric] !== undefined) {
        weightedSum += qualityScores[metric] * weight;
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0.5;
  }

  /**
   * Calculate overall value score
   */
  calculateOverallValue(valueScores) {
    if (Object.keys(valueScores).length === 0) {
      return 0.5; // Default neutral score
    }

    const weights = {
      commercial: 0.30,
      educational: 0.25,
      artistic: 0.20,
      uniqueness: 0.25
    };

    let weightedSum = 0;
    let totalWeight = 0;

    for (const [metric, weight] of Object.entries(weights)) {
      if (valueScores[metric] !== undefined) {
        weightedSum += valueScores[metric] * weight;
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0.5;
  }

  /**
   * Extract image type from technical analysis
   */
  extractImageType(technicalAnalysis) {
    const typeKeywords = {
      'photograph': ['photo', 'photograph', 'camera', 'shot'],
      'screenshot': ['screenshot', 'screen capture', 'interface', 'app', 'software'],
      'diagram': ['diagram', 'chart', 'flowchart', 'schematic'],
      'artwork': ['artwork', 'art', 'painting', 'drawing', 'illustration'],
      'infographic': ['infographic', 'visualization', 'data viz'],
      'document': ['document', 'text', 'page', 'paper']
    };

    const lowerText = technicalAnalysis.toLowerCase();
    for (const [type, keywords] of Object.entries(typeKeywords)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return type;
      }
    }

    return 'unknown';
  }

  /**
   * Generate comprehensive image summary
   */
  generateImageSummary(data) {
    const { qualityScore, valueScore, contentAnalysis } = data;

    const qualityGrade = this.getQualityGrade(qualityScore);
    const valueGrade = this.getValueGrade(valueScore);

    // Extract first sentence from content analysis as primary description
    const primaryDescription = contentAnalysis.description.split('.')[0] + '.';

    return `${primaryDescription} Technical quality: ${qualityGrade} (${(qualityScore * 100).toFixed(0)}%). Commercial/Educational value: ${valueGrade} (${(valueScore * 100).toFixed(0)}%).`;
  }

  /**
   * Get quality grade from score
   */
  getQualityGrade(score) {
    if (score >= 0.9) return 'Excellent';
    if (score >= 0.8) return 'Very Good';
    if (score >= 0.7) return 'Good';
    if (score >= 0.6) return 'Fair';
    if (score >= 0.5) return 'Average';
    return 'Below Average';
  }

  /**
   * Get value grade from score
   */
  getValueGrade(score) {
    if (score >= 0.9) return 'Very High';
    if (score >= 0.8) return 'High';
    if (score >= 0.7) return 'Moderate-High';
    if (score >= 0.6) return 'Moderate';
    if (score >= 0.5) return 'Low-Moderate';
    return 'Low';
  }

  /**
   * Create error response
   */
  createErrorResponse(errorMessage, fileData, processingTime = 0) {
    return {
      filepath: fileData?.filepath || 'unknown',
      error: errorMessage,
      qualityScore: 0,
      valueScore: 0,
      summary: `Error processing image: ${errorMessage}`,
      metadata: {
        processedAt: new Date().toISOString(),
        processingMethod: 'vlm-analysis',
        processingTime: processingTime,
        error: true
      }
    };
  }

  /**
   * Generate cache key for file
   */
  generateCacheKey(fileData) {
    const stats = fs.existsSync(fileData.filepath) ? fs.statSync(fileData.filepath) : null;
    const mtime = stats ? stats.mtime.getTime() : Date.now();
    return `${fileData.filepath}:${mtime}`;
  }

  /**
   * Cache analysis result
   */
  cacheResult(cacheKey, result) {
    // Implement LRU cache
    if (this.cache.size >= this.maxCacheSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(cacheKey, result);
  }

  /**
   * Update processing statistics
   */
  updateStats(processingTime) {
    this.stats.totalProcessed++;
    this.stats.lastProcessedAt = new Date().toISOString();

    // Update rolling average
    const currentAvg = this.stats.averageProcessingTime;
    const count = this.stats.totalProcessed;
    this.stats.averageProcessingTime = (currentAvg * (count - 1) + processingTime) / count;
  }

  /**
   * Get processing statistics
   */
  getStats() {
    return {
      ...this.stats,
      cacheSize: this.cache.size,
      maxCacheSize: this.maxCacheSize,
      cacheHitRate: this.stats.totalProcessed > 0 ?
        (this.stats.cacheHits / this.stats.totalProcessed * 100).toFixed(2) + '%' : '0%',
      isInitialized: this.isInitialized,
      supportedFormats: this.supportedFormats
    };
  }

  /**
   * Clear cache and reset statistics
   */
  clearCache() {
    this.cache.clear();
    this.stats.cacheHits = 0;
  }

  /**
   * Clean up resources
   */
  async dispose() {
    if (this.vlmSession) {
      await this.vlmSession.dispose();
    }
    if (this.vlmContext) {
      await this.vlmContext.dispose();
    }
    if (this.vlmModel) {
      await this.vlmModel.dispose();
    }

    this.clearCache();
    this.isInitialized = false;
    console.log('🧹 VLM Processor disposed successfully');
  }
}

module.exports = EnhancedVLMProcessor;
