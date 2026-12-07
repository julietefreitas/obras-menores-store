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

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Enhancing face for order ${order_id}, image: ${image_url.substring(0, 80)}...`);

    // Use the image URL directly instead of downloading and converting to base64
    // This avoids memory limits on edge functions
    const imgUrl = image_url;

    const enhancePrompt = `ENHANCE THIS IMAGE — FACE SHARPNESS AND DETAIL ONLY.

CRITICAL RULES:
1. DO NOT change the composition, pose, clothing, background, colors, lighting, or any artistic element.
2. ONLY improve the SHARPNESS, CLARITY, and DETAIL of the animal's face/head area.
3. Make the fur texture crisp and detailed — every individual strand should be visible.
4. Sharpen the eyes so they have clear, bright reflections and defined iris detail.
5. Enhance the nose texture and whisker definition.
6. Keep the rest of the image EXACTLY as it is — do not repaint or alter anything outside the face region.
7. The result should look like the same exact image but with the face area captured by a higher-resolution camera.
8. Maintain the EXACT same art style, costume, background, and overall composition.
9. Output at the HIGHEST resolution possible.

This is a face enhancement pass ONLY — not a re-generation. The image must remain identical except for improved facial sharpness.`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-image-preview",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: enhancePrompt },
              { type: "image_url", image_url: { url: imgUrl } },
            ],
          },
        ],
        modalities: ["image", "text"],
        temperature: 0.2,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errorText);

      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "Muitas requisições. Tente novamente em alguns segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Falha ao melhorar imagem" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const enhancedImage = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!enhancedImage) {
      console.error("No image in AI response:", JSON.stringify(aiData).substring(0, 500));
      return new Response(
        JSON.stringify({ error: "IA não retornou uma imagem melhorada" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Upload enhanced image to storage
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let imageToUpload: Uint8Array;
    if (enhancedImage.startsWith("data:")) {
      const base64Data = enhancedImage.replace(/^data:image\/\w+;base64,/, "");
      imageToUpload = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
    } else {
      imageToUpload = Uint8Array.from(atob(enhancedImage), (c) => c.charCodeAt(0));
    }

    const fileName = `portrait-enhanced-${order_id}.png`;
    const { error: uploadError } = await supabase.storage
      .from("generated-portraits")
      .upload(fileName, imageToUpload, { contentType: "image/png", upsert: true });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error("Failed to upload enhanced image");
    }

    const { data: urlData } = await supabase.storage
      .from("generated-portraits")
      .createSignedUrl(fileName, 315360000);

    const signedUrl = urlData?.signedUrl ?? null;

    // If order has NOT been upscaled yet, update image_url directly
    // If order HAS been upscaled, update original_image_url so the next upscale uses the enhanced version
    const { data: currentOrder } = await supabase
      .from("orders")
      .select("original_image_url, image_url, upscaled")
      .eq("id", order_id)
      .single();

    const updateFields: Record<string, unknown> = {};
    if (currentOrder?.upscaled) {
      // Already upscaled: replace original, keep HD as-is (user can re-upscale later)
      updateFields.original_image_url = signedUrl;
    } else {
      // Not upscaled: replace main image and save previous as original
      updateFields.original_image_url = currentOrder?.image_url || null;
      updateFields.image_url = signedUrl;
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update(updateFields)
      .eq("id", order_id);

    if (updateError) {
      console.error("Order update error:", updateError);
      throw new Error("Failed to update order");
    }

    console.log(`✅ Face enhanced for order ${order_id}: ${fileName}`);

    return new Response(
      JSON.stringify({ success: true, image_url: signedUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Enhance face error:", err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
