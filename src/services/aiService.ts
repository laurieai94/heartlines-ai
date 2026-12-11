import { supabase } from '@/integrations/supabase/client';

// Custom error for message limit reached
export class MessageLimitError extends Error {
  currentUsage: number;
  messageLimit: number;
  
  constructor(message: string, currentUsage: number, messageLimit: number) {
    super(message);
    this.name = 'MessageLimitError';
    this.currentUsage = currentUsage;
    this.messageLimit = messageLimit;
  }
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class AIService {
  constructor() {
    // Using shared authenticated Supabase client
  }

  async generateResponse(
    userMessage: string,
    systemPrompt: string | { staticPrompt: string; userContext: string },
    conversationHistory: ChatMessage[] = [],
    // Structured facts for the server-built instructions. Data only; the server ignores them for accounts on the existing path.
    facts?: { profileFacts?: unknown; memory?: string; partnerProfileId?: string | null; conversationId?: string | null }
  ): Promise<string> {
    console.log('Making request to Supabase Edge Function...');
    
    try {
      // Support both legacy (single string) and new (split prompts) formats
      const body = typeof systemPrompt === 'string' 
        ? {
            userMessage,
            systemPrompt,
            conversationHistory: conversationHistory.map(msg => ({
              role: msg.role,
              content: msg.content
            }))
          }
        : {
            userMessage,
            staticPrompt: systemPrompt.staticPrompt,
            userContext: systemPrompt.userContext,
            conversationHistory: conversationHistory.map(msg => ({
              role: msg.role,
              content: msg.content
            }))
          };
      
      const { data, error } = await supabase.functions.invoke('anthropic-chat', {
        body: { ...body, profileFacts: facts?.profileFacts, memory: facts?.memory, partnerProfileId: facts?.partnerProfileId ?? undefined, conversationId: facts?.conversationId ?? undefined }
      });

      // Check for limit_reached error in the response data (402 returns data, not error)
      if (data?.error === 'limit_reached') {
        console.log('Message limit reached:', data);
        throw new MessageLimitError(
          data.message || 'Monthly message limit reached',
          data.current_usage || 0,
          data.message_limit || 25
        );
      }

      if (error) {
        console.error('Edge Function Error:', error);
        
        // Handle different types of errors
        const errorMessage = error.message || 'Unknown error';
        
        if (errorMessage.includes('Authentication') || errorMessage.includes('401')) {
          throw new Error('🔑 **API Key Issue**\n\nThere seems to be an issue with the AI service authentication. Please check your API key configuration.');
        } else if (errorMessage.includes('Rate limit') || errorMessage.includes('429')) {
          throw new Error('⏰ **Rate Limit Reached**\n\nToo many requests! Please wait a moment before trying again.');
        } else if (errorMessage.includes('Service temporarily unavailable') || errorMessage.includes('500')) {
          throw new Error(`🔧 **Service Issue**\n\n${errorMessage}`);
        } else {
          throw new Error(`🚨 **Connection Issue**\n\nUnable to reach the AI service: ${errorMessage}`);
        }
      }
      
      if (data?.response) {
        console.log('AI Response received successfully');
        return data.response;
      } else {
        console.error('Invalid response format:', data);
        throw new Error('🔧 **Response Format Issue**\n\nReceived an unexpected response format from the AI service.');
      }
      
    } catch (error) {
      console.error('AI Service Error:', error);
      
      // Re-throw MessageLimitError as-is so it can be caught properly upstream
      if (error instanceof MessageLimitError) {
        throw error;
      }
      
      if (error.message.includes('Invalid Anthropic API key')) {
        throw new Error('🔑 **Invalid API Key**\n\nThe Anthropic API key is invalid. Please check your API key in the Supabase Edge Function Secrets.');
      }
      
      if (error.message.includes('Rate limit')) {
        throw new Error('⏱️ **Rate Limit Exceeded**\n\nPlease wait a moment before sending another message.');
      }
      
      if (error.message.includes('fetch')) {
        throw new Error('🌐 **Connection Issue**\n\nUnable to connect to the AI service. Please check your internet connection and try again.');
      }
      
      throw new Error(`❌ **AI Service Error**\n\n${error.message}`);
    }
  }
}