import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { ChatMessage, AIInsightsProps } from '@/types/AIInsights';
import { AICoachEngine } from '../chat/AICoachEngine';
import { useChatHistory } from '@/hooks/useChatHistory';
import { useQueryClient } from '@tanstack/react-query';
import { catchUpMemory, syncConversationMemory, MEMORY_IDLE_MS } from '@/utils/memorySync';
import { useTemporaryProfile } from '@/hooks/useTemporaryProfile';
import { usePersonalProfileData } from '@/hooks/usePersonalProfileData';
import { usePartnerProfileData } from '@/hooks/usePartnerProfileData';
import { usePartnerProfiles } from '@/hooks/usePartnerProfiles';
import { clearRecovery, setRecoveryOwner } from '@/utils/chatRecovery';
import { toast } from 'sonner';
import { useProfileGoals } from '@/hooks/useProfileGoals';
import AIChat from '../chat/AIChat';
import ProgressiveAccessWrapper from '../auth/ProgressiveAccessWrapper';
import { performanceMonitor } from '@/utils/performanceMonitor';

// Lazy load non-critical modals
const ProfileForm = lazy(() => import('../profile/ProfileForm'));
const Demographics = lazy(() => import('../profile/Demographics'));

const AIInsights = ({ profiles = { your: [], partner: [] }, demographicsData = { your: null, partner: null } }: AIInsightsProps) => {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isConfigured, setIsConfigured] = useState(true);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showDemographics, setShowDemographics] = useState(false);
  const [activeProfileType, setActiveProfileType] = useState<'your' | 'partner'>('your');
  const [conversationStarter, setConversationStarter] = useState<string>('');
  const [isStartingNewConversation, setIsStartingNewConversation] = useState(false);
  const [showStarters, setShowStarters] = useState(false);
  
  // Get actual profile data from the questionnaire system
  const { profileData: personalProfileData, isReady: personalDataReady } = usePersonalProfileData();
  const { profileData: partnerProfileData, isLoading: partnerDataLoading, isReady: partnerDataReady } = usePartnerProfileData();
  const { activeProfileId: activePartnerProfileId, activeProfile, profiles: partnerProfiles, switchProfile, isLoading: partnersLoading } = usePartnerProfiles();
  const { temporaryProfiles, temporaryDemographics, updateTemporaryProfile } = useTemporaryProfile();
  
  const { 
    conversations, 
    currentConversationId, 
    loading: historyLoading,
    loadConversation, 
    loadMostRecentConversation,
    startNewConversation,
    deleteConversation,
    saveConversation
  } = useChatHistory();

  // The partner the open chat belongs to. It follows the selection only while the chat is empty, so a chat
  // that already has messages keeps its own partner while it is saved during a partner switch.
  const chatPartnerRef = useRef<string | null>(null);
  if (chatHistory.length === 0) chatPartnerRef.current = activePartnerProfileId || null;
  useEffect(() => {
    setRecoveryOwner({ partnerId: chatPartnerRef.current });
  });
  const saveRef = useRef(saveConversation);
  saveRef.current = saveConversation;
  const persistChat = useCallback((messages: ChatMessage[]) => saveRef.current(messages, undefined, chatPartnerRef.current), []);

  // Kai's memory is written once per conversation, when it ends: a new chat, a partner switch, opening another
  // saved chat, leaving this page, or ten quiet minutes. A closed tab is caught up the next time the app opens.
  const queryClient = useQueryClient();
  const conversationIdRef = useRef<string | null>(null);
  conversationIdRef.current = currentConversationId;
  const rememberConversation = (conversationId: string | null) => {
    void syncConversationMemory(conversationId).then(written => {
      if (!written) return;
      queryClient.invalidateQueries({ queryKey: ['conversation_summaries'] });
      queryClient.invalidateQueries({ queryKey: ['relationship_patterns'] });
    });
  };
  useEffect(() => {
    void catchUpMemory().then(written => {
      if (written) queryClient.invalidateQueries({ queryKey: ['conversation_summaries'] });
    });
    return () => { void syncConversationMemory(conversationIdRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!currentConversationId || chatHistory.length < 5) return;
    const timer = setTimeout(() => rememberConversation(currentConversationId), MEMORY_IDLE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatHistory.length, currentConversationId]);

  // Create unified profiles and demographics data
  const [unifiedProfiles, setUnifiedProfiles] = useState({ your: [], partner: [] });
  const [unifiedDemographics, setUnifiedDemographics] = useState({ your: null, partner: null });
  // True only once the member's answers and the selected partner's answers are in the unified data sent to Kai.
  const [profilesReady, setProfilesReady] = useState(false);

  // Get profile goals from unified data
  const profileGoals = useProfileGoals(
    unifiedProfiles.your[0] || personalProfileData,
    unifiedProfiles.partner[0] || partnerProfileData
  );

  // Measure insights chunk load performance
  useEffect(() => {
    performanceMonitor.measure('insights-chunk-load');
  }, []);

  // Optimized: Combined profile merging effect with CORRECT partner profile data
  // CRITICAL: partnerProfileData comes from usePartnerProfileData which already uses activeProfileId
  // No need to merge with temporaryProfiles.partner - that's stale single-partner data
  useEffect(() => {
    if (!personalDataReady || partnerDataLoading) { setProfilesReady(false); return; }

    const mergedPersonalData = {
      ...temporaryDemographics.your,
      ...personalProfileData
    };

    // Use partnerProfileData DIRECTLY - it already contains the correct active partner's data
    // Don't merge with temporaryProfiles.partner which may contain stale data from another profile
    const mergedPartnerData = { ...partnerProfileData };

    const hasPersonalData = Object.keys(mergedPersonalData).length > 0;
    const hasPartnerData = Object.keys(mergedPartnerData).length > 0;

    // Only update if there's actual data changes
    const newUnifiedProfiles = {
      your: hasPersonalData ? [mergedPersonalData] : temporaryProfiles.your,
      partner: hasPartnerData ? [mergedPartnerData] : []
    };

    const newUnifiedDemographics = {
      your: hasPersonalData ? mergedPersonalData : temporaryDemographics.your,
      partner: hasPartnerData ? mergedPartnerData : null
    };

    setUnifiedProfiles(newUnifiedProfiles);
    setUnifiedDemographics(newUnifiedDemographics);
    setProfilesReady(true);
  }, [personalProfileData, partnerProfileData, personalDataReady, partnerDataLoading, 
      temporaryProfiles.your, temporaryDemographics.your, activePartnerProfileId]);

  // Supabase is always configured via the shared client
  // No initialization needed

  // Handle new conversation
  const handleNewConversation = async () => {
    // PERSIST CURRENT CONVERSATION FIRST via event
    window.dispatchEvent(new CustomEvent('chat:beforeNewConversation'));
    
    // Give time for persistence to complete
    await new Promise(resolve => setTimeout(resolve, 150));
    rememberConversation(conversationIdRef.current);
    
    // Now safe to clear
    clearRecovery();
    setIsStartingNewConversation(true);
    const messages = startNewConversation();
    setChatHistory(messages);
    setConversationStarter('');
    setShowStarters(true); // Show starters when starting new conversation
    // Reset the flag after a brief delay to allow first message to use empty history
    setTimeout(() => setIsStartingNewConversation(false), 500);
  };

  // A chat belongs to the partner who was selected when it began. Selecting a different partner starts a
  // fresh chat, so earlier messages about one partner are never sent to Kai alongside another partner's details.
  useEffect(() => {
    if (!activePartnerProfileId) return;
    const key = 'current_chat_partner';
    const previous = sessionStorage.getItem(key);
    sessionStorage.setItem(key, activePartnerProfileId);
    if (previous && previous !== activePartnerProfileId) void handleNewConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePartnerProfileId]);

  const handleCloseStarters = () => {
    // Don't hide starters if chat is empty - they'll still show due to shouldShowStarters logic
    if (chatHistory.length > 0) {
      setShowStarters(false);
    }
  };

  const handleSupabaseConfigured = (configured: boolean) => {
    setIsConfigured(configured);
  };

  const handleOpenProfileForm = (profileType: 'your' | 'partner') => {
    setActiveProfileType(profileType);
    // If no demographics data exists for this profile type, show demographics first
    if (!unifiedDemographics[profileType]) {
      setShowDemographics(true);
    } else {
      setShowProfileForm(true);
    }
  };

  const handleProfileComplete = (profileData: any) => {
    // Handle profile completion - this would typically update the profiles state
    setShowProfileForm(false);
  };

  const handleDemographicsComplete = (demographicsData: any) => {
    // Handle demographics completion and move to profile form
    setShowDemographics(false);
    setShowProfileForm(true);
  };

  const handleStartConversation = (starter: string) => {
    setConversationStarter(starter);
  };

  const handleBackToDemographics = () => {
    setShowProfileForm(false);
    setShowDemographics(true);
  };

  const handleLoadConversation = async (conversationId: string) => {
    // A saved chat opens with its own partner: the selection follows the chat, never the other way round.
    const label = conversations.find(c => c.id === conversationId)?.partner_profile_id || null;
    if (label && label !== activePartnerProfileId) {
      if (!partnerProfiles.some(p => p.partner_profile_id === label)) {
        toast("this chat was about a partner profile that no longer exists, so it can't be reopened.");
        return;
      }
      // Persist the open chat under its own partner before the selection moves.
      window.dispatchEvent(new CustomEvent('chat:beforeNewConversation'));
      sessionStorage.setItem('current_chat_partner', label);
      switchProfile(label);
    }
    if (conversationIdRef.current && conversationIdRef.current !== conversationId) rememberConversation(conversationIdRef.current);
    const chatPartner = label ?? activePartnerProfileId ?? null;
    const messages = await loadConversation(conversationId, chatPartner);
    if (messages === null) return;
    chatPartnerRef.current = chatPartner;
    setChatHistory(messages);
  };

  // Track coach activity and handle forced new conversations after signin
  useEffect(() => {
    // Update coach activity timestamp whenever component is active
    localStorage.setItem('coach_last_seen_at', Date.now().toString());
    
    // Check for force new chat flag (set during signin if user was away >12h)
    const forceNewChat = localStorage.getItem('force_new_chat_after_signin');
    if (forceNewChat === 'true') {
      localStorage.removeItem('force_new_chat_after_signin');
      handleNewConversation();
      return; // Don't load previous conversation
    }
  }, []);

  // Load most recent conversation on first mount only
  const hasLoadedMostRecentRef = useRef(false);
  useEffect(() => {
    if (
      !historyLoading &&
      !partnersLoading &&
      !hasLoadedMostRecentRef.current &&
      conversations.length > 0 &&
      chatHistory.length === 0 &&
      !isStartingNewConversation
    ) {
      const loadMessages = async () => {
        const messages = await loadMostRecentConversation(activePartnerProfileId || null);
        setChatHistory(messages);
        hasLoadedMostRecentRef.current = true;
      };
      loadMessages();
    }
  }, [historyLoading, partnersLoading, activePartnerProfileId, conversations.length, chatHistory.length, loadMostRecentConversation, isStartingNewConversation]);

  // Auto-show conversation starters for new chats
  useEffect(() => {
    if (
      chatHistory.length === 0 && 
      isConfigured && 
      !historyLoading &&
      (hasLoadedMostRecentRef.current || conversations.length === 0) // Show for new users OR after checking existing conversations
    ) {
      setShowStarters(true);
    }
  }, [chatHistory.length, isConfigured, historyLoading, conversations.length]);

  // Removed debug logs for performance

  return (
    <div className="h-full min-h-0 max-h-full overflow-hidden flex flex-col px-2 sm:px-3 lg:px-4 pt-0 pb-0">
      {/* Main chat interface with integrated sidebar */}
      <div className="flex-1 min-h-0">
        <ProgressiveAccessWrapper action="chat">
          <AIChat 
            profiles={unifiedProfiles}
            demographicsData={unifiedDemographics}
            profileGoals={profileGoals}
            chatHistory={chatHistory}
            setChatHistory={setChatHistory}
            isConfigured={isConfigured}
            conversationStarter={conversationStarter}
            onNewConversation={handleNewConversation}
            onOpenSidebar={() => {}} 
            onSupabaseConfigured={handleSupabaseConfigured}
            onPersistChat={persistChat}
            conversations={conversations}
            currentConversationId={currentConversationId}
            historyLoading={historyLoading}
            onLoadConversation={handleLoadConversation}
            onDeleteConversation={deleteConversation}
            isStartingNewConversation={isStartingNewConversation}
            profilesReady={profilesReady}
            partnerProfileId={activePartnerProfileId}
            showStarters={showStarters}
            onCloseStarters={handleCloseStarters}
          />
        </ProgressiveAccessWrapper>
      </div>
      
      {/* Demographics Modal - Lazy loaded */}
      {showDemographics && (
        <Suspense fallback={null}>
          <Demographics 
            profileType={activeProfileType}
            onClose={() => setShowDemographics(false)}
            onComplete={handleDemographicsComplete}
            initialData={unifiedDemographics[activeProfileType]}
          />
        </Suspense>
      )}
      
      {/* Profile Form Modal - Lazy loaded */}
      {showProfileForm && (
        <Suspense fallback={null}>
          <ProfileForm 
            profileType={activeProfileType}
            onClose={() => setShowProfileForm(false)}
            onComplete={handleProfileComplete}
            onBackToDemographics={handleBackToDemographics}
            initialProfiles={unifiedProfiles}
            initialDemographics={unifiedDemographics}
          />
        </Suspense>
      )}
    </div>
  );
};

export default AIInsights;