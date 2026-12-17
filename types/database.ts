import type { AccentId, AppLanguage, ThemeMode } from './preferences';
import type { BodyPartId, WorkoutVisibility } from './workout';

// Row types are `type` aliases on purpose: supabase-js GenericTable requires
// `Row extends Record<string, unknown>`, and interfaces lack implicit index
// signatures, which silently resolves every query to `never`.
export type ProfileRow = {
  id: string;
  username: string | null;
  display_name: string | null;
  preferred_language: AppLanguage;
  preferred_theme_mode: ThemeMode;
  preferred_accent: AccentId;
  created_at: string;
  updated_at: string;
};

export type CustomWeightUnitRow = {
  id: string;
  user_id: string;
  name: string;
  mass_kg: number;
  created_at: string;
  updated_at: string;
};

export type WorkoutRow = {
  id: string;
  user_id: string;
  title: string;
  body_parts: BodyPartId[];
  visibility: WorkoutVisibility;
  started_at: string;
  completed_at: string | null;
  updated_at: string;
  note: string | null;
  photo_path: string | null;
};

export type WorkoutExerciseRow = {
  id: string;
  workout_id: string;
  name: string;
  body_part: BodyPartId;
  rest_seconds: number;
  sort_order: number;
  note?: string | null;
};

export type WorkoutSetRow = {
  id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  completed: boolean;
  sort_order: number;
  rpe?: number | null;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          preferred_language?: AppLanguage;
          preferred_theme_mode?: ThemeMode;
          preferred_accent?: AccentId;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string | null;
          display_name?: string | null;
          preferred_language?: AppLanguage;
          preferred_theme_mode?: ThemeMode;
          preferred_accent?: AccentId;
          updated_at?: string;
        };
        Relationships: [];
      };
      custom_weight_units: {
        Row: CustomWeightUnitRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          mass_kg: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          mass_kg?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      workouts: {
        Row: WorkoutRow;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body_parts?: BodyPartId[];
          visibility?: WorkoutVisibility;
          started_at?: string;
          completed_at?: string | null;
          updated_at?: string;
          note?: string | null;
          photo_path?: string | null;
        };
        Update: {
          title?: string;
          body_parts?: BodyPartId[];
          visibility?: WorkoutVisibility;
          completed_at?: string | null;
          updated_at?: string;
          note?: string | null;
          photo_path?: string | null;
        };
        Relationships: [];
      };
      workout_exercises: {
        Row: WorkoutExerciseRow;
        Insert: {
          id?: string;
          workout_id: string;
          name: string;
          body_part: BodyPartId;
          rest_seconds?: number;
          sort_order?: number;
          note?: string | null;
        };
        Update: {
          name?: string;
          body_part?: BodyPartId;
          rest_seconds?: number;
          sort_order?: number;
          note?: string | null;
        };
        Relationships: [];
      };
      workout_sets: {
        Row: WorkoutSetRow;
        Insert: {
          id?: string;
          exercise_id: string;
          weight_kg: number;
          reps: number;
          completed?: boolean;
          sort_order?: number;
          rpe?: number | null;
        };
        Update: {
          weight_kg?: number;
          reps?: number;
          completed?: boolean;
          sort_order?: number;
          rpe?: number | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}