-- FunderPack's records. Names, phones, birth dates and what a sheet says are stored sealed (see src/product/seal.ts).
create table program (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  name text not null, year_start text not null default '07-01',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table person (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  code text not null, sealed text not null, answers text not null default '{}',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, code)
);
create table meeting (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  program_id text not null references program(id) on delete cascade,
  date text not null, title text not null default '', hours real, headcount integer,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table sheet (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  session_id text not null references meeting(id) on delete cascade,
  file_id text, state text not null default 'waiting', problem text, corners text, roles text, header integer,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table sheet_row (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  sheet_id text not null references sheet(id) on delete cascade,
  row_number integer not null, picture blob, sealed text not null,
  -- open: needs a person. sure: the app matched it. done: a person chose. skipped: not a person.
  state text not null default 'open', person_id text references person(id) on delete set null, decided_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table visit (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  session_id text not null references meeting(id) on delete cascade,
  person_id text not null references person(id) on delete cascade,
  row_id text references sheet_row(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- "Same person" never moves a visit. It is a note between two records, so it can be undone.
create table pair_choice (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  a text not null references person(id) on delete cascade, b text not null references person(id) on delete cascade,
  same integer not null, decided_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table outcome (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  program_id text not null references program(id) on delete cascade, name text not null, kind text not null default 'yes',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table outcome_result (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  outcome_id text not null references outcome(id) on delete cascade, person_id text not null references person(id) on delete cascade,
  date text not null, reached integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table funder (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  name text not null, layout text not null, programs text not null default '[]', hide_under integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table report (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  funder_id text not null references funder(id) on delete cascade,
  title text not null, from_date text not null, to_date text not null, due text, reminded_at text,
  words text not null default '{}', state text not null default 'draft', sent_at text, sent_by text, snapshot text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index person_ws on person (workspace_id, created_at);
create index meeting_ws on meeting (workspace_id, program_id, date);
create index sheet_ws on sheet (workspace_id, session_id);
create index sheet_row_ws on sheet_row (workspace_id, sheet_id, row_number);
create index visit_ws on visit (workspace_id, session_id, person_id);
create index visit_row on visit (row_id);
create index pair_ws on pair_choice (workspace_id, a, b);
create index result_ws on outcome_result (workspace_id, outcome_id);
create index report_ws on report (workspace_id, funder_id);
