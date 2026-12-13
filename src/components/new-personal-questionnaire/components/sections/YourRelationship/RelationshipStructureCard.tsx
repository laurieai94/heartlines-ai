import { Label } from "@/components/ui/label";
import { Users } from "lucide-react";
import { ProfileData } from "../../../types";
import QuestionCardSimple from "../../shared/QuestionCardSimple";
import SingleSelect from "../../shared/SingleSelect";
import { relationshipStructureOptions } from "./constants";

interface RelationshipStructureCardProps {
  profileData: ProfileData;
  updateField: (field: keyof ProfileData, value: any) => void;
}

/** Optional one-tap question for people seeing someone. Tapping the selected answer again clears it. */
const RelationshipStructureCard = ({ profileData, updateField }: RelationshipStructureCardProps) => (
  <QuestionCardSimple questionId="question-relationship-structure">
    <Label className="text-sm font-semibold text-white mb-2 block">
      how do you two do this?
      <span className="hidden sm:inline text-orange-300 font-medium text-xs ml-2">optional</span>
    </Label>
    <div className="hidden sm:flex items-center gap-2 text-xs text-white/70 font-normal mb-3">
      <Users className="w-3 h-3 text-pink-300" />
      <span>so the advice fits how your relationship actually works</span>
    </div>
    <SingleSelect
      options={relationshipStructureOptions}
      selectedValue={profileData.relationshipStructure || ''}
      onSelect={(value) => updateField('relationshipStructure', profileData.relationshipStructure === value ? '' : value)}
    />
  </QuestionCardSimple>
);

export default RelationshipStructureCard;
