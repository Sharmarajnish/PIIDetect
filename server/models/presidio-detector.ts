import axios from 'axios';

export interface PresidioDetection {
  entity_type: string;
  start: number;
  end: number;
  score: number;
  recognition_metadata?: {
    recognizer_name: string;
    recognizer_identifier?: string;
  };
}

export interface PresidioAnalysisResult {
  results: PresidioDetection[];
}

export interface PIIDetection {
  type: string;
  value: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
  context: string;
}

class PresidioDetector {
  private readonly analyzerUrl: string;
  private readonly anonymizerUrl: string;
  private readonly timeout: number = 10000; // 10 seconds

  constructor(
    analyzerUrl: string = process.env.PRESIDIO_ANALYZER_URL || 'http://localhost:5002',
    anonymizerUrl: string = process.env.PRESIDIO_ANONYMIZER_URL || 'http://localhost:5001'
  ) {
    this.analyzerUrl = analyzerUrl;
    this.anonymizerUrl = anonymizerUrl;
  }

  async initialize(): Promise<void> {
    try {
      const health = await this.healthCheck();
      if (health.analyzer && health.anonymizer) {
        console.log('Microsoft Presidio services are healthy and ready');
      } else {
        console.log('Warning: Some Presidio services are not available, falling back to regex detection');
      }
    } catch (error) {
      console.log('Presidio services not available, will use regex fallback');
    }
  }

  async detectPII(content: string): Promise<PIIDetection[]> {
    try {
      console.log('Running Microsoft Presidio PII detection...');
      
      // Try to use Presidio analyzer
      const presidioResults = await this.analyzeWithPresidio(content);
      
      if (presidioResults && presidioResults.length > 0) {
        const detections = this.convertPresidioResults(presidioResults, content);
        console.log(`Microsoft Presidio detected ${detections.length} PII items`);
        return detections;
      }
      
      console.log('Presidio returned no results, falling back to enhanced regex');
      return this.fallbackRegexDetection(content);
      
    } catch (error) {
      console.error('Presidio detection failed, falling back to regex:', error);
      return this.fallbackRegexDetection(content);
    }
  }

  private async analyzeWithPresidio(text: string, language: string = 'en'): Promise<PresidioDetection[]> {
    try {
      const response = await axios.post(
        `${this.analyzerUrl}/analyze`,
        {
          text: text,
          language: language,
          // Specify entity types we want to detect
          entities: [
            'PERSON',
            'EMAIL_ADDRESS', 
            'PHONE_NUMBER',
            'CREDIT_CARD',
            'US_SSN',
            'US_DRIVER_LICENSE',
            'US_PASSPORT',
            'IP_ADDRESS',
            'IBAN_CODE',
            'LOCATION',
            'DATE_TIME',
            'US_BANK_NUMBER',
            'MEDICAL_LICENSE',
            'URL'
          ]
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: this.timeout
        }
      );

      return response.data || [];
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
          throw new Error('Presidio analyzer service not available');
        }
        throw new Error(`Presidio API error: ${error.response?.status} ${error.response?.statusText}`);
      }
      throw error;
    }
  }

  private convertPresidioResults(presidioResults: PresidioDetection[], content: string): PIIDetection[] {
    const detections: PIIDetection[] = [];

    for (const result of presidioResults) {
      const value = content.substring(result.start, result.end);
      const contextStart = Math.max(0, result.start - 50);
      const contextEnd = Math.min(content.length, result.end + 50);
      const context = content.substring(contextStart, contextEnd);

      // Map Presidio entity types to our internal types
      const typeMapping: { [key: string]: string } = {
        'PERSON': 'person',
        'EMAIL_ADDRESS': 'email',
        'PHONE_NUMBER': 'phone',
        'CREDIT_CARD': 'creditCard',
        'US_SSN': 'ssn',
        'US_DRIVER_LICENSE': 'driversLicense',
        'US_PASSPORT': 'passport',
        'IP_ADDRESS': 'ipAddress',
        'IBAN_CODE': 'iban',
        'LOCATION': 'address',
        'DATE_TIME': 'dateTime',
        'US_BANK_NUMBER': 'bankAccount',
        'MEDICAL_LICENSE': 'medicalLicense',
        'URL': 'url'
      };

      const mappedType = typeMapping[result.entity_type] || result.entity_type.toLowerCase();

      // Classify as secret if it's a sensitive credential
      const secretTypes = ['creditCard', 'ssn', 'driversLicense', 'passport', 'iban', 'bankAccount', 'medicalLicense'];
      const finalType = secretTypes.includes(mappedType) ? 'secret' : mappedType;

      detections.push({
        type: finalType,
        value,
        confidence: result.score,
        startIndex: result.start,
        endIndex: result.end,
        context
      });
    }

    return detections;
  }

  private fallbackRegexDetection(content: string): PIIDetection[] {
    console.log('Using enhanced regex fallback detection');
    const detections: PIIDetection[] = [];
    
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

  async healthCheck(): Promise<{ analyzer: boolean; anonymizer: boolean; error?: string }> {
    try {
      const [analyzerHealth, anonymizerHealth] = await Promise.allSettled([
        axios.get(`${this.analyzerUrl}/health`, { timeout: 5000 }),
        axios.get(`${this.anonymizerUrl}/health`, { timeout: 5000 })
      ]);

      return {
        analyzer: analyzerHealth.status === 'fulfilled' && analyzerHealth.value.status === 200,
        anonymizer: anonymizerHealth.status === 'fulfilled' && anonymizerHealth.value.status === 200
      };
    } catch (error) {
      return { 
        analyzer: false, 
        anonymizer: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async anonymizeText(text: string, detections: PIIDetection[]): Promise<string> {
    try {
      // Convert our detections to Presidio format
      const presidioDetections: PresidioDetection[] = detections.map(detection => ({
        entity_type: detection.type.toUpperCase(),
        start: detection.startIndex,
        end: detection.endIndex,
        score: detection.confidence
      }));

      const response = await axios.post(
        `${this.anonymizerUrl}/anonymize`,
        {
          text: text,
          analyzer_results: presidioDetections,
          operators: {
            "PERSON": { "type": "replace", "new_value": "[PERSON]" },
            "EMAIL": { "type": "replace", "new_value": "[EMAIL]" },
            "PHONE": { "type": "replace", "new_value": "[PHONE]" },
            "SECRET": { "type": "replace", "new_value": "[REDACTED]" },
            "DEFAULT": { "type": "replace", "new_value": "[PII]" }
          }
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: this.timeout
        }
      );

      return response.data.text || text;
    } catch (error) {
      console.error('Anonymization failed:', error);
      // Fallback: simple replacement
      let anonymized = text;
      for (const detection of detections) {
        const replacement = detection.type === 'secret' ? '[REDACTED]' : `[${detection.type.toUpperCase()}]`;
        anonymized = anonymized.replace(detection.value, replacement);
      }
      return anonymized;
    }
  }
}

// Export singleton instance
export const presidioDetector = new PresidioDetector();