import { AIService, MessageLimitError } from "@/services/aiService";
import { PersonContext } from "@/types/AIInsights";
import { buildProfileFacts } from "./profileFacts";

export class AIResponseCoordinator {
  static async getAIResponse(
    userMessage: string,
    context: PersonContext,
    conversationHistory: any[] = [],
    crossSessionMemory: string = '',
    partnerProfileId?: string | null,
    conversationId?: string | null
  ): Promise<string> {
    try {
      const aiService = new AIService();
      const response = await aiService.generateResponse(
        userMessage,
        conversationHistory.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        })),
        // Only validated profile and memory data crosses the browser boundary. The server owns every instruction.
        { profileFacts: buildProfileFacts(context), memory: crossSessionMemory, partnerProfileId, conversationId }
      );

      // The server owns response length and formatting. Local truncation can
      // remove crisis resources and essential parts of practical scripts.
      return response;
    } catch (error) {
      console.error('Error in getAIResponse:', error);

      if (error instanceof MessageLimitError) {
        throw error;
      }

      if (error.message?.includes('500') || error.message?.includes('Internal server error')) {
        return "i couldn't send that reply. please try again in a moment.";
      } else if (error.message?.includes('429') || error.message?.includes('rate limit')) {
        return "kai is busy right now. please try again in a moment.";
      } else if (error.message?.includes('401') || error.message?.includes('unauthorized')) {
        return "i couldn't verify your sign-in. refresh the page and sign in again if needed.";
      } else {
        return "i couldn't send that reply. please try again.";
      }
    }
  }
}
