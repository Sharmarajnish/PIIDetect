import { pipeline } from '@xenova/transformers';

export interface GLiNERDetection {
  type: string;
  value: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
  context?: string;
}

// PII entity types that GLiNER can detect
const PII_LABELS = [
  'person',
  'email',
  'email address', 
  'phone number',
  'mobile phone number',
  'landline phone number',
  'address',
  'postal code',
  'social security number',
  'passport number',
  'driver license number',
  'credit card number',
  'bank account number',
  'date of birth',
  'ip address',
  'username',
  'api key',
  'secret key',
  'access token',
  'password'
];

class GLiNERDetector {
  private model: any = null;
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      console.log('Initializing GLiNER model...');
      
      // Use transformers.js with ONNX GLiNER model
      // Note: This uses a token classification pipeline as GLiNER isn't directly supported yet
      // We'll implement a custom solution using the available models
      this.model = await pipeline('token-classification', 'onnx-community/gliner_multi_pii-v1', {
        revision: 'main',
      });
      
      this.isInitialized = true;
      console.log('GLiNER model initialized successfully');
    } catch (error) {
      console.error('Failed to initialize GLiNER model:', error);
      // Fall back to regex-based detection
      this.isInitialized = false;
    }
  }

  async detectPII(content: string): Promise<GLiNERDetection[]> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // If model failed to load, fall back to regex patterns
    if (!this.model || !this.isInitialized) {
      return this.fallbackRegexDetection(content);
    }

    try {
      const detections: GLiNERDetection[] = [];
      
      // Process text in chunks to handle longer documents
      const chunks = this.chunkText(content, 512);
      
      for (const chunk of chunks) {
        const chunkDetections = await this.processChunk(chunk.text, chunk.offset);
        detections.push(...chunkDetections);
      }

      return this.mergeDuplicates(detections);
    } catch (error) {
      console.error('GLiNER detection failed, falling back to regex:', error);
      return this.fallbackRegexDetection(content);
    }
  }

  private async processChunk(text: string, offset: number): Promise<GLiNERDetection[]> {
    const detections: GLiNERDetection[] = [];
    
    try {
      // Since transformers.js doesn't have direct GLiNER support yet,
      // we'll use a hybrid approach with the available token classification
      const results = await this.model(text, {
        aggregation_strategy: 'simple',
        ignore_labels: ['O'], // Ignore non-entity tokens
      });

      for (const result of results) {
        if (result.score > 0.5) { // Confidence threshold
          const type = this.mapEntityType(result.entity_group || result.label);
          if (type) {
            const startIndex = result.start + offset;
            const endIndex = result.end + offset;
            const value = text.substring(result.start, result.end);
            
            // Get context around the detection
            const contextStart = Math.max(0, result.start - 50);
            const contextEnd = Math.min(text.length, result.end + 50);
            const context = text.substring(contextStart, contextEnd);

            detections.push({
              type,
              value,
              confidence: result.score,
              startIndex,
              endIndex,
              context,
            });
          }
        }
      }
    } catch (error) {
      console.error('Error processing chunk:', error);
    }

    return detections;
  }

  private mapEntityType(label: string): string | null {
    const normalizedLabel = label.toLowerCase();
    
    // Map GLiNER labels to our PII types
    if (normalizedLabel.includes('person') || normalizedLabel.includes('name')) {
      return 'person';
    }
    if (normalizedLabel.includes('email')) {
      return 'email';
    }
    if (normalizedLabel.includes('phone')) {
      return 'phone';
    }
    if (normalizedLabel.includes('address')) {
      return 'address';
    }
    if (normalizedLabel.includes('ssn') || normalizedLabel.includes('social security')) {
      return 'ssn';
    }
    if (normalizedLabel.includes('credit card') || normalizedLabel.includes('card')) {
      return 'creditCard';
    }
    if (normalizedLabel.includes('api') || normalizedLabel.includes('token') || normalizedLabel.includes('key')) {
      return 'secret';
    }
    if (normalizedLabel.includes('passport')) {
      return 'passport';
    }
    if (normalizedLabel.includes('license')) {
      return 'license';
    }
    if (normalizedLabel.includes('ip')) {
      return 'ipAddress';
    }
    
    return null;
  }

  private chunkText(text: string, maxLength: number) {
    const chunks = [];
    let offset = 0;
    
    while (offset < text.length) {
      const chunk = text.substring(offset, offset + maxLength);
      chunks.push({ text: chunk, offset });
      offset += maxLength;
    }
    
    return chunks;
  }

  private mergeDuplicates(detections: GLiNERDetection[]): GLiNERDetection[] {
    const merged: GLiNERDetection[] = [];
    const seen = new Set<string>();
    
    for (const detection of detections) {
      const key = `${detection.type}-${detection.startIndex}-${detection.endIndex}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(detection);
      }
    }
    
    return merged.sort((a, b) => a.startIndex - b.startIndex);
  }

  private fallbackRegexDetection(content: string): GLiNERDetection[] {
    const detections: GLiNERDetection[] = [];
    
    // Enhanced regex patterns for fallback
    const patterns = {
      email: {
        regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
        confidence: 0.9,
      },
      ssn: {
        regex: /\b\d{3}-?\d{2}-?\d{4}\b/g,
        confidence: 0.8,
      },
      creditCard: {
        regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
        confidence: 0.7,
      },
      phone: {
        regex: /\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g,
        confidence: 0.8,
      },
      secret: {
        regex: /(?:api[_-]?key|access[_-]?token|secret[_-]?key)["\s]*[:=]["\s]*([a-zA-Z0-9_-]{20,})/gi,
        confidence: 0.9,
      },
      awsAccessKey: {
        regex: /AKIA[0-9A-Z]{16}/g,
        confidence: 0.95,
      },
      githubToken: {
        regex: /ghp_[a-zA-Z0-9]{36}/g,
        confidence: 0.95,
      },
    };

    for (const [type, pattern] of Object.entries(patterns)) {
      const matches = Array.from(content.matchAll(pattern.regex));
      
      for (const match of matches) {
        if (match.index !== undefined) {
          const value = match[0];
          const startIndex = match.index;
          const endIndex = startIndex + value.length;
          
          const contextStart = Math.max(0, startIndex - 50);
          const contextEnd = Math.min(content.length, endIndex + 50);
          const context = content.substring(contextStart, contextEnd);

          detections.push({
            type: ['secret', 'awsAccessKey', 'githubToken'].includes(type) ? 'secret' : type,
            value,
            confidence: pattern.confidence,
            startIndex,
            endIndex,
            context,
          });
        }
      }
    }

    return detections;
  }
}

// Export singleton instance
export const glinerDetector = new GLiNERDetector();