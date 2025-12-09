import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { KEFIR_KNOWLEDGE } from "./knowledgeBase.ts";

declare const Deno: any;

// Environment variables (Fallback)
const ENV_LINE_TOKEN = Deno.env.get("LINE_CHANNEL_ACCESS_TOKEN");
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Initialize Clients
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// --- Tools Definition (JSON Schema for REST API) ---
const tools = [{
  function_declarations: [
    {
      name: "escalate",
      description: "Escalate the conversation to a human agent when the user is angry, confused, or explicitly asks for a human.",
      parameters: {
        type: "OBJECT",
        properties: {
          reason: { type: "STRING", description: "The reason for escalation" }
        },
        required: ["reason"]
      }
    },
    {
      name: "check_stock",
      description: "Check if a specific flavor of yogurt is in stock.",
      parameters: {
        type: "OBJECT",
        properties: {
          flavor: { type: "STRING", description: "The flavor to check (e.g., strawberry, plain)" }
        },
        required: ["flavor"]
      }
    }
  ]
}];

// --- Mock Stock Function ---
function mockCheckStock(flavor: string): string {
  const f = flavor ? flavor.toLowerCase() : "";
  if (f.includes('strawberry')) return "Strawberry is currently OUT OF STOCK.";
  if (f.includes('plain')) return "Plain Kefir is IN STOCK.";
  if (f.includes('blueberry')) return "Blueberry is IN STOCK.";
  return `I'll have to check the back for ${flavor || "that flavor"}.`;
}

// --- REST API Helper ---
async function callGemini(apiKey: string, contents: any[], systemInstruction: string) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const body = {
        contents: contents,
        system_instruction: { parts: [{ text: systemInstruction }] },
        tools: tools
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const txt = await response.text();
        throw new Error(`Gemini API Error: ${response.status} ${txt}`);
    }

    return response.json();
}

// --- Helper: Fetch Config ---
async function getBotConfig() {
  try {
    const { data } = await supabase
      .from('bot_config')
      .select('*')
      .eq('id', 1)
      .single();
    
    if (data) {
      return {
        systemInstruction: data.system_instruction || KEFIR_KNOWLEDGE,
        lineAccessToken: data.line_channel_access_token || ENV_LINE_TOKEN,
      };
    }
  } catch (e) {
    console.error("Failed to fetch bot_config:", e);
  }
  return {
    systemInstruction: KEFIR_KNOWLEDGE,
    lineAccessToken: ENV_LINE_TOKEN
  };
}

// --- Main Handler ---

serve(async (req) => {
  try {
    const body = await req.text();
    let parsedBody;
    try {
      parsedBody = JSON.parse(body);
    } catch (e) {
      return new Response("Invalid JSON", { status: 400 });
    }

    const events = parsedBody.events;

    if (!events || events.length === 0) {
      return new Response("OK", { status: 200 });
    }

    // Fetch Config (Token + Instructions)
    const { systemInstruction, lineAccessToken } = await getBotConfig();

    if (!lineAccessToken) {
        console.error("Missing LINE Channel Access Token. Check Database or Env Vars.");
        return new Response("Config Error", { status: 500 });
    }

    for (const event of events) {
      if (event.type !== "message" || event.message.type !== "text") continue;

      const userId = event.source.userId;
      const userMessage = event.message.text;
      const replyToken = event.replyToken;

      // 2. Get or Create Session
      let { data: session } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("line_user_id", userId)
        .single();

      if (!session) {
        const { data: newSession, error } = await supabase
          .from("chat_sessions")
          .insert({ line_user_id: userId, display_name: "Guest" })
          .select()
          .single();
        if (error) {
          console.error("Error creating session:", error);
          continue;
        }
        session = newSession;
      }

      // 3. Check Mode
      if (session.is_human_mode) {
        await supabase.from("messages").insert({
            session_id: session.id,
            sender_type: "user",
            content: userMessage,
        });
        await supabase.from("chat_sessions").update({ last_message_at: new Date().toISOString() }).eq("id", session.id);
        continue; 
      }

      // 4. Fetch Conversation History (Context)
      const { data: historyData } = await supabase
        .from("messages")
        .select("sender_type, content")
        .eq("session_id", session.id)
        .order("created_at", { ascending: false })
        .limit(10);
      
      const previousMessages = historyData ? historyData.reverse() : [];

      // 5. Store Current User Message
      await supabase.from("messages").insert({
        session_id: session.id,
        sender_type: "user",
        content: userMessage,
      });

      // 6. Build Context for Gemini
      const historyContents = previousMessages
        .filter((msg: any) => msg.content && msg.content.trim() !== "")
        .map((msg: any) => ({
          role: msg.sender_type === 'user' ? 'user' : 'model', 
          parts: [{ text: msg.content }]
        }));

      const geminiContents = [
        ...historyContents,
        { role: 'user', parts: [{ text: userMessage }] }
      ];

      // 7. Call Gemini (REST)
      let finalReplyText = "";
      try {
        const responseData = await callGemini(GEMINI_API_KEY, geminiContents, systemInstruction);
        const candidate = responseData.candidates?.[0];
        const parts = candidate?.content?.parts || [];
        
        // Handle Function Calls
        // REST API returns functionCall object inside parts
        const functionCallPart = parts.find((p: any) => p.functionCall);

        if (functionCallPart) {
            const call = functionCallPart.functionCall;
            if (call.name === "escalate") {
               await supabase.from("chat_sessions").update({ is_human_mode: true }).eq("id", session.id);
               finalReplyText = "I have notified our human specialist. They will be with you shortly.";
            } else if (call.name === "check_stock") {
               const flavor = call.args["flavor"];
               finalReplyText = mockCheckStock(flavor);
            }
        } else {
            finalReplyText = parts.find((p: any) => p.text)?.text || "I'm not sure I understood that.";
        }
      } catch(e: any) {
        console.error("Gemini Error", e);
        finalReplyText = "I'm having trouble thinking right now. Please try again later.";
      }

      // 9. Store AI Message & Reply
      if (finalReplyText) {
        await supabase.from("messages").insert({
          session_id: session.id,
          sender_type: "ai",
          content: finalReplyText,
        });

        await supabase.from("chat_sessions").update({ last_message_at: new Date().toISOString() }).eq("id", session.id);

        // Reply via LINE API
        await fetch("https://api.line.me/v2/bot/message/reply", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${lineAccessToken}`,
          },
          body: JSON.stringify({
            replyToken: replyToken,
            messages: [{ type: "text", text: finalReplyText }],
          }),
        });
      }
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    console.error("Webhook Error:", err);
    return new Response("Error", { status: 500 });
  }
});