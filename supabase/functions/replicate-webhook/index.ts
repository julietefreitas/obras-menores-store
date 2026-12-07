import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get("order_id");

    if (!orderId) {
      return new Response(JSON.stringify({ error: "order_id required" }), { status: 400 });
    }

    const payload = await req.json();
    console.log(`Replicate webhook received for order ${orderId}, status: ${payload.status}`);

    if (payload.status !== "succeeded" || !payload.output) {
      console.error("Upscale failed or incomplete:", payload.status, payload.error);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    // output can be a string or array depending on the model
    const upscaledUrl: string = Array.isArray(payload.output) ? payload.output[0] : payload.output;
    console.log("Downloading upscaled image from:", String(upscaledUrl).substring(0, 80));

    // Download upscaled image from Replicate
    const dlRes = await fetch(upscaledUrl);
    if (!dlRes.ok) throw new Error(`Failed to download: ${dlRes.status}`);
    const buf = await dlRes.arrayBuffer();
    const imageData = new Uint8Array(buf);
    const contentType = dlRes.headers.get("content-type") || "image/png";

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch current order to save original image URL
    const { data: currentOrder } = await supabase
      .from("orders")
      .select("image_url, original_image_url")
      .eq("id", orderId)
      .single();

    const originalUrl = currentOrder?.original_image_url || currentOrder?.image_url || null;

    // Upload high-res version to storage
    const fileName = `portrait-hires-${orderId}.png`;
    const { error: uploadError } = await supabase.storage
      .from("generated-portraits")
      .upload(fileName, imageData, { contentType, upsert: true });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error("Failed to upload upscaled image");
    }

    const { data: urlData } = await supabase.storage
      .from("generated-portraits")
      .createSignedUrl(fileName, 315360000);

    // Update order with high-res image URL, preserve original, and mark as upscaled
    const { error: updateError } = await supabase
      .from("orders")
      .update({ image_url: urlData?.signedUrl ?? null, original_image_url: originalUrl, upscaled: true })
      .eq("id", orderId);

    if (updateError) {
      console.error("Order update error:", updateError);
      throw new Error("Failed to update order");
    }

    console.log(`✅ Order ${orderId} updated with 8x high-res image: ${fileName}`);

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error("Replicate webhook error:", err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
