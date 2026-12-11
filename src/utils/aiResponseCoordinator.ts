
import { AIService, MessageLimitError } from "@/services/aiService";
import { PersonContext } from "@/types/AIInsights";
import { ConversationalPromptBuilder } from "./conversationalPrompt";
import { buildProfileFacts } from "./profileFacts";

export class AIResponseCoordinator {

  static async getAIResponse(
    userMessage: string, 
    context: PersonContext, 
    conversationHistory: any[] = [], 
    customPrompt?: string,
    useSplitPrompt: boolean = true,
    crossSessionMemory: string = ''
  ): Promise<string> {
    try {
      // Build the conversational prompt
      let promptInput: string | { staticPrompt: string; userContext: string };
      
      if (customPrompt) {
        promptInput = customPrompt;
      } else if (useSplitPrompt) {
        // Use split prompts for caching
        promptInput = ConversationalPromptBuilder.buildPromptParts(context, conversationHistory, crossSessionMemory);
      } else {
        // Legacy single prompt
        promptInput = ConversationalPromptBuilder.buildConversationalPrompt(context, conversationHistory);
      }
      
      const aiService = new AIService();
      const response = await aiService.generateResponse(
        userMessage,
        promptInput,
        conversationHistory.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        })),
        // Always sent, also for "what do you know about me" style messages: on the server-owned path Kai answers
        // those from the same facts as any other message. Only answers that exist are sent.
        { profileFacts: buildProfileFacts(context), memory: crossSessionMemory }
      );

      // The server owns response length and formatting. Local truncation can
      // remove crisis resources and essential parts of practical scripts.
      return response;
    } catch (error) {
      console.error('Error in getAIResponse:', error);
      
      // Re-throw MessageLimitError so it can be handled by the caller
      if (error instanceof MessageLimitError) {
        throw error;
      }
      
      const userName = context.yourTraits.name || 'you';
      const partnerName = context.partnerTraits.name || context.yourTraits.name ? 'your partner' : 'they';
      
      // Only use fallbacks for actual technical errors
      if (error.message?.includes('500') || error.message?.includes('Internal server error')) {
        return `Hey ${userName}, the AI service is having a moment - give it a few seconds and try again. What were you wanting to talk about with ${partnerName}?`;
      } else if (error.message?.includes('429') || error.message?.includes('rate limit')) {
        return `${userName}, we're getting a lot of traffic right now! Take a quick breather and try again in a moment.`;
      } else if (error.message?.includes('401') || error.message?.includes('unauthorized')) {
        return `${userName}, there's a technical hiccup on our end - the team is on it. Try refreshing or contact support if this keeps happening.`;
      } else {
        return `${userName}, something went wonky - try that again? I'm here to help you figure out what's going on with ${partnerName}.`;
      }
    }
  }

}
