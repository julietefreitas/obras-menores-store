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

function getTokenFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const tokenRef = urlObj.searchParams.get("tokenReference");
    if (tokenRef) return tokenRef;
  } catch {
    // ignore invalid URLs and fallback to /r/ parsing
  }

  const pathParts = url.split("/r/");
  return pathParts.length > 1 ? pathParts[1].split("?")[0] : url;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { order_ids } = await req.json();

    if (!order_ids || !Array.isArray(order_ids) || order_ids.length === 0) {
      return new Response(JSON.stringify({ error: "order_ids array is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: orders, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .in("id", order_ids);

    if (fetchError || !orders || orders.length === 0) {
      return new Response(JSON.stringify({ error: "Orders not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tokenQuantities = new Map<string, number>();
    let baseUrl = "";

    for (const order of orders) {
      if (order.status === "paid") {
        return new Response(JSON.stringify({ error: `Order ${order.id} already paid` }), {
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

      const linkUrl = sizeLinks[order.frame_color];
      if (!linkUrl) {
        return new Response(JSON.stringify({ error: `Invalid frame color: ${order.frame_color}` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const token = getTokenFromUrl(linkUrl);
      tokenQuantities.set(token, (tokenQuantities.get(token) ?? 0) + 1);

      if (!baseUrl) {
        const urlObj = new URL(linkUrl);
        baseUrl = `${urlObj.protocol}//${urlObj.host}`;
      }
    }

    const combinedTokens = Array.from(tokenQuantities.entries())
      .map(([token, quantity]) => `${token}:${quantity}`)
      .join(",");

    const checkoutUrl = `${baseUrl}/r/${combinedTokens}?metadata[order_ids]=${encodeURIComponent(order_ids.join(","))}`;

    for (const order of orders) {
      const token = getTokenFromUrl(YAMPI_CHECKOUT_LINKS[order.size][order.frame_color]);
      const amount = PRICE_MAP[order.size] || 0;

      await supabase
        .from("orders")
        .update({
          status: "waiting_payment",
          checkout_url: checkoutUrl,
          token_reference: token,
          amount,
        })
        .eq("id", order.id)
        .neq("status", "paid");
    }

    const orderMode = (orders[0].metadata as any)?.mode || "pet";
    await supabase.from("analytics_events").insert({
      event_name: "cart_checkout",
      metadata: {
        source: "backend_start_cart_payment",
        order_ids,
        items_count: orders.length,
        mode: orderMode,
        sizes: orders.map((o: any) => o.size),
      },
    });

    return new Response(JSON.stringify({ order_ids, checkout_url: checkoutUrl }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("start-cart-payment error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});