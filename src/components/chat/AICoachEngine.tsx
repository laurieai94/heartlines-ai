
import { PersonContextBuilder } from "@/utils/personContext";
import { AIResponseCoordinator } from "@/utils/aiResponseCoordinator";
import { ProfileData, DemographicsData, PersonContext } from "@/types/AIInsights";

export class AICoachEngine {
  static buildPersonContext(profiles: ProfileData, demographicsData: DemographicsData): PersonContext {
    return PersonContextBuilder.buildPersonContext(profiles, demographicsData);
  }


  static async getAIResponse(
    userMessage: string, 
    context: PersonContext, 
    conversationHistory: any[] = [],
    crossSessionMemory?: string,
    partnerProfileId?: string | null,
    conversationId?: string | null
  ): Promise<string> {
    return AIResponseCoordinator.getAIResponse(userMessage, context, conversationHistory, crossSessionMemory, partnerProfileId, conversationId);
  }
}
