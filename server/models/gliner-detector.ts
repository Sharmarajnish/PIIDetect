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
  private readonly huggingFaceUrl = 'https://api-inference.huggingface.co/models/urchade/gliner_multi_pii-v1';
  private readonly maxRetries = 3;

  async initialize() {
    // No initialization needed for Hugging Face API
    console.log('GLiNER detector ready (using Hugging Face API)');
  }

  async detectPII(content: string): Promise<GLiNERDetection[]> {
    try {
      console.log('Running GLiNER PII detection...');
      
      // Process text in chunks to handle longer documents
      const chunks = this.chunkText(content, 500);
      const allDetections: GLiNERDetection[] = [];
      
      for (const chunk of chunks) {
        const chunkDetections = await this.processChunkWithHuggingFace(chunk.text, chunk.offset);
        allDetections.push(...chunkDetections);
      }

      const mergedDetections = this.mergeDuplicates(allDetections);
      console.log(`GLiNER detected ${mergedDetections.length} PII items`);
      
      // If GLiNER found no results, fallback to regex detection
      if (mergedDetections.length === 0) {
        console.log('GLiNER found no results, falling back to regex detection');
        return this.fallbackRegexDetection(content);
      }
      
      return mergedDetections;
    } catch (error) {
      console.error('GLiNER detection failed, falling back to regex:', error);
      return this.fallbackRegexDetection(content);
    }
  }

  private async processChunkWithHuggingFace(text: string, offset: number): Promise<GLiNERDetection[]> {
    try {
      console.log(`Processing chunk: "${text.substring(0, 100)}..." (length: ${text.length})`);
      
      // Try different GLiNER model approaches
      const models = [
        'https://api-inference.huggingface.co/models/urchade/gliner_medium-v2.1',
        'https://api-inference.huggingface.co/models/urchade/gliner_multi_pii-v1'
      ];
      
      for (const modelUrl of models) {
        try {
          const response = await fetch(modelUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              inputs: text,
              parameters: {
                entities: PII_LABELS,
                threshold: 0.6
              },
            }),
          });

          if (response.ok) {
            const results = await response.json();
            console.log(`Model ${modelUrl} response:`, JSON.stringify(results).substring(0, 200));
            
            if (Array.isArray(results) && results.length > 0) {
              return this.parseHuggingFaceResults(results, text, offset);
            }
          } else {
            console.log(`Model ${modelUrl} failed with status: ${response.status}`);
          }
        } catch (modelError) {
          console.log(`Model ${modelUrl} error:`, modelError instanceof Error ? modelError.message : String(modelError));
        }
      }
      
      console.log('All Hugging Face models failed, will use fallback detection later');
      return [];
    } catch (error) {
      console.error('Hugging Face processing failed:', error);
      return [];
    }
  }

  private parseHuggingFaceResults(results: any[], text: string, offset: number): GLiNERDetection[] {
    const detections: GLiNERDetection[] = [];
    
    for (const result of results) {
      if (result.score > 0.6) { // Higher confidence threshold for API results
        const type = this.mapEntityType(result.entity_group || result.label);
        if (type) {
          const startIndex = (result.start || 0) + offset;
          const endIndex = (result.end || result.start || 0) + offset;
          const value = text.substring(result.start || 0, result.end || result.start || 0);
          
          // Get context around the detection
          const contextStart = Math.max(0, (result.start || 0) - 50);
          const contextEnd = Math.min(text.length, (result.end || result.start || 0) + 50);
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
      let end = offset + maxLength;
      
      // Try to break at word boundaries
      if (end < text.length) {
        const lastSpace = text.lastIndexOf(' ', end);
        if (lastSpace > offset) {
          end = lastSpace;
        }
      }
      
      const chunk = text.substring(offset, end);
      chunks.push({ text: chunk, offset });
      offset = end;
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

  public fallbackRegexDetection(content: string): GLiNERDetection[] {
    console.log('Using enhanced regex fallback detection');
    const detections: GLiNERDetection[] = [];
    
    // Enhanced regex patterns for fallback with more comprehensive detection
    const patterns = {
      email: {
        regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
        confidence: 0.9,
        type: 'email'
      },
      ssn: {
        regex: /\b\d{3}-?\d{2}-?\d{4}\b/g,
        confidence: 0.8,
        type: 'ssn'
      },
      creditCard: {
        regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
        confidence: 0.7,
        type: 'creditCard'
      },
      phone: {
        regex: /\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g,
        confidence: 0.8,
        type: 'phone'
      },
      person: {
        regex: /\b[A-Z][a-z]+ [A-Z][a-z]+\b/g,
        confidence: 0.7,
        type: 'person'
      },
      ipAddress: {
        regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
        confidence: 0.8,
        type: 'ipAddress'
      },
      address: {
        regex: /\d+ [A-Za-z\s]+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd)/gi,
        confidence: 0.7,
        type: 'address'
      },
      apiKey: {
        regex: /(?:api[_-]?key|access[_-]?token|secret[_-]?key)["\s]*[:=]["\s]*([a-zA-Z0-9_-]{20,})/gi,
        confidence: 0.9,
        type: 'secret'
      },
      awsAccessKey: {
        regex: /AKIA[0-9A-Z]{16}/g,
        confidence: 0.95,
        type: 'secret'
      },
      githubToken: {
        regex: /ghp_[a-zA-Z0-9]{36}/g,
        confidence: 0.95,
        type: 'secret'
      },
      openaiKey: {
        regex: /sk-[a-zA-Z0-9]{48}/g,
        confidence: 0.95,
        type: 'secret'
      },
      jwtToken: {
        regex: /eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*/g,
        confidence: 0.8,
        type: 'secret'
      },
    };

    for (const [patternName, pattern] of Object.entries(patterns)) {
      const matches = Array.from(content.matchAll(pattern.regex));
      
      for (const match of matches) {
        if (match.index !== undefined) {
          const value = match[0];
          const startIndex = match.index;
          const endIndex = startIndex + value.length;
          
          // Additional validation
          let confidence = pattern.confidence;
          
          // Validate SSN format
          if (pattern.type === 'ssn') {
            const ssnNumbers = value.replace(/-/g, '');
            if (ssnNumbers.startsWith('000') || ssnNumbers.substring(3, 5) === '00' || ssnNumbers.substring(5) === '0000') {
              confidence *= 0.5;
            }
          }
          
          // Validate credit card with Luhn algorithm
          if (pattern.type === 'creditCard') {
            if (!this.isValidCreditCard(value.replace(/[-\s]/g, ''))) {
              confidence *= 0.6;
            }
          }
          
          // Validate IP address range
          if (pattern.type === 'ipAddress') {
            const parts = value.split('.');
            if (parts.some(part => parseInt(part) > 255)) {
              continue; // Skip invalid IP addresses
            }
          }
          
          const contextStart = Math.max(0, startIndex - 50);
          const contextEnd = Math.min(content.length, endIndex + 50);
          const context = content.substring(contextStart, contextEnd);

          detections.push({
            type: pattern.type,
            value,
            confidence,
            startIndex,
            endIndex,
            context,
          });
        }
      }
    }

    console.log(`Enhanced regex detected ${detections.length} PII items`);
    return detections;
  }

  private isValidCreditCard(cardNumber: string): boolean {
    let sum = 0;
    let isEven = false;
    
    for (let i = cardNumber.length - 1; i >= 0; i--) {
      let digit = parseInt(cardNumber.charAt(i), 10);
      
      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      
      sum += digit;
      isEven = !isEven;
    }
    
    return sum % 10 === 0;
  }
}

// Export singleton instance
export const glinerDetector = new GLiNERDetector();