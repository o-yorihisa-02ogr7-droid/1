create table if not exists tags (
  id bigserial primary key,
  code text not null unique,
  label text not null default '',
  destination_url text not null,
  tap_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tags_updated_at_idx on tags (updated_at desc);
