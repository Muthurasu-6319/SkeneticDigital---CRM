// supabase/functions/send-email/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
// Intha line ippo correct ah work aaganum, because namma file ah sariya vechit_om
import { corsHeaders } from '../_shared/cors.ts' 

import sgMail from 'npm:@sendgrid/mail'

serve(async (req) => {
  // Handle the preflight CORS request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY')
    if (!SENDGRID_API_KEY) {
      throw new Error('SENDGRID_API_KEY is not set in environment variables.')
    }
    sgMail.setApiKey(SENDGRID_API_KEY)

    const { to, from, subject, html } = await req.json()

    if (!to || !from || !subject || !html) {
      throw new Error('Missing required fields: to, from, subject, html')
    }

    const msg = { to, from, subject, html }

    await sgMail.send(msg)

    return new Response(JSON.stringify({ message: 'Email sent successfully!' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    console.error('Error in function:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})