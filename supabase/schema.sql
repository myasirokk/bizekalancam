create table if not exists profiles(
  username text primary key check (username in ('met.iremm','yasirokk')),
  display_name text, status_text text default '', avatar_url text,
  last_seen_at timestamptz, typing_at timestamptz, hidden_ids text[] default '{}');
insert into profiles(username,display_name) values ('met.iremm','İrem'),('yasirokk','Yasir') on conflict do nothing;
create table if not exists messages(
  id bigint generated always as identity primary key,
  sender text not null references profiles(username), content text not null,
  created_at timestamptz not null default now(), edited_at timestamptz, read_at timestamptz,
  is_pinned boolean not null default false);
create index if not exists messages_time on messages(created_at desc);
create table if not exists calls(
  id bigint generated always as identity primary key,
  caller text not null, callee text not null, status text not null default 'ringing',
  created_at timestamptz not null default now(), answered_at timestamptz, ended_at timestamptz,
  seen boolean not null default false);
-- RLS açık, politika yok: anon anahtar hiçbir şeyi okuyamaz/yazamaz
alter table profiles enable row level security;
alter table messages enable row level security;
alter table calls enable row level security;
