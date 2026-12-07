import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { order_id, image_url } = await req.json();

    if (!order_id || !image_url) {
      return new Response(
        JSON.stringify({ error: "order_id and image_url are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const REPLICATE_API_TOKEN = Deno.env.get("REPLICATE_API_TOKEN");
    if (!REPLICATE_API_TOKEN) {
      throw new Error("REPLICATE_API_TOKEN not configured");
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const webhookUrl = `${SUPABASE_URL}/functions/v1/replicate-webhook?order_id=${order_id}`;

    console.log(`Submitting 8x Clarity Upscaler for order ${order_id} with webhook...`);

    // Submit to Replicate with webhook — no polling needed
    const createRes = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        version: "dfad41707589d68ecdccd1dfa600d55a208f9310748e44bfe35b4a6291453d5e",
        input: {
          image: image_url,
          scale_factor: 6,
          creativity: 0.15,
          resemblance: 1.0,
          dynamic: 6,
          hdr: 0,
          sharpen: 0,
        },
        webhook: webhookUrl,
        webhook_events_filter: ["completed"],
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      console.error("Replicate error:", createRes.status, errText);
      throw new Error(`Replicate error: ${createRes.status}`);
    }

    const prediction = await createRes.json();
    console.log(`Upscale prediction submitted: ${prediction.id}, order: ${order_id}`);

    return new Response(
      JSON.stringify({ success: true, prediction_id: prediction.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Upscale portrait error:", err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
