import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: any;

const ENV_LINE_TOKEN = Deno.env.get("LINE_CHANNEL_ACCESS_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } });
  }

  try {
    const { sessionId, text } = await req.json();

    // 1. Get LINE User ID
    const { data: session, error } = await supabase
      .from("chat_sessions")
      .select("line_user_id")
      .eq("id", sessionId)
      .single();

    if (error || !session) throw new Error("Session not found");

    // 1b. CHECK FOR TEST USER
    // If this is a test user, we skip the LINE API call and just save the message to DB.
    if (session.line_user_id.startsWith("test_")) {
        console.log("Test user detected, skipping LINE API call.");
    } else {
        // 0. Fetch Config for Token only if real user
        const { data: config } = await supabase.from('bot_config').select('line_channel_access_token').eq('id', 1).single();
        const token = config?.line_channel_access_token || ENV_LINE_TOKEN;

        if (!token) {
            throw new Error("Missing LINE Channel Access Token in Settings or Env.");
        }

        // 2. Send Push Message to LINE
        const lineRes = await fetch("https://api.line.me/v2/bot/message/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            to: session.line_user_id,
            messages: [{ type: "text", text: text }],
          }),
        });

        if (!lineRes.ok) {
            const txt = await lineRes.text();
            throw new Error(`LINE API Error: ${txt}`);
        }
    }

    // 3. Store Admin Message in DB
    await supabase.from("messages").insert({
      session_id: sessionId,
      sender_type: "admin",
      content: text,
    });

    // 4. Update Session Timestamp
    await supabase
      .from("chat_sessions")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", sessionId);

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json", 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", 'Access-Control-Allow-Origin': '*' },
    });
  }
});