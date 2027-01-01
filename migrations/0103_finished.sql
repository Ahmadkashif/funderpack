-- When a report was first marked as sent. The mark stays when someone opens it again, so only an owner can delete it.
alter table report add column finished_at text;
update report set finished_at = sent_at where state = 'sent';
create trigger report_finished after update of state on report when new.state = 'sent' and new.finished_at is null
begin update report set finished_at = coalesce(new.sent_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.id; end;
create trigger report_added_finished after insert on report when new.state = 'sent' and new.finished_at is null
begin update report set finished_at = coalesce(new.sent_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.id; end;

-- A report as it was sent, with the names it carried that day. One row for each time, and no row is ever changed.
create table report_version (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  report_id text not null references report(id) on delete cascade,
  funder text not null,
  organization text not null,
  title text not null,
  from_date text not null,
  to_date text not null,
  made text not null,
  sent_at text not null,
  sent_on text not null,
  sent_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index report_version_report on report_version (workspace_id, report_id);
insert into report_version (id, workspace_id, report_id, funder, organization, title, from_date, to_date, made, sent_at, sent_on, sent_by)
  select lower(hex(randomblob(16))), r.workspace_id, r.id, f.name, o.name, r.title, r.from_date, r.to_date, r.snapshot, r.sent_at, coalesce(r.sent_on, substr(r.sent_at, 1, 10)), coalesce(r.sent_by, '')
  from report r join funder f on f.id = r.funder_id join organization o on o.id = r.workspace_id
  where r.state = 'sent' and r.snapshot is not null and r.sent_at is not null;

-- Until now opening a report again erased what was sent. The history still says that it happened, by title, so the mark can be set where one report has that title.
update report set finished_at = (select min(a.at) from audit a where a.workspace_id = report.workspace_id and a.action = 'report.marked as sent' and a.subject = report.title and a.at >= report.created_at)
  where finished_at is null and (select count(*) from report x where x.workspace_id = report.workspace_id and x.title = report.title) = 1;
