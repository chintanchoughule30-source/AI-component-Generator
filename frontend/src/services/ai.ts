import { apiCall } from './api';
import { AIModel, GenerateComponentRequest, RefineComponentRequest, AIResponse, ComponentVersion } from '@/types';

// Helper function for exponential backoff retry
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  initialDelayMs: number = 2000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Only retry on 429 (rate limit)
      if (error?.response?.status === 429 && attempt < maxRetries) {
        const delayMs = initialDelayMs * Math.pow(2, attempt - 1);
        console.warn(`Rate limited (429). Retrying in ${delayMs}ms... (Attempt ${attempt}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      } else {
        throw error;
      }
    }
  }
  
  throw lastError;
}

export const aiService = {
  // Get available AI models
  getModels: async () => {
    return apiCall<AIModel[]>('GET', '/api/ai/models');
  },

  // Generate new component
  generateComponent: async (request: GenerateComponentRequest) => {
    return retryWithBackoff(() =>
      apiCall<{
        component: ComponentVersion;
        version: number;
        sessionId: string;
      }>('POST', '/api/ai/generate', request)
    );
  },

  // Refine existing component
  refineComponent: async (request: RefineComponentRequest) => {
    return retryWithBackoff(() =>
      apiCall<{
        component: ComponentVersion;
        version: number;
        sessionId: string;
      }>('POST', '/api/ai/refine', request)
    );
  },

  // Chat with AI (general conversation)
  chat: async (message: string, sessionId: string, model?: string, image?: string) => {
    return retryWithBackoff(() =>
      apiCall<{
        message: string;
        sessionId: string;
      }>('POST', '/api/ai/chat', {
        message,
        sessionId,
        model,
        image,
      })
    );
  },
};
