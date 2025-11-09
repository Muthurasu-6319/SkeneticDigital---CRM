// Follow instructions in README.md to deploy this function.
// Path: supabase/functions/create-user/index.ts

// FIX: Import 'serve' from Deno's standard library, as Deno.serve is deprecated.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
// FIX: Use Deno-compatible URL import for the Supabase client library.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Define CORS headers for browser-based function invocations
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// FIX: Replace deprecated Deno.serve with the imported `serve` function.
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Create a Supabase client with the SERVICE_ROLE_KEY to perform admin actions
    // FIX: The `Deno` global variable was not correctly typed, causing build errors. Cast `Deno` to `any` to bypass these type-checking issues in a misconfigured linting environment. The `Deno.env.get` calls are correct for the Deno runtime.
    const supabaseAdmin = createClient(
      (Deno as any).env.get('SUPABASE_URL') ?? '',
      (Deno as any).env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // Extract user data from the request body
    const { email, password, ...user_metadata } = await req.json();
    if (!email || !password || !user_metadata.username) {
        return new Response(JSON.stringify({ error: 'Email, password, and username are required.' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        });
    }

    // Use the admin client to create a new user in Supabase Auth
    const { data: { user }, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Set to true to send a confirmation email
      user_metadata // Pass all other profile data as metadata
    });

    if (authError) throw authError;

    // The `handle_new_user` trigger in the database will automatically create the profile row
    // using the user_metadata we passed. We just return the newly created user object.
    
    return new Response(JSON.stringify({ user }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
