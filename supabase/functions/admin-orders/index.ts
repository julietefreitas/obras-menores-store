import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type EventRow = {
  event_name: string;
  created_at: string;
  session_id: string | null;
  metadata: { mode?: string; [key: string]: unknown } | null;
};

type OrderAnalyticsRow = {
  status: string;
  payment_status: string;
  created_at: string;
  paid_at: string | null;
  metadata: { mode?: string; [key: string]: unknown } | null;
};

async function fetchAllEvents(supabase: ReturnType<typeof createClient>) {
  const pageSize = 1000;
  let from = 0;
  const rows: EventRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("event_name, created_at, session_id, metadata")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data?.length) break;

    rows.push(...(data as EventRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

async function fetchAllOrders(supabase: ReturnType<typeof createClient>) {
  const pageSize = 1000;
  let from = 0;
  const rows: any[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data?.length) break;

    rows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

async function fetchOrdersForAnalytics(supabase: ReturnType<typeof createClient>) {
  const pageSize = 1000;
  let from = 0;
  const rows: OrderAnalyticsRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("orders")
      .select("status, payment_status, created_at, paid_at, metadata")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data?.length) break;

    rows.push(...(data as OrderAnalyticsRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { password, action, order_id } = await req.json();
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");

    if (!adminPassword || password !== adminPassword) {
      return new Response(JSON.stringify({ error: "Senha incorreta" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (action === "delete" && order_id) {
      const { error } = await supabase.from("orders").delete().eq("id", order_id);

      if (error) {
        console.error("Delete order error:", error);
        return new Response(JSON.stringify({ error: "Erro ao excluir pedido" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "analytics") {
      const [events, orders] = await Promise.all([
        fetchAllEvents(supabase),
        fetchOrdersForAnalytics(supabase),
      ]);

      const counts: Record<string, number> = {};
      const todayCounts: Record<string, number> = {};
      const sessionsMap = new Map<string, Set<string>>();
      const todaySessionsMap = new Map<string, Set<string>>();
      // Use Brazil timezone for "today" calculation
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

      // Helper to get date in Brazil timezone from an ISO string
      const toBrazilDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

      // Mode-split: events that can have mode
      const splittableEvents = new Set(["generation_started", "buy_clicked", "order_created"]);
      const byMode: Record<string, Record<string, number>> = { pet: {}, owner_pet: {} };
      const byModeToday: Record<string, Record<string, number>> = { pet: {}, owner_pet: {} };

      for (const ev of events) {
        counts[ev.event_name] = (counts[ev.event_name] || 0) + 1;

        if (!sessionsMap.has(ev.event_name)) {
          sessionsMap.set(ev.event_name, new Set());
        }
        if (ev.session_id) sessionsMap.get(ev.event_name)!.add(ev.session_id);

        if (toBrazilDate(ev.created_at) === today) {
          todayCounts[ev.event_name] = (todayCounts[ev.event_name] || 0) + 1;
          if (!todaySessionsMap.has(ev.event_name)) {
            todaySessionsMap.set(ev.event_name, new Set());
          }
          if (ev.session_id) todaySessionsMap.get(ev.event_name)!.add(ev.session_id);
        }

        // Split by mode
        if (splittableEvents.has(ev.event_name)) {
          const mode = (ev.metadata as any)?.mode || "pet";
          const modeKey = mode === "owner_pet" ? "owner_pet" : "pet";
          byMode[modeKey][ev.event_name] = (byMode[modeKey][ev.event_name] || 0) + 1;
          if (toBrazilDate(ev.created_at) === today) {
            byModeToday[modeKey][ev.event_name] = (byModeToday[modeKey][ev.event_name] || 0) + 1;
          }
        }
      }

      const sessions: Record<string, number> = {};
      const todaySessions: Record<string, number> = {};
      for (const [eventName, set] of sessionsMap.entries()) {
        sessions[eventName] = set.size;
      }
      for (const [eventName, set] of todaySessionsMap.entries()) {
        todaySessions[eventName] = set.size;
      }

      const backend = {
        total_orders: orders.length,
        today_orders: orders.filter((o) => toBrazilDate(o.created_at) === today).length,
        paid_orders: orders.filter((o) => o.status === "paid" || o.payment_status === "paid").length,
        today_paid_orders: orders.filter(
          (o) => (o.paid_at && toBrazilDate(o.paid_at) === today) || ((o.status === "paid" || o.payment_status === "paid") && toBrazilDate(o.created_at) === today)
        ).length,
        waiting_payment_orders: orders.filter((o) => o.status === "waiting_payment" || o.payment_status === "pending").length,
        failed_or_cancelled_orders: orders.filter((o) => ["failed", "cancelled", "expired"].includes(o.status)).length,
      };

      // Mantém compatibilidade com cards existentes
      counts.order_created = backend.total_orders;
      todayCounts.order_created = backend.today_orders;

      // Count orders by mode from orders table (more reliable than analytics events)
      byMode.pet.order_created = 0;
      byMode.owner_pet.order_created = 0;
      byModeToday.pet.order_created = 0;
      byModeToday.owner_pet.order_created = 0;
      for (const o of orders) {
        const mode = (o.metadata as any)?.mode || "pet";
        const modeKey = mode === "owner_pet" ? "owner_pet" : "pet";
        byMode[modeKey].order_created = (byMode[modeKey].order_created || 0) + 1;
        if (o.status === "paid" || o.payment_status === "paid") {
          byMode[modeKey].order_paid = (byMode[modeKey].order_paid || 0) + 1;
        }
        if (toBrazilDate(o.created_at) === today) {
          byModeToday[modeKey].order_created = (byModeToday[modeKey].order_created || 0) + 1;
          if (o.status === "paid" || o.payment_status === "paid") {
            byModeToday[modeKey].order_paid = (byModeToday[modeKey].order_paid || 0) + 1;
          }
        }
      }

      // Daily breakdown (last 30 days)
      const dailyMap = new Map<string, Record<string, number>>();
      const dailySessionsMap = new Map<string, Map<string, Set<string>>>();

      for (const ev of events) {
        const day = toBrazilDate(ev.created_at);
        if (!day) continue;

        if (!dailyMap.has(day)) dailyMap.set(day, {});
        const dayData = dailyMap.get(day)!;
        dayData[ev.event_name] = (dayData[ev.event_name] || 0) + 1;

        // Daily mode split
        if (splittableEvents.has(ev.event_name)) {
          const mode = (ev.metadata as any)?.mode || "pet";
          const modeKey = mode === "owner_pet" ? "owner_pet" : "pet";
          const modeSuffix = `_${modeKey}`;
          dayData[ev.event_name + modeSuffix] = (dayData[ev.event_name + modeSuffix] || 0) + 1;
        }

        if (!dailySessionsMap.has(day)) dailySessionsMap.set(day, new Map());
        const daySessions = dailySessionsMap.get(day)!;
        if (!daySessions.has(ev.event_name)) daySessions.set(ev.event_name, new Set());
        if (ev.session_id) daySessions.get(ev.event_name)!.add(ev.session_id);
      }

      // Add order data per day
      for (const o of orders) {
        const day = toBrazilDate(o.created_at);
        if (!day) continue;
        if (!dailyMap.has(day)) dailyMap.set(day, {});
        const dayData = dailyMap.get(day)!;
        dayData.order_created = (dayData.order_created || 0) + 1;
        if (o.status === "paid" || o.payment_status === "paid") {
          dayData.order_paid = (dayData.order_paid || 0) + 1;
        }
      }

      // Convert to sorted array (newest first)
      const daily = Array.from(dailyMap.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 30)
        .map(([date, data]) => {
          const daySessions = dailySessionsMap.get(date);
          const sessionsCount: Record<string, number> = {};
          if (daySessions) {
            for (const [eventName, set] of daySessions.entries()) {
              sessionsCount[eventName] = set.size;
            }
          }
          return { date, ...data, sessions: sessionsCount };
        });

      return new Response(
        JSON.stringify({
          analytics: {
            total: counts,
            today: todayCounts,
            sessions,
            today_sessions: todaySessions,
            backend,
            daily,
            by_mode: byMode,
            by_mode_today: byModeToday,
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const orders = await fetchAllOrders(supabase);

    return new Response(JSON.stringify({ orders }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Admin error:", err);
    return new Response(JSON.stringify({ error: "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
