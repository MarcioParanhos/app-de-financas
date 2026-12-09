DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE auth (
  id INTEGER PRIMARY KEY,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE incomes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  kind TEXT NOT NULL,
  day INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  bank TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'grafite',
  limit_cents INTEGER,
  due_day INTEGER NOT NULL,
  closing_day INTEGER,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id INTEGER NOT NULL REFERENCES cards(id),
  month TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  paid_at INTEGER,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX bills_card_month ON bills (card_id, month);
--> statement-breakpoint
CREATE TABLE expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  kind TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Outros',
  due_day INTEGER,
  month TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE expense_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expense_id INTEGER NOT NULL REFERENCES expenses(id),
  month TEXT NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  paid_at INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX expense_payments_expense_month ON expense_payments (expense_id, month);
