import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { securityNoIndexHeaders } from "@/lib/server/security";

type QueuedAction = {
  id?: string;
  type?: string;
  summary?: string;
  timestamp?: string;
  payload?: unknown;
};

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anonKey) {
    return NextResponse.json(
      { error: "Authenticated Supabase sync is not configured." },
      { status: 503, headers: securityNoIndexHeaders() }
    );
  }

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  let body: { actions?: QueuedAction[] } = {};
  try {
    body = (await request.json()) as { actions?: QueuedAction[] };
  } catch {
    return NextResponse.json(
      { error: "Invalid sync payload." },
      { status: 400, headers: securityNoIndexHeaders() }
    );
  }

  const actions = (body.actions ?? []).filter(
    (action): action is Required<Pick<QueuedAction, "id" | "type" | "summary" | "timestamp">> & QueuedAction =>
      Boolean(action.id && action.type && action.summary && action.timestamp)
  ).slice(0, 100);
  if (!actions.length) {
    return NextResponse.json({ acceptedIds: [] }, { headers: securityNoIndexHeaders() });
  }

  const rows = actions.map((action) => ({
    action_id: action.id,
    owner_id: userData.user.id,
    action_type: action.type,
    summary: action.summary,
    action_timestamp: action.timestamp,
    payload: action.payload ?? {},
  }));
  const { error } = await supabase
    .from("offline_action_log")
    .upsert(rows, { onConflict: "owner_id,action_id", ignoreDuplicates: true });
  if (error) {
    return NextResponse.json(
      { error: "The server could not persist the queued actions." },
      { status: 502, headers: securityNoIndexHeaders() }
    );
  }

  return NextResponse.json(
    { acceptedIds: actions.map((action) => action.id) },
    { headers: securityNoIndexHeaders() }
  );
}
