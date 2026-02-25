export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      chat_messages: {
        Row: {
          content: string
          conversation_id: string | null
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          emotional_themes: string[] | null
          id: string
          is_active: boolean | null
          last_message_at: string
          summary: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emotional_themes?: string[] | null
          id?: string
          is_active?: boolean | null
          last_message_at?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          emotional_themes?: string[] | null
          id?: string
          is_active?: boolean | null
          last_message_at?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cycles: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          length: number | null
          notes: string | null
          start_date: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          length?: number | null
          notes?: string | null
          start_date: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          length?: number | null
          notes?: string | null
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          ai_reflection: string | null
          basal_temperature: number | null
          bleeding: string | null
          cervical_mucus: string | null
          created_at: string
          cycle_day: number | null
          dreams: string | null
          emotions: string[] | null
          energy_level: number | null
          entry_date: string
          id: string
          is_ovulation_confirmed: boolean | null
          light_observations: string | null
          mood_emoji: string | null
          mood_score: number | null
          notes: string | null
          phase: string | null
          physical_symptoms: string[] | null
          sexuality_emoji: string | null
          sexuality_notes: string | null
          shadow_observations: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_reflection?: string | null
          basal_temperature?: number | null
          bleeding?: string | null
          cervical_mucus?: string | null
          created_at?: string
          cycle_day?: number | null
          dreams?: string | null
          emotions?: string[] | null
          energy_level?: number | null
          entry_date?: string
          id?: string
          is_ovulation_confirmed?: boolean | null
          light_observations?: string | null
          mood_emoji?: string | null
          mood_score?: number | null
          notes?: string | null
          phase?: string | null
          physical_symptoms?: string[] | null
          sexuality_emoji?: string | null
          sexuality_notes?: string | null
          shadow_observations?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_reflection?: string | null
          basal_temperature?: number | null
          bleeding?: string | null
          cervical_mucus?: string | null
          created_at?: string
          cycle_day?: number | null
          dreams?: string | null
          emotions?: string[] | null
          energy_level?: number | null
          entry_date?: string
          id?: string
          is_ovulation_confirmed?: boolean | null
          light_observations?: string | null
          mood_emoji?: string | null
          mood_score?: number | null
          notes?: string | null
          phase?: string | null
          physical_symptoms?: string[] | null
          sexuality_emoji?: string | null
          sexuality_notes?: string | null
          shadow_observations?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      knowledge_base: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          phase_relevance: string[] | null
          tags: string[] | null
        }
        Insert: {
          category: string
          content: string
          created_at?: string
          id?: string
          phase_relevance?: string[] | null
          tags?: string[] | null
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          phase_relevance?: string[] | null
          tags?: string[] | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ai_preferences: Json | null
          created_at: string
          current_cycle_start: string | null
          cycle_confidence_level: string | null
          cycle_is_estimated: boolean | null
          cycle_length: number | null
          cycle_length_user_provided: number | null
          cycle_start_type: string | null
          display_name: string | null
          emotional_themes: string[] | null
          id: string
          intention: string | null
          notification_style: string | null
          onboarding_completed: boolean | null
          theme: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_preferences?: Json | null
          created_at?: string
          current_cycle_start?: string | null
          cycle_confidence_level?: string | null
          cycle_is_estimated?: boolean | null
          cycle_length?: number | null
          cycle_length_user_provided?: number | null
          cycle_start_type?: string | null
          display_name?: string | null
          emotional_themes?: string[] | null
          id?: string
          intention?: string | null
          notification_style?: string | null
          onboarding_completed?: boolean | null
          theme?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_preferences?: Json | null
          created_at?: string
          current_cycle_start?: string | null
          cycle_confidence_level?: string | null
          cycle_is_estimated?: boolean | null
          cycle_length?: number | null
          cycle_length_user_provided?: number | null
          cycle_start_type?: string | null
          display_name?: string | null
          emotional_themes?: string[] | null
          id?: string
          intention?: string | null
          notification_style?: string | null
          onboarding_completed?: boolean | null
          theme?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transition_events: {
        Row: {
          created_at: string
          cycle_day: number | null
          from_phase: string | null
          id: string
          to_phase: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          cycle_day?: number | null
          from_phase?: string | null
          id?: string
          to_phase?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          cycle_day?: number | null
          from_phase?: string | null
          id?: string
          to_phase?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
