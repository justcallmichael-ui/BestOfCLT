-- One pick per voter for what the next contest should be.
create table if not exists next_contest_votes (
  voter_id uuid primary key references voters(id) on delete cascade,
  choice text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
alter table next_contest_votes enable row level security;
