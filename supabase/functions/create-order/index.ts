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
    const formData = await req.formData();
    const email = formData.get("email") as string;
    const size = formData.get("selected_size") as string;
    const frameColor = formData.get("selected_frame") as string;
    const imageUrl = formData.get("image_url") as string | null;
    const imageFile = formData.get("image") as File | null;
    const mode = (formData.get("mode") as string) || "pet";
    const originalImageUrl = formData.get("original_image_url") as string | null;

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!imageUrl && !imageFile) {
      return new Response(JSON.stringify({ error: "Image URL or image file is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    let finalImageUrl = imageUrl;

    if (finalImageUrl && finalImageUrl.startsWith("data:")) {
      const base64Data = finalImageUrl.replace(/^data:image\/\w+;base64,/, "");
      const binaryData = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const fileName = `renaissance-${crypto.randomUUID()}.png`;
      const { error: uploadError } = await supabase.storage
        .from("generated-portraits")
        .upload(fileName, binaryData, { contentType: "image/png" });

      if (uploadError) {
        return new Response(JSON.stringify({ error: "Failed to upload image" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: urlData } = await supabase.storage.from("generated-portraits").createSignedUrl(fileName, 315360000);
      finalImageUrl = urlData?.signedUrl ?? null;
    } else if (!finalImageUrl && imageFile) {
      const ext = imageFile.name?.split(".").pop() || "jpg";
      const fileName = `${crypto.randomUUID()}.${ext}`;
      const arrayBuffer = await imageFile.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from("generated-portraits")
        .upload(fileName, arrayBuffer, { contentType: imageFile.type || "image/jpeg" });

      if (uploadError) {
        return new Response(JSON.stringify({ error: "Failed to upload image" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: urlData } = await supabase.storage.from("generated-portraits").createSignedUrl(fileName, 315360000);
      finalImageUrl = urlData?.signedUrl ?? null;
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        email,
        image_url: finalImageUrl!,
        original_image_url: originalImageUrl || null,
        size: size || "30×40cm",
        frame_color: frameColor || "Tabaco",
        status: "created",
        metadata: { mode },
      })
      .select()
      .single();

    if (orderError) {
      return new Response(JSON.stringify({ error: "Failed to create order" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: analyticsError } = await supabase.from("analytics_events").insert({
      event_name: "order_created",
      metadata: {
        order_id: order.id,
        size: order.size,
        frame_color: order.frame_color,
        mode,
      },
    });

    if (analyticsError) {
      console.warn("Analytics order_created insert failed:", analyticsError.message);
    }

    return new Response(JSON.stringify({ order_id: order.id, image_url: finalImageUrl }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
