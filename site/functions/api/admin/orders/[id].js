import { isAuthenticated } from "../../../_lib/session.js";

const PAYMENT_STATUSES = new Set(["pending", "paid", "cancelled"]);
const FULFILLMENT_STATUSES = new Set(["not_shipped", "shipped", "delivered"]);

export async function onRequestPatch({ request, env, params }) {
  if (!(await isAuthenticated(request, env.SESSION_SECRET))) {
    return new Response(JSON.stringify({ error: "לא מחובר" }), { status: 401 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: "מזהה הזמנה לא תקין" }), { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "בקשה לא תקינה" }), { status: 400 });
  }

  const sets = [];
  const binds = [];

  if (body.payment_status !== undefined) {
    if (!PAYMENT_STATUSES.has(body.payment_status)) {
      return new Response(JSON.stringify({ error: "סטטוס תשלום לא תקין" }), { status: 400 });
    }
    sets.push("payment_status = ?");
    binds.push(body.payment_status);
    sets.push("paid_at = ?");
    binds.push(body.payment_status === "paid" ? new Date().toISOString() : null);
  }

  if (body.fulfillment_status !== undefined) {
    if (!FULFILLMENT_STATUSES.has(body.fulfillment_status)) {
      return new Response(JSON.stringify({ error: "סטטוס משלוח לא תקין" }), { status: 400 });
    }
    sets.push("fulfillment_status = ?");
    binds.push(body.fulfillment_status);
    sets.push("shipped_at = ?");
    binds.push(body.fulfillment_status === "shipped" || body.fulfillment_status === "delivered" ? new Date().toISOString() : null);
  }

  if (!sets.length) {
    return new Response(JSON.stringify({ error: "אין מה לעדכן" }), { status: 400 });
  }

  binds.push(id);
  await env.DB.prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...binds)
    .run();

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
