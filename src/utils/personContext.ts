import type { ProfileData, DemographicsData, PersonContext } from "@/types/AIInsights";
import { PersonContextBuilder as Shared } from "../../supabase/functions/_shared/profileMapper";

// The mapping lives in the shared server folder so Kai's side runs exactly the same code when it reads saved answers.
export class PersonContextBuilder {
  static buildPersonContext(profiles: ProfileData, demographicsData: DemographicsData): PersonContext {
    return Shared.buildPersonContext(profiles as any, demographicsData as any) as PersonContext;
  }
}
