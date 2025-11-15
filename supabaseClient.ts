// src/supabaseClient.ts

import { createClient } from '@supabase/supabase-js';

// MUKKIYAMANA MAATRAM: URL and Key-ah .env la irunthu edukkuthu
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if the credentials are provided
export const isSupabaseConfigured = supabaseUrl && supabaseAnonKey;

// Create a single supabase client instance if configured
export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;

// PUDHIYA EXPORT: Namma 'createClient' function ah yum export panrom
export { createClient };