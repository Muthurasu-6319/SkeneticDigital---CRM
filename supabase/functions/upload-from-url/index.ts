// supabase/functions/upload-from-url/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.0.0'
import { corsHeaders } from '../_shared/cors.ts'

serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { imageUrl, filePath } = await req.json()
    if (!imageUrl || !filePath) {
      throw new Error('Missing required parameters: imageUrl and filePath')
    }

    // Fetch the image from the provided URL
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error(`Failed to fetch image. Status: ${imageResponse.status}`)
    }
    const imageBlob = await imageResponse.blob()

    // Create a Supabase client with the Service Role Key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Upload the image blob to Supabase Storage
    const { data, error } = await supabaseAdmin.storage
      .from('assets')
      .upload(filePath, imageBlob, {
        contentType: imageBlob.type,
        upsert: true,
      })

    if (error) {
      throw error
    }

    // Return the path of the uploaded file
    return new Response(JSON.stringify({ path: data.path }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})