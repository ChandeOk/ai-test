import { createClient } from '@supabase/supabase-js';

// Убедитесь что у вас есть переменные окружения:
// NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
// NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

const supabaseUrl = 'https://cgzgyagmhdhaofebfbgu.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNnemd5YWdtaGRoYW9mZWJmYmd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ1NzIwMzYsImV4cCI6MjA3MDE0ODAzNn0.nEGGS6emnoZdQbeCAseFEA5a0-4cy6lMFSZBgsPWnn4';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Типы для базы данных
export interface Database {
  public: {
    Tables: {
      tables: {
        Row: {
          id: string;
          number: number;
          capacity: number;
          status: 'available' | 'occupied' | 'reserved';
          position_x: number | null;
          position_y: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          number: number;
          capacity: number;
          status?: 'available' | 'occupied' | 'reserved';
          position_x?: number | null;
          position_y?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          number?: number;
          capacity?: number;
          status?: 'available' | 'occupied' | 'reserved';
          position_x?: number | null;
          position_y?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      reservations: {
        Row: {
          id: string;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          reservation_time: string;
          special_requests: string | null;
          table_id: string | null;
          status: 'confirmed' | 'seated' | 'cancelled' | 'completed';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          reservation_time: string;
          special_requests?: string | null;
          table_id?: string | null;
          status?: 'confirmed' | 'seated' | 'cancelled' | 'completed';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          guest_name?: string;
          guest_phone?: string;
          party_size?: number;
          reservation_time?: string;
          special_requests?: string | null;
          table_id?: string | null;
          status?: 'confirmed' | 'seated' | 'cancelled' | 'completed';
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
