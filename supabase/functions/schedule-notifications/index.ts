import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Notification messages in Polish (calm, warm, non-demanding)
const PRESENCE_MESSAGES = [
  "Jestem tu.",
  "Pomyślałam dziś o Tobie.",
  "Nie musisz dziś nic zapisywać.",
];

const TRANSITION_MESSAGES = [
  "To moment przejścia. Jeśli dziś jest ciszej – to w porządku.",
  "Przejście między fazami. Możesz zwolnić.",
  "Dzień zmiany. Pozwól sobie na ciszę, jeśli potrzebujesz.",
];

const MENSTRUATION_MESSAGES = [
  "Twoje ciało dziś zwalnia. Możesz też.",
  "To czas odpoczynku. Słuchaj swojego ciała.",
  "Dzień zwolnienia tempa. To naturalne.",
];

const ENERGY_DROP_MESSAGES = [
  "Zauważyłam, że dziś jesteś bardziej zmęczona niż zwykle. To ok.",
  "Energia dziś inaczej. Możesz zwolnić.",
  "Dziś jest ciszej. To w porządku.",
];

const MONTHLY_LETTER_MESSAGES = [
  "Zostawiłam dla Ciebie list.",
  "Mam coś dla Ciebie do przeczytania.",
  "List od Luny czeka na Ciebie.",
];

interface NotificationDecision {
  userId: string;
  type: 'presence' | 'transition' | 'menstruation' | 'energy_drop' | 'monthly_letter';
  message: string;
  shouldSend: boolean;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Get all users with notifications enabled
    const { data: profiles, error: profileError } = await supabaseClient
      .from('profiles')
      .select('user_id, notifications_enabled, notification_frequency, current_cycle_start')
      .eq('notifications_enabled', true)
      .neq('notification_frequency', 'off');

    if (profileError) throw profileError;
    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No users to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const notifications: NotificationDecision[] = [];
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    for (const profile of profiles) {
      const frequency = profile.notification_frequency || 'normal';
      
      // Check last notification sent (we'd need a notifications_log table for this)
      // For now, we'll make decisions based on cycle state only
      
      if (!profile.current_cycle_start) continue;

      const cycleStart = new Date(profile.current_cycle_start);
      const daysSinceStart = Math.floor((today.getTime() - cycleStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const cycleDay = ((daysSinceStart - 1) % 28) + 1;

      // Get recent journal entries to check for energy drops
      const { data: recentEntries } = await supabaseClient
        .from('journal_entries')
        .select('energy_level, entry_date, cycle_day')
        .eq('user_id', profile.user_id)
        .order('entry_date', { ascending: false })
        .limit(7);

      // Check for transition days (between phases)
      const isTransition = [7, 14, 21, 28, 1].includes(cycleDay);
      
      // Check for menstruation start (day 1 or recent bleeding)
      const hasBleeding = recentEntries?.some(e => 
        e.entry_date === todayStr && 
        (e as any).bleeding && 
        (e as any).bleeding !== 'none'
      );
      const isMenstruationDay = cycleDay === 1 || cycleDay === 2;

      // Check for significant energy drop (compared to recent average)
      let hasEnergyDrop = false;
      if (recentEntries && recentEntries.length >= 3) {
        const avgEnergy = recentEntries
          .slice(1, 4) // Last 3 days (excluding today)
          .reduce((sum, e) => sum + (e.energy_level || 5), 0) / 3;
        const todayEnergy = recentEntries[0]?.energy_level;
        if (todayEnergy && avgEnergy - todayEnergy >= 2.5) {
          hasEnergyDrop = true;
        }
      }

      // Determine notification type and message
      let decision: NotificationDecision | null = null;

      // Priority order: monthly letter > menstruation > transition > energy drop > presence
      // For now, we'll implement simple presence notifications
      // In production, you'd check for monthly letters and cycle events

      // Simple presence notification (1-2 times per week based on frequency)
      const dayOfWeek = today.getDay();
      const shouldSendPresence = 
        (frequency === 'normal' && (dayOfWeek === 1 || dayOfWeek === 4)) ||
        (frequency === 'low' && dayOfWeek === 2);

      if (shouldSendPresence) {
        decision = {
          userId: profile.user_id,
          type: 'presence',
          message: PRESENCE_MESSAGES[Math.floor(Math.random() * PRESENCE_MESSAGES.length)],
          shouldSend: true,
        };
      } else if (isTransition) {
        decision = {
          userId: profile.user_id,
          type: 'transition',
          message: TRANSITION_MESSAGES[Math.floor(Math.random() * TRANSITION_MESSAGES.length)],
          shouldSend: true,
        };
      } else if (isMenstruationDay) {
        decision = {
          userId: profile.user_id,
          type: 'menstruation',
          message: MENSTRUATION_MESSAGES[Math.floor(Math.random() * MENSTRUATION_MESSAGES.length)],
          shouldSend: true,
        };
      } else if (hasEnergyDrop) {
        decision = {
          userId: profile.user_id,
          type: 'energy_drop',
          message: ENERGY_DROP_MESSAGES[Math.floor(Math.random() * ENERGY_DROP_MESSAGES.length)],
          shouldSend: true,
        };
      }

      if (decision && decision.shouldSend) {
        notifications.push(decision);
      }
    }

    // Here you would send the actual push notifications
    // For now, we'll just return what would be sent
    // In production, you'd integrate with FCM/APNs here

    return new Response(
      JSON.stringify({
        message: 'Notifications scheduled',
        count: notifications.length,
        notifications: notifications.map(n => ({ userId: n.userId, type: n.type, message: n.message })),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

