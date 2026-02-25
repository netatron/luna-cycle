-- Add column for manual ovulation confirmation
ALTER TABLE public.journal_entries 
ADD COLUMN IF NOT EXISTS is_ovulation_confirmed BOOLEAN DEFAULT FALSE;

-- Add column for basal body temperature tracking
ALTER TABLE public.journal_entries 
ADD COLUMN IF NOT EXISTS basal_temperature DECIMAL(3,1);

-- Add comment for clarity
COMMENT ON COLUMN public.journal_entries.is_ovulation_confirmed IS 'User manually confirmed ovulation based on symptoms';
COMMENT ON COLUMN public.journal_entries.basal_temperature IS 'Basal body temperature in Celsius';