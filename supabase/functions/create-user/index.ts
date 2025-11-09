// supabase/functions/create-user/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Server configuration error: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    }
    
    // Get the camelCase data from the frontend
    const { email, password, username, mobile, gpay, bankDetails, bloodGroup, role, permissions } = await req.json();

    if (!email || !password || !username) {
      throw new Error("Email, password, and username are required.");
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true,
    });

    if (authError) throw new Error(`Auth Error: ${authError.message}`);
    
    const user = authData.user;
    if (!user) throw new Error("Auth user could not be created.");
    
    // THIS IS THE FIX:
    // Create a new object with snake_case keys for the database
    const profileData = {
      user_id: user.id,
      email: email,
      username: username,
      mobile: mobile,
      gpay: gpay,
      bank_details: bankDetails,  // <-- Convert camelCase to snake_case
      blood_group: bloodGroup,    // <-- Convert camelCase to snake_case
      role: role,
      permissions: permissions,
    };

    // Insert the snake_case object into the database
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert(profileData); // Use the new snake_case object

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      throw new Error(`Profile Error: ${profileError.message}`);
    }

    return new Response(JSON.stringify({ message: 'User created successfully!' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
})