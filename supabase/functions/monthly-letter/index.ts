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

    const { cycleData, userName } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build cycle summary from data
    const { entries, phaseStats, dominantEmotions, energyPattern } = cycleData;

    const systemPrompt = `Jesteś Luną — ciepłą przyjaciółką, która pisze list podsumowujący cykl.

Twój list to:
- 3-4 akapity, maksymalnie
- ciepły, osobisty ton
- bez statystyk, bez wykresów
- bez pouczania, bez rad
- normalizacja tego, co trudne
- docenienie tego, co było

Pisz jak przyjaciółka, która naprawdę zna tę kobietę.
Nie używaj słów: "menstruacja", "cykl menstruacyjny", "hormony" — mów o rytmie, ciele, energii.

Zakończ jednym prostym zdaniem — bez pytań, bez wezwań do działania.`;

    const userPrompt = `Napisz list podsumowujący ostatni cykl dla ${userName || 'tej kobiety'}.

Dane z cyklu:
- Liczba check-inów: ${entries?.length || 0}
- Średnia energia: ${energyPattern?.average || 'nieznana'}
- Najniższa energia: dzień ${energyPattern?.lowestDay || '?'} 
- Najwyższa energia: dzień ${energyPattern?.highestDay || '?'}
- Dominujące emocje: ${dominantEmotions?.join(', ') || 'różne'}
- Faza z najniższą energią: ${phaseStats?.lowestPhase || 'nieznana'}
- Faza z najwyższą energią: ${phaseStats?.highestPhase || 'nieznana'}

Pamiętaj: to list, nie raport. Napisz jak do przyjaciółki.`;

    console.log('Generating monthly letter');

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
          JSON.stringify({ error: "Zbyt wiele zapytań." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Limit wyczerpany." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const letter = data.choices?.[0]?.message?.content || '';

    console.log('Monthly letter generated');

    return new Response(
      JSON.stringify({ letter }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Monthly letter error:", error);
    const errorMessage = error instanceof Error ? error.message : "Nie udało się wygenerować listu.";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
