import { supabase } from "@/integrations/supabase/client";

let sessionId: string | null = null;

function getSessionId(): string {
  if (!sessionId) {
    sessionId = sessionStorage.getItem("analytics_session") || crypto.randomUUID();
    sessionStorage.setItem("analytics_session", sessionId);
  }
  return sessionId;
}

export async function trackEvent(eventName: string, metadata: Record<string, unknown> = {}) {
  try {
    await supabase.from("analytics_events" as any).insert({
      event_name: eventName,
      session_id: getSessionId(),
      metadata,
    });
  } catch {
    // silently fail — analytics should never break the app
  }
}
