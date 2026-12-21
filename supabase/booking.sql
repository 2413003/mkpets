-- MK Pets booking.
-- Supabase > SQL Editor > paste all of this > Run. Safe to run again after an update: nothing already booked is touched.
--
-- Customers' details stay in the private schema "mkpets". The website can only call the functions in part 3.
-- The last line prints a private link to the team page. It works once. Run this file again whenever you need another.

create schema if not exists mkpets;
revoke all on schema mkpets from public;


-- 1. TABLES

create table if not exists mkpets.settings (
  one boolean primary key default true check (one),
  price numeric not null default 13,             -- one walk, one visit or one class. PRICE in data.js must say the same
  share numeric not null default 10,             -- the neighbour's part of it. SHARE in data.js
  second numeric not null default 0.5,           -- a second dog on the same walk, as a part of the price. SECOND in data.js
  classes int not null default 6,                -- classes in a puppy course. CLASSES in data.js
  site text not null default 'https://2413003.github.io/mkpets/',
  salt text not null default gen_random_uuid()::text
);
insert into mkpets.settings default values on conflict do nothing;

create table if not exists mkpets.people (       -- the neighbours who walk and visit
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  areas text[] not null default '{}',            -- the estates they cover, spelt as on the site. {*} is all of Milton Keynes
  does text[] not null default '{walk,home}',
  days int[] not null default '{1,2,3,4,5,6,7}', -- 1 is Monday
  times int[] not null default '{8,10,12,14,16}',-- the hour each two-hour slot starts
  boss boolean not null default false,           -- sees everything, and says who covers what
  off boolean not null default false,            -- true: takes no new bookings
  made timestamptz not null default now()
);

create table if not exists mkpets.keys (         -- how the team gets in. Only a fingerprint of each key is kept
  hash text primary key,
  person uuid not null references mkpets.people on delete cascade,
  invite boolean not null,                       -- true: a link that works once and turns into a key for that phone
  ends timestamptz not null
);

create table if not exists mkpets.courses (      -- puppy classes: the same time each week
  id uuid primary key default gen_random_uuid(),
  starts date not null,
  at time not null,
  place text not null,
  size int not null default 8,
  off boolean not null default false
);

create table if not exists mkpets.bookings (
  id uuid primary key default gen_random_uuid(),
  key uuid not null unique,                      -- the customer's private link
  service text not null check (service in ('walk', 'home', 'train')),
  walk text check (walk in ('group', 'alone')),
  kind text not null,
  pet text not null default '',
  pets int not null default 1,
  area text not null,
  person uuid references mkpets.people,
  days int[],                                    -- walks: which days each week
  times int[],                                   -- the hour each slot starts
  starts date not null,
  ends date,                                     -- the last day. Empty while the walks carry on
  course uuid references mkpets.courses,
  meet timestamp,                                -- the first meeting, on Milton Keynes time. Empty if we have met
  price numeric not null,                        -- one walk or visit, or a whole puppy course
  name text, phone text, address text, note text,
  ip text,                                       -- a fingerprint, kept for a day to stop floods of fake bookings
  made timestamptz not null default now(),
  gone timestamptz                               -- cancelled before it began
);
create index if not exists bookings_person on mkpets.bookings (person) where gone is null;

create table if not exists mkpets.skips (        -- single walks or visits a customer has cancelled
  booking uuid not null references mkpets.bookings on delete cascade,
  day date not null,
  hour int not null,
  primary key (booking, day, hour)
);

create table if not exists mkpets.waiting (      -- people on estates we don't cover yet, and people who want to work with us
  id uuid primary key default gen_random_uuid(),
  sort text not null check (sort in ('place', 'join')),
  area text not null,
  service text,
  name text not null,
  phone text not null,
  more jsonb not null default '{}',
  ip text,
  made timestamptz not null default now()
);

alter table mkpets.settings enable row level security;
alter table mkpets.people enable row level security;
alter table mkpets.keys enable row level security;
alter table mkpets.courses enable row level security;
alter table mkpets.bookings enable row level security;
alter table mkpets.skips enable row level security;
alter table mkpets.waiting enable row level security;


-- 2. THE RULES (private)

create or replace function mkpets.now() returns timestamp language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('mkpets.now', true), '')::timestamp, now() at time zone 'Europe/London')
$$;

-- The first day that can still be changed or cancelled free: until 6pm the day before.
create or replace function mkpets.soonest() returns date language sql stable set search_path = '' as $$
  select mkpets.now()::date + case when mkpets.now()::time < '18:00' then 1 else 2 end
$$;

-- After meeting us there is always time to change your mind for free: the first walk or visit is the next day after a
-- morning meeting, and the day after that if we meet at 6pm or later.
create or replace function mkpets.after(meet timestamp) returns date language sql immutable set search_path = '' as $$
  select (meet + interval '6 hours')::date + 1
$$;

create or replace function mkpets.phone(p text) returns text language sql immutable set search_path = '' as $$
  select case when x ~ '^0[1-37-9][0-9]{8,9}$' then x end
  from (select regexp_replace(regexp_replace(coalesce(p, ''), '[^0-9+]', '', 'g'), '^(\+440?|00440?|(?=7[0-9]{9}$))', '0') as x) y
$$;

create or replace function mkpets.hash(k text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(k, 'UTF8')), 'hex')
$$;

create or replace function mkpets.ip() returns text language sql stable set search_path = '' as $$
  select mkpets.hash(s.salt || nullif(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1), ''))
  from mkpets.settings s
$$;

create or replace function mkpets.words(x text, n int) returns text language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(coalesce(x, ''), '\s+', ' ', 'g')), n)
$$;

create or replace function mkpets.numbers(x jsonb, low int, high int) returns int[] language sql immutable set search_path = '' as $$
  select array_agg(distinct v::int order by v::int) from jsonb_array_elements_text(case when jsonb_typeof(x) = 'array' then x else '[]' end) v
  where v ~ '^[0-9]{1,2}$' and v::int between low and high
$$;

-- Every walk and visit between two dates.
create or replace function mkpets.sessions(a date, b date)
returns table (booking uuid, person uuid, day date, hour int, walk text, pets int, price numeric, skipped boolean)
language sql stable rows 200 set search_path = '' as $$
  select k.id, k.person, a + i, h, k.walk, k.pets, k.price,
    exists (select 1 from mkpets.skips s where s.booking = k.id and s.day = a + i and s.hour = h)
  from mkpets.bookings k
  cross join generate_series(0, b - a) i
  cross join unnest(k.times) h
  where k.gone is null and k.service <> 'train' and a + i >= k.starts and a + i <= coalesce(k.ends, b)
    and (k.service = 'home' or extract(isodow from a + i)::int = any (k.days))
$$;

-- What each neighbour already has in each two-hour slot.
create or replace function mkpets.used(a date, b date)
returns table (person uuid, day date, hour int, jobs int, homes int, dogs int, meets int)
language sql stable rows 200 set search_path = '' as $$
  select x.person, x.day, x.hour, sum(x.jobs)::int, sum(x.homes)::int, sum(x.dogs)::int, sum(x.meets)::int
  from (
    select s.person, s.day, s.hour, case when s.walk = 'group' then 0 else 1 end as jobs,
      case when s.walk = 'group' then 1 else 0 end as homes, case when s.walk = 'group' then s.pets else 0 end as dogs, 0 as meets
    from mkpets.sessions(a, b) s where not s.skipped
    union all
    select distinct k.person, k.meet::date, extract(hour from k.meet)::int / 2 * 2, 0, 0, 0, count(*) over (partition by k.person, k.meet::date, extract(hour from k.meet)::int / 2)::int
    from (select distinct person, meet from mkpets.bookings where gone is null and meet::date between a and b) k
  ) x
  where x.person is not null
  group by 1, 2, 3
$$;

-- Minutes taken up in a slot of 120. A 30-minute walk or visit is 40 with the walk there, a first meeting 30.
-- Dogs booked in a group go one home at a time until there are three. From then on it is one round of about 100 minutes.
create or replace function mkpets.minutes(jobs int, homes int, dogs int, meets int) returns int language sql immutable set search_path = '' as $$
  select coalesce(jobs, 0) * 40 + case when coalesce(dogs, 0) >= 3 then 100 else coalesce(homes, 0) * 40 end + coalesce(meets, 0) * 30
$$;

drop function if exists mkpets.room(date, date, text, text, text, int);
-- Every slot between two dates where a neighbour on that estate could take one more. Groups go out at 10 and at 12, Monday to Friday, up to four dogs.
create or replace function mkpets.room(a date, b date, place text, what text, kind text, n int)
returns table (person uuid, day date, hour int, dogs int) language sql stable rows 200 set search_path = '' as $$
  select p.id, a + i, h, coalesce(u.dogs, 0)
  from mkpets.people p
  cross join generate_series(0, b - a) i
  cross join unnest(p.times) h
  left join mkpets.used(a, b) u on u.person = p.id and u.day = a + i and u.hour = h
  where not p.off and (place = any (p.areas) or '*' = any (p.areas)) and what = any (p.does)
    and extract(isodow from a + i)::int = any (p.days)
    and case when kind = 'group'
      then h in (10, 12) and extract(isodow from a + i) < 6 and coalesce(u.dogs, 0) + n <= 4
        and mkpets.minutes(u.jobs, coalesce(u.homes, 0) + 1, coalesce(u.dogs, 0) + n, u.meets) <= 120
      else mkpets.minutes(coalesce(u.jobs, 0) + 1, u.homes, u.dogs, u.meets) <= 120 end
$$;

-- When a neighbour could come and meet someone new in the next two weeks: weekday evenings, weekend mornings.
create or replace function mkpets.meetings(p uuid) returns setof timestamp language sql stable rows 40 set search_path = '' as $$
  select t.at
  from mkpets.people n
  cross join lateral (select mkpets.now()::date + i as day from generate_series(0, 14) i) d
  cross join lateral unnest(case when extract(isodow from d.day) > 5 then array['10:00', '10:30', '11:00', '11:30'] else array['18:00', '18:30', '19:00', '19:30'] end) h
  cross join lateral (select d.day + h::time as at) t
  left join mkpets.used(mkpets.now()::date, mkpets.now()::date + 14) u on u.person = n.id and u.day = d.day and u.hour = extract(hour from t.at)::int / 2 * 2
  where n.id = p and extract(isodow from d.day)::int = any (n.days) and t.at > mkpets.now() + interval '18 hours'
    and to_char(d.day, 'MMDD') not in ('1225', '1226', '0101')
    and mkpets.minutes(u.jobs, u.homes, u.dogs, coalesce(u.meets, 0) + 1) <= 120
    and not exists (select 1 from mkpets.bookings k where k.person = p and k.meet = t.at and k.gone is null)
  order by 1
$$;

-- The last booking of someone who already has a neighbour. They don't need to meet that neighbour twice.
create or replace function mkpets.known(keys jsonb) returns mkpets.bookings language sql stable set search_path = '' as $$
  select k.* from mkpets.bookings k
  where k.key::text in (select jsonb_array_elements_text(case when jsonb_typeof(keys) = 'array' then keys else '[]' end))
    and k.gone is null and k.service <> 'train'
  order by k.meet desc nulls last, k.made desc limit 1
$$;

create or replace function mkpets.places(c uuid) returns int language sql stable set search_path = '' as $$
  select greatest(0, x.size - coalesce((select sum(k.pets) from mkpets.bookings k where k.course = c and k.gone is null), 0)::int) from mkpets.courses x where x.id = c
$$;

-- A booking as the customer sees it.
create or replace function mkpets.card(k mkpets.bookings) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'key', k.key, 'service', k.service, 'walk', k.walk, 'kind', k.kind, 'pet', k.pet, 'pets', k.pets, 'area', k.area,
    'days', k.days, 'times', k.times, 'starts', k.starts, 'ends', k.ends, 'price', k.price, 'gone', k.gone is not null,
    'meet', to_char(k.meet, 'YYYY-MM-DD"T"HH24:MI'), 'met', k.meet is null or k.meet < mkpets.now(), 'now', to_char(mkpets.now(), 'YYYY-MM-DD"T"HH24:MI'),
    'soonest', mkpets.soonest(),
    'who', (select split_part(p.name, ' ', 1) from mkpets.people p where p.id = k.person),
    'visits', case when k.service = 'home' then (select count(*) from mkpets.sessions(k.starts, k.ends) s where s.booking = k.id and not s.skipped) end,
    'course', (select jsonb_build_object('starts', c.starts, 'at', to_char(c.at, 'HH24:MI'), 'place', c.place) from mkpets.courses c where c.id = k.course),
    'next', (select coalesce(jsonb_agg(jsonb_build_object('day', x.day, 'hour', x.hour, 'skipped', x.skipped, 'open', x.day >= mkpets.soonest()) order by x.day, x.hour), '[]')
      from (select s.day, s.hour, s.skipped from mkpets.sessions(greatest(k.starts, mkpets.now()::date), greatest(k.starts, mkpets.now()::date) + 41) s
        where s.booking = k.id and s.day + make_interval(hours => s.hour + 2) > mkpets.now() order by s.day, s.hour limit 6) x)
  )
$$;

-- Details are wiped a year after someone's last walk, visit or class.
create or replace function mkpets.tidy() returns void language sql set search_path = '' as $$
  update mkpets.bookings set ip = null where ip is not null and made < now() - interval '1 day';
  update mkpets.waiting set ip = null where ip is not null and made < now() - interval '1 day';
  update mkpets.bookings set name = null, phone = null, address = null, note = null, pet = '', key = gen_random_uuid()
    where name is not null and coalesce(gone at time zone 'Europe/London', ends::timestamp) < mkpets.now() - interval '1 year';
  delete from mkpets.waiting where made < now() - interval '1 year';
  delete from mkpets.keys where ends < now();
$$;

create or replace function mkpets.invite(p uuid default null) returns text language plpgsql set search_path = '' as $$
declare raw text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if p is null then select id into p from mkpets.people where boss order by made limit 1; end if;
  if p is null then insert into mkpets.people (name, boss) values ('MK Pets', true) returning id into p; end if;
  insert into mkpets.keys values (mkpets.hash(raw), p, true, now() + interval '7 days');
  return raw;
end $$;

create or replace function mkpets.member(k text) returns mkpets.people language plpgsql stable set search_path = '' as $$
declare p mkpets.people;
begin
  select x.* into p from mkpets.keys y join mkpets.people x on x.id = y.person where y.hash = mkpets.hash(coalesce(k, '')) and not y.invite and y.ends > now();
  if p.id is null then raise exception 'You’re signed out. Ask for a new link.' using hint = 'out'; end if;
  return p;
end $$;


-- 3. WHAT THE WEBSITE CAN CALL
-- (jit is off because compiling these small queries takes a hundred times longer than running them)

-- Where we are, and the next puppy classes.
create or replace function public.mkpets_open(d jsonb default '{}') returns jsonb language sql stable security definer set search_path = '' set jit = off as $$
  select jsonb_build_object(
    'today', mkpets.now()::date, 'price', s.price,
    'areas', (select coalesce(jsonb_object_agg(x.area, x.does), '{}') from (
      select a as area, jsonb_agg(distinct w) as does from mkpets.people p cross join unnest(p.areas) a cross join unnest(p.does) w where not p.off group by a) x),
    'courses', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'starts', c.starts, 'at', to_char(c.at, 'HH24:MI'), 'place', c.place, 'left', mkpets.places(c.id)) order by c.starts, c.at), '[]')
      from mkpets.courses c where not c.off and c.starts >= mkpets.soonest()))
  from mkpets.settings s
$$;

-- Free times on one estate, for each neighbour. Walks: [weekday, hour, dogs already in that group], if it is free every week.
-- Visits: [0, hour, 0], if it is free on every day asked for.
create or replace function public.mkpets_times(d jsonb) returns jsonb language plpgsql stable security definer set search_path = '' set jit = off as $$
declare
  weekly boolean := d->>'service' = 'walk';
  a date := case when weekly then mkpets.soonest() else (d->>'from')::date end;
  b date := case when weekly then mkpets.soonest() + 41 else (d->>'to')::date end;
  old mkpets.bookings := mkpets.known(d->'keys');
begin
  if a is null or b is null or b < a or a < mkpets.now()::date or b > a + 60 or a > mkpets.now()::date + 365 then raise exception 'Pick dates in the next year, up to 60 days at a time.'; end if;
  return jsonb_build_object('soonest', mkpets.soonest(), 'people', coalesce((
    select jsonb_agg(case when f.person = old.person then jsonb_build_object('free', f.free, 'known', true, 'from', mkpets.after(old.meet))
      else jsonb_build_object('free', f.free, 'meet', (select coalesce(jsonb_agg(to_char(m, 'YYYY-MM-DD"T"HH24:MI') order by m), '[]') from mkpets.meetings(f.person) m)) end)
    from (
      select g.person, jsonb_agg(jsonb_build_array(g.weekday, g.hour, g.dogs)) as free
      from (
        select r.person, case when weekly then extract(isodow from r.day)::int else 0 end as weekday, r.hour, case when d->>'walk' = 'group' then min(r.dogs) else 0 end as dogs
        from mkpets.room(a, b, d->>'area', d->>'service', case when weekly then d->>'walk' end, least(greatest(coalesce((d->>'pets')::int, 1), 1), 4)) r
        group by 1, 2, 3 having count(*) = case when weekly then 6 else b - a + 1 end
      ) g group by g.person
    ) f), '[]'));
end $$;

create or replace function public.mkpets_book(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare
  s mkpets.settings;
  k mkpets.bookings;
  old mkpets.bookings := mkpets.known(d->'keys');
  meet timestamp := (d->>'meet')::timestamp;
  till date;
  need int;
begin
  perform pg_advisory_xact_lock(706213);            -- one at a time, so the last place can't go twice
  select * into k from mkpets.bookings where key = (d->>'key')::uuid;
  if found then return mkpets.card(k); end if;      -- the same tap sent twice is one booking
  select * into s from mkpets.settings;
  perform mkpets.tidy();

  k.id := gen_random_uuid();
  k.key := (d->>'key')::uuid;
  k.service := d->>'service';
  k.kind := d->>'kind';
  k.pet := mkpets.words(d->>'pet', 40);
  k.pets := least(greatest(coalesce((d->>'pets')::int, 1), 1), 4);
  k.area := mkpets.words(d->>'area', 60);
  k.name := mkpets.words(d->>'name', 80);
  k.phone := mkpets.phone(d->>'phone');
  k.address := mkpets.words(d->>'address', 120);
  k.note := nullif(mkpets.words(d->>'note', 600), '');
  k.ip := mkpets.ip();
  k.made := now();

  if k.key is null or k.kind is null or k.kind not in ('dog', 'cat', 'rabbit', 'other') then raise exception 'Something went wrong. Refresh the page.'; end if;
  if k.name = '' then raise exception 'Add your name.'; end if;
  if k.phone is null then raise exception 'Check your mobile number.'; end if;
  if (select count(*) from mkpets.bookings where ip = k.ip and made > now() - interval '1 hour') >= 8
    or (select count(*) from mkpets.bookings where phone = k.phone and made > now() - interval '1 day') >= 8
    or (select count(*) from mkpets.bookings where made > now() - interval '1 hour') >= 60 then raise exception 'Too many bookings just now. Try again in an hour.'; end if;

  if k.service = 'train' then
    select c.id, c.starts, c.starts + 7 * (s.classes - 1) into k.course, k.starts, k.ends from mkpets.courses c where c.id = (d->>'course')::uuid and not c.off and c.starts >= mkpets.soonest();
    if k.course is null or mkpets.places(k.course) < k.pets then raise exception 'That class is full now. Pick another.' using hint = 'gone'; end if;
    k.price := s.price * s.classes * k.pets;
  elsif k.service in ('walk', 'home') then
    if k.area = '' then raise exception 'Choose your area.'; end if;
    if k.address = '' then raise exception 'Add your house number and street.'; end if;
    k.starts := (d->>'starts')::date;
    k.times := mkpets.numbers(d->'times', 6, 20);
    if k.service = 'walk' then
      k.walk := case when d->>'walk' = 'group' then 'group' else 'alone' end;
      k.days := mkpets.numbers(d->'days', 1, 7);
      k.price := s.price * (1 + (k.pets - 1) * s.second);
      till := k.starts + 41;
      need := 6 * cardinality(k.days);
      if k.kind <> 'dog' or need is null or cardinality(k.times) is distinct from 1 or not coalesce(extract(isodow from k.starts)::int = any (k.days), false) then raise exception 'Pick your days and a time.'; end if;
    else
      k.ends := (d->>'ends')::date;
      k.price := s.price;
      till := k.ends;
      need := (k.ends - k.starts + 1) * cardinality(k.times);
      if need is null or k.ends < k.starts or k.ends > k.starts + 60 then raise exception 'Pick your days and times.'; end if;
    end if;
    if old.person is null and meet is null then raise exception 'Pick a time to meet.'; end if;
    if k.starts < mkpets.after(meet) then raise exception 'We need to meet before the first day.'; end if;
    if k.starts < mkpets.soonest() or k.starts > mkpets.now()::date + 365 then raise exception 'That time has gone. Pick another.' using hint = 'gone'; end if;

    -- the neighbour they know, then whoever has the fullest group, or the emptiest slot for a walk alone or a visit
    with r as (
      select x.person from mkpets.room(k.starts, till, k.area, k.service, k.walk, k.pets) x
      where x.hour = any (k.times) and (k.service = 'home' or extract(isodow from x.day)::int = any (k.days))
      group by 1 having count(*) = need
    ), u as (
      select x.person, sum(x.dogs) as dogs, sum(mkpets.minutes(x.jobs, x.homes, x.dogs, x.meets)) as busy
      from mkpets.used(k.starts, till) x where x.hour = any (k.times) group by 1
    )
    select r.person into k.person from r left join u on u.person = r.person
    where (r.person = old.person and k.starts >= coalesce(mkpets.after(old.meet), '-infinity')) or meet in (select mkpets.meetings(r.person))
    order by (r.person = old.person) desc nulls last, case when k.walk = 'group' then -coalesce(u.dogs, 0) else coalesce(u.busy, 0) end, r.person limit 1;
    if k.person is null then raise exception 'That time has just gone. Pick another.' using hint = 'gone'; end if;
    k.meet := case when k.person is distinct from old.person then meet when old.meet > mkpets.now() then old.meet end;
  else
    raise exception 'Something went wrong. Refresh the page.';
  end if;

  if (d->>'seen')::numeric is distinct from k.price then raise exception 'The price has changed. Refresh the page.'; end if;
  insert into mkpets.bookings select k.*;
  return mkpets.card(k);
end $$;

create or replace function public.mkpets_booking(d jsonb) returns jsonb language sql stable security definer set search_path = '' set jit = off as $$
  select mkpets.card(k) from mkpets.bookings k where k.key::text = d->>'key'
$$;

-- The customer skips one walk or visit, puts it back, or stops.
create or replace function public.mkpets_change(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare
  k mkpets.bookings;
  on_day date := (d->>'day')::date;
  at_hour int := (d->>'hour')::int;
  u record;
begin
  perform pg_advisory_xact_lock(706213);
  select * into k from mkpets.bookings where key::text = d->>'key' and gone is null;
  if not found then raise exception 'That booking has already been cancelled.'; end if;
  if d->>'what' in ('skip', 'back') then
    if on_day is null or on_day < mkpets.soonest() then raise exception 'It’s too late to change that one.'; end if;
    if not exists (select 1 from mkpets.sessions(on_day, on_day) x where x.booking = k.id and x.hour = at_hour) then raise exception 'There’s nothing booked then.'; end if;
    if d->>'what' = 'skip' then insert into mkpets.skips values (k.id, on_day, at_hour) on conflict do nothing;
    else
      delete from mkpets.skips where booking = k.id and day = on_day and hour = at_hour;
      select * into u from mkpets.used(on_day, on_day) x where x.person = k.person and x.hour = at_hour;
      if u.dogs > 4 or mkpets.minutes(u.jobs, u.homes, u.dogs, u.meets) > 120 then raise exception 'That time has been taken since.'; end if;
    end if;
  elsif d->>'what' = 'stop' then
    if k.starts >= mkpets.soonest() then update mkpets.bookings set gone = now() where id = k.id returning * into k;
    elsif k.service = 'train' then raise exception 'It’s too late to cancel this course.';
    else update mkpets.bookings set ends = least(coalesce(ends, mkpets.soonest() - 1), mkpets.soonest() - 1) where id = k.id returning * into k; end if;
  end if;
  return mkpets.card(k);
end $$;

-- "Tell me when you're on my estate", and "I'd like to work with you".
create or replace function public.mkpets_wait(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare w mkpets.waiting;
begin
  perform mkpets.tidy();
  w.sort := case when d->>'sort' = 'join' then 'join' else 'place' end;
  w.area := mkpets.words(d->>'area', 60); w.service := mkpets.words(d->>'service', 10); w.name := mkpets.words(d->>'name', 80); w.phone := mkpets.phone(d->>'phone'); w.ip := mkpets.ip();
  if w.area = '' then raise exception 'Choose your area.'; end if;
  if w.name = '' then raise exception 'Add your name.'; end if;
  if w.phone is null then raise exception 'Check your mobile number.'; end if;
  if (select count(*) from mkpets.waiting where ip = w.ip and made > now() - interval '1 hour') >= 8
    or (select count(*) from mkpets.waiting where made > now() - interval '1 hour') >= 120 then raise exception 'Too many just now. Try again in an hour.'; end if;
  delete from mkpets.waiting where phone = w.phone and sort = w.sort and area = w.area and service is not distinct from w.service;
  insert into mkpets.waiting (sort, area, service, name, phone, more, ip) values (w.sort, w.area, w.service, w.name, w.phone,
    jsonb_build_object('does', mkpets.words(d->>'does', 80), 'insured', mkpets.words(d->>'insured', 10), 'dbs', mkpets.words(d->>'dbs', 10), 'note', mkpets.words(d->>'note', 600)), w.ip);
  return '{"ok": true}';
end $$;

-- The team: a link that works once becomes a key for that phone.
create or replace function public.mkpets_team_in(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare p uuid; raw text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  delete from mkpets.keys where hash = mkpets.hash(coalesce(d->>'invite', '')) and invite and ends > now() returning person into p;
  if p is null then raise exception 'This link has been used. Ask for a new one.' using hint = 'out'; end if;
  insert into mkpets.keys values (mkpets.hash(raw), p, false, now() + interval '1 year');
  return jsonb_build_object('key', raw);
end $$;

create or replace function public.mkpets_team(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare
  me mkpets.people := mkpets.member(d->>'key');
  today date := mkpets.now()::date;
  friday date := today + (12 - extract(isodow from today)::int) % 7 + 7 * coalesce((d->>'week')::int, 0);
begin
  perform mkpets.tidy();
  return jsonb_build_object(
    'name', me.name, 'boss', me.boss, 'today', today, 'friday', friday,
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('day', s.day, 'hour', s.hour, 'id', s.booking) order by s.day, s.hour), '[]') from mkpets.sessions(today, today + 13) s where not s.skipped and (me.boss or s.person = me.id)),
    'bookings', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'service', k.service, 'walk', k.walk, 'kind', k.kind, 'pet', k.pet, 'pets', k.pets, 'area', k.area, 'address', k.address, 'name', k.name, 'phone', k.phone,
        'note', k.note, 'days', k.days, 'times', k.times, 'starts', k.starts, 'ends', k.ends, 'course', k.course, 'price', k.price, 'meet', to_char(k.meet, 'YYYY-MM-DD"T"HH24:MI'), 'person', k.person,
        'made', to_char(k.made at time zone 'Europe/London', 'YYYY-MM-DD"T"HH24:MI')) order by k.made desc), '[]')
      from mkpets.bookings k where k.gone is null and coalesce(k.ends, today) >= today - 7 and (me.boss or k.person = me.id)),
    'owed', case when me.boss then (select coalesce(jsonb_agg(jsonb_build_object('name', o.name, 'phone', o.phone, 'n', o.n, 'sum', o.sum) order by o.name), '[]') from (
        select k.name, k.phone, count(*) as n, sum(s.price) as sum from mkpets.sessions(friday - 6, friday) s join mkpets.bookings k on k.id = s.booking where not s.skipped group by 1, 2) o) end,
    'pay', case when me.boss then (select coalesce(jsonb_agg(jsonb_build_object('name', o.name, 'n', o.n, 'sum', o.sum) order by o.name), '[]') from (
        select p.name, count(*) as n, round(sum(s.price) * min(z.share / z.price), 2) as sum from mkpets.sessions(friday - 6, friday) s join mkpets.people p on p.id = s.person cross join mkpets.settings z where not s.skipped group by p.id, p.name) o) end,
    'people', case when me.boss then (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'areas', p.areas, 'does', p.does, 'days', p.days, 'times', p.times, 'boss', p.boss, 'off', p.off) order by p.boss desc, p.made) from mkpets.people p) end,
    'courses', case when me.boss then (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'starts', c.starts, 'at', to_char(c.at, 'HH24:MI'), 'place', c.place, 'size', c.size, 'left', mkpets.places(c.id)) order by c.starts), '[]') from mkpets.courses c where not c.off and c.starts >= today - 42) end,
    'waiting', case when me.boss then (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'sort', w.sort, 'area', w.area, 'service', w.service, 'name', w.name, 'phone', w.phone, 'more', w.more, 'made', w.made::date) order by w.made), '[]') from mkpets.waiting w) end);
end $$;

-- Changes only the boss can make.
create or replace function public.mkpets_team_do(d jsonb) returns jsonb language plpgsql security definer set search_path = '' set jit = off as $$
declare
  me mkpets.people := mkpets.member(d->>'key');
  x uuid := nullif(d->>'id', '')::uuid;
  estates text[];
  can text[];
begin
  if not me.boss then raise exception 'Only MK Pets can change that.'; end if;
  perform pg_advisory_xact_lock(706213);
  case d->>'what'
    when 'person' then
      select array_agg(distinct mkpets.words(v, 60)) into estates from jsonb_array_elements_text(coalesce(d->'areas', '[]')) v where btrim(v) <> '';
      select array_agg(distinct v) into can from jsonb_array_elements_text(coalesce(d->'does', '[]')) v where v in ('walk', 'home');
      if mkpets.words(d->>'name', 60) = '' then raise exception 'Add a name.'; end if;
      if x is null then insert into mkpets.people (name) values (mkpets.words(d->>'name', 60)) returning id into x; end if;
      update mkpets.people p set name = mkpets.words(d->>'name', 60), phone = mkpets.phone(d->>'phone'), areas = coalesce(estates, '{}'), does = coalesce(can, '{}'),
        days = coalesce(mkpets.numbers(d->'days', 1, 7), '{}'), times = coalesce(mkpets.numbers(d->'times', 6, 20), '{}'), off = coalesce((d->>'off')::boolean, false) where p.id = x;
    when 'invite' then return jsonb_build_object('invite', mkpets.invite(x));
    when 'lock' then delete from mkpets.keys where person = x;                 -- signs that person out everywhere
    when 'remove' then
      if exists (select 1 from mkpets.people where id = x and boss) then raise exception 'You can’t remove yourself.'; end if;
      if exists (select 1 from mkpets.bookings where person = x and gone is null and coalesce(ends, mkpets.now()::date) >= mkpets.now()::date) then raise exception 'They still have bookings. Move those first.'; end if;
      update mkpets.bookings set person = null where person = x;
      delete from mkpets.people where id = x;
    when 'move' then update mkpets.bookings set person = (d->>'person')::uuid where id = x;
    when 'stop' then
      update mkpets.bookings set gone = case when starts >= mkpets.now()::date then now() end, ends = case when starts >= mkpets.now()::date then ends else least(coalesce(ends, mkpets.now()::date), mkpets.now()::date) end where id = x;
    when 'course' then
      if (d->>'starts')::date is null or (d->>'at')::time is null or mkpets.words(d->>'place', 120) = '' then raise exception 'Add the first date, the time and the place.'; end if;
      insert into mkpets.courses (starts, at, place, size) values ((d->>'starts')::date, (d->>'at')::time, mkpets.words(d->>'place', 120), least(greatest(coalesce((d->>'size')::int, 8), 1), 30));
    when 'course off' then
      if exists (select 1 from mkpets.bookings where course = x and gone is null) then raise exception 'People have booked this one. Cancel their places first.'; end if;
      update mkpets.courses set off = true where id = x;
    when 'heard' then delete from mkpets.waiting where id = x;
    else raise exception 'Something went wrong. Refresh the page.';
  end case;
  return '{"ok": true}';
end $$;


-- 4. LOCK THE DOORS, THEN PRINT YOUR LINK

revoke all on all tables in schema mkpets from public, anon, authenticated;
revoke all on all functions in schema mkpets from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['open', 'times', 'book', 'booking', 'change', 'wait', 'team_in', 'team', 'team_do'] loop
    execute format('revoke all on function public.mkpets_%s(jsonb) from public', f);
    execute format('grant execute on function public.mkpets_%s(jsonb) to anon, authenticated', f);
  end loop;
end $$;
notify pgrst, 'reload schema';

select s.site || '#team-' || mkpets.invite() as "Your private team link (works once)" from mkpets.settings s;
