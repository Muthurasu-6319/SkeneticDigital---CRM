import React, { useState, useEffect } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import LoginPage from './pages/LoginPage';
import MainLayout from './components/layout/MainLayout';

const SupabaseConfigMessage: React.FC = () => (
  <div className="flex h-screen items-center justify-center bg-yellow-50 text-yellow-800 p-8">
    <div className="text-center max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">Project Configuration Needed</h1>
      <p className="text-lg mb-6">
        To run this application, you need to provide your Supabase Project URL and Anon Key.
      </p>
      <div className="bg-gray-800 text-left text-white p-6 rounded-lg shadow-lg font-mono text-sm inline-block">
        <p className="mb-2">1. Open the file: <code className="text-green-400 bg-gray-700 px-2 py-1 rounded">supabaseClient.ts</code></p>
        <p>2. Replace the placeholder values for <code className="text-green-400 bg-gray-700 px-2 py-1 rounded">supabaseUrl</code> and <code className="text-green-400 bg-gray-700 px-2 py-1 rounded">supabaseAnonKey</code> with your actual credentials from your Supabase project dashboard.</p>
      </div>
      <p className="mt-6 text-md">The application will automatically reload once you save the changes.</p>
    </div>
  </div>
);

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  if (!isSupabaseConfigured) {
    return <SupabaseConfigMessage />;
  }

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase!.auth.getSession();
      setSession(session);
      setLoading(false);
    };
    
    getSession();

    const { data: { subscription } } = supabase!.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  
  if (!session) {
    return <LoginPage />;
  }

  return <MainLayout />;
}

export default App;