import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to a Postgres connection string.");

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

/** The app's own tables. Better Auth creates and migrates its tables (user, session, subscription…) itself. */
export async function migrateAppTables() {
  await pool.query(`
    create table if not exists account_settings (
      user_id text primary key,
      source text not null default 'demo',
      csv text,
      secrets text
    );
    create table if not exists conversations (
      id uuid primary key default gen_random_uuid(),
      user_id text not null,
      title text not null,
      created_at timestamptz not null default now()
    );
    create index if not exists conversations_user on conversations (user_id, created_at desc);
    create table if not exists messages (
      id bigserial primary key,
      conversation_id uuid not null references conversations (id) on delete cascade,
      user_id text not null,
      role text not null check (role in ('user', 'assistant')),
      content text not null,
      created_at timestamptz not null default now()
    );
    create index if not exists messages_conversation on messages (conversation_id, id);
    create index if not exists messages_usage on messages (user_id, role, created_at);
    create table if not exists orders (
      id uuid primary key default gen_random_uuid(),
      user_id text not null,
      conversation_id uuid references conversations (id) on delete set null,
      title text not null,
      lines jsonb not null,
      status text not null default 'draft' check (status in ('draft', 'approved')),
      created_at timestamptz not null default now(),
      approved_at timestamptz
    );
    create index if not exists orders_user on orders (user_id, created_at desc);
  `);
}
