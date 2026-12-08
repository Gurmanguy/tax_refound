import { computeTotal } from "../_lib/pricing.js";

const GRIND_TYPES = new Set(["beans", "moka", "turkish", "filter"]);
const DELIVERY_METHODS = new Set(["pickup", "delivery"]);

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  const digits = value.replace(/[\s-]/g, "");
  return /^0\d{8,9}$/.test(digits);
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "בקשה לא תקינה" }), { status: 400 });
  }

  const full_name = String(body.full_name || "").trim();
  const phone = String(body.phone || "").trim();
  const email = String(body.email || "").trim();
  const delivery_method = String(body.delivery_method || "");
  const grind_type = String(body.grind_type || "");
  const note = body.note ? String(body.note).trim().slice(0, 2000) : null;

  const errors = [];
  if (!full_name) errors.push("שם מלא נדרש");
  if (!isValidPhone(phone)) errors.push("מספר טלפון לא תקין");
  if (!isValidEmail(email)) errors.push("כתובת מייל לא תקינה");
  if (!DELIVERY_METHODS.has(delivery_method)) errors.push("יש לבחור אופן קבלה");
  if (!GRIND_TYPES.has(grind_type)) errors.push("יש לבחור סוג טחינה לסמפל");

  if (errors.length) {
    return new Response(JSON.stringify({ error: errors.join(", ") }), { status: 400 });
  }

  const amount_total = computeTotal(delivery_method);

  const result = await env.DB.prepare(
    `INSERT INTO orders (full_name, phone, email, delivery_method, grind_type, note, amount_total)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(full_name, phone, email, delivery_method, grind_type, note, amount_total)
    .run();

  const orderId = result.meta.last_row_id;
  const orderCode = `LBM-${String(orderId).padStart(4, "0")}`;

  if (env.ADMIN_ALERT_EMAIL && env.RESEND_API_KEY) {
    try {
      await sendNewOrderAlert(env, { orderId, orderCode, full_name, phone, email, delivery_method, grind_type, note, amount_total });
    } catch (err) {
      // Never fail the order because the alert email failed.
      console.error("order alert email failed", err);
    }
  }

  return new Response(
    JSON.stringify({
      order_code: orderCode,
      amount_total,
      bit_phone: env.BIT_PHONE || null,
    }),
    { status: 201, headers: { "Content-Type": "application/json" } }
  );
}

async function sendNewOrderAlert(env, order) {
  const deliveryLabel = order.delivery_method === "delivery" ? "משלוח לנקודת מסירה (27 ₪)" : "איסוף עצמי";
  const grindLabels = { beans: "פולים", moka: "טחון למקינטה", turkish: "טחון לשחור", filter: "טחון לפילטר" };

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || "orders@libibamizrach.co.il",
      to: env.ADMIN_ALERT_EMAIL,
      subject: `הזמנה חדשה ${order.orderCode} — ${order.full_name}`,
      text: [
        `הזמנה חדשה: ${order.orderCode}`,
        ``,
        `שם: ${order.full_name}`,
        `טלפון: ${order.phone}`,
        `מייל: ${order.email}`,
        `אופן קבלה: ${deliveryLabel}`,
        `טחינת סמפל: ${grindLabels[order.grind_type] || order.grind_type}`,
        `סכום לתשלום: ${order.amount_total} ₪`,
        order.note ? `הערה: ${order.note}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    }),
  });
}
