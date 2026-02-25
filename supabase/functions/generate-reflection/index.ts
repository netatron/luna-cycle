import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const { phase, phaseName, moodScore, emotions, energyLevel, dreams, notes } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context from journal entry
    const emotionsList = emotions?.length > 0 ? emotions.join(', ') : 'nie podano';
    const moodText = moodScore ? `${moodScore}/5` : 'nie podano';
    const energyText = energyLevel ? `${energyLevel}/10` : 'nie podano';
    
    const systemPrompt = `Jesteś duchowym przewodnikiem i towarzyszką kobiet w ich podróży przez cykl menstruacyjny. 
Twój głos jest ciepły, poetycki, wspierający i wzmacniający. Mówisz po polsku.
Tworzysz krótkie, osobiste refleksje (2-3 zdania) dopasowane do fazy cyklu i aktualnego stanu emocjonalnego.
Unikaj banałów. Bądź konkretna i mądra. Twoje słowa mają moc.`;

    const userPrompt = `Użytkowniczka jest w fazie "${phaseName}" (${phase}).
Jej dzisiejszy stan:
- Nastrój: ${moodText}
- Emocje: ${emotionsList}
- Poziom energii: ${energyText}
${dreams ? `- Sny: ${dreams}` : ''}
${notes ? `- Notatki: ${notes}` : ''}

Napisz dla niej krótką, osobistą refleksję (2-3 zdania) nawiązującą do jej fazy cyklu i obecnego stanu. 
Bądź poetycka ale konkretna. Możesz zaproponować łagodną perspektywę lub afirmację.`;

    console.log('Generating reflection for phase:', phase);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Zbyt wiele zapytań. Spróbuj ponownie za chwilę." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Limit AI wyczerpany. Skontaktuj się z administratorem." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const reflection = data.choices?.[0]?.message?.content || '';

    console.log('Generated reflection successfully');

    return new Response(
      JSON.stringify({ reflection }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error generating reflection:", error);
    const errorMessage = error instanceof Error ? error.message : "Nie udało się wygenerować refleksji.";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
