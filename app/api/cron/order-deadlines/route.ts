import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return Response.json({ error: "CRON_SECRET is not configured." }, { status: 500 });
  }

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("id")
    .neq("workflow_stage", "completed");

  if (ordersError) {
    console.error("Could not load orders for deadline checks.", ordersError);
    return Response.json({ error: "Could not load orders." }, { status: 500 });
  }

  let checked = 0;
  const failures: string[] = [];

  for (const order of orders ?? []) {
    const { error } = await supabase.rpc("check_order_deadlines", {
      p_order_id: order.id,
    });
    if (error) {
      console.error(`Could not check deadline for order ${order.id}.`, error);
      failures.push(order.id);
    } else {
      checked += 1;
    }
  }

  return Response.json({
    checked,
    failed: failures,
  }, { status: failures.length ? 500 : 200 });
}
