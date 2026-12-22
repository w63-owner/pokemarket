export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4";
  };
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action_type: string;
          admin_id: string;
          created_at: string;
          id: string;
          ip_address: string | null;
          payload: NonNullable<Json>;
          resource_id: string | null;
          resource_type: string | null;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          action_type: string;
          admin_id: string;
          created_at?: string;
          id?: string;
          ip_address?: string | null;
          payload?: NonNullable<Json>;
          resource_id?: string | null;
          resource_type?: string | null;
          user_agent?: string | null;
        };
        Update: {
          action_type?: string;
          admin_id?: string;
          created_at?: string;
          id?: string;
          ip_address?: string | null;
          payload?: NonNullable<Json>;
          resource_id?: string | null;
          resource_type?: string | null;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      card_price_collection_runs: {
        Row: {
          completed_at: string | null;
          cursor_card_key: string | null;
          failed_cards: number;
          id: string;
          language: string;
          last_error: string | null;
          priced_cards: number;
          processed_cards: number;
          snapshot_date: string;
          source: string;
          started_at: string;
          status: string;
          total_cards: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          cursor_card_key?: string | null;
          failed_cards?: number;
          id?: string;
          language: string;
          last_error?: string | null;
          priced_cards?: number;
          processed_cards?: number;
          snapshot_date: string;
          source: string;
          started_at?: string;
          status?: string;
          total_cards?: number;
          updated_at?: string;
        };
        Update: {
          completed_at?: string | null;
          cursor_card_key?: string | null;
          failed_cards?: number;
          id?: string;
          language?: string;
          last_error?: string | null;
          priced_cards?: number;
          processed_cards?: number;
          snapshot_date?: string;
          source?: string;
          started_at?: string;
          status?: string;
          total_cards?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      card_price_history: {
        Row: {
          card_key: string;
          condition: string;
          currency: string;
          id: string;
          is_graded: boolean;
          language: string;
          price: number;
          recorded_at: string;
          snapshot_date: string;
          source: string;
          variant: string;
        };
        ComputedFields: never;
        Insert: {
          card_key: string;
          condition: string;
          currency?: string;
          id?: string;
          is_graded?: boolean;
          language: string;
          price: number;
          recorded_at?: string;
          snapshot_date?: string;
          source?: string;
          variant?: string;
        };
        Update: {
          card_key?: string;
          condition?: string;
          currency?: string;
          id?: string;
          is_graded?: boolean;
          language?: string;
          price?: number;
          recorded_at?: string;
          snapshot_date?: string;
          source?: string;
          variant?: string;
        };
        Relationships: [
          {
            foreignKeyName: "card_price_history_card_key_fkey";
            columns: ["card_key"];
            isOneToOne: false;
            referencedRelation: "tcgdex_cards";
            referencedColumns: ["card_key"];
          },
        ];
      };
      collection_items: {
        Row: {
          card_key: string | null;
          condition: string | null;
          created_at: string;
          custom_value: number | null;
          grade_note: number | null;
          grading_company: string | null;
          id: string;
          is_graded: boolean;
          listing_id: string | null;
          note: string | null;
          purchase_date: string | null;
          purchase_price: number | null;
          quantity: number;
          source: string;
          status: string;
          transaction_id: string | null;
          unidentified_label: string | null;
          updated_at: string;
          user_id: string;
          variant: string;
        };
        ComputedFields: never;
        Insert: {
          card_key?: string | null;
          condition?: string | null;
          created_at?: string;
          custom_value?: number | null;
          grade_note?: number | null;
          grading_company?: string | null;
          id?: string;
          is_graded?: boolean;
          listing_id?: string | null;
          note?: string | null;
          purchase_date?: string | null;
          purchase_price?: number | null;
          quantity?: number;
          source: string;
          status?: string;
          transaction_id?: string | null;
          unidentified_label?: string | null;
          updated_at?: string;
          user_id: string;
          variant?: string;
        };
        Update: {
          card_key?: string | null;
          condition?: string | null;
          created_at?: string;
          custom_value?: number | null;
          grade_note?: number | null;
          grading_company?: string | null;
          id?: string;
          is_graded?: boolean;
          listing_id?: string | null;
          note?: string | null;
          purchase_date?: string | null;
          purchase_price?: number | null;
          quantity?: number;
          source?: string;
          status?: string;
          transaction_id?: string | null;
          unidentified_label?: string | null;
          updated_at?: string;
          user_id?: string;
          variant?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_items_card_key_fkey";
            columns: ["card_key"];
            isOneToOne: false;
            referencedRelation: "tcgdex_cards";
            referencedColumns: ["card_key"];
          },
          {
            foreignKeyName: "collection_items_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_items_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_items_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      collection_preferences: {
        Row: {
          auto_add_purchases: boolean;
          created_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auto_add_purchases?: boolean;
          created_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          auto_add_purchases?: boolean;
          created_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_participant_settings: {
        Row: {
          archived_at: string | null;
          conversation_id: string;
          muted_until: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          conversation_id: string;
          muted_until?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          conversation_id?: string;
          muted_until?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_participant_settings_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participant_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_reports: {
        Row: {
          conversation_id: string;
          created_at: string;
          description: string | null;
          id: string;
          message_id: string | null;
          message_snapshot: Json | null;
          reason: string;
          reporter_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          message_id?: string | null;
          message_snapshot?: Json | null;
          reason: string;
          reporter_id: string;
          status?: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          message_id?: string | null;
          message_snapshot?: Json | null;
          reason?: string;
          reporter_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_reports_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_reports_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          buyer_id: string;
          created_at: string | null;
          id: string;
          listing_id: string;
          seller_id: string;
        };
        ComputedFields: never;
        Insert: {
          buyer_id: string;
          created_at?: string | null;
          id?: string;
          listing_id: string;
          seller_id: string;
        };
        Update: {
          buyer_id?: string;
          created_at?: string | null;
          id?: string;
          listing_id?: string;
          seller_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      disputes: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          opened_by: string;
          reason: string | null;
          status: string | null;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          opened_by: string;
          reason?: string | null;
          status?: string | null;
          transaction_id: string;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          opened_by?: string;
          reason?: string | null;
          status?: string | null;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "disputes_opened_by_fkey";
            columns: ["opened_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "disputes_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: true;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      expo_push_tokens: {
        Row: {
          app_version: string | null;
          created_at: string;
          device_id: string | null;
          id: string;
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_version?: string | null;
          created_at?: string;
          device_id?: string | null;
          id?: string;
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_version?: string | null;
          created_at?: string;
          device_id?: string | null;
          id?: string;
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expo_push_tokens_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      favorite_listings: {
        Row: {
          created_at: string | null;
          listing_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          listing_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          listing_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorite_listings_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorite_listings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      favorite_sellers: {
        Row: {
          created_at: string | null;
          seller_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          seller_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          seller_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorite_sellers_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorite_sellers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_outbox: {
        Row: {
          aggregate_id: string;
          aggregate_type: string;
          attempts: number;
          completed_at: string | null;
          created_at: string;
          event_type: string;
          id: string;
          idempotency_key: string;
          last_error: string | null;
          lease_expires_at: string | null;
          lease_token: string | null;
          max_attempts: number;
          next_attempt_at: string;
          payload: NonNullable<Json>;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          aggregate_id: string;
          aggregate_type?: string;
          attempts?: number;
          completed_at?: string | null;
          created_at?: string;
          event_type: string;
          id?: string;
          idempotency_key: string;
          last_error?: string | null;
          lease_expires_at?: string | null;
          lease_token?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          status?: string;
          updated_at?: string;
        };
        Update: {
          aggregate_id?: string;
          aggregate_type?: string;
          attempts?: number;
          completed_at?: string | null;
          created_at?: string;
          event_type?: string;
          id?: string;
          idempotency_key?: string;
          last_error?: string | null;
          lease_expires_at?: string | null;
          lease_token?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_outbox_aggregate_id_fkey";
            columns: ["aggregate_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_payout_config: {
        Row: {
          debt_critical_minor: number;
          debt_warning_minor: number;
          dispute_reserve_bps: number;
          minimum_payout_minor: number;
          payout_delay_days: number;
          risk_reserve_minor: number;
          schedule_interval: string;
          singleton: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          debt_critical_minor?: number;
          debt_warning_minor?: number;
          dispute_reserve_bps?: number;
          minimum_payout_minor?: number;
          payout_delay_days?: number;
          risk_reserve_minor?: number;
          schedule_interval?: string;
          singleton?: boolean;
          updated_at?: string;
        };
        Update: {
          debt_critical_minor?: number;
          debt_warning_minor?: number;
          dispute_reserve_bps?: number;
          minimum_payout_minor?: number;
          payout_delay_days?: number;
          risk_reserve_minor?: number;
          schedule_interval?: string;
          singleton?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      financial_recoveries: {
        Row: {
          attempts: number;
          completed_amount_minor: number;
          completed_at: string | null;
          created_at: string;
          id: string;
          idempotency_key: string;
          kind: Database["public"]["Enums"]["financial_recovery_kind"];
          last_error: string | null;
          seller_id: string;
          status: Database["public"]["Enums"]["financial_recovery_status"];
          stripe_dispute_id: string | null;
          stripe_restore_transfer_id: string | null;
          stripe_reversal_id: string | null;
          stripe_transfer_id: string | null;
          target_amount_minor: number;
          transaction_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          completed_amount_minor?: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          idempotency_key: string;
          kind: Database["public"]["Enums"]["financial_recovery_kind"];
          last_error?: string | null;
          seller_id: string;
          status?: Database["public"]["Enums"]["financial_recovery_status"];
          stripe_dispute_id?: string | null;
          stripe_restore_transfer_id?: string | null;
          stripe_reversal_id?: string | null;
          stripe_transfer_id?: string | null;
          target_amount_minor: number;
          transaction_id: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          completed_amount_minor?: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          idempotency_key?: string;
          kind?: Database["public"]["Enums"]["financial_recovery_kind"];
          last_error?: string | null;
          seller_id?: string;
          status?: Database["public"]["Enums"]["financial_recovery_status"];
          stripe_dispute_id?: string | null;
          stripe_restore_transfer_id?: string | null;
          stripe_reversal_id?: string | null;
          stripe_transfer_id?: string | null;
          target_amount_minor?: number;
          transaction_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_recoveries_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_recoveries_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      ledger_accounts: {
        Row: {
          account_type: string;
          created_at: string;
          currency: string;
          id: string;
          owner_user_id: string | null;
          transaction_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type: string;
          created_at?: string;
          currency?: string;
          id?: string;
          owner_user_id?: string | null;
          transaction_id?: string | null;
        };
        Update: {
          account_type?: string;
          created_at?: string;
          currency?: string;
          id?: string;
          owner_user_id?: string | null;
          transaction_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ledger_accounts_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ledger_accounts_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      ledger_entries: {
        Row: {
          account_id: string;
          amount_minor: number;
          created_at: string;
          id: string;
          ledger_transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          amount_minor: number;
          created_at?: string;
          id?: string;
          ledger_transaction_id: string;
        };
        Update: {
          account_id?: string;
          amount_minor?: number;
          created_at?: string;
          id?: string;
          ledger_transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ledger_entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "ledger_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ledger_entries_ledger_transaction_id_fkey";
            columns: ["ledger_transaction_id"];
            isOneToOne: false;
            referencedRelation: "ledger_transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      ledger_transactions: {
        Row: {
          business_reference: string;
          created_at: string;
          id: string;
          idempotency_key: string;
          journal_type: string;
          metadata: NonNullable<Json>;
          stripe_charge_id: string | null;
          stripe_dispute_id: string | null;
          stripe_payment_intent_id: string | null;
          stripe_payout_id: string | null;
          stripe_refund_id: string | null;
          stripe_transfer_id: string | null;
          transaction_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          business_reference: string;
          created_at?: string;
          id?: string;
          idempotency_key: string;
          journal_type: string;
          metadata?: NonNullable<Json>;
          stripe_charge_id?: string | null;
          stripe_dispute_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_payout_id?: string | null;
          stripe_refund_id?: string | null;
          stripe_transfer_id?: string | null;
          transaction_id?: string | null;
        };
        Update: {
          business_reference?: string;
          created_at?: string;
          id?: string;
          idempotency_key?: string;
          journal_type?: string;
          metadata?: NonNullable<Json>;
          stripe_charge_id?: string | null;
          stripe_dispute_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_payout_id?: string | null;
          stripe_refund_id?: string | null;
          stripe_transfer_id?: string | null;
          transaction_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ledger_transactions_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      listings: {
        Row: {
          back_image_url: string | null;
          card_block: string | null;
          card_illustrator: string | null;
          card_language: string | null;
          card_number: string | null;
          card_rarity: string | null;
          card_ref_id: string | null;
          card_series: string | null;
          card_variant: string | null;
          condition: string | null;
          cover_image_url: string | null;
          created_at: string | null;
          delivery_weight_class: string | null;
          description: string | null;
          display_price: number | null;
          grade_note: number | null;
          grading_company: string | null;
          id: string;
          is_graded: boolean | null;
          price_seller: number;
          reserved_for: string | null;
          reserved_price: number | null;
          seller_id: string;
          status: string | null;
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          back_image_url?: string | null;
          card_block?: string | null;
          card_illustrator?: string | null;
          card_language?: string | null;
          card_number?: string | null;
          card_rarity?: string | null;
          card_ref_id?: string | null;
          card_series?: string | null;
          card_variant?: string | null;
          condition?: string | null;
          cover_image_url?: string | null;
          created_at?: string | null;
          delivery_weight_class?: string | null;
          description?: string | null;
          display_price?: never;
          grade_note?: number | null;
          grading_company?: string | null;
          id?: string;
          is_graded?: boolean | null;
          price_seller: number;
          reserved_for?: string | null;
          reserved_price?: number | null;
          seller_id: string;
          status?: string | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          back_image_url?: string | null;
          card_block?: string | null;
          card_illustrator?: string | null;
          card_language?: string | null;
          card_number?: string | null;
          card_rarity?: string | null;
          card_ref_id?: string | null;
          card_series?: string | null;
          card_variant?: string | null;
          condition?: string | null;
          cover_image_url?: string | null;
          created_at?: string | null;
          delivery_weight_class?: string | null;
          description?: string | null;
          display_price?: never;
          grade_note?: number | null;
          grading_company?: string | null;
          id?: string;
          is_graded?: boolean | null;
          price_seller?: number;
          reserved_for?: string | null;
          reserved_price?: number | null;
          seller_id?: string;
          status?: string | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listings_reserved_for_fkey";
            columns: ["reserved_for"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listings_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          content: string | null;
          conversation_id: string;
          created_at: string | null;
          id: string;
          message_type: string | null;
          metadata: Json | null;
          offer_id: string | null;
          read_at: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          content?: string | null;
          conversation_id: string;
          created_at?: string | null;
          id?: string;
          message_type?: string | null;
          metadata?: Json | null;
          offer_id?: string | null;
          read_at?: string | null;
          sender_id: string;
        };
        Update: {
          content?: string | null;
          conversation_id?: string;
          created_at?: string | null;
          id?: string;
          message_type?: string | null;
          metadata?: Json | null;
          offer_id?: string | null;
          read_at?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_preferences: {
        Row: {
          category: string;
          enabled: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          enabled?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: string;
          enabled?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications_outbox: {
        Row: {
          attempts: number;
          channel: string;
          created_at: string;
          id: string;
          idempotency_key: string | null;
          last_error: string | null;
          lease_expires_at: string | null;
          lease_token: string | null;
          max_attempts: number;
          next_attempt_at: string;
          payload: NonNullable<Json>;
          recipient_user_id: string;
          sent_at: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          channel: string;
          created_at?: string;
          id?: string;
          idempotency_key?: string | null;
          last_error?: string | null;
          lease_expires_at?: string | null;
          lease_token?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          recipient_user_id: string;
          sent_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          channel?: string;
          created_at?: string;
          id?: string;
          idempotency_key?: string | null;
          last_error?: string | null;
          lease_expires_at?: string | null;
          lease_token?: string | null;
          max_attempts?: number;
          next_attempt_at?: string;
          payload?: NonNullable<Json>;
          recipient_user_id?: string;
          sent_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_outbox_recipient_user_id_fkey";
            columns: ["recipient_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ocr_attempts: {
        Row: {
          candidates: Json | null;
          confidence: number | null;
          created_at: string | null;
          id: string;
          listing_id: string | null;
          model: string | null;
          parsed: Json | null;
          provider: string | null;
          raw_text: string | null;
          selected_card_ref_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          candidates?: Json | null;
          confidence?: number | null;
          created_at?: string | null;
          id?: string;
          listing_id?: string | null;
          model?: string | null;
          parsed?: Json | null;
          provider?: string | null;
          raw_text?: string | null;
          selected_card_ref_id?: string | null;
          user_id: string;
        };
        Update: {
          candidates?: Json | null;
          confidence?: number | null;
          created_at?: string | null;
          id?: string;
          listing_id?: string | null;
          model?: string | null;
          parsed?: Json | null;
          provider?: string | null;
          raw_text?: string | null;
          selected_card_ref_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ocr_attempts_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ocr_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      offers: {
        Row: {
          buyer_id: string;
          conversation_id: string | null;
          created_at: string | null;
          expires_at: string | null;
          id: string;
          listing_id: string;
          offer_amount: number;
          status: string | null;
        };
        ComputedFields: never;
        Insert: {
          buyer_id: string;
          conversation_id?: string | null;
          created_at?: string | null;
          expires_at?: string | null;
          id?: string;
          listing_id: string;
          offer_amount: number;
          status?: string | null;
        };
        Update: {
          buyer_id?: string;
          conversation_id?: string | null;
          created_at?: string | null;
          expires_at?: string | null;
          id?: string;
          listing_id?: string;
          offer_amount?: number;
          status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "offers_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offers_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offers_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      payout_items: {
        Row: {
          amount_minor: number;
          created_at: string;
          payout_id: string;
          seller_transfer_id: string;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          created_at?: string;
          payout_id: string;
          seller_transfer_id: string;
          transaction_id: string;
        };
        Update: {
          amount_minor?: number;
          created_at?: string;
          payout_id?: string;
          seller_transfer_id?: string;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payout_items_payout_id_fkey";
            columns: ["payout_id"];
            isOneToOne: false;
            referencedRelation: "payouts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payout_items_seller_transfer_id_fkey";
            columns: ["seller_transfer_id"];
            isOneToOne: false;
            referencedRelation: "seller_transfers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payout_items_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      payouts: {
        Row: {
          amount: number;
          amount_minor: number;
          completed_at: string | null;
          created_at: string;
          currency: string;
          failure_code: string | null;
          failure_message: string | null;
          id: string;
          idempotency_key: string;
          payout_delay_days: number;
          requested_at: string;
          risk_reserve_minor: number;
          status: Database["public"]["Enums"]["payout_status"];
          stripe_account_id: string | null;
          stripe_payout_id: string | null;
          stripe_transfer_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          amount_minor: number;
          completed_at?: string | null;
          created_at?: string;
          currency?: string;
          failure_code?: string | null;
          failure_message?: string | null;
          id?: string;
          idempotency_key: string;
          payout_delay_days?: number;
          requested_at?: string;
          risk_reserve_minor?: number;
          status?: Database["public"]["Enums"]["payout_status"];
          stripe_account_id?: string | null;
          stripe_payout_id?: string | null;
          stripe_transfer_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          amount_minor?: number;
          completed_at?: string | null;
          created_at?: string;
          currency?: string;
          failure_code?: string | null;
          failure_message?: string | null;
          id?: string;
          idempotency_key?: string;
          payout_delay_days?: number;
          requested_at?: string;
          risk_reserve_minor?: number;
          status?: Database["public"]["Enums"]["payout_status"];
          stripe_account_id?: string | null;
          stripe_payout_id?: string | null;
          stripe_transfer_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payouts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      price_estimations: {
        Row: {
          card_name: string;
          created_at: string | null;
          currency: string | null;
          estimated_price: number | null;
          id: string;
          set_name: string | null;
          source: string | null;
        };
        ComputedFields: never;
        Insert: {
          card_name: string;
          created_at?: string | null;
          currency?: string | null;
          estimated_price?: number | null;
          id?: string;
          set_name?: string | null;
          source?: string | null;
        };
        Update: {
          card_name?: string;
          created_at?: string | null;
          currency?: string | null;
          estimated_price?: number | null;
          id?: string;
          set_name?: string | null;
          source?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          address_line: string | null;
          avatar_url: string | null;
          bio: string | null;
          city: string | null;
          country_code: string | null;
          created_at: string | null;
          facebook_url: string | null;
          id: string;
          instagram_url: string | null;
          kyc_status: string | null;
          postal_code: string | null;
          role: string;
          stripe_account_id: string | null;
          stripe_customer_id: string | null;
          tiktok_url: string | null;
          updated_at: string | null;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          address_line?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          country_code?: string | null;
          created_at?: string | null;
          facebook_url?: string | null;
          id: string;
          instagram_url?: string | null;
          kyc_status?: string | null;
          postal_code?: string | null;
          role?: string;
          stripe_account_id?: string | null;
          stripe_customer_id?: string | null;
          tiktok_url?: string | null;
          updated_at?: string | null;
          username: string;
        };
        Update: {
          address_line?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          country_code?: string | null;
          created_at?: string | null;
          facebook_url?: string | null;
          id?: string;
          instagram_url?: string | null;
          kyc_status?: string | null;
          postal_code?: string | null;
          role?: string;
          stripe_account_id?: string | null;
          stripe_customer_id?: string | null;
          tiktok_url?: string | null;
          updated_at?: string | null;
          username?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          created_at: string | null;
          id: string;
          subscription: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          subscription: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          subscription?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          listing_id: string;
          reason: string;
          reporter_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          listing_id: string;
          reason: string;
          reporter_id: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          listing_id?: string;
          reason?: string;
          reporter_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          comment: string | null;
          created_at: string | null;
          id: string;
          rating: number;
          reviewee_id: string;
          reviewer_id: string;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string | null;
          id?: string;
          rating: number;
          reviewee_id: string;
          reviewer_id: string;
          transaction_id: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string | null;
          id?: string;
          rating?: number;
          reviewee_id?: string;
          reviewer_id?: string;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_reviewee_id_fkey";
            columns: ["reviewee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: true;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_searches: {
        Row: {
          created_at: string | null;
          id: string;
          last_seen_at: string;
          name: string;
          search_params: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          last_seen_at?: string;
          name: string;
          search_params: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          last_seen_at?: string;
          name?: string;
          search_params?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_searches_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      seller_risk_accounts: {
        Row: {
          alert_level: string;
          debt_minor: number;
          locked_minor: number;
          payouts_blocked: boolean;
          seller_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          alert_level?: string;
          debt_minor?: number;
          locked_minor?: number;
          payouts_blocked?: boolean;
          seller_id: string;
          updated_at?: string;
        };
        Update: {
          alert_level?: string;
          debt_minor?: number;
          locked_minor?: number;
          payouts_blocked?: boolean;
          seller_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "seller_risk_accounts_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      seller_transfers: {
        Row: {
          amount_minor: number;
          amount_reversed_minor: number;
          cancellation_requested_at: string | null;
          created_at: string;
          currency: string;
          execution_started_at: string | null;
          failure_code: string | null;
          failure_message: string | null;
          id: string;
          idempotency_key: string;
          paid_minor: number;
          payout_reserved_minor: number;
          processing_started_at: string | null;
          reversed_at: string | null;
          seller_id: string;
          source_charge_id: string | null;
          status: Database["public"]["Enums"]["seller_transfer_status"];
          stripe_account_id: string | null;
          stripe_transfer_id: string | null;
          transaction_id: string;
          transfer_group: string;
          transferred_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          amount_reversed_minor?: number;
          cancellation_requested_at?: string | null;
          created_at?: string;
          currency?: string;
          execution_started_at?: string | null;
          failure_code?: string | null;
          failure_message?: string | null;
          id?: string;
          idempotency_key: string;
          paid_minor?: number;
          payout_reserved_minor?: number;
          processing_started_at?: string | null;
          reversed_at?: string | null;
          seller_id: string;
          source_charge_id?: string | null;
          status?: Database["public"]["Enums"]["seller_transfer_status"];
          stripe_account_id?: string | null;
          stripe_transfer_id?: string | null;
          transaction_id: string;
          transfer_group: string;
          transferred_at?: string | null;
          updated_at?: string;
        };
        Update: {
          amount_minor?: number;
          amount_reversed_minor?: number;
          cancellation_requested_at?: string | null;
          created_at?: string;
          currency?: string;
          execution_started_at?: string | null;
          failure_code?: string | null;
          failure_message?: string | null;
          id?: string;
          idempotency_key?: string;
          paid_minor?: number;
          payout_reserved_minor?: number;
          processing_started_at?: string | null;
          reversed_at?: string | null;
          seller_id?: string;
          source_charge_id?: string | null;
          status?: Database["public"]["Enums"]["seller_transfer_status"];
          stripe_account_id?: string | null;
          stripe_transfer_id?: string | null;
          transaction_id?: string;
          transfer_group?: string;
          transferred_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "seller_transfers_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "seller_transfers_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: true;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      shipping_matrix: {
        Row: {
          currency: string | null;
          dest_country: string;
          id: number;
          origin_country: string;
          price: number;
          weight_class: string;
        };
        ComputedFields: never;
        Insert: {
          currency?: string | null;
          dest_country: string;
          id?: number;
          origin_country: string;
          price: number;
          weight_class: string;
        };
        Update: {
          currency?: string | null;
          dest_country?: string;
          id?: number;
          origin_country?: string;
          price?: number;
          weight_class?: string;
        };
        Relationships: [];
      };
      stripe_disputes: {
        Row: {
          amount: number;
          amount_minor: number;
          consumed_minor: number;
          created_at: string;
          currency: string;
          debt_minor: number;
          evidence_details: NonNullable<Json>;
          evidence_due_by: string | null;
          evidence_submitted_at: string | null;
          id: string;
          last_synced_at: string;
          locked_minor: number;
          outcome: string | null;
          outcome_reason: string | null;
          reason: string | null;
          seller_liability_minor: number;
          status: string;
          stripe_charge_id: string;
          stripe_dispute_id: string;
          transaction_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          amount_minor: number;
          consumed_minor?: number;
          created_at?: string;
          currency?: string;
          debt_minor?: number;
          evidence_details?: NonNullable<Json>;
          evidence_due_by?: string | null;
          evidence_submitted_at?: string | null;
          id?: string;
          last_synced_at?: string;
          locked_minor?: number;
          outcome?: string | null;
          outcome_reason?: string | null;
          reason?: string | null;
          seller_liability_minor?: number;
          status: string;
          stripe_charge_id: string;
          stripe_dispute_id: string;
          transaction_id?: string | null;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          amount_minor?: number;
          consumed_minor?: number;
          created_at?: string;
          currency?: string;
          debt_minor?: number;
          evidence_details?: NonNullable<Json>;
          evidence_due_by?: string | null;
          evidence_submitted_at?: string | null;
          id?: string;
          last_synced_at?: string;
          locked_minor?: number;
          outcome?: string | null;
          outcome_reason?: string | null;
          reason?: string | null;
          seller_liability_minor?: number;
          status?: string;
          stripe_charge_id?: string;
          stripe_dispute_id?: string;
          transaction_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stripe_disputes_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_object_bindings: {
        Row: {
          created_at: string;
          id: string;
          ledger_transaction_id: string;
          stripe_object_id: string;
          stripe_object_type: string;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          ledger_transaction_id: string;
          stripe_object_id: string;
          stripe_object_type: string;
          transaction_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          ledger_transaction_id?: string;
          stripe_object_id?: string;
          stripe_object_type?: string;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stripe_object_bindings_ledger_transaction_id_fkey";
            columns: ["ledger_transaction_id"];
            isOneToOne: false;
            referencedRelation: "ledger_transactions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stripe_object_bindings_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_webhooks_processed: {
        Row: {
          processed_at: string | null;
          stripe_event_id: string;
        };
        ComputedFields: never;
        Insert: {
          processed_at?: string | null;
          stripe_event_id: string;
        };
        Update: {
          processed_at?: string | null;
          stripe_event_id?: string;
        };
        Relationships: [];
      };
      tcgdex_cards: {
        Row: {
          attacks: Json | null;
          card_key: string | null;
          category: string | null;
          description: string | null;
          dex_id: Json | null;
          effect: string | null;
          energy_type: string | null;
          evolve_from: string | null;
          hp: number | null;
          id: string;
          illustrator: string | null;
          image: string | null;
          item: Json | null;
          language: string;
          legal: Json | null;
          level: string | null;
          local_id: string | null;
          name: string | null;
          pricing: Json | null;
          rarity: string | null;
          regulation_mark: string | null;
          retreat: number | null;
          set_id: string | null;
          stage: string | null;
          suffix: string | null;
          trainer_type: string | null;
          types: Json | null;
          updated_at: string | null;
          variants: Json | null;
          weaknesses: Json | null;
        };
        ComputedFields: never;
        Insert: {
          attacks?: Json | null;
          card_key?: never;
          category?: string | null;
          description?: string | null;
          dex_id?: Json | null;
          effect?: string | null;
          energy_type?: string | null;
          evolve_from?: string | null;
          hp?: number | null;
          id: string;
          illustrator?: string | null;
          image?: string | null;
          item?: Json | null;
          language: string;
          legal?: Json | null;
          level?: string | null;
          local_id?: string | null;
          name?: string | null;
          pricing?: Json | null;
          rarity?: string | null;
          regulation_mark?: string | null;
          retreat?: number | null;
          set_id?: string | null;
          stage?: string | null;
          suffix?: string | null;
          trainer_type?: string | null;
          types?: Json | null;
          updated_at?: string | null;
          variants?: Json | null;
          weaknesses?: Json | null;
        };
        Update: {
          attacks?: Json | null;
          card_key?: never;
          category?: string | null;
          description?: string | null;
          dex_id?: Json | null;
          effect?: string | null;
          energy_type?: string | null;
          evolve_from?: string | null;
          hp?: number | null;
          id?: string;
          illustrator?: string | null;
          image?: string | null;
          item?: Json | null;
          language?: string;
          legal?: Json | null;
          level?: string | null;
          local_id?: string | null;
          name?: string | null;
          pricing?: Json | null;
          rarity?: string | null;
          regulation_mark?: string | null;
          retreat?: number | null;
          set_id?: string | null;
          stage?: string | null;
          suffix?: string | null;
          trainer_type?: string | null;
          types?: Json | null;
          updated_at?: string | null;
          variants?: Json | null;
          weaknesses?: Json | null;
        };
        Relationships: [];
      };
      tcgdex_series: {
        Row: {
          id: string;
          language: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          language: string;
          name: string;
        };
        Update: {
          id?: string;
          language?: string;
          name?: string;
        };
        Relationships: [];
      };
      tcgdex_sets: {
        Row: {
          card_count: Json | null;
          id: string;
          language: string;
          legal: Json | null;
          logo: string | null;
          name: string;
          release_date: string | null;
          series_id: string | null;
          symbol: string | null;
          tcg_online_code: string | null;
        };
        ComputedFields: never;
        Insert: {
          card_count?: Json | null;
          id: string;
          language: string;
          legal?: Json | null;
          logo?: string | null;
          name: string;
          release_date?: string | null;
          series_id?: string | null;
          symbol?: string | null;
          tcg_online_code?: string | null;
        };
        Update: {
          card_count?: Json | null;
          id?: string;
          language?: string;
          legal?: Json | null;
          logo?: string | null;
          name?: string;
          release_date?: string | null;
          series_id?: string | null;
          symbol?: string | null;
          tcg_online_code?: string | null;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          buyer_id: string;
          created_at: string | null;
          expiration_date: string | null;
          fee_amount: number;
          id: string;
          listing_id: string;
          listing_title: string | null;
          refunded_amount: number;
          refunded_amount_minor: number;
          refunded_at: string | null;
          seller_id: string;
          seller_refund_target_minor: number;
          seller_refunded_minor: number;
          shipped_at: string | null;
          shipping_address_city: string | null;
          shipping_address_line: string | null;
          shipping_address_postcode: string | null;
          shipping_cost: number | null;
          shipping_country: string | null;
          shipping_recipient_name: string | null;
          status: string | null;
          stripe_charge_id: string | null;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          total_amount: number;
          tracking_number: string | null;
          tracking_url: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          buyer_id: string;
          created_at?: string | null;
          expiration_date?: string | null;
          fee_amount: number;
          id?: string;
          listing_id: string;
          listing_title?: string | null;
          refunded_amount?: number;
          refunded_amount_minor?: number;
          refunded_at?: string | null;
          seller_id: string;
          seller_refund_target_minor?: number;
          seller_refunded_minor?: number;
          shipped_at?: string | null;
          shipping_address_city?: string | null;
          shipping_address_line?: string | null;
          shipping_address_postcode?: string | null;
          shipping_cost?: number | null;
          shipping_country?: string | null;
          shipping_recipient_name?: string | null;
          status?: string | null;
          stripe_charge_id?: string | null;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          total_amount: number;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string | null;
        };
        Update: {
          buyer_id?: string;
          created_at?: string | null;
          expiration_date?: string | null;
          fee_amount?: number;
          id?: string;
          listing_id?: string;
          listing_title?: string | null;
          refunded_amount?: number;
          refunded_amount_minor?: number;
          refunded_at?: string | null;
          seller_id?: string;
          seller_refund_target_minor?: number;
          seller_refunded_minor?: number;
          shipped_at?: string | null;
          shipping_address_city?: string | null;
          shipping_address_line?: string | null;
          shipping_address_postcode?: string | null;
          shipping_cost?: number | null;
          shipping_country?: string | null;
          shipping_recipient_name?: string | null;
          status?: string | null;
          stripe_charge_id?: string | null;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          total_amount?: number;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      wallets: {
        Row: {
          available_balance: number | null;
          currency: string | null;
          pending_balance: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          available_balance?: number | null;
          currency?: string | null;
          pending_balance?: number | null;
          user_id: string;
        };
        Update: {
          available_balance?: number | null;
          currency?: string | null;
          pending_balance?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      financial_reconciliation_alerts: {
        Row: {
          actual_minor: number | null;
          alert_type: string | null;
          details: Json | null;
          detected_at: string | null;
          entity_id: string | null;
          expected_minor: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      financial_risk_alerts: {
        Row: {
          alert_level: string | null;
          debt_minor: number | null;
          disputes_needing_response: number | null;
          locked_minor: number | null;
          next_evidence_due_by: string | null;
          payouts_blocked: boolean | null;
          seller_id: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "seller_risk_accounts_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      apply_stripe_payout_transition: {
        Args: {
          p_failure_code?: string;
          p_failure_message?: string;
          p_stripe_payout_id: string;
          p_target_status: Database["public"]["Enums"]["payout_status"];
        };
        Returns: boolean;
      };
      apply_stripe_refund: {
        Args: {
          p_cumulative_refund_minor: number;
          p_stripe_charge_id: string;
          p_stripe_refund_id?: string;
        };
        Returns: {
          applied_minor: number;
          debt_minor: number;
          recovery_queued: boolean;
          seller_delta_minor: number;
          transaction_id: string;
        }[];
      };
      apply_stripe_transfer_reversal: {
        Args: { p_amount_reversed_minor: number; p_stripe_transfer_id: string };
        Returns: boolean;
      };
      attach_stripe_payout: {
        Args: {
          p_payout_id: string;
          p_stripe_account_id: string;
          p_stripe_payout_id: string;
        };
        Returns: boolean;
      };
      claim_financial_outbox: {
        Args: {
          p_event_types: string[];
          p_lease_seconds?: number;
          p_limit?: number;
        };
        Returns: {
          aggregate_id: string;
          aggregate_type: string;
          attempts: number;
          completed_at: string | null;
          created_at: string;
          event_type: string;
          id: string;
          idempotency_key: string;
          last_error: string | null;
          lease_expires_at: string | null;
          lease_token: string | null;
          max_attempts: number;
          next_attempt_at: string;
          payload: NonNullable<Json>;
          status: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "financial_outbox";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      claim_notifications_outbox: {
        Args: { p_lease_seconds?: number; p_limit?: number };
        Returns: {
          attempts: number;
          channel: string;
          created_at: string;
          id: string;
          idempotency_key: string | null;
          last_error: string | null;
          lease_expires_at: string | null;
          lease_token: string | null;
          max_attempts: number;
          next_attempt_at: string;
          payload: NonNullable<Json>;
          recipient_user_id: string;
          sent_at: string | null;
          status: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "notifications_outbox";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      collection_attach_listing: {
        Args: { p_item_id: string; p_listing_id: string };
        Returns: string;
      };
      complete_financial_outbox: {
        Args: { p_id: string; p_lease_token: string };
        Returns: boolean;
      };
      complete_financial_recovery: {
        Args: {
          p_completed_amount_minor: number;
          p_recovery_id: string;
          p_stripe_object_id: string;
        };
        Returns: boolean;
      };
      complete_notifications_outbox: {
        Args: { p_id: string; p_lease_token: string };
        Returns: boolean;
      };
      confirm_seller_transfer_execution: {
        Args: { p_transaction_id: string };
        Returns: boolean;
      };
      count_new_for_saved_searches: {
        Args: Record<PropertyKey, never>;
        Returns: {
          new_count: number;
          search_id: string;
        }[];
      };
      create_dispute: {
        Args: {
          p_conversation_id: string;
          p_description: string;
          p_reason: string;
          p_transaction_id: string;
        };
        Returns: undefined;
      };
      delete_expired_messages: {
        Args: { p_before: string; p_limit?: number };
        Returns: number;
      };
      fail_financial_outbox: {
        Args: { p_error: string; p_id: string; p_lease_token: string };
        Returns: boolean;
      };
      fail_financial_recovery: {
        Args: { p_error: string; p_recovery_id: string };
        Returns: boolean;
      };
      fail_notifications_outbox: {
        Args: { p_error: string; p_id: string; p_lease_token: string };
        Returns: boolean;
      };
      fail_reserved_payout: {
        Args: {
          p_failure_code: string;
          p_failure_message: string;
          p_payout_id: string;
        };
        Returns: boolean;
      };
      finalize_paid_transaction: {
        Args: {
          p_stripe_charge_id?: string;
          p_stripe_payment_intent_id?: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      get_current_cardmarket_top: {
        Args: { p_language?: string; p_limit?: number };
        Returns: {
          card_key: string;
          card_language: string;
          card_local_id: string;
          card_name: string;
          card_rarity: string;
          card_set_id: string;
          currency: string;
          price: number;
          price_updated_at: string;
          rank: number;
          series_id: string;
          series_name: string;
          set_name: string;
          set_official_count: number;
          snapshot_date: string;
          variant: string;
        }[];
      };
      get_deckdealr_sales_summary: {
        Args: {
          p_card_key: string;
          p_condition?: string;
          p_grade_note?: number;
          p_grading_company?: string;
          p_is_graded?: boolean;
          p_limit?: number;
          p_variant?: string;
        };
        Returns: {
          average_price: number;
          last_sold_at: string;
          median_price: number;
          recent_sales: Json;
          sales_volume: number;
        }[];
      };
      get_expired_message_attachment_paths: {
        Args: { p_before: string; p_limit?: number };
        Returns: {
          message_id: string;
          storage_path: string;
        }[];
      };
      get_inbox: {
        Args: {
          p_archived?: boolean;
          p_cursor_id?: string;
          p_cursor_sort_at?: string;
          p_limit?: number;
          p_search?: string;
          p_user_id?: string;
        };
        Returns: {
          archived_at: string;
          buyer_id: string;
          created_at: string;
          id: string;
          last_message_content: string;
          last_message_created_at: string;
          last_message_sender_id: string;
          last_message_type: string;
          listing_cover_image_url: string;
          listing_display_price: number;
          listing_id: string;
          listing_status: string;
          listing_title: string;
          muted_until: string;
          other_user_avatar_url: string;
          other_user_id: string;
          other_user_username: string;
          seller_id: string;
          sort_at: string;
          transaction_status: string;
          unread_count: number;
        }[];
      };
      get_orphaned_message_attachment_paths: {
        Args: { p_before: string; p_limit?: number };
        Returns: {
          storage_path: string;
        }[];
      };
      get_pokemarket_sales_summary: {
        Args: {
          p_card_key: string;
          p_condition?: string;
          p_grade_note?: number;
          p_grading_company?: string;
          p_is_graded?: boolean;
          p_limit?: number;
          p_variant?: string;
        };
        Returns: {
          average_price: number;
          last_sold_at: string;
          median_price: number;
          recent_sales: Json;
          sales_volume: number;
        }[];
      };
      get_seller_reputation: {
        Args: { p_seller_id: string };
        Returns: {
          avg_rating: number;
          review_count: number;
        }[];
      };
      lock_stripe_dispute: {
        Args: { p_stripe_dispute_id: string };
        Returns: boolean;
      };
      match_tcgdex_cards: {
        Args: { p_language?: string; p_local_id?: string; p_name: string };
        Returns: {
          card_hp: number;
          card_id: string;
          card_illustrator: string;
          card_key: string;
          card_language: string;
          card_local_id: string;
          card_name: string;
          card_rarity: string;
          card_set_id: string;
          series_id: string;
          series_name: string;
          set_name: string;
          set_official_count: number;
        }[];
      };
      prepare_financial_recovery: {
        Args: { p_recovery_id: string };
        Returns: {
          completed_amount_minor: number;
          id: string;
          kind: Database["public"]["Enums"]["financial_recovery_kind"];
          seller_id: string;
          source_charge_id: string;
          stripe_account_id: string;
          stripe_dispute_id: string;
          stripe_transfer_id: string;
          target_amount_minor: number;
          transaction_id: string;
        }[];
      };
      prepare_seller_transfer: {
        Args: { p_transaction_id: string };
        Returns: {
          amount_minor: number;
          amount_reversed_minor: number;
          cancellation_requested_at: string | null;
          created_at: string;
          currency: string;
          execution_started_at: string | null;
          failure_code: string | null;
          failure_message: string | null;
          id: string;
          idempotency_key: string;
          paid_minor: number;
          payout_reserved_minor: number;
          processing_started_at: string | null;
          reversed_at: string | null;
          seller_id: string;
          source_charge_id: string | null;
          status: Database["public"]["Enums"]["seller_transfer_status"];
          stripe_account_id: string | null;
          stripe_transfer_id: string | null;
          transaction_id: string;
          transfer_group: string;
          transferred_at: string | null;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "seller_transfers";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      rebuild_wallet_projections: {
        Args: { p_user_id?: string };
        Returns: number;
      };
      record_seller_transfer_failure: {
        Args: {
          p_failure_code: string;
          p_failure_message: string;
          p_transaction_id: string;
        };
        Returns: boolean;
      };
      record_seller_transfer_success: {
        Args: {
          p_source_charge_id: string;
          p_stripe_transfer_id: string;
          p_transaction_id: string;
          p_transfer_group: string;
        };
        Returns: boolean;
      };
      recover_stale_processing_transfers: {
        Args: { p_lease_seconds?: number };
        Returns: number;
      };
      release_escrow_funds: {
        Args: { p_buyer_id: string; p_transaction_id: string };
        Returns: boolean;
      };
      reserve_seller_payout: {
        Args: { p_seller_id: string };
        Returns: {
          amount_minor: number;
          currency: string;
          payout_delay_days: number;
          payout_id: string;
          risk_reserve_minor: number;
        }[];
      };
      reserve_seller_payout_original: {
        Args: { p_seller_id: string };
        Returns: {
          amount_minor: number;
          currency: string;
          payout_delay_days: number;
          payout_id: string;
          risk_reserve_minor: number;
        }[];
      };
      resolve_stripe_dispute: {
        Args: { p_outcome: string; p_stripe_dispute_id: string };
        Returns: boolean;
      };
      search_listings_feed: {
        Args: {
          p_card_number?: string;
          p_condition?: string;
          p_cursor_created_at?: string;
          p_cursor_id?: string;
          p_cursor_price?: number;
          p_exclude_seller?: string;
          p_grade_max?: number;
          p_grade_min?: number;
          p_is_graded?: boolean;
          p_limit?: number;
          p_price_max?: number;
          p_price_min?: number;
          p_query?: string;
          p_rarity?: string;
          p_series?: string;
          p_set?: string;
          p_sort?: string;
        };
        Returns: {
          card_series: string;
          condition: string;
          cover_image_url: string;
          created_at: string;
          display_price: number;
          grade_note: number;
          id: string;
          is_graded: boolean;
          seller_avatar_url: string;
          seller_id: string;
          seller_username: string;
          title: string;
        }[];
      };
      ship_order: {
        Args: {
          p_conversation_id: string;
          p_tracking_number: string;
          p_tracking_url: string;
          p_transaction_id: string;
        };
        Returns: undefined;
      };
      show_limit: { Args: Record<PropertyKey, never>; Returns: number };
      show_trgm: { Args: { "": string }; Returns: string[] };
      toggle_favorite_listing: {
        Args: { p_listing_id: string };
        Returns: boolean;
      };
      unaccent: { Args: { "": string }; Returns: string };
      upsert_conversation: {
        Args: { p_buyer_id: string; p_listing_id: string };
        Returns: string;
      };
    };
    Enums: {
      financial_recovery_kind: "refund" | "dispute" | "dispute_restore";
      financial_recovery_status:
        | "queued"
        | "processing"
        | "completed"
        | "failed"
        | "canceled";
      payout_status: "pending" | "in_transit" | "paid" | "failed" | "canceled";
      seller_transfer_status:
        | "queued"
        | "processing"
        | "transferred"
        | "payout_pending"
        | "paid"
        | "failed"
        | "reversed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      financial_recovery_kind: ["refund", "dispute", "dispute_restore"],
      financial_recovery_status: [
        "queued",
        "processing",
        "completed",
        "failed",
        "canceled",
      ],
      payout_status: ["pending", "in_transit", "paid", "failed", "canceled"],
      seller_transfer_status: [
        "queued",
        "processing",
        "transferred",
        "payout_pending",
        "paid",
        "failed",
        "reversed",
      ],
    },
  },
} as const;
