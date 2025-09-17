export interface PIIDetection {
  type: string;
  value: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
  context?: string;
}

// AI-powered PII detection using GLiNER model
export async function detectPII(content: string): Promise<PIIDetection[]> {
  try {
    // Call backend GLiNER service for AI-powered detection
    const response = await fetch('/api/detect-pii', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    });

    if (!response.ok) {
      throw new Error('AI detection service unavailable');
    }

    const data = await response.json();
    return data.detections || [];
  } catch (error) {
    console.error('AI PII detection failed, using fallback:', error);
    return fallbackRegexDetection(content);
  }
}

// Fallback regex-based detection for when AI model is unavailable
function fallbackRegexDetection(content: string): PIIDetection[] {
  const detections: PIIDetection[] = [];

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
    apiKey: {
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
    jwtToken: {
      regex: /eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*/g,
      confidence: 0.8,
    },
  };

  for (const [type, pattern] of Object.entries(patterns)) {
    const matches = Array.from(content.matchAll(pattern.regex));
    
    for (const match of matches) {
      if (match.index !== undefined) {
        const value = match[0];
        const startIndex = match.index;
        const endIndex = startIndex + value.length;
        
        // Get context (50 chars before and after)
        const contextStart = Math.max(0, startIndex - 50);
        const contextEnd = Math.min(content.length, endIndex + 50);
        const context = content.substring(contextStart, contextEnd);
        
        // Additional validation for certain types
        let confidence = pattern.confidence;
        
        if (type === 'ssn') {
          // Validate SSN format and range
          const ssnNumbers = value.replace(/-/g, '');
          if (ssnNumbers.startsWith('000') || ssnNumbers.substring(3, 5) === '00' || ssnNumbers.substring(5) === '0000') {
            confidence *= 0.5; // Reduce confidence for invalid SSNs
          }
        }
        
        if (type === 'creditCard') {
          // Basic Luhn algorithm check
          if (!isValidCreditCard(value.replace(/[-\s]/g, ''))) {
            confidence *= 0.6;
          }
        }

        detections.push({
          type: ['apiKey', 'awsAccessKey', 'githubToken', 'jwtToken'].includes(type) ? 'secret' : type,
          value,
          confidence,
          startIndex,
          endIndex,
          context,
        });
      }
    }
  }

  return detections;
}

function isValidCreditCard(cardNumber: string): boolean {
  // Basic Luhn algorithm implementation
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
