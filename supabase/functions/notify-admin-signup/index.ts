import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { user_id, user_email, username, department, zone } = await req.json()

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get admin email (hardcoded for now)
    const ADMIN_EMAIL = 'admin@tickettide.com' // Change this to your admin email

    // Get admin user details
    const { data: adminUser } = await supabaseClient
      .from('profiles')
      .select('id, email')
      .eq('department', 'admin')
      .eq('is_approved', true)
      .single()

    if (!adminUser) {
      throw new Error('No admin user found')
    }

    // Create approval token (simple hash for now)
    const approvalToken = btoa(`${user_id}:${Date.now()}`)
    
    // Store approval token temporarily (you might want to use a proper token table)
    const { error: tokenError } = await supabaseClient
      .from('profiles')
      .update({ 
        // We'll use a temporary field or create a separate table for tokens
        // For now, we'll encode the token in the approval_by field temporarily
        approved_by: user_id // This will be overwritten when actually approved
      })
      .eq('id', user_id)

    if (tokenError) {
      throw new Error('Failed to create approval token')
    }

    // Create approval URL
    const approvalUrl = `${req.headers.get('origin')}/approve-user?token=${approvalToken}&user_id=${user_id}`

    // Email content
    const emailContent = `
      <h2>New User Registration Request</h2>
      <p>A new user has registered and requires your approval:</p>
      
      <table style="border-collapse: collapse; width: 100%; margin: 20px 0;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Username:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${username}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Email:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${user_email}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Department:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${department}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Zone:</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${zone}</td>
        </tr>
      </table>

      <p>To approve this user, click the link below:</p>
      <a href="${approvalUrl}" style="background-color: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 10px 0;">
        Approve User
      </a>

      <p>If you do not approve this user, they will not be able to access the system.</p>
      
      <p>Best regards,<br>TicketTide System</p>
    `

    // Send email using Supabase's built-in email service
    const { error: emailError } = await supabaseClient.auth.admin.sendRawEmail({
      to: ADMIN_EMAIL,
      subject: 'New User Registration - Approval Required',
      html: emailContent,
    })

    if (emailError) {
      console.error('Email error:', emailError)
      // Fallback: you might want to use a different email service like SendGrid
      throw new Error('Failed to send email notification')
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Admin notification sent successfully' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400 
      }
    )
  }
})
