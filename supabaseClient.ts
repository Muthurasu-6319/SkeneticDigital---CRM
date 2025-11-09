import { createClient } from '@supabase/supabase-js';

// --- IMPORTANT ---
// Replace these placeholders with your actual Supabase project URL and Anon Key.
// You can find these in your Supabase project settings under "API".
const supabaseUrl = 'https://pjumwurlmzzgpsseheir.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqdW13dXJsbXp6Z3Bzc2VoZWlyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0MzE1ODEsImV4cCI6MjA3ODAwNzU4MX0.B4zRNksv80anB_UkmEDeqVgX5mK3OY9D7Zg8juqn0AA';

export const isSupabaseConfigured = 
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('<your-project-id>') &&
  !supabaseAnonKey.includes('<your-anon-key>');

// The client will be null if the configuration is missing.
// The App.tsx component will handle this case and show a message.
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;
