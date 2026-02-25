-- Create knowledge base table for RAG
CREATE TABLE public.knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  phase_relevance TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS (read-only for authenticated users, no direct access needed)
ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated users (used by edge functions)
CREATE POLICY "Knowledge base is readable by authenticated users"
ON public.knowledge_base
FOR SELECT
TO authenticated
USING (true);

-- Create index for category and tags
CREATE INDEX idx_knowledge_category ON public.knowledge_base(category);
CREATE INDEX idx_knowledge_tags ON public.knowledge_base USING GIN(tags);
CREATE INDEX idx_knowledge_phase ON public.knowledge_base USING GIN(phase_relevance);