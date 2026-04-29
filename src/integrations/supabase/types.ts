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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ad_slots: {
        Row: {
          ad_code: string
          clicks: number
          created_at: string
          id: string
          impressions: number
          is_active: boolean
          name: string
          network: Database["public"]["Enums"]["ad_network"]
          priority: number
          slot_type: Database["public"]["Enums"]["ad_slot_type"]
        }
        Insert: {
          ad_code: string
          clicks?: number
          created_at?: string
          id?: string
          impressions?: number
          is_active?: boolean
          name: string
          network?: Database["public"]["Enums"]["ad_network"]
          priority?: number
          slot_type: Database["public"]["Enums"]["ad_slot_type"]
        }
        Update: {
          ad_code?: string
          clicks?: number
          created_at?: string
          id?: string
          impressions?: number
          is_active?: boolean
          name?: string
          network?: Database["public"]["Enums"]["ad_network"]
          priority?: number
          slot_type?: Database["public"]["Enums"]["ad_slot_type"]
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_id: string | null
          content: string
          cover_image_url: string | null
          created_at: string
          id: string
          is_published: boolean
          language: string
          meta_description: string | null
          published_at: string | null
          slug: string
          title: string
          views: number
        }
        Insert: {
          author_id?: string | null
          content: string
          cover_image_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          language?: string
          meta_description?: string | null
          published_at?: string | null
          slug: string
          title: string
          views?: number
        }
        Update: {
          author_id?: string | null
          content?: string
          cover_image_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          language?: string
          meta_description?: string | null
          published_at?: string | null
          slug?: string
          title?: string
          views?: number
        }
        Relationships: []
      }
      daily_bonus_claims: {
        Row: {
          amount_usd: number
          claimed_at: string
          id: string
          user_id: string
        }
        Insert: {
          amount_usd: number
          claimed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          amount_usd?: number
          claimed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      deposits: {
        Row: {
          admin_note: string | null
          amount_usd: number
          created_at: string
          id: string
          payment_account: string
          payment_method: string
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_url: string
          status: string
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          amount_usd: number
          created_at?: string
          id?: string
          payment_account: string
          payment_method: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url: string
          status?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount_usd?: number
          created_at?: string
          id?: string
          payment_account?: string
          payment_method?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string
          status?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      game_rounds: {
        Row: {
          bet_amount: number
          cashed_out_at: number | null
          crash_at: number | null
          created_at: string
          game: string
          id: string
          metadata: Json | null
          multiplier: number
          payout: number
          result: string
          user_id: string
        }
        Insert: {
          bet_amount: number
          cashed_out_at?: number | null
          crash_at?: number | null
          created_at?: string
          game: string
          id?: string
          metadata?: Json | null
          multiplier?: number
          payout?: number
          result: string
          user_id: string
        }
        Update: {
          bet_amount?: number
          cashed_out_at?: number | null
          crash_at?: number | null
          created_at?: string
          game?: string
          id?: string
          metadata?: Json | null
          multiplier?: number
          payout?: number
          result?: string
          user_id?: string
        }
        Relationships: []
      }
      game_settings: {
        Row: {
          aviator_enabled: boolean
          chicken_enabled: boolean
          forced_loss_count: number
          house_edge_pct: number
          id: number
          manual_mode: boolean
          manual_next_outcome: string | null
          max_bet_usd: number
          max_crash_multiplier: number
          min_bet_usd: number
          min_crash_multiplier: number
          updated_at: string
          wins_before_forced_loss: number
        }
        Insert: {
          aviator_enabled?: boolean
          chicken_enabled?: boolean
          forced_loss_count?: number
          house_edge_pct?: number
          id?: number
          manual_mode?: boolean
          manual_next_outcome?: string | null
          max_bet_usd?: number
          max_crash_multiplier?: number
          min_bet_usd?: number
          min_crash_multiplier?: number
          updated_at?: string
          wins_before_forced_loss?: number
        }
        Update: {
          aviator_enabled?: boolean
          chicken_enabled?: boolean
          forced_loss_count?: number
          house_edge_pct?: number
          id?: number
          manual_mode?: boolean
          manual_next_outcome?: string | null
          max_bet_usd?: number
          max_crash_multiplier?: number
          min_bet_usd?: number
          min_crash_multiplier?: number
          updated_at?: string
          wins_before_forced_loss?: number
        }
        Relationships: []
      }
      kyc_submissions: {
        Row: {
          admin_note: string | null
          country: string
          full_name: string
          id: string
          id_document_url: string
          id_type: string
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_url: string
          status: string
          submitted_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          country: string
          full_name: string
          id?: string
          id_document_url: string
          id_type: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url: string
          status?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          country?: string
          full_name?: string
          id?: string
          id_document_url?: string
          id_type?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url?: string
          status?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_broadcast: boolean
          is_read: boolean
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_broadcast?: boolean
          is_read?: boolean
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_broadcast?: boolean
          is_read?: boolean
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          code: string
          created_at: string
          id: string
          instructions: string | null
          is_active: boolean
          min_amount_usd: number
          name: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          min_amount_usd?: number
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          min_amount_usd?: number
          name?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          allowed_countries: string[]
          bdt_per_usd: number
          block_vpn: boolean
          daily_bonus_usd: number
          daily_spin_limit: number
          daily_task_limit: number
          geo_restriction_enabled: boolean
          id: number
          kyc_required_for_withdrawal: boolean
          maintenance_mode: boolean
          min_withdrawal_usd: number
          referral_bonus_usd: number
          site_name: string
          spin_max_usd: number
          spin_min_usd: number
          updated_at: string
        }
        Insert: {
          allowed_countries?: string[]
          bdt_per_usd?: number
          block_vpn?: boolean
          daily_bonus_usd?: number
          daily_spin_limit?: number
          daily_task_limit?: number
          geo_restriction_enabled?: boolean
          id?: number
          kyc_required_for_withdrawal?: boolean
          maintenance_mode?: boolean
          min_withdrawal_usd?: number
          referral_bonus_usd?: number
          site_name?: string
          spin_max_usd?: number
          spin_min_usd?: number
          updated_at?: string
        }
        Update: {
          allowed_countries?: string[]
          bdt_per_usd?: number
          block_vpn?: boolean
          daily_bonus_usd?: number
          daily_spin_limit?: number
          daily_task_limit?: number
          geo_restriction_enabled?: boolean
          id?: number
          kyc_required_for_withdrawal?: boolean
          maintenance_mode?: boolean
          min_withdrawal_usd?: number
          referral_bonus_usd?: number
          site_name?: string
          spin_max_usd?: number
          spin_min_usd?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          balance_usd: number
          bit_balance: number
          country: string | null
          created_at: string
          device_id: string | null
          display_name: string | null
          email: string | null
          id: string
          ip_address: string | null
          kyc_status: string
          preferred_currency: string
          referral_code: string
          referred_by: string | null
          status: Database["public"]["Enums"]["user_status"]
          total_earned: number
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          balance_usd?: number
          bit_balance?: number
          country?: string | null
          created_at?: string
          device_id?: string | null
          display_name?: string | null
          email?: string | null
          id: string
          ip_address?: string | null
          kyc_status?: string
          preferred_currency?: string
          referral_code?: string
          referred_by?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          total_earned?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          balance_usd?: number
          bit_balance?: number
          country?: string | null
          created_at?: string
          device_id?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          kyc_status?: string
          preferred_currency?: string
          referral_code?: string
          referred_by?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          total_earned?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      spin_results: {
        Row: {
          id: string
          reward_usd: number
          spun_at: string
          user_id: string
        }
        Insert: {
          id?: string
          reward_usd: number
          spun_at?: string
          user_id: string
        }
        Update: {
          id?: string
          reward_usd?: number
          spun_at?: string
          user_id?: string
        }
        Relationships: []
      }
      task_completions: {
        Row: {
          completed_at: string
          id: string
          reward_usd: number
          task_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          reward_usd: number
          task_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          reward_usd?: number
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          ad_slot_id: string | null
          created_at: string
          daily_limit: number
          description: string | null
          duration_seconds: number
          id: string
          is_active: boolean
          reward_usd: number
          title: string
        }
        Insert: {
          ad_slot_id?: string | null
          created_at?: string
          daily_limit?: number
          description?: string | null
          duration_seconds?: number
          id?: string
          is_active?: boolean
          reward_usd?: number
          title: string
        }
        Update: {
          ad_slot_id?: string | null
          created_at?: string
          daily_limit?: number
          description?: string | null
          duration_seconds?: number
          id?: string
          is_active?: boolean
          reward_usd?: number
          title?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          account_number: string
          admin_note: string | null
          amount_usd: number
          created_at: string
          id: string
          method: string
          processed_at: string | null
          status: Database["public"]["Enums"]["withdrawal_status"]
          user_id: string
        }
        Insert: {
          account_number: string
          admin_note?: string | null
          amount_usd: number
          created_at?: string
          id?: string
          method: string
          processed_at?: string | null
          status?: Database["public"]["Enums"]["withdrawal_status"]
          user_id: string
        }
        Update: {
          account_number?: string
          admin_note?: string | null
          amount_usd?: number
          created_at?: string
          id?: string
          method?: string
          processed_at?: string | null
          status?: Database["public"]["Enums"]["withdrawal_status"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      ad_network: "adsterra" | "startio" | "adsense" | "admob" | "custom"
      ad_slot_type:
        | "header"
        | "footer"
        | "sidebar"
        | "popup"
        | "task"
        | "blog"
        | "spin"
      app_role: "user" | "admin" | "owner"
      user_status: "active" | "limited" | "blocked"
      withdrawal_status: "pending" | "approved" | "rejected" | "paid"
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
    Enums: {
      ad_network: ["adsterra", "startio", "adsense", "admob", "custom"],
      ad_slot_type: [
        "header",
        "footer",
        "sidebar",
        "popup",
        "task",
        "blog",
        "spin",
      ],
      app_role: ["user", "admin", "owner"],
      user_status: ["active", "limited", "blocked"],
      withdrawal_status: ["pending", "approved", "rejected", "paid"],
    },
  },
} as const
