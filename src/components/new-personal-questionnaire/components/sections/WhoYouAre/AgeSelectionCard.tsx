
import { Label } from "@/components/ui/label";
import { Calendar } from "lucide-react";
import { useState } from "react";
import { ProfileData } from "../../../types";
import QuestionCardSimple from "../../shared/QuestionCardSimple";
import SingleSelect from "../../shared/SingleSelect";
import { useAutoScroll } from "../../../hooks/useAutoScroll";
import UnderageModal from '../../../../personal-profile-questionnaire/UnderageModal';

interface AgeSelectionCardProps {
  profileData: ProfileData;
  updateField: (field: keyof ProfileData, value: any) => void;
  isComplete: boolean;
}

const AgeSelectionCard = ({ profileData, updateField, isComplete }: AgeSelectionCardProps) => {
  const { scrollToNextQuestion } = useAutoScroll();
  const [showUnderageModal, setShowUnderageModal] = useState(false);
  
  const ageOptions = [
    'Under 18', '18-24', '25-29', '30-34', '35-39', '40-49', '50-64', '65+'
  ];

  // '50-60' was the choice before the 61 to 64 gap was closed; a saved '50-60' still shows as selected.
  const handleAgeSelect = (age: string) => {
    if (age === 'Under 18') {
      setShowUnderageModal(true);
      return;
    }
    updateField('age', age);
  };

  return (
    <>
      <QuestionCardSimple 
        questionId="question-age"
      >
        <Label className="text-sm font-semibold text-white mb-2 block">
          what's your age?
        </Label>
        <div className="hidden sm:flex items-center gap-2 text-xs text-white/70 font-normal mb-3">
          <Calendar className="w-3 h-3 text-orange-300" />
          <span>different life stages = different relationship challenges</span>
        </div>
        <SingleSelect
          options={ageOptions}
          selectedValue={profileData.age === '50-60' ? '50-64' : (profileData.age || '')}
          onSelect={handleAgeSelect}
        />
      </QuestionCardSimple>

      <UnderageModal 
        isOpen={showUnderageModal} 
        onClose={() => setShowUnderageModal(false)} 
      />
    </>
  );
};

export default AgeSelectionCard;
