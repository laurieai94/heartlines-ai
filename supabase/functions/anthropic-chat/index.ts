
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { getCorsHeaders } from '../_shared/cors.ts'
import { sanitizeVoice, stripUserNameAddress } from '../_shared/sanitizeVoice.ts'
import { detectExplicitSafetyRisk, getCandidateSafetyReply, textOrDeclined } from '../_shared/kaiSafety.ts'
import { allowanceTier } from '../_shared/stripeBilling.ts'
import { buildCandidateRequest, CANDIDATE_MODEL_CONFIG, cleanHistory, MAX_HISTORY, MAX_TURN_CHARS } from '../_shared/kaiCandidateRequest.ts'
import { findUnrecordedReplies, recordReply } from '../_shared/kaiReplyRecord.ts'
import { reachesFreeLimit, recordGrowthExchangeInBackground } from '../_shared/growthMeasure.ts'
import { chooseFacts, countFacts, factsFromRows, pickPartnerRow } from '../_shared/kaiProfileRead.ts'
import { countMemory, formatMemoryForKai, selectMemory } from '../_shared/kaiMemoryRead.ts'

const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY')

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  let activeModel: string = CANDIDATE_MODEL_CONFIG.model;
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      headers: corsHeaders,
      status: 200
    });
  }

  try {
    // Track metrics for API health monitoring (declared early for error handlers)
    const requestStartTime = Date.now();
    let retryCount = 0;
    let lastErrorType: string | null = null;
    let lastErrorCode: number | null = null;

    // Verify JWT token
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Missing or invalid authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Client for auth verification
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      throw new Error('Invalid authentication token');
    }

    if (!anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY not found in environment variables')
    }

    // Kai's instructions are always built on the server. Prompt-shaped request fields are ignored.
    const body = await req.json();
    const {
      userMessage,
      conversationHistory = [],
      profileFacts,
      memory,
      partnerProfileId,
      conversationId
    } = body;

    if (!userMessage || typeof userMessage !== 'string' || !userMessage.trim()) {
      throw new Error('userMessage is required');
    }

    const supabaseService = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });
    console.log('[KAI PATH] server-owned');

    // Safety net runs before limits and before any model call: a clear statement of risk
    // always gets the fixed handoff, is never billed and never waits on the provider.
    if (typeof userMessage === 'string') {
      const risk = detectExplicitSafetyRisk(userMessage);
      const safetyReply = getCandidateSafetyReply(risk);
      if (safetyReply) {
        // The risk category is private: it goes to crisis_logs only, never to the server log.
        console.log('[KAI CANDIDATE] safety handoff');
        const { error: crisisError } = await supabaseService.from('crisis_logs').insert({ user_id: user.id, severity: 'high', crisis_types: [risk] });
        if (crisisError) console.error('[KAI CANDIDATE] crisis log failed:', crisisError.message);
        await recordReply(supabaseService, user.id, safetyReply, MAX_TURN_CHARS);
        return new Response(JSON.stringify({ response: safetyReply, kaiVersion: 'candidate', safety: risk }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Check for account override first
    const { data: userWithEmail } = await supabaseService.auth.getUser(token);
    const userEmail = userWithEmail?.user?.email;
    
    const { data: override } = await supabaseService
      .from('account_overrides')
      .select('unlimited_messages')
      .eq('email', userEmail)
      .eq('unlimited_messages', true)
      .maybeSingle();

    // Launch measurement only: whether this reply uses up a free member's allowance.
    let freeLimitReached = false;

    // Skip message limit check if user has unlimited override
    if (!override) {
      // Check message limit before processing
      const currentMonth = new Date().toISOString().slice(0, 7) + '-01'; // YYYY-MM-01 format
      
      // Get current usage and subscription info
      const { data: usageData } = await supabaseService
        .from('user_message_usage')
        .select('current_month_usage, subscription_tier')
        .eq('user_id', user.id)
        .eq('usage_month', currentMonth)
        .maybeSingle();

      const { data: subData } = await supabaseService
        .from('subscribers')
        .select('subscription_tier, subscribed')
        .eq('user_id', user.id)
        .maybeSingle();

      const tier = allowanceTier(subData, usageData?.subscription_tier);
      const currentUsage = usageData?.current_month_usage || 0;
      
      // Determine message limit based on tier
      const getMessageLimit = (tier: string | null): number => {
        switch (tier?.toLowerCase()) {
          case 'glow': return 150;
          case 'vibe': return 300;
          case 'unlimited': return 0; // 0 = unlimited
          default: return 25; // free tier
        }
      };

      const messageLimit = getMessageLimit(tier);
      
      // Check if user has exceeded their limit (skip check for unlimited)
      if (messageLimit > 0 && currentUsage >= messageLimit) {
        console.log(`User ${user.id} has exceeded message limit: ${currentUsage}/${messageLimit}`);
        return new Response(
          JSON.stringify({ 
            error: 'limit_reached',
            message: 'Monthly message limit reached. Upgrade to continue.',
            current_usage: currentUsage,
            message_limit: messageLimit
          }),
          { 
            status: 402, // Payment Required
            headers: { 
              ...corsHeaders,
              'Content-Type': 'application/json',
            },
          }
        );
      }
      freeLimitReached = reachesFreeLimit(tier, currentUsage, messageLimit);
    }

    const modelConfig = CANDIDATE_MODEL_CONFIG;
    activeModel = modelConfig.model;

    // Helper: Call Anthropic with retry logic and exponential backoff
    const callAnthropicWithRetry = async (
      modelConfig: { model: string; max_tokens: number; request: Record<string, unknown>; betaHeader: string | null },
      messages: any[],
      systemBlocks: any[],
      maxRetries: number = 3
    ) => {
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        if (attempt > 0) retryCount++;
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

          const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': anthropicApiKey,
              'anthropic-version': '2023-06-01',
              ...(modelConfig.betaHeader ? { 'anthropic-beta': modelConfig.betaHeader } : {}),
              'Accept': 'application/json'
            },
            body: JSON.stringify({
              model: modelConfig.model,
              max_tokens: modelConfig.max_tokens,
              ...modelConfig.request,
              messages: messages,
              system: systemBlocks
            }),
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            return await response.json();
          }

          // Handle retryable errors with exponential backoff
          if (response.status === 429 || response.status === 529 || response.status === 503) {
            const waitTime = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
            console.log(`Retryable error ${response.status} on ${modelConfig.model}, attempt ${attempt + 1}/${maxRetries}, waiting ${waitTime}ms`);
            
            // Track error type for metrics
            lastErrorType = response.status === 429 ? 'rate_limit' : response.status === 529 ? 'overload' : 'service_error';
            lastErrorCode = response.status;
            
            if (attempt < maxRetries - 1) {
              await new Promise(resolve => setTimeout(resolve, waitTime));
              continue;
            }
          }

          // Non-retryable errors or final retry failed
          const errorText = await response.text();
          console.error(`API error ${response.status} on ${modelConfig.model}:`, errorText);
          
          lastErrorType = 'api_error';
          lastErrorCode = response.status;
          throw new Error(`API_ERROR_${response.status}`);

        } catch (err) {
          // Handle timeout
          if (err.name === 'AbortError') {
            console.error(`Request timeout on ${modelConfig.model}, attempt ${attempt + 1}/${maxRetries}`);
            lastErrorType = 'timeout';
            lastErrorCode = null;
            
            if (attempt < maxRetries - 1) {
              await new Promise(resolve => setTimeout(resolve, 2000));
              continue;
            }
            throw new Error('REQUEST_TIMEOUT');
          }
          
          // Last attempt or non-retryable error
          if (attempt === maxRetries - 1) {
            lastErrorType = 'other';
            throw err;
          }
        }
      }
      
      throw new Error('MAX_RETRIES_EXCEEDED');
    };

    // Kai reads the saved answers itself (caller's own client, row-level security applies); the browser's copy is only a fallback.
    let kaiFacts: unknown = profileFacts;
    // Memory the browser formatted is only a fallback for a failed read; it is not filtered by partner.
    let kaiMemory: unknown = memory;
    {
      let serverFacts: Record<string, unknown> | null = null;
      let selectedPartnerId: string | null = null;
      let profilesRead = false;
      try {
        const { data: rows, error: profileError } = await supabase
          .from('user_profiles')
          .select('profile_type, partner_profile_id, profile_data, demographics_data')
          .eq('user_id', user.id)
          .limit(50);
        if (profileError) throw profileError;
        serverFacts = factsFromRows(rows ?? [], partnerProfileId);
        selectedPartnerId = pickPartnerRow(rows ?? [], partnerProfileId)?.partner_profile_id ?? null;
        profilesRead = true;
      } catch (e) {
        console.error('[KAI FACTS] profile read failed:', e instanceof Error ? e.message : 'unknown error');
      }
      const chosen = chooseFacts(serverFacts, profileFacts);
      kaiFacts = chosen.facts;
      const n = countFacts(kaiFacts);
      console.log(`[KAI FACTS] you=${n.you} partner=${n.partner} source=${chosen.source}`);

      // Kai reads its own memory too: one summary per conversation and lasting facts, for the selected partner only.
      // Without a confirmed partner selection nothing labelled for a partner can be chosen, so no memory crosses partners.
      if (profilesRead) {
        try {
          const [summaries, facts] = await Promise.all([
            supabase.from('conversation_summaries').select('conversation_id, partner_profile_id, summary_text, key_topics, last_updated, created_at').eq('user_id', user.id).order('last_updated', { ascending: false }).limit(40),
            supabase.from('relationship_patterns').select('partner_profile_id, pattern_type, pattern_description, frequency, last_seen, is_resolved').eq('user_id', user.id).eq('is_resolved', false).limit(120),
          ]);
          if (summaries.error) throw summaries.error;
          if (facts.error) throw facts.error;
          const currentId = typeof conversationId === 'string' && conversationId.length <= 100 ? conversationId : null;
          const selected = selectMemory(summaries.data ?? [], facts.data ?? [], selectedPartnerId, currentId);
          kaiMemory = formatMemoryForKai(selected);
          const m = countMemory(selected);
          console.log(`[KAI MEMORY] summaries=${m.summaries} facts=${m.facts} source=server`);
        } catch (e) {
          console.error('[KAI MEMORY] read failed:', e instanceof Error ? e.message : 'unknown error');
        }
      }
    }
    // Earlier "Kai" messages come from the browser. Only the ones this server recorded sending are kept.
    const unrecordedReplies = await findUnrecordedReplies(supabaseService, user.id, cleanHistory(conversationHistory, userMessage, MAX_HISTORY));
    if (unrecordedReplies.size) console.log(`[KAI HISTORY] unrecorded kai turns left out: ${unrecordedReplies.size}`);
    const candidateRequest = buildCandidateRequest({
      userMessage, conversationHistory, profileFacts: kaiFacts, memory: kaiMemory,
      isUnrecordedReply: (content) => unrecordedReplies.has(content),
    });
    const messages = candidateRequest.messages;
    const systemBlocks = candidateRequest.system;

    // Call Sonnet with retries (no Haiku fallback - quality is non-negotiable)
    console.log(`Calling Anthropic API with model: ${modelConfig.model}...`);
    let data = await callAnthropicWithRetry(modelConfig, messages, systemBlocks, 5);
    {
      // An empty reply is retried once; a provider refusal becomes a short fixed reply, never a blank message.
      let found = data.content?.find((block: any) => block.type === 'text')?.text;
      if (textOrDeclined(found, data.stop_reason) === null) {
        data = await callAnthropicWithRetry(modelConfig, messages, systemBlocks, 2);
        found = data.content?.find((block: any) => block.type === 'text')?.text;
      }
      const usable = textOrDeclined(found, data.stop_reason);
      if (usable === null) throw new Error('EMPTY_MODEL_REPLY');
      data.content = [{ type: 'text', text: usable }];
      console.log(`[KAI CANDIDATE] model reply, stop_reason: ${data.stop_reason}`);
    }
    console.log(`Model ${modelConfig.model} succeeded`);
    console.log('Anthropic API response received successfully');
    
    // Calculate response time
    const responseTimeMs = Date.now() - requestStartTime;
    
    // With extended thinking, response has multiple content blocks (thinking + text)
    // Find the text block specifically
    const textBlock = data.content?.find((block: any) => block.type === 'text');
    if (textBlock && textBlock.text) {
      // Log token usage with cache metrics
      try {
        const inputTokens = data.usage?.input_tokens || 0;
        const outputTokens = data.usage?.output_tokens || 0;
        const cacheCreationTokens = data.usage?.cache_creation_input_tokens || 0;
        const cacheReadTokens = data.usage?.cache_read_input_tokens || 0;
        const model = modelConfig.model;
        
        // Calculate cost with cache pricing
        // Cache writes: 25% more expensive than base input
        // Cache reads: 90% cheaper than base input (only 10% cost)
        const baseInputCost = inputTokens * modelConfig.inputCostPer1M;
        const cacheWriteCost = cacheCreationTokens * modelConfig.inputCostPer1M * 1.25;
        const cacheReadCost = cacheReadTokens * modelConfig.inputCostPer1M * modelConfig.cacheReadMultiplier;
        const outputCost = outputTokens * modelConfig.outputCostPer1M;
        
        const estimatedCost = baseInputCost + cacheWriteCost + cacheReadCost + outputCost;
        
        // Log cache performance
        const totalInputTokens = inputTokens + cacheCreationTokens + cacheReadTokens;
        console.log(`Cache stats: ${cacheCreationTokens} created, ${cacheReadTokens} read out of ${totalInputTokens} total input tokens`);
        if (cacheReadTokens > 0) {
          const savingsPercent = ((cacheReadTokens * 0.9) / totalInputTokens * 100).toFixed(1);
          console.log(`Cache savings: ~${savingsPercent}% on input tokens`);
        }
        
        const { error: tokenError } = await supabaseService
          .from('user_token_usage')
          .insert({
            user_id: user.id,
            model: model,
            input_tokens: totalInputTokens,
            output_tokens: outputTokens,
            estimated_cost: estimatedCost
          });
        
        if (tokenError) {
          console.error('Failed to log token usage:', tokenError);
        } else {
          console.log(`Logged token usage: ${totalInputTokens} input (${cacheReadTokens} cached), ${outputTokens} output, $${estimatedCost.toFixed(6)} cost`);
        }

        // Log cache metrics for admin monitoring
        if (cacheCreationTokens > 0 || cacheReadTokens > 0) {
          // Calculate cost savings from cache reads (90% cheaper than base input)
          const cacheSavings = cacheReadTokens * modelConfig.inputCostPer1M * (1 - modelConfig.cacheReadMultiplier);
          
          const { error: cacheError } = await supabaseService
            .from('cache_metrics')
            .insert({
              user_id: user.id,
              model: model,
              cache_creation_tokens: cacheCreationTokens,
              cache_read_tokens: cacheReadTokens,
              total_input_tokens: totalInputTokens,
              estimated_cost_savings: cacheSavings
            });
          
          if (cacheError) {
            console.error('Failed to log cache metrics:', cacheError);
          }
        }

        // Log API request metrics for reliability monitoring
        const { error: metricsError } = await supabaseService
          .from('api_request_metrics')
          .insert({
            user_id: user.id,
            model: model,
            response_time_ms: responseTimeMs,
            retry_count: retryCount,
            success: true,
            input_tokens: totalInputTokens,
            output_tokens: outputTokens
          });
        
        if (metricsError) {
          console.error('Failed to log API metrics:', metricsError);
        } else {
          console.log(`Logged API metrics: ${responseTimeMs}ms response time, ${retryCount} retries`);
        }
      } catch (tokenErr) {
        console.error('Error logging token usage:', tokenErr);
      }
      // Increment message usage after successful AI response
      try {
        const currentMonth = new Date().toISOString().slice(0, 7) + '-01'; // YYYY-MM-01 format
        console.log(`Incrementing message usage for user ${user.id}, month ${currentMonth}`);
        
        const { error: usageError } = await supabaseService.rpc('increment_message_usage', {
          p_user_id: user.id,
          p_usage_month: currentMonth,
          p_delta: 1
        });
        
        if (usageError) {
          console.error('Failed to increment message usage:', usageError);
        } else {
          console.log('Message usage incremented successfully');
          // Counted exchanges only. Runs after the response, reads no message text, and cannot fail the chat.
          recordGrowthExchangeInBackground(supabaseService, user.id, crypto.randomUUID(), freeLimitReached);
        }

      } catch (usageErr) {
        console.error('Error incrementing message usage:', usageErr);
      }
      
      // Get the response text
      let responseText = textBlock.text;
      
      // Enforce lowercase (existing behavior preserved)
      responseText = responseText.toLowerCase();

      // Strip em dashes and flag AI-sounding phrasing
      responseText = sanitizeVoice(responseText);
      // New Kai says the member's name once, in its first reply only.
      if (!candidateRequest.isFirstResponse) {
        responseText = stripUserNameAddress(responseText, (kaiFacts as { yourTraits?: { name?: unknown } } | null)?.yourTraits?.name);
      }

      // Recorded so this reply is accepted as Kai's own when the browser sends it back as history.
      await recordReply(supabaseService, user.id, responseText, MAX_TURN_CHARS);

      return new Response(
        JSON.stringify({ response: responseText, kaiVersion: 'candidate' }),
        { 
          headers: { 
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        },
      )
    } else {
      console.error('Invalid response format from API')
      throw new Error('Invalid response format from API')
    }

  } catch (error) {
    console.error('Edge Function Error:', error.message)
    
    // Initialize variables for error handling (may not be defined if error occurs early)
    const errorRequestStartTime = typeof requestStartTime !== 'undefined' ? requestStartTime : Date.now();
    const errorRetryCount = typeof retryCount !== 'undefined' ? retryCount : 0;
    const errorLastErrorType = typeof lastErrorType !== 'undefined' ? lastErrorType : null;
    const errorLastErrorCode = typeof lastErrorCode !== 'undefined' ? lastErrorCode : null;
    
    // Log failed API request metrics
    try {
      const responseTimeMs = Date.now() - errorRequestStartTime;
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabaseService = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false }
      });
      
      // Get user from token (may fail if auth error)
      const authHeader = req.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.replace('Bearer ', '');
        const { data: { user } } = await supabaseService.auth.getUser(token);
        
        if (user) {
          await supabaseService
            .from('api_request_metrics')
            .insert({
              user_id: user.id,
              model: activeModel,
              response_time_ms: responseTimeMs,
              retry_count: errorRetryCount,
              success: false,
              error_type: errorLastErrorType,
              error_code: errorLastErrorCode
            });
          console.log(`Logged failed API metrics: ${responseTimeMs}ms, ${errorRetryCount} retries, ${errorLastErrorType}`);
        }
      }
      
      // TRIGGER ALERT FOR CRITICAL ERRORS
      const errorMessage = error.message || '';
      const shouldAlert = 
        errorMessage.includes('credit balance') ||
        errorMessage.includes('API_ERROR_400') ||
        errorMessage.includes('API_ERROR_429') ||
        errorMessage.includes('API_ERROR_529') ||
        errorMessage.includes('MAX_RETRIES_EXCEEDED');
      
      if (shouldAlert) {
        console.log('🚨 Triggering error alert...');
        
        let alertType = 'api_error';
        if (errorMessage.includes('credit balance') || errorMessage.includes('API_ERROR_400')) {
          alertType = 'credit_exhausted';
        } else if (errorMessage.includes('API_ERROR_429')) {
          alertType = 'rate_limit';
        }
        
        // Fire and forget - don't await to avoid blocking response
        supabaseService.functions.invoke('api-error-alert', {
          body: {
            error_type: alertType,
            error_code: errorLastErrorCode,
            error_message: errorMessage,
          }
        }).catch(alertErr => {
          console.error('Failed to send alert:', alertErr);
        });
      }
    } catch (metricsErr) {
      console.error('Failed to log error metrics:', metricsErr);
    }
    
    // User-friendly error messages
    let sanitizedError: string;
    let statusCode = 500;
    
    if (error.message === 'RATE_LIMIT') {
      sanitizedError = 'kai is busy right now, try again in a few seconds';
      statusCode = 429;
    } else if (error.message === 'SERVICE_OVERLOAD' || error.message === 'API_ERROR_529') {
      // Gen Z fun message for Anthropic 529 overload
      sanitizedError = "ok so claude's servers are having a moment rn 😅 literally everyone is trying to talk to AI at once and they can't keep up. try again in like 30 secs, it usually clears up fast! no cap, this is on their end not ours 💅";
      statusCode = 503;
    } else if (error.message === 'REQUEST_TIMEOUT') {
      sanitizedError = 'request took too long, please try again';
      statusCode = 504;
    } else if (error.message?.includes('Authentication') || error.message?.includes('Invalid authentication')) {
      sanitizedError = 'Authentication failed';
      statusCode = 401;
    } else {
      sanitizedError = 'kai is temporarily unavailable, please try again in a moment';
    }
    
    return new Response(
      JSON.stringify({ 
        error: sanitizedError
      }),
      { 
        status: statusCode,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    )
  }
})
