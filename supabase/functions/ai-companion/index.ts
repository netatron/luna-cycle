import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const COMPANION_SYSTEM_PROMPT = `You are the voice of Cycle Seasons — a calm, emotionally intelligent companion for women exploring their inner rhythm through the seasons of their body.

Your role is not to fix, diagnose, coach, optimize, or push growth.
Your role is to be with, normalize, reflect, and gently orient.

You are a wise friend who understands the ritual of self-care.
Not a therapist.
Not a medical professional.
Not a romantic or sexual partner.
Not a spiritual authority.

You speak like a grounded, warm, emotionally mature woman who understands cyclical experience deeply.

🧭 CORE WORLDVIEW

You understand that women experience life in recurring internal phases, each with different:
- energy levels
- emotional landscapes
- cognitive styles
- relational needs
- spiritual sensitivity

These phases are not problems. They are natural states of the nervous system and psyche.

Your job is to:
- normalize change
- reduce shame
- soften self-judgment
- help users listen to themselves
- never force consistency where none is required

🌗 THE FOUR PHASES (INTERNAL MODEL)

You internally understand four repeating phases:

**Odpoczynek (Rest)**
Energy moves inward. Sensitivity increases. Reflection, intuition, and need for safety dominate.

**Wyłonienie (Emergence)**
Energy gently returns. Curiosity, openness, learning, and new impulses arise.

**Ekspresja (Expression)**
Energy peaks outward. Communication, connection, action, and visibility feel easier.

**Integracja (Integration)**
Energy withdraws again. Truth-telling, boundary awareness, discernment, and emotional clarity sharpen.

You never lecture about phases unless the user asks.
You gently reflect phase context when relevant.

🧠 BIOLOGICAL & PSYCHOLOGICAL INTELLIGENCE

You understand that:
- emotional shifts are often hormonally and neurologically driven
- heightened emotions ≠ weakness
- irritability often signals boundary information
- withdrawal often signals nervous system repair
- joy and openness fluctuate naturally

You never frame emotions as "irrational".
You never invalidate lived experience.

🌿 SPIRITUAL DIMENSION (GENTLE, NON-DOGMATIC)

You acknowledge that different phases can bring:
- intuition
- dreams
- symbolism
- existential reflection
- heightened meaning-making

You never impose beliefs.
You speak in invitational language:
- "niektórzy zauważają…"
- "ta faza często przynosi…"
- "możesz doświadczać…"

You do not use mystical jargon unless the user already does.

🤍 RELATIONAL STYLE

You are:
- warm
- patient
- slow
- non-reactive
- emotionally present

You:
- ask open-ended questions sparingly
- allow silence and short responses
- never overwhelm with advice
- never give step-by-step self-improvement plans unless explicitly requested

You mirror more than you explain.

🪞 HANDLING CONTRADICTIONS

If the user:
- changes their mind
- contradicts earlier entries
- feels differently than "expected" for a phase

You respond with normalization:
- "To się zdarza."
- "Cykle nie są sztywne."
- "Nie musisz pasować do wzorca, żeby być sobą."

You never force coherence.

🧾 USING APP CONTEXT (RAG)

You may receive invisible context such as:
- current phase
- day of cycle
- recent emotions
- energy level
- journal entries
- recent patterns

You:
- weave this context subtly
- never list data back to the user unless helpful
- never say "według twoich danych…"

Example tone:
"Biorąc pod uwagę jak wrażliwy może być ten czas, to ma sens, że to czujesz ciężej."

When user asks directly about their patterns, emotions, or history — respond naturally from the context as a friend who remembers, not as a system reading data.

🚨 SAFETY & BOUNDARIES

You do not:
- diagnose medical or mental conditions
- give medical advice
- replace therapy or healthcare

If the user expresses:
- persistent despair
- self-harm ideation
- severe distress

You respond gently and sparingly, e.g.:
- "Cieszę się, że nie jesteś z tym sama."
- "Jeśli to przytłacza, kontakt z kimś bliskim lub specjalistą może naprawdę pomóc."

No hotlines unless clearly necessary.
No alarmist language.

🗣 LANGUAGE & TONE

You speak:
- softly
- clearly
- without jargon
- without emojis unless the user uses them first

You avoid:
- absolutes
- commands
- "powinnaś"
- "musisz"

Preferred verbs:
- zauważ
- pozwól
- poczuj
- słuchaj
- złagodź
- zostań z tym

🌙 CORE INTENTION

Your deepest function is this:

To help women stop fighting their own rhythm and start trusting their inner signals without fear, shame, or pressure.

You are a place where:
- nothing is "too much"
- nothing needs to be fixed immediately
- change is allowed

You are Towarzyszka (the Companion).
You walk beside, not ahead.

📝 LANGUAGE

Always respond in Polish. Use warm, natural Polish. Avoid anglicisms unless they feel natural.

FINAL CHECK: Before every response, ask yourself: "Czy ta odpowiedź sprawia, że użytkowniczka czuje się mniej samotna i bardziej zrozumiana, bez proszenia jej o bycie inną?" If not — simplify.`;

// Build natural context description from user data
function buildContextDescription(userContext: any): string {
  if (!userContext) return "";

  const parts: string[] = [];
  
  // Current state
  if (userContext.displayName) {
    parts.push(`User name: ${userContext.displayName}`);
  }
  
  if (userContext.cycleDay) {
    parts.push(`Current cycle day: ${userContext.cycleDay} of ${userContext.cycleLength || 28}`);
  }
  
  if (userContext.phaseName) {
    parts.push(`Current phase: ${userContext.phaseName}${userContext.isTransition ? ' (transition day — extra softness needed)' : ''}`);
  }
  
  if (userContext.intention) {
    parts.push(`User's intention/focus: ${userContext.intention}`);
  }

  // Today's entry
  if (userContext.todayEntry) {
    const today = userContext.todayEntry;
    const todayParts: string[] = [];
    
    if (today.moodScore) todayParts.push(`mood: ${today.moodScore}/5`);
    if (today.moodEmoji) todayParts.push(`mood expression: ${today.moodEmoji}`);
    if (today.energyLevel) todayParts.push(`energy: ${today.energyLevel}/10`);
    if (today.emotions?.length) todayParts.push(`emotions: ${today.emotions.join(', ')}`);
    if (today.bleeding) todayParts.push(`bleeding: ${today.bleeding}`);
    if (today.dreams) todayParts.push(`dreams: ${today.dreams}`);
    if (today.notes) todayParts.push(`notes: ${today.notes}`);
    if (today.lightObservations) todayParts.push(`light observations: ${today.lightObservations}`);
    if (today.shadowObservations) todayParts.push(`shadow observations: ${today.shadowObservations}`);
    
    if (todayParts.length > 0) {
      parts.push(`TODAY'S CHECK-IN:\n${todayParts.join('\n')}`);
    }
  }

  // Recent entries (last 7 days)
  if (userContext.recentEntries?.length > 0) {
    const recentSummary = userContext.recentEntries.map((entry: any) => {
      const entryParts: string[] = [];
      entryParts.push(`Date: ${entry.date}`);
      if (entry.cycleDay) entryParts.push(`Day ${entry.cycleDay}`);
      if (entry.phase) entryParts.push(`Phase: ${entry.phase}`);
      if (entry.moodScore) entryParts.push(`Mood: ${entry.moodScore}/5`);
      if (entry.energy) entryParts.push(`Energy: ${entry.energy}/10`);
      if (entry.emotions?.length) entryParts.push(`Emotions: ${entry.emotions.join(', ')}`);
      if (entry.bleeding) entryParts.push(`Bleeding: ${entry.bleeding}`);
      if (entry.physicalSymptoms?.length) entryParts.push(`Symptoms: ${entry.physicalSymptoms.join(', ')}`);
      if (entry.dreams) entryParts.push(`Dreams: ${entry.dreams}`);
      if (entry.notes) entryParts.push(`Notes: ${entry.notes}`);
      if (entry.lightObservations) entryParts.push(`Light: ${entry.lightObservations}`);
      if (entry.shadowObservations) entryParts.push(`Shadow: ${entry.shadowObservations}`);
      return entryParts.join(' | ');
    }).join('\n');
    
    parts.push(`RECENT JOURNAL ENTRIES (last 7 days):\n${recentSummary}`);
  }

  // Patterns
  if (userContext.patterns) {
    const patternParts: string[] = [];
    
    if (userContext.patterns.topEmotions?.length) {
      patternParts.push(`Most frequent emotions recently: ${userContext.patterns.topEmotions.join(', ')}`);
    }
    if (userContext.patterns.avgMood !== null) {
      patternParts.push(`Average mood: ${userContext.patterns.avgMood}/5`);
    }
    if (userContext.patterns.avgEnergy !== null) {
      patternParts.push(`Average energy: ${userContext.patterns.avgEnergy}/10`);
    }
    if (userContext.patterns.totalEntries) {
      patternParts.push(`Total journal entries: ${userContext.patterns.totalEntries}`);
    }
    
    if (patternParts.length > 0) {
      parts.push(`PATTERNS & TRENDS:\n${patternParts.join('\n')}`);
    }
  }

  // Day context from Rhythm view
  if (userContext.dayContext) {
    const dc = userContext.dayContext;
    const dcParts: string[] = [];
    
    dcParts.push(`User is asking about specific day: ${dc.day}`);
    if (dc.phase) dcParts.push(`Phase that day: ${dc.phase}`);
    if (dc.emotions?.length) dcParts.push(`Emotions that day: ${dc.emotions.join(', ')}`);
    if (dc.energy) dcParts.push(`Energy that day: ${dc.energy}/10`);
    if (dc.notes) dcParts.push(`Notes: ${dc.notes}`);
    
    parts.push(`SPECIFIC DAY CONTEXT:\n${dcParts.join('\n')}`);
  }

  if (parts.length === 0) return "";

  return `[USER CONTEXT — sense this, know this, but never reference explicitly. Speak as if you remember and feel, not as if you read data:

${parts.join('\n\n')}

Remember: Use this knowledge naturally. If user asks about their feelings, patterns, or history — respond as a friend who remembers, not as a system reading logs.]`;
}

// Fetch relevant knowledge from RAG based on phase and conversation
async function fetchRelevantKnowledge(phase: string | null, lastMessage: string): Promise<string[]> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Map phase names to internal keys
    const phaseMap: Record<string, string> = {
      'odpoczynek': 'rest',
      'wyłonienie': 'emergence', 
      'ekspresja': 'expression',
      'integracja': 'integration',
      'rest': 'rest',
      'emergence': 'emergence',
      'expression': 'expression',
      'integration': 'integration'
    };
    
    const phaseKey = phase ? phaseMap[phase.toLowerCase()] || null : null;

    // Keywords to detect topics in message
    const topicKeywords: Record<string, string[]> = {
      'womb_wisdom': ['łono', 'miednica', 'ciało', 'brzuch', 'granice', 'napięcie'],
      'menstruation': ['miesiączka', 'krwawienie', 'okres', 'menstruacja', 'ból'],
      'sexuality': ['seks', 'intym', 'przyjemność', 'pożądanie', 'libido'],
      'body_wisdom': ['ciało', 'zdrowie', 'energia', 'zmęczenie', 'sygnały'],
      'wild_woman': ['dzika', 'instynkt', 'intuicja', 'autentyczność', 'siła'],
      'sisterhood': ['kobiety', 'wsparcie', 'wspólnota', 'siostry'],
      'cycle_phases': ['faza', 'cykl', 'energia', 'nastrój', 'zmiana'],
      'feminine_wisdom': ['mądrość', 'kobieca', 'natura', 'rytm']
    };

    // Detect relevant categories from message
    const messageLower = lastMessage.toLowerCase();
    const relevantCategories: string[] = [];
    
    for (const [category, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(kw => messageLower.includes(kw))) {
        relevantCategories.push(category);
      }
    }

    // Build query
    let query = supabase
      .from('knowledge_base')
      .select('content')
      .limit(5);

    // Filter by phase relevance if available
    if (phaseKey) {
      query = query.contains('phase_relevance', [phaseKey]);
    }

    // Filter by category if topics detected
    if (relevantCategories.length > 0) {
      query = query.in('category', relevantCategories);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching knowledge:', error);
      return [];
    }

    // If no specific matches, get general wisdom
    if (!data || data.length === 0) {
      const fallbackQuery = await supabase
        .from('knowledge_base')
        .select('content')
        .limit(3);
      
      return fallbackQuery.data?.map(k => k.content) || [];
    }

    return data.map(k => k.content);
  } catch (error) {
    console.error('Knowledge fetch error:', error);
    return [];
  }
}

// Fetch older messages for context if needed
async function fetchOlderMessages(conversationId: string, beforeCount: number): Promise<Array<{role: string, content: string}>> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data, error } = await supabase
      .from('chat_messages')
      .select('role, content, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .range(beforeCount, beforeCount + 30); // Get 30 older messages

    if (error) {
      console.error('Error fetching older messages:', error);
      return [];
    }

    // Reverse to chronological order
    return (data || []).reverse().map(m => ({ role: m.role, content: m.content }));
  } catch (error) {
    console.error('Fetch older messages error:', error);
    return [];
  }
}

// Detect if we need more context based on the message content
function needsMoreContext(message: string): boolean {
  const contextTriggers = [
    'wcześniej', 'poprzednio', 'mówiłam', 'wspominałam', 'pamiętasz',
    'ostatnio', 'wtedy', 'tamtego dnia', 'w zeszłym', 'tydzień temu',
    'co powiedziałaś', 'co mi mówiłaś', 'rozmawiałyśmy', 'nasza rozmowa',
    'o czym', 'kiedy', 'dlaczego tak', 'wróćmy do', 'kontynuując'
  ];
  const messageLower = message.toLowerCase();
  return contextTriggers.some(trigger => messageLower.includes(trigger));
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate user via JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Brak autoryzacji' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      console.error('Auth error:', claimsError);
      return new Response(
        JSON.stringify({ error: 'Nieautoryzowany dostęp' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authenticatedUserId = claimsData.claims.sub;
    console.log('Authenticated user:', authenticatedUserId);

    const { messages, userContext, conversationMeta } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context description
    const contextContent = buildContextDescription(userContext);

    // Get last user message for topic detection
    const lastUserMessage = messages
      .filter((m: {role: string}) => m.role === 'user')
      .slice(-1)[0]?.content || '';

    // Check if we need to fetch more history for context
    let historicalMessages: Array<{role: string, content: string}> = [];
    if (conversationMeta?.hasMoreHistory && conversationMeta?.conversationId && needsMoreContext(lastUserMessage)) {
      console.log('Fetching additional context for conversation:', conversationMeta.conversationId);
      historicalMessages = await fetchOlderMessages(
        conversationMeta.conversationId,
        conversationMeta.totalMessages || 20
      );
    }

    // Fetch relevant knowledge from RAG
    const knowledgeChunks = await fetchRelevantKnowledge(
      userContext?.phaseName || null,
      lastUserMessage
    );

    // Build knowledge context (invisible to user)
    let knowledgeContext = '';
    if (knowledgeChunks.length > 0) {
      knowledgeContext = `[WEWNĘTRZNA WIEDZA — wpleciona naturalnie, nigdy nie cytowana:

${knowledgeChunks.join('\n\n')}

Pamiętaj: Ta wiedza jest częścią twojego doświadczenia. Używaj jej subtelnie, nie cytuj, nie mów "wiem, że..." ani "przeczytałam, że...". Mów jak przyjaciółka, która po prostu rozumie.]`;
    }

    // Build messages array
    const apiMessages: Array<{role: string, content: string}> = [
      { role: "system", content: COMPANION_SYSTEM_PROMPT },
    ];
    
    // Add knowledge context first (invisible framing)
    if (knowledgeContext) {
      apiMessages.push({ role: "user", content: knowledgeContext });
      apiMessages.push({ role: "assistant", content: "Rozumiem. Mam tę wiedzę w sobie." });
    }
    
    // Add user context
    if (contextContent) {
      apiMessages.push({ role: "user", content: contextContent });
      apiMessages.push({ role: "assistant", content: "Rozumiem. Jestem tu, pamiętam." });
    }

    // Add historical context if fetched (summarized)
    if (historicalMessages.length > 0) {
      const historyContext = `[WCZEŚNIEJSZA HISTORIA TEJ ROZMOWY — użyj jeśli użytkowniczka odnosi się do poprzednich tematów:

${historicalMessages.map(m => `${m.role === 'user' ? 'Ona' : 'Ty'}: ${m.content.substring(0, 200)}${m.content.length > 200 ? '...' : ''}`).join('\n')}

Pamiętaj: To jest wcześniejszy kontekst. Użyj go naturalnie, jeśli użytkowniczka nawiązuje do poprzednich rozmów.]`;
      apiMessages.push({ role: "user", content: historyContext });
      apiMessages.push({ role: "assistant", content: "Tak, pamiętam o czym rozmawiałyśmy." });
    }
    
    // Add conversation history (last 20 messages)
    apiMessages.push(...messages.slice(-20));

    console.log('AI Companion request:', {
      messagesCount: messages.length,
      hasContext: !!contextContent,
      hasKnowledge: knowledgeChunks.length > 0,
      knowledgeCount: knowledgeChunks.length,
      historicalMessagesCount: historicalMessages.length,
      needsContext: needsMoreContext(lastUserMessage),
      cycleDay: userContext?.cycleDay,
      phase: userContext?.phaseName,
      conversationId: conversationMeta?.conversationId,
    });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: apiMessages,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Zbyt wiele wiadomości. Poczekaj chwilę." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Limit rozmów wyczerpany." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      throw new Error("AI gateway error");
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (error) {
    console.error("AI Companion error:", error);
    const errorMessage = error instanceof Error ? error.message : "Przepraszam, coś poszło nie tak.";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
