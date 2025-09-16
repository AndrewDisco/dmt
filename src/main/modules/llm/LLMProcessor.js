// LLM processing module
class LLMProcessor {
  constructor(llamaInstance) {
    this.llamaInstance = llamaInstance;
    this.maxChunkSize = 2000; // Max characters per chunk
    this.maxRecursionDepth = 3; // Max recursion depth for chunking
  }

  // Process a file with LLM
  async processFile(fileData) {
    try {
      console.log(`Processing file with LLM: ${fileData.filepath}`);
      
      // In a real implementation, this would parse the file content
      // For now, we'll use placeholder content
      const content = `This is a sample text file for processing with LLM. The file path is ${fileData.filepath}. 
      This content would normally be extracted from the actual file.`;
      
      // Process content based on size
      let qualityScore = 0.5;
      let summary = '';
      let metadata = {};
      
      if (content.length <= this.maxChunkSize) {
        // Small file - process directly
        qualityScore = await this.analyzeTextQuality(content);
        summary = await this.generateSummary(content);
        metadata = {
          method: 'direct',
          textLength: content.length
        };
      } else {
        // Large file - chunk and process recursively
        qualityScore = await this.processLargeText(content);
        summary = await this.generateSummary(content.substring(0, 1000));
        metadata = {
          method: 'chunked',
          textLength: content.length,
          chunkCount: Math.ceil(content.length / this.maxChunkSize)
        };
      }
      
      console.log(`Completed LLM processing for file: ${fileData.filepath} with score: ${qualityScore}`);
      
      return {
        qualityScore,
        summary,
        metadata
      };
    } catch (error) {
      console.error(`Error processing file with LLM ${fileData.filepath}:`, error);
      throw error;
    }
  }

  // Analyze text quality using LLM
  async analyzeTextQuality(text) {
    try {
      // If LLM is not initialized, return a default score
      if (!this.llamaInstance) {
        console.log('LLM not initialized. Returning default score.');
        return 0.5;
      }
      
      console.log('Analyzing text quality with LLM...');
      
      // Import node-llama-cpp
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      // Create a chat session
      const { model, llama } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });
      
      // Create a prompt to evaluate the quality of the text
      const prompt = `Evaluate the quality of the following text on a scale from 0 to 1, where 0 is poor quality and 1 is excellent quality. Consider factors like grammar, coherence, structure, and overall readability. Respond only with a single decimal number between 0 and 1.

Text:
${text.substring(0, 1000)} // Limit text to 1000 characters to avoid token limits

Quality score:`;
      
      // Get the response
      const response = await session.prompt(prompt);
      
      // Extract the quality score from the response
      const scoreMatch = response.match(/0\.\d+/);
      if (scoreMatch) {
        const score = parseFloat(scoreMatch[0]);
        return Math.max(0, Math.min(1, score)); // Ensure score is between 0 and 1
      }
      
      // If we can't extract a score, return a default
      console.log('Could not extract quality score from LLM response. Returning default score.');
      return 0.5;
    } catch (error) {
      console.error('Failed to analyze text quality with LLM:', error);
      return 0.5; // Default score
    }
  }

  // Process large text by chunking and recursively analyzing
  async processLargeText(text, depth = 0) {
    try {
      // If we've reached max recursion depth, process directly
      if (depth >= this.maxRecursionDepth) {
        return await this.analyzeTextQuality(text);
      }
      
      // Chunk the text
      const chunks = this.chunkText(text, this.maxChunkSize);
      
      // Process each chunk and get scores
      const chunkScores = [];
      for (const chunk of chunks) {
        const score = await this.analyzeTextQuality(chunk);
        chunkScores.push(score);
      }
      
      // Calculate average score
      const avgScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
      
      // If the average score is low, try processing with smaller chunks
      if (avgScore < 0.3 && chunks.length > 1) {
        // Recursively process with smaller chunks
        const smallerChunkSize = Math.floor(this.maxChunkSize / 2);
        return await this.processLargeText(text, depth + 1);
      }
      
      return avgScore;
    } catch (error) {
      console.error('Failed to process large text:', error);
      return 0.5; // Default score
    }
  }

  // Generate summary using LLM
  async generateSummary(text) {
    try {
      // If LLM is not initialized, return a default summary
      if (!this.llamaInstance) {
        console.log('LLM not initialized. Returning default summary.');
        return 'Summary not available';
      }
      
      console.log('Generating summary with LLM...');
      
      // Import node-llama-cpp
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      // Create a chat session
      const { model, llama } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });
      
      // Create a prompt to generate a summary
      const prompt = `Provide a brief summary of the following text in one sentence:

Text:
${text.substring(0, 1000)} // Limit text to 1000 characters to avoid token limits

Summary:`;
      
      // Get the response
      const response = await session.prompt(prompt);
      
      return response.trim();
    } catch (error) {
      console.error('Failed to generate summary with LLM:', error);
      return 'Summary not available'; // Default summary
    }
  }

  // Chunk text into smaller pieces
  chunkText(text, chunkSize) {
    const chunks = [];
    
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.substring(i, i + chunkSize));
    }
    
    return chunks;
  }
}

module.exports = LLMProcessor;