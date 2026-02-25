-- Add new columns for adaptive cycle model
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS cycle_length_user_provided integer,
ADD COLUMN IF NOT EXISTS cycle_confidence_level text DEFAULT 'learning',
ADD COLUMN IF NOT EXISTS cycle_is_estimated boolean DEFAULT true;

-- Create table for user transition events (manual override)
CREATE TABLE IF NOT EXISTS public.transition_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  cycle_day integer,
  from_phase text,
  to_phase text
);

-- Enable RLS
ALTER TABLE public.transition_events ENABLE ROW LEVEL SECURITY;

-- RLS policies for transition_events
CREATE POLICY "Users can view their own transition events"
ON public.transition_events
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own transition events"
ON public.transition_events
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transition events"
ON public.transition_events
FOR DELETE
USING (auth.uid() = user_id);

-- Comment for clarity
COMMENT ON COLUMN public.profiles.cycle_length_user_provided IS 'User-provided cycle length (21-35), null if skipped';
COMMENT ON COLUMN public.profiles.cycle_confidence_level IS 'known = user provided length, learning = app is learning, unknown = no data';
COMMENT ON COLUMN public.profiles.cycle_is_estimated IS 'True if cycle length is estimated (28 days default), false if user provided';
COMMENT ON TABLE public.transition_events IS 'Records when user manually indicates they feel a phase transition';