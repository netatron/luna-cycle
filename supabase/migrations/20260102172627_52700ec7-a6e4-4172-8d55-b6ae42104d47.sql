-- Create chat_messages table for conversation persistence
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Policies for chat messages
CREATE POLICY "Users can view their own messages" 
ON public.chat_messages 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own messages" 
ON public.chat_messages 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own messages" 
ON public.chat_messages 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add physiology tracking columns to journal_entries
ALTER TABLE public.journal_entries 
ADD COLUMN IF NOT EXISTS bleeding TEXT CHECK (bleeding IN ('none', 'spotting', 'light', 'medium', 'heavy')),
ADD COLUMN IF NOT EXISTS cervical_mucus TEXT CHECK (cervical_mucus IN ('dry', 'sticky', 'creamy', 'stretchy', 'watery')),
ADD COLUMN IF NOT EXISTS physical_symptoms TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS light_observations TEXT,
ADD COLUMN IF NOT EXISTS shadow_observations TEXT;

-- Add emotional memory to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS emotional_themes TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS ai_preferences JSONB DEFAULT '{}';

-- Create index for faster chat queries
CREATE INDEX idx_chat_messages_user_created ON public.chat_messages(user_id, created_at DESC);