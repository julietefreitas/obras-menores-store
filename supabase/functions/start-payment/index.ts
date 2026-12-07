import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const YAMPI_CHECKOUT_LINKS: Record<string, Record<string, string>> = {
  "15×20cm": {
    Tabaco: "https://pets-reais.pay.yampi.com.br/r/MMBHDCGFAL",
    Branco: "https://pets-reais.pay.yampi.com.br/r/6O1T35GYMP",
    Preto: "https://pets-reais.pay.yampi.com.br/r/99LD4KEOQS",
  },
  "30×40cm": {
    Tabaco: "https://pets-reais.pay.yampi.com.br/r/B6X1CJYJAG",
    Branco: "https://pets-reais.pay.yampi.com.br/r/7DC0MQSL9E",
    Preto: "https://pets-reais.pay.yampi.com.br/r/BP5ODJW0Q3",
  },
  "40×60cm": {
    Tabaco: "https://pets-reais.pay.yampi.com.br/r/LDS4TPD7XW",
    Branco: "https://pets-reais.pay.yampi.com.br/r/DLSXE4QWE9",
    Preto: "https://pets-reais.pay.yampi.com.br/r/2RQ268HKLG",
  },
  "60×90cm": {
    Tabaco: "https://pets-reais.pay.yampi.com.br/r/33LU82D91G",
    Branco: "https://pets-reais.pay.yampi.com.br/r/2LTNLZ97AJ",
    Preto: "https://pets-reais.pay.yampi.com.br/r/IFGK3ENS58",
  },
};

const PRICE_MAP: Record<string, number> = {
  "15×20cm": 89.9,
  "30×40cm": 169.9,
  "40×60cm": 269.9,
  "60×90cm": 499.0,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { order_id } = await req.json();

    if (!order_id) {
      return new Response(JSON.stringify({ error: "order_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: order, error: fetchError } = await supabase.from("orders").select("*").eq("id", order_id).single();

    if (fetchError || !order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (order.status === "paid") {
      return new Response(JSON.stringify({ error: "Order already paid" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sizeLinks = YAMPI_CHECKOUT_LINKS[order.size];
    if (!sizeLinks) {
      return new Response(JSON.stringify({ error: `Invalid size: ${order.size}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const baseUrl = sizeLinks[order.frame_color];
    if (!baseUrl) {
      return new Response(JSON.stringify({ error: `Invalid frame color: ${order.frame_color}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const urlObj = new URL(baseUrl);
    const pathParts = urlObj.pathname.split("/r/");
    const tokenReference = pathParts.length > 1 ? pathParts[1] : urlObj.pathname;

    const checkoutUrl = `${baseUrl}?metadata[order_id]=${order_id}`;
    const amount = PRICE_MAP[order.size] || 0;

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "waiting_payment",
        checkout_url: checkoutUrl,
        token_reference: tokenReference,
        amount,
      })
      .eq("id", order_id)
      .neq("status", "paid");

    if (updateError) {
      return new Response(JSON.stringify({ error: "Failed to update order" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const orderMode = (order.metadata as any)?.mode || "pet";
    const { error: analyticsError } = await supabase.from("analytics_events").insert({
      event_name: "buy_clicked",
      metadata: {
        source: "backend_start_payment",
        order_id,
        size: order.size,
        frame_color: order.frame_color,
        mode: orderMode,
      },
    });

    if (analyticsError) {
      console.warn("Analytics buy_clicked insert failed:", analyticsError.message);
    }

    return new Response(JSON.stringify({ order_id, checkout_url: checkoutUrl, token_reference: tokenReference }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("start-payment error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
