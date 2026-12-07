import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function base64Encode(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

async function computeHmacBase64(secret: string, body: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return base64Encode(sig);
}

function parseCsv(value: string | null | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractOrderIdsFromUrl(url: string | null | undefined): string[] {
  if (!url) return [];

  try {
    const u = new URL(url);
    const multiOrderIds = u.searchParams.get("order_ids") || u.searchParams.get("metadata[order_ids]");
    if (multiOrderIds) return parseCsv(multiOrderIds);

    const singleOrderId = u.searchParams.get("metadata[order_id]");
    return singleOrderId ? [singleOrderId] : [];
  } catch {
    return [];
  }
}

function extractTokenReferencesFromUrl(url: string | null | undefined): string[] {
  if (!url) return [];

  try {
    const u = new URL(url);
    const tokenReferenceParam = u.searchParams.get("tokenReference");
    if (tokenReferenceParam) {
      return parseCsv(tokenReferenceParam)
        .map((entry) => entry.split(":")[0]?.trim())
        .filter(Boolean);
    }

    const pathParts = u.pathname.split("/r/");
    if (pathParts.length > 1) {
      return parseCsv(pathParts[1])
        .map((entry) => entry.split(":")[0]?.trim())
        .filter(Boolean);
    }
  } catch {
    return [];
  }

  return [];
}

function mapYampiStatus(event: string, resource: any): { status: string; payment_status: string } {
  const signals: string[] = [
    event,
    resource?.status,
    resource?.payment_status,
    resource?.financial_status,
    resource?.transaction?.status,
    resource?.transactions?.[0]?.status,
    resource?.transactions?.[0]?.payment_status,
    resource?.transactions?.data?.[0]?.status,
    resource?.transactions?.data?.[0]?.payment_status,
  ].filter(Boolean);

  const merged = signals.join(" ").toLowerCase();

  if (/(paid|approved|captured|succeeded|success|completed)/.test(merged)) {
    return { status: "paid", payment_status: "paid" };
  }
  if (/(cancelled|canceled|refused|refunded|chargeback)/.test(merged)) {
    return { status: "cancelled", payment_status: "failed" };
  }
  if (/(failed|error|declined)/.test(merged)) {
    return { status: "failed", payment_status: "failed" };
  }
  if (/(expired|expire)/.test(merged)) {
    return { status: "expired", payment_status: "pending" };
  }

  return { status: "waiting_payment", payment_status: "pending" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-yampi-hmac-sha256") || "";
    const secret = Deno.env.get("YAMPI_WEBHOOK_SECRET") || "";

    if (secret) {
      const computed = await computeHmacBase64(secret, rawBody);
      if (computed !== signature) {
        console.error("Invalid HMAC signature. Expected:", computed, "Got:", signature);
        return new Response(JSON.stringify({ error: "Invalid signature" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const body = JSON.parse(rawBody);
    const resource = body?.resource || {};
    const event = body?.event || "";
    const yampiOrderId = resource?.id?.toString() || resource?.order_id?.toString() || null;
    const customerEmail = resource?.customer?.email || resource?.email || null;
    const customerPhone = resource?.customer?.phone?.full_number || null;
    const yampiPaymentId = resource?.transaction?.id?.toString() || resource?.transactions?.[0]?.id?.toString() || null;

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    let matchedOrders: any[] = [];

    if (yampiOrderId) {
      const yampiAlias = Deno.env.get("YAMPI_ALIAS");
      const yampiToken = Deno.env.get("YAMPI_TOKEN");
      const yampiSecretKey = Deno.env.get("YAMPI_SECRET_KEY");

      if (yampiAlias && yampiToken && yampiSecretKey) {
        try {
          const apiUrl = `https://api.dooki.com.br/v2/${yampiAlias}/orders/${yampiOrderId}?include=metadata,transactions`;
          const apiRes = await fetch(apiUrl, {
            headers: {
              "User-Token": yampiToken,
              "User-Secret-Key": yampiSecretKey,
              "Content-Type": "application/json",
            },
          });

          if (apiRes.ok) {
            const apiData = await apiRes.json();
            let internalOrderIds: string[] = [];

            const metadataItems = apiData?.data?.metadata?.data || [];
            for (const item of metadataItems) {
              if (item.key === "order_ids" && item.value) {
                internalOrderIds = parseCsv(String(item.value));
                break;
              }
              if (item.key === "order_id" && item.value) {
                internalOrderIds = [String(item.value)];
                break;
              }
            }

            if (!internalOrderIds.length) internalOrderIds = extractOrderIdsFromUrl(apiData?.data?.checkout_url);
            if (!internalOrderIds.length) {
              const transactions = apiData?.data?.transactions?.data || [];
              for (const tx of transactions) {
                internalOrderIds = extractOrderIdsFromUrl(tx.checkout_url);
                if (internalOrderIds.length) break;
              }
            }

            if (internalOrderIds.length) {
              const { data } = await supabase.from("orders").select("*").in("id", internalOrderIds);
              if (data?.length) matchedOrders = data;
            }
          }
        } catch (apiErr) {
          console.warn("Strategy 0 failed:", apiErr);
        }
      }
    }

    if (!matchedOrders.length && yampiOrderId) {
      const { data } = await supabase.from("orders").select("*").eq("yampi_order_id", yampiOrderId);
      if (data?.length) matchedOrders = data;
    }

    if (!matchedOrders.length) {
      const checkoutUrl = resource?.checkout_url || resource?.url || null;
      const orderIdsFromUrl = extractOrderIdsFromUrl(checkoutUrl);

      if (orderIdsFromUrl.length) {
        const { data } = await supabase.from("orders").select("*").in("id", orderIdsFromUrl);
        if (data?.length) matchedOrders = data;
      }

      if (!matchedOrders.length) {
        const tokenReferences = extractTokenReferencesFromUrl(checkoutUrl);

        if (tokenReferences.length) {
          const query = customerEmail
            ? supabase
                .from("orders")
                .select("*")
                .in("token_reference", tokenReferences)
                .eq("email", customerEmail)
                .order("created_at", { ascending: false })
            : supabase
                .from("orders")
                .select("*")
                .in("token_reference", tokenReferences)
                .order("created_at", { ascending: false });

          const { data } = await query;
          if (data?.length) matchedOrders = data;
        }
      }
    }

    if (!matchedOrders.length && customerEmail) {
      const { data } = await supabase
        .from("orders")
        .select("*")
        .eq("email", customerEmail)
        .in("status", ["created", "waiting_payment"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) matchedOrders = [data];
    }

    if (!matchedOrders.length) {
      return new Response(JSON.stringify({ error: "No matching order found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const uniqueMatchedOrders = Array.from(new Map(matchedOrders.map((order) => [order.id, order])).values());
    const matchedOrderIds = uniqueMatchedOrders.map((order) => order.id);
    const { status: newStatus, payment_status: newPaymentStatus } = mapYampiStatus(event, resource);

    if (newStatus !== "paid") {
      const hasPaidOrder = uniqueMatchedOrders.some(
        (order) => order.status === "paid" || order.payment_status === "paid",
      );

      if (hasPaidOrder) {
        return new Response(JSON.stringify({ success: true, message: "Paid order ignored for non-paid event" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const updateData: Record<string, any> = {
      status: newStatus,
      payment_status: newPaymentStatus,
      yampi_order_id: yampiOrderId || uniqueMatchedOrders[0]?.yampi_order_id,
      yampi_last_event: event,
      yampi_payload: resource || null,
      yampi_webhook_raw: body,
    };

    if (yampiPaymentId) updateData.yampi_payment_id = yampiPaymentId;
    if (customerPhone) updateData.customer_phone = customerPhone;
    if (newStatus === "paid") updateData.paid_at = new Date().toISOString();

    let updateQuery = supabase.from("orders").update(updateData).in("id", matchedOrderIds);
    if (newStatus !== "paid") {
      updateQuery = updateQuery.neq("status", "paid").neq("payment_status", "paid");
    }

    const { data: updatedOrders, error: updateError } = await updateQuery.select("id, status, payment_status");

    if (updateError) {
      console.error("Update error:", updateError);
      return new Response(JSON.stringify({ error: "Failed to update order" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if ((!updatedOrders || updatedOrders.length === 0) && newStatus !== "paid") {
      return new Response(JSON.stringify({ success: true, message: "Ignored non-paid event on paid order" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, updated_orders: updatedOrders?.length || 0 }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});