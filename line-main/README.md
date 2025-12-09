
# Kefir Link Support - Hybrid AI Bot

This project is a hybrid AI customer support system.

## Setup Instructions

### 1. Supabase Setup (Database)
1.  Go to your Supabase Project Dashboard.
2.  Open the **SQL Editor**.
3.  **Copy and run this EXACT script**. It is safe to run multiple times (it fixes errors automatically).

```sql
-- 1. Create tables if they don't exist
create table if not exists public.chat_sessions (
  id uuid default gen_random_uuid() primary key,
  line_user_id text not null unique,
  display_name text,
  picture_url text,
  status_message text,
  language text,
  is_human_mode boolean default false,
  last_message_at timestamptz default now(),
  summary text,
  sentiment text
);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.chat_sessions(id) on delete cascade,
  sender_type text check (sender_type in ('user', 'ai', 'admin')),
  content text,
  message_type text default 'text', -- text, image, sticker, file, audio
  metadata jsonb, -- stores URLs, file names, sticker IDs
  created_at timestamptz default now()
);

create table if not exists public.bot_config (
  id int primary key default 1,
  system_prompt text,
  line_channel_access_token text,
  line_channel_secret text,
  woocommerce_url text,
  woocommerce_key text,
  woocommerce_secret text,
  updated_at timestamptz default now(),
  constraint single_row_const check (id = 1)
);

-- 2. Add columns if they are missing (for updates to existing tables)
alter table public.bot_config add column if not exists system_prompt text;
alter table public.bot_config add column if not exists line_channel_access_token text;
alter table public.bot_config add column if not exists line_channel_secret text;
alter table public.bot_config add column if not exists woocommerce_url text;
alter table public.bot_config add column if not exists woocommerce_key text;
alter table public.bot_config add column if not exists woocommerce_secret text;

alter table public.chat_sessions add column if not exists picture_url text;
alter table public.chat_sessions add column if not exists status_message text;
alter table public.chat_sessions add column if not exists language text;
alter table public.chat_sessions add column if not exists summary text;
alter table public.chat_sessions add column if not exists sentiment text;

alter table public.messages add column if not exists message_type text default 'text';
alter table public.messages add column if not exists metadata jsonb;

-- 3. Fix Legacy Schema (Make system_instruction nullable to prevent errors)
do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'bot_config' and column_name = 'system_instruction') then
    alter table public.bot_config alter column system_instruction drop not null;
  end if;
end $$;

-- 4. Enable Security
alter table public.chat_sessions enable row level security;
alter table public.messages enable row level security;
alter table public.bot_config enable row level security;

-- 5. Reset Policies (Fixes permission errors)
drop policy if exists "Public Access" on public.chat_sessions;
create policy "Public Access" on public.chat_sessions for all using (true);

drop policy if exists "Public Access" on public.messages;
create policy "Public Access" on public.messages for all using (true);

drop policy if exists "Public Access" on public.bot_config;
create policy "Public Access" on public.bot_config for all using (true);

-- 6. Enable Realtime (Safe Block)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'chat_sessions') then
    alter publication supabase_realtime add table public.chat_sessions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

-- 7. Create Storage for Media (Images/Files)
insert into storage.buckets (id, name, public) values ('chat-attachments', 'chat-attachments', true)
on conflict (id) do nothing;

-- Fix for "policy already exists" error: Drop first, then create.
drop policy if exists "Public Access" on storage.objects;
create policy "Public Access" on storage.objects for select using ( bucket_id = 'chat-attachments' );

drop policy if exists "Authenticated Upload" on storage.objects;
create policy "Authenticated Upload" on storage.objects for insert with check ( bucket_id = 'chat-attachments' );

-- 8. Initialize Config Row (if missing)
insert into public.bot_config (id, system_prompt)
values (1, 'You are a helpful assistant.')
on conflict (id) do nothing;
```

### 2. Vercel Setup (Environment Variables)
Go to your **Vercel Project Settings > Environment Variables** and add:

*   `VITE_SUPABASE_URL`: Your Supabase URL (e.g. `https://xyz.supabase.co`)
*   `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key.
*   `SUPABASE_SERVICE_ROLE_KEY`: **(Required for Media Uploads)** Your Supabase Service Role Key (Found in Supabase > Settings > API).
*   `GEMINI_API_KEY`: Your Google Gemini API Key.

### 3. App Configuration
1.  Open your deployed Vercel App.
2.  Login with **admin@kefirlink.com** / **password**.
3.  Go to **Settings**.
4.  Copy the **Webhook URL** shown there.
5.  Paste it into the **LINE Developers Console** under Messaging API > Webhook URL.
6.  Enter your **LINE Channel Access Token** in the App Settings and click Save.

### 4. Done!
The AI will now reply to users on LINE and handle image/file uploads.
