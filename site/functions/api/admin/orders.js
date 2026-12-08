import { isAuthenticated } from "../../_lib/session.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAuthenticated(request, env.SESSION_SECRET))) {
    return new Response(JSON.stringify({ error: "לא מחובר" }), { status: 401 });
  }

  const { results } = await env.DB.prepare(
    `SELECT id, full_name, phone, email, delivery_method, grind_type, note,
            amount_total, payment_status, fulfillment_status, created_at, paid_at, shipped_at
     FROM orders ORDER BY created_at DESC`
  ).all();

  const orders = results.map((o) => ({ ...o, order_code: `LBM-${String(o.id).padStart(4, "0")}` }));

  return new Response(JSON.stringify({ orders }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
