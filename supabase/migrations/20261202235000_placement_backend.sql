-- Additive placement storage. Only trusted service adapters write evidence.
create schema placement_private;
revoke all on schema placement_private from public, anon, authenticated;
grant usage on schema placement_private to service_role;

create table placement_private.preferences (
  account_id uuid primary key references auth.users(id) on delete cascade,
  target text not null check (target in ('Accenture','TCS','Infosys','Wipro','Cognizant','Capgemini','General Campus Drive')),
  exam_window text not null check (exam_window in ('In <3 days','In 7 days','This Month'))
);
create table placement_private.pass (
  account_id uuid primary key references auth.users(id) on delete cascade,
  settlement_reference text not null unique check (length(trim(settlement_reference)) > 0),
  product text not null,
  currency text not null,
  amount_minor integer not null check (amount_minor >= 0),
  payment_status text not null check (payment_status in ('settled','pending','failed','refunded')),
  starts_at timestamptz not null,
  expires_at timestamptz not null check (expires_at > starts_at),
  revoked_at timestamptz
);
create table placement_private.day_one (
  account_id uuid primary key references auth.users(id) on delete cascade,
  verified_attempt_reference text not null unique check (length(trim(verified_attempt_reference)) > 0),
  verified_at timestamptz not null
);
create table placement_private.audit_slots (
  id uuid primary key,
  starts_at timestamptz not null,
  open boolean not null default false
);
create table placement_private.audit_bookings (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid not null unique references placement_private.audit_slots(id),
  request_key uuid not null,
  unique (account_id, request_key),
  unique (account_id)
);
grant select, insert, update on placement_private.pass, placement_private.day_one,
  placement_private.audit_slots, placement_private.preferences to service_role;

create function placement_private.simulator(target text) returns text
language sql immutable set search_path = '' as $$
  select case
    when target = 'Accenture' then 'Accenture Communication Simulator'
    when target in ('Wipro','Cognizant','Capgemini') then 'Versant / Mettl English Screen'
    when target in ('TCS','Infosys','General Campus Drive') then 'TCS / Infosys HR Rapid-Fire'
  end
$$;

create function public.placement_preferences_v1() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
        saved placement_private.preferences%rowtype;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  select * into saved from placement_private.preferences where account_id = owner_id;
  if not found then
    -- App signup already stores these two UI preferences in Auth metadata.
    -- Validate both values before fallback; metadata never grants access.
    select meta->>'target', meta->>'examWindow' into saved.target, saved.exam_window
    from (select raw_user_meta_data->'placement_preferences' as meta from auth.users where id = owner_id) as account
    where meta->>'target' in ('Accenture','TCS','Infosys','Wipro','Cognizant','Capgemini','General Campus Drive')
      and meta->>'examWindow' in ('In <3 days','In 7 days','This Month');
  end if;
  return jsonb_build_object('target_company_or_test', saved.target, 'exam_window', saved.exam_window,
    'recommended_simulator', placement_private.simulator(saved.target));
end
$$;

create function public.placement_save_preferences_v1(target_company_or_test text, exam_window text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if target_company_or_test is null or target_company_or_test not in ('Accenture','TCS','Infosys','Wipro','Cognizant','Capgemini')
    or exam_window is null or exam_window not in ('In <3 days','In 7 days','This Month')
  then raise exception 'Choose a valid target and exam window' using errcode = '22023'; end if;
  insert into placement_private.preferences as preferences (account_id, target, exam_window)
  values (owner_id, $1, $2)
  on conflict (account_id) do update set target = excluded.target, exam_window = excluded.exam_window;
  return public.placement_preferences_v1();
end
$$;

create function placement_private.active_pass(evidence placement_private.pass, checked_at timestamptz) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(evidence.product = 'placement-7-day-crash-pass'
    and evidence.payment_status = 'settled' and evidence.currency = 'INR'
    and evidence.amount_minor = 41100 and evidence.revoked_at is null
    and evidence.starts_at <= checked_at and evidence.expires_at > checked_at, false)
$$;

create function public.placement_access_v1() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
        evidence placement_private.pass%rowtype;
        active boolean;
        day_one_verified boolean;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  select * into evidence from placement_private.pass where account_id = owner_id;
  active := placement_private.active_pass(evidence, statement_timestamp());
  day_one_verified := exists(select 1 from placement_private.day_one where account_id = owner_id and verified_at <= statement_timestamp());
  return jsonb_build_object('version', 1, 'day1Open', true, 'day1Completed', day_one_verified,
    'passStatus', case when active then 'active'
      when evidence.product = 'placement-7-day-crash-pass' and evidence.currency = 'INR'
        and evidence.amount_minor = 41100 and evidence.revoked_at is null
        and evidence.payment_status in ('pending','failed') then evidence.payment_status
      else 'inactive' end,
    'unlockedPaidDays', case when active then '[2,3,4,5,6,7]'::jsonb else '[]'::jsonb end,
    'canBookRejectionAudit', active and day_one_verified);
end
$$;

create function public.placement_require_day_v1(day_number integer) returns void
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
        evidence placement_private.pass%rowtype;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if day_number is null or day_number not between 1 and 7 then
    raise exception 'Invalid Sprint day' using errcode = '22023';
  end if;
  if day_number = 1 then return; end if;
  select * into evidence from placement_private.pass where account_id = owner_id;
  if not placement_private.active_pass(evidence, clock_timestamp()) then
    raise exception 'Sprint day is locked' using errcode = '42501';
  end if;
end
$$;

create function public.placement_book_audit_v1(slot uuid, idempotency_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
        evidence placement_private.pass%rowtype;
        chosen placement_private.audit_slots%rowtype;
        booked placement_private.audit_bookings%rowtype;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if slot is null or idempotency_key is null then raise exception 'Slot and request key required' using errcode = '22023'; end if;
  select * into evidence from placement_private.pass where account_id = owner_id for update;
  if not placement_private.active_pass(evidence, clock_timestamp()) then
    raise exception 'An active, settled INR 411 Sprint pass is required' using errcode = '42501';
  end if;
  perform 1 from placement_private.day_one where account_id = owner_id and verified_at <= clock_timestamp() for update;
  if not found then raise exception 'Complete a verified Day 1 diagnostic first' using errcode = '42501'; end if;
  select * into booked from placement_private.audit_bookings where account_id = owner_id;
  if found then
    if booked.request_key <> idempotency_key or booked.slot_id <> slot then
      raise exception 'An audit is already booked for this account' using errcode = '23505';
    end if;
    return jsonb_build_object('booking_id', booked.id, 'status', 'booked');
  end if;
  select * into chosen from placement_private.audit_slots where id = slot for update;
  if not found or not chosen.open or chosen.starts_at <= clock_timestamp() then
    raise exception 'This audit slot is unavailable' using errcode = '23505';
  end if;
  if not placement_private.active_pass(evidence, clock_timestamp()) then
    raise exception 'Sprint access expired before booking' using errcode = '42501';
  end if;
  begin
    insert into placement_private.audit_bookings(account_id, slot_id, request_key)
      values(owner_id, slot, idempotency_key) returning * into booked;
  exception when unique_violation then
    raise exception 'This audit slot is unavailable' using errcode = '23505';
  end;
  return jsonb_build_object('booking_id', booked.id, 'status', 'booked');
end
$$;

revoke execute on function public.placement_preferences_v1(),
  public.placement_save_preferences_v1(text,text), public.placement_access_v1(),
  public.placement_require_day_v1(integer), public.placement_book_audit_v1(uuid,uuid) from public, anon;
grant execute on function public.placement_preferences_v1(),
  public.placement_save_preferences_v1(text,text), public.placement_access_v1(),
  public.placement_require_day_v1(integer), public.placement_book_audit_v1(uuid,uuid) to authenticated;
