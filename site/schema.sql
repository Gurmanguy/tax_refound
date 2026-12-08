CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  delivery_method TEXT NOT NULL CHECK (delivery_method IN ('pickup', 'delivery')),
  grind_type TEXT NOT NULL CHECK (grind_type IN ('beans', 'moka', 'turkish', 'filter')),
  note TEXT,
  amount_total REAL NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  fulfillment_status TEXT NOT NULL DEFAULT 'not_shipped' CHECK (fulfillment_status IN ('not_shipped', 'shipped', 'delivered')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT,
  shipped_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at);
