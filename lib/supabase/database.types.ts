export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          actor_id: string | null
          event: string
          id: string
          metadata: Json
          occurred_at: string
          target_id: string | null
        }
        Insert: {
          actor_id?: string | null
          event: string
          id?: string
          metadata?: Json
          occurred_at?: string
          target_id?: string | null
        }
        Update: {
          actor_id?: string | null
          event?: string
          id?: string
          metadata?: Json
          occurred_at?: string
          target_id?: string | null
        }
        Relationships: []
      }
      bodyweights: {
        Row: {
          client_id: string
          id: string
          logged_at: string
          weight_kg: number
        }
        Insert: {
          client_id: string
          id?: string
          logged_at?: string
          weight_kg: number
        }
        Update: {
          client_id?: string
          id?: string
          logged_at?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "bodyweights_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cardio_records: {
        Row: {
          achieved_at: string
          bucket: string
          client_id: string
          distance_m: number | null
          duration_s: number | null
          exercise_id: string
          id: string
          set_log_id: string | null
        }
        Insert: {
          achieved_at?: string
          bucket: string
          client_id: string
          distance_m?: number | null
          duration_s?: number | null
          exercise_id: string
          id?: string
          set_log_id?: string | null
        }
        Update: {
          achieved_at?: string
          bucket?: string
          client_id?: string
          distance_m?: number | null
          duration_s?: number | null
          exercise_id?: string
          id?: string
          set_log_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cardio_records_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cardio_records_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cardio_records_set_log_id_fkey"
            columns: ["set_log_id"]
            isOneToOne: false
            referencedRelation: "set_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      client_errors: {
        Row: {
          coach_id: string | null
          id: string
          message: string
          occurred_at: string
          role: string | null
          source: string
          stack: string | null
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          coach_id?: string | null
          id?: string
          message: string
          occurred_at?: string
          role?: string | null
          source: string
          stack?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          coach_id?: string | null
          id?: string
          message?: string
          occurred_at?: string
          role?: string | null
          source?: string
          stack?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      client_exercise_notes: {
        Row: {
          client_id: string
          exercise_id: string
          notes: string
          updated_at: string
        }
        Insert: {
          client_id: string
          exercise_id: string
          notes?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          exercise_id?: string
          notes?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_exercise_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_exercise_notes_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_clients: {
        Row: {
          client_id: string
          coach_id: string
          comp_bench_exercise_id: string | null
          comp_dead_exercise_id: string | null
          comp_squat_exercise_id: string | null
          created_at: string
          status: string
        }
        Insert: {
          client_id: string
          coach_id: string
          comp_bench_exercise_id?: string | null
          comp_dead_exercise_id?: string | null
          comp_squat_exercise_id?: string | null
          created_at?: string
          status?: string
        }
        Update: {
          client_id?: string
          coach_id?: string
          comp_bench_exercise_id?: string | null
          comp_dead_exercise_id?: string | null
          comp_squat_exercise_id?: string | null
          created_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_clients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_clients_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_clients_comp_bench_exercise_id_fkey"
            columns: ["comp_bench_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_clients_comp_dead_exercise_id_fkey"
            columns: ["comp_dead_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_clients_comp_squat_exercise_id_fkey"
            columns: ["comp_squat_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
          invited_name: string | null
          status: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          invited_name?: string | null
          status?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          invited_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          instructions: string | null
          kind: string
          muscle_groups: string[]
          name: string
          tracks_distance: boolean
          tracks_duration: boolean
          tracks_hr: boolean
          tracks_reps: boolean
          tracks_weight: boolean
          video_path: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string | null
          kind?: string
          muscle_groups?: string[]
          name: string
          tracks_distance?: boolean
          tracks_duration?: boolean
          tracks_hr?: boolean
          tracks_reps?: boolean
          tracks_weight?: boolean
          video_path?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string | null
          kind?: string
          muscle_groups?: string[]
          name?: string
          tracks_distance?: boolean
          tracks_duration?: boolean
          tracks_hr?: boolean
          tracks_reps?: boolean
          tracks_weight?: boolean
          video_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercises_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          carb_g: number | null
          created_at: string
          energy_kcal: number | null
          fat_g: number | null
          fiber_g: number | null
          id: number
          name_en: string | null
          name_fi: string
          protein_g: number | null
          sugar_g: number | null
        }
        Insert: {
          carb_g?: number | null
          created_at?: string
          energy_kcal?: number | null
          fat_g?: number | null
          fiber_g?: number | null
          id: number
          name_en?: string | null
          name_fi: string
          protein_g?: number | null
          sugar_g?: number | null
        }
        Update: {
          carb_g?: number | null
          created_at?: string
          energy_kcal?: number | null
          fat_g?: number | null
          fiber_g?: number | null
          id?: number
          name_en?: string | null
          name_fi?: string
          protein_g?: number | null
          sugar_g?: number | null
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          coach_id: string
          created_at: string
          email: string
          id: string
          invited_name: string | null
          status: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          coach_id: string
          created_at?: string
          email: string
          id?: string
          invited_name?: string | null
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          coach_id?: string
          created_at?: string
          email?: string
          id?: string
          invited_name?: string | null
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_items: {
        Row: {
          amount_g: number
          food_id: number | null
          food_name: string
          id: string
          meal_option_id: string
          order_idx: number
        }
        Insert: {
          amount_g?: number
          food_id?: number | null
          food_name: string
          id?: string
          meal_option_id: string
          order_idx?: number
        }
        Update: {
          amount_g?: number
          food_id?: number | null
          food_name?: string
          id?: string
          meal_option_id?: string
          order_idx?: number
        }
        Relationships: [
          {
            foreignKeyName: "meal_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_items_meal_option_id_fkey"
            columns: ["meal_option_id"]
            isOneToOne: false
            referencedRelation: "meal_options"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_options: {
        Row: {
          id: string
          meal_id: string
          name: string | null
          order_idx: number
        }
        Insert: {
          id?: string
          meal_id: string
          name?: string | null
          order_idx?: number
        }
        Update: {
          id?: string
          meal_id?: string
          name?: string | null
          order_idx?: number
        }
        Relationships: [
          {
            foreignKeyName: "meal_options_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plan_days: {
        Row: {
          day_number: number
          id: string
          name: string | null
          plan_id: string
        }
        Insert: {
          day_number: number
          id?: string
          name?: string | null
          plan_id: string
        }
        Update: {
          day_number?: number
          id?: string
          name?: string | null
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plan_days_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          client_id: string | null
          coach_id: string
          created_at: string
          description: string | null
          id: string
          is_template: boolean | null
          title: string
        }
        Insert: {
          client_id?: string | null
          coach_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_template?: boolean | null
          title: string
        }
        Update: {
          client_id?: string | null
          coach_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_template?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plans_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          day_id: string
          id: string
          name: string | null
          notes: string | null
          order_idx: number
        }
        Insert: {
          day_id: string
          id?: string
          name?: string | null
          notes?: string | null
          order_idx: number
        }
        Update: {
          day_id?: string
          id?: string
          name?: string | null
          notes?: string | null
          order_idx?: number
        }
        Relationships: [
          {
            foreignKeyName: "meals_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "meal_plan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          thread_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          thread_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_records: {
        Row: {
          achieved_at: string
          client_id: string
          estimated_1rm: number | null
          exercise_id: string
          id: string
          reps: number
          set_log_id: string | null
          weight: number | null
        }
        Insert: {
          achieved_at?: string
          client_id: string
          estimated_1rm?: number | null
          exercise_id: string
          id?: string
          reps: number
          set_log_id?: string | null
          weight?: number | null
        }
        Update: {
          achieved_at?: string
          client_id?: string
          estimated_1rm?: number | null
          exercise_id?: string
          id?: string
          reps?: number
          set_log_id?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_records_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_set_log_id_fkey"
            columns: ["set_log_id"]
            isOneToOne: false
            referencedRelation: "set_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          client_id: string | null
          coach_id: string
          created_at: string
          grid: Json
          id: string
          title: string
          updated_at: string
          weeks: number
        }
        Insert: {
          client_id?: string | null
          coach_id: string
          created_at?: string
          grid?: Json
          id?: string
          title?: string
          updated_at?: string
          weeks?: number
        }
        Update: {
          client_id?: string | null
          coach_id?: string
          created_at?: string
          grid?: Json
          id?: string
          title?: string
          updated_at?: string
          weeks?: number
        }
        Relationships: [
          {
            foreignKeyName: "plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plans_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          brand_color: string | null
          co_brand_enabled: boolean
          co_brand_label: string | null
          comp_bench_exercise_id: string | null
          comp_dead_exercise_id: string | null
          comp_squat_exercise_id: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          logo_path: string | null
          phone: string | null
          push_messages: boolean
          role: string
          subscription_tier: string
        }
        Insert: {
          avatar_url?: string | null
          brand_color?: string | null
          co_brand_enabled?: boolean
          co_brand_label?: string | null
          comp_bench_exercise_id?: string | null
          comp_dead_exercise_id?: string | null
          comp_squat_exercise_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          logo_path?: string | null
          phone?: string | null
          push_messages?: boolean
          role: string
          subscription_tier?: string
        }
        Update: {
          avatar_url?: string | null
          brand_color?: string | null
          co_brand_enabled?: boolean
          co_brand_label?: string | null
          comp_bench_exercise_id?: string | null
          comp_dead_exercise_id?: string | null
          comp_squat_exercise_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          logo_path?: string | null
          phone?: string | null
          push_messages?: boolean
          role?: string
          subscription_tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_comp_bench_exercise_id_fkey"
            columns: ["comp_bench_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_comp_dead_exercise_id_fkey"
            columns: ["comp_dead_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_comp_squat_exercise_id_fkey"
            columns: ["comp_squat_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      program_blocks: {
        Row: {
          block_number: number
          description: string | null
          id: string
          name: string | null
          program_id: string
        }
        Insert: {
          block_number: number
          description?: string | null
          id?: string
          name?: string | null
          program_id: string
        }
        Update: {
          block_number?: number
          description?: string | null
          id?: string
          name?: string | null
          program_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_blocks_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_days: {
        Row: {
          day_number: number
          description: string | null
          id: string
          name: string | null
          week_id: string
        }
        Insert: {
          day_number: number
          description?: string | null
          id?: string
          name?: string | null
          week_id: string
        }
        Update: {
          day_number?: number
          description?: string | null
          id?: string
          name?: string | null
          week_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_days_week_id_fkey"
            columns: ["week_id"]
            isOneToOne: false
            referencedRelation: "program_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      program_exercises: {
        Row: {
          day_id: string
          exercise_id: string | null
          free_text: string | null
          id: string
          intensity: number | null
          intensity_type: string | null
          notes: string | null
          order_idx: number
          reps: string | null
          rest_sec: number | null
          set_configs: Json | null
          sets: number | null
          target_distance_m: number | null
          target_duration_s: number | null
          target_hr_bpm: number | null
          target_rpe: number | null
          target_rpes: Json | null
        }
        Insert: {
          day_id: string
          exercise_id?: string | null
          free_text?: string | null
          id?: string
          intensity?: number | null
          intensity_type?: string | null
          notes?: string | null
          order_idx: number
          reps?: string | null
          rest_sec?: number | null
          set_configs?: Json | null
          sets?: number | null
          target_distance_m?: number | null
          target_duration_s?: number | null
          target_hr_bpm?: number | null
          target_rpe?: number | null
          target_rpes?: Json | null
        }
        Update: {
          day_id?: string
          exercise_id?: string | null
          free_text?: string | null
          id?: string
          intensity?: number | null
          intensity_type?: string | null
          notes?: string | null
          order_idx?: number
          reps?: string | null
          rest_sec?: number | null
          set_configs?: Json | null
          sets?: number | null
          target_distance_m?: number | null
          target_duration_s?: number | null
          target_hr_bpm?: number | null
          target_rpe?: number | null
          target_rpes?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "program_exercises_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      program_weeks: {
        Row: {
          block_id: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string | null
          program_id: string
          week_number: number
        }
        Insert: {
          block_id?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          program_id: string
          week_number: number
        }
        Update: {
          block_id?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          program_id?: string
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_weeks_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "program_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_weeks_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          client_id: string | null
          coach_id: string
          created_at: string
          description: string | null
          id: string
          is_template: boolean | null
          title: string
        }
        Insert: {
          client_id?: string | null
          coach_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_template?: boolean | null
          title: string
        }
        Update: {
          client_id?: string | null
          coach_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_template?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "programs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          count: number
          key: string
          window_start: string
        }
        Insert: {
          count?: number
          key: string
          window_start: string
        }
        Update: {
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      scheduled_workouts: {
        Row: {
          client_id: string
          completed_at: string | null
          day_id: string | null
          id: string
          program_id: string | null
          scheduled_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          client_id: string
          completed_at?: string | null
          day_id?: string | null
          id?: string
          program_id?: string | null
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          completed_at?: string | null
          day_id?: string | null
          id?: string
          program_id?: string | null
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_workouts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_workouts_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_workouts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      set_logs: {
        Row: {
          avg_hr: number | null
          distance_m: number | null
          duration_s: number | null
          estimated_1rm: number | null
          exercise_id: string
          id: string
          is_pr: boolean
          program_exercise_id: string | null
          reps: number | null
          rpe: number | null
          set_number: number | null
          updated_at: string
          weight: number | null
          workout_log_id: string
        }
        Insert: {
          avg_hr?: number | null
          distance_m?: number | null
          duration_s?: number | null
          estimated_1rm?: number | null
          exercise_id: string
          id?: string
          is_pr?: boolean
          program_exercise_id?: string | null
          reps?: number | null
          rpe?: number | null
          set_number?: number | null
          updated_at?: string
          weight?: number | null
          workout_log_id: string
        }
        Update: {
          avg_hr?: number | null
          distance_m?: number | null
          duration_s?: number | null
          estimated_1rm?: number | null
          exercise_id?: string
          id?: string
          is_pr?: boolean
          program_exercise_id?: string | null
          reps?: number | null
          rpe?: number | null
          set_number?: number | null
          updated_at?: string
          weight?: number | null
          workout_log_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "set_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_program_exercise_id_fkey"
            columns: ["program_exercise_id"]
            isOneToOne: false
            referencedRelation: "program_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_workout_log_id_fkey"
            columns: ["workout_log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          client_id: string
          coach_id: string
          id: string
          last_message_at: string | null
        }
        Insert: {
          client_id: string
          coach_id: string
          id?: string
          last_message_at?: string | null
        }
        Update: {
          client_id?: string
          coach_id?: string
          id?: string
          last_message_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "threads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "threads_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waist_measurements: {
        Row: {
          client_id: string
          id: string
          logged_at: string
          waist_cm: number
        }
        Insert: {
          client_id: string
          id?: string
          logged_at?: string
          waist_cm: number
        }
        Update: {
          client_id?: string
          id?: string
          logged_at?: string
          waist_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "waist_measurements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercise_notes: {
        Row: {
          notes: string
          program_exercise_id: string
          workout_log_id: string
        }
        Insert: {
          notes?: string
          program_exercise_id: string
          workout_log_id: string
        }
        Update: {
          notes?: string
          program_exercise_id?: string
          workout_log_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercise_notes_program_exercise_id_fkey"
            columns: ["program_exercise_id"]
            isOneToOne: false
            referencedRelation: "program_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercise_notes_workout_log_id_fkey"
            columns: ["workout_log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_logs: {
        Row: {
          client_id: string
          id: string
          logged_at: string
          notes: string | null
          scheduled_workout_id: string | null
          updated_at: string
        }
        Insert: {
          client_id: string
          id?: string
          logged_at?: string
          notes?: string | null
          scheduled_workout_id?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          id?: string
          logged_at?: string
          notes?: string | null
          scheduled_workout_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_logs_scheduled_workout_id_fkey"
            columns: ["scheduled_workout_id"]
            isOneToOne: false
            referencedRelation: "scheduled_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: {
          _token: string
        }
        Returns: undefined
      }
      admin_coach_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          full_name: string
          email: string
          subscription_tier: string
          co_brand_enabled: boolean
          co_brand_label: string
          active_clients: number
          pending_invitations: number
          last_sign_in_at: string
          created_at: string
        }[]
      }
      audit_write: {
        Args: {
          _event: string
          _target?: string
          _metadata?: Json
        }
        Returns: undefined
      }
      auth_user_by_email: {
        Args: {
          _email: string
        }
        Returns: {
          id: string
          last_sign_in_at: string
        }[]
      }
      can_access_meal_plan: {
        Args: {
          _plan: string
        }
        Returns: boolean
      }
      can_access_program: {
        Args: {
          _program: string
        }
        Returns: boolean
      }
      can_modify_meal_plan: {
        Args: {
          _plan: string
        }
        Returns: boolean
      }
      can_modify_program: {
        Args: {
          _program: string
        }
        Returns: boolean
      }
      cardio_bucket_for: {
        Args: {
          p_distance_m: number
          p_duration_s: number
        }
        Returns: string
      }
      coach_client_limit: {
        Args: {
          _coach: string
        }
        Returns: number
      }
      coach_dashboard: {
        Args: {
          _coach?: string
        }
        Returns: {
          client_id: string
          full_name: string
          avatar_url: string
          today_status: string
          today_workout_id: string
          unread_count: number
          last_pr_at: string
        }[]
      }
      copy_meal_plan: {
        Args: {
          _source: string
          _client: string
        }
        Returns: string
      }
      copy_program: {
        Args: {
          _source: string
          _client: string
        }
        Returns: string
      }
      custom_access_token_hook: {
        Args: {
          event: Json
        }
        Returns: Json
      }
      email_user_exists: {
        Args: {
          _email: string
        }
        Returns: boolean
      }
      gtrgm_compress: {
        Args: {
          "": unknown
        }
        Returns: unknown
      }
      gtrgm_decompress: {
        Args: {
          "": unknown
        }
        Returns: unknown
      }
      gtrgm_in: {
        Args: {
          "": unknown
        }
        Returns: unknown
      }
      gtrgm_options: {
        Args: {
          "": unknown
        }
        Returns: undefined
      }
      gtrgm_out: {
        Args: {
          "": unknown
        }
        Returns: unknown
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_client_of: {
        Args: {
          _coach: string
        }
        Returns: boolean
      }
      is_coach_of: {
        Args: {
          _client: string
        }
        Returns: boolean
      }
      log_client_error: {
        Args: {
          _message: string
          _stack?: string
          _url?: string
          _source?: string
          _user_agent?: string
        }
        Returns: undefined
      }
      my_pending_invitations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          coach_id: string
          coach_name: string
          token: string
          created_at: string
        }[]
      }
      one_rm_curve: {
        Args: {
          _client: string
          _exercise: string
          _days?: number
        }
        Returns: {
          day: string
          best_1rm: number
        }[]
      }
      recompute_cardio_bucket: {
        Args: {
          p_client: string
          p_exercise: string
          p_bucket: string
        }
        Returns: undefined
      }
      recompute_pr_bucket: {
        Args: {
          p_client: string
          p_exercise: string
          p_reps: number
        }
        Returns: undefined
      }
      rl_gc: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      rl_hit: {
        Args: {
          _key: string
          _max: number
          _window_seconds: number
        }
        Returns: boolean
      }
      rts_intensity: {
        Args: {
          p_reps: number
          p_rpe: number
        }
        Returns: number
      }
      schedule_program:
        | {
            Args: {
              _program: string
              _client: string
            }
            Returns: number
          }
        | {
            Args: {
              _program: string
              _client: string
              _start_date: string
            }
            Returns: number
          }
      set_limit: {
        Args: {
          "": number
        }
        Returns: number
      }
      show_limit: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      show_trgm: {
        Args: {
          "": string
        }
        Returns: string[]
      }
      upsert_workout_with_sets: {
        Args: {
          p_scheduled: Json
          p_workout: Json
          p_sets: Json
          p_deleted_set_ids?: string[]
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null
          avif_autodetection: boolean | null
          created_at: string | null
          file_size_limit: number | null
          id: string
          name: string
          owner: string | null
          owner_id: string | null
          public: boolean | null
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string | null
        }
        Insert: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id: string
          name: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string | null
        }
        Update: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id?: string
          name?: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string | null
        }
        Relationships: []
      }
      buckets_analytics: {
        Row: {
          created_at: string
          deleted_at: string | null
          format: string
          id: string
          name: string
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name?: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Relationships: []
      }
      buckets_vectors: {
        Row: {
          created_at: string
          id: string
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Relationships: []
      }
      iceberg_namespaces: {
        Row: {
          bucket_name: string
          catalog_id: string
          created_at: string
          id: string
          metadata: Json
          name: string
          updated_at: string
        }
        Insert: {
          bucket_name: string
          catalog_id: string
          created_at?: string
          id?: string
          metadata?: Json
          name: string
          updated_at?: string
        }
        Update: {
          bucket_name?: string
          catalog_id?: string
          created_at?: string
          id?: string
          metadata?: Json
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "iceberg_namespaces_catalog_id_fkey"
            columns: ["catalog_id"]
            isOneToOne: false
            referencedRelation: "buckets_analytics"
            referencedColumns: ["id"]
          },
        ]
      }
      iceberg_tables: {
        Row: {
          bucket_name: string
          catalog_id: string
          created_at: string
          id: string
          location: string
          name: string
          namespace_id: string
          remote_table_id: string | null
          shard_id: string | null
          shard_key: string | null
          updated_at: string
        }
        Insert: {
          bucket_name: string
          catalog_id: string
          created_at?: string
          id?: string
          location: string
          name: string
          namespace_id: string
          remote_table_id?: string | null
          shard_id?: string | null
          shard_key?: string | null
          updated_at?: string
        }
        Update: {
          bucket_name?: string
          catalog_id?: string
          created_at?: string
          id?: string
          location?: string
          name?: string
          namespace_id?: string
          remote_table_id?: string | null
          shard_id?: string | null
          shard_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "iceberg_tables_catalog_id_fkey"
            columns: ["catalog_id"]
            isOneToOne: false
            referencedRelation: "buckets_analytics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "iceberg_tables_namespace_id_fkey"
            columns: ["namespace_id"]
            isOneToOne: false
            referencedRelation: "iceberg_namespaces"
            referencedColumns: ["id"]
          },
        ]
      }
      migrations: {
        Row: {
          executed_at: string | null
          hash: string
          id: number
          name: string
        }
        Insert: {
          executed_at?: string | null
          hash: string
          id: number
          name: string
        }
        Update: {
          executed_at?: string | null
          hash?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      objects: {
        Row: {
          bucket_id: string | null
          created_at: string | null
          id: string
          last_accessed_at: string | null
          metadata: Json | null
          name: string | null
          owner: string | null
          owner_id: string | null
          path_tokens: string[] | null
          updated_at: string | null
          user_metadata: Json | null
          version: string | null
        }
        Insert: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Update: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objects_bucketId_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          in_progress_size: number
          key: string
          metadata: Json | null
          owner_id: string | null
          upload_signature: string
          user_metadata: Json | null
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          id: string
          in_progress_size?: number
          key: string
          metadata?: Json | null
          owner_id?: string | null
          upload_signature: string
          user_metadata?: Json | null
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          in_progress_size?: number
          key?: string
          metadata?: Json | null
          owner_id?: string | null
          upload_signature?: string
          user_metadata?: Json | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_bucket_id_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads_parts: {
        Row: {
          bucket_id: string
          created_at: string
          etag: string
          id: string
          key: string
          owner_id: string | null
          part_number: number
          size: number
          upload_id: string
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          etag: string
          id?: string
          key: string
          owner_id?: string | null
          part_number: number
          size?: number
          upload_id: string
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          etag?: string
          id?: string
          key?: string
          owner_id?: string | null
          part_number?: number
          size?: number
          upload_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_parts_bucket_id_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "s3_multipart_uploads_parts_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "s3_multipart_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      vector_indexes: {
        Row: {
          bucket_id: string
          created_at: string
          data_type: string
          dimension: number
          distance_metric: string
          id: string
          metadata_configuration: Json | null
          name: string
          updated_at: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          data_type: string
          dimension: number
          distance_metric: string
          id?: string
          metadata_configuration?: Json | null
          name: string
          updated_at?: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          data_type?: string
          dimension?: number
          distance_metric?: string
          id?: string
          metadata_configuration?: Json | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vector_indexes_bucket_id_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets_vectors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      allow_any_operation: {
        Args: {
          expected_operations: string[]
        }
        Returns: boolean
      }
      allow_only_operation: {
        Args: {
          expected_operation: string
        }
        Returns: boolean
      }
      can_insert_object: {
        Args: {
          bucketid: string
          name: string
          owner: string
          metadata: Json
        }
        Returns: undefined
      }
      extension: {
        Args: {
          name: string
        }
        Returns: string
      }
      filename: {
        Args: {
          name: string
        }
        Returns: string
      }
      foldername: {
        Args: {
          name: string
        }
        Returns: string[]
      }
      get_common_prefix: {
        Args: {
          p_key: string
          p_prefix: string
          p_delimiter: string
        }
        Returns: string
      }
      get_size_by_bucket: {
        Args: Record<PropertyKey, never>
        Returns: {
          size: number
          bucket_id: string
        }[]
      }
      list_multipart_uploads_with_delimiter: {
        Args: {
          bucket_id: string
          prefix_param: string
          delimiter_param: string
          max_keys?: number
          next_key_token?: string
          next_upload_token?: string
        }
        Returns: {
          key: string
          id: string
          created_at: string
        }[]
      }
      list_objects_with_delimiter: {
        Args: {
          _bucket_id: string
          prefix_param: string
          delimiter_param: string
          max_keys?: number
          start_after?: string
          next_token?: string
          sort_order?: string
        }
        Returns: {
          name: string
          id: string
          metadata: Json
          updated_at: string
          created_at: string
          last_accessed_at: string
        }[]
      }
      operation: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      search: {
        Args: {
          prefix: string
          bucketname: string
          limits?: number
          levels?: number
          offsets?: number
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          name: string
          id: string
          updated_at: string
          created_at: string
          last_accessed_at: string
          metadata: Json
        }[]
      }
      search_by_timestamp: {
        Args: {
          p_prefix: string
          p_bucket_id: string
          p_limit: number
          p_level: number
          p_start_after: string
          p_sort_order: string
          p_sort_column: string
          p_sort_column_after: string
        }
        Returns: {
          key: string
          name: string
          id: string
          updated_at: string
          created_at: string
          last_accessed_at: string
          metadata: Json
        }[]
      }
      search_v2: {
        Args: {
          prefix: string
          bucket_name: string
          limits?: number
          levels?: number
          start_after?: string
          sort_order?: string
          sort_column?: string
          sort_column_after?: string
        }
        Returns: {
          key: string
          name: string
          id: string
          updated_at: string
          created_at: string
          last_accessed_at: string
          metadata: Json
        }[]
      }
    }
    Enums: {
      buckettype: "STANDARD" | "ANALYTICS" | "VECTOR"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

