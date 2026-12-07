cd C:\Users\Lenovo\Desktop\elimu-app\elimu-app
@'
-- =====================================================================
-- ELIMU - Schema ya Supabase (Iliyoboreshwa + Notes za Masomo)
-- Endesha faili hili lote kwenye: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Ni salama kuliendesha mara ya pili (halifuti data).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- JEDWALI ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  reg_no text,
  phone text,
  role text not null default 'student' check (role in ('admin','teacher','student')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (class_id, student_id)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  subject text not null default 'Somo la 1',
  title text not null,
  summary text,
  content text not null default '',
  class_id uuid references public.classes(id) on delete set null,
  published boolean not null default false,
  position int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.note_reads (
  note_id uuid not null references public.notes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (note_id, student_id)
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  class_id uuid references public.classes(id) on delete set null,
  note_id uuid references public.notes(id) on delete set null,
  duration_minutes int not null default 10,
  published boolean not null default false,
  allow_retake boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.quizzes add column if not exists allow_retake boolean not null default true;
alter table public.quizzes add column if not exists note_id uuid references public.notes(id) on delete set null;

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  text text not null,
  options jsonb not null,
  correct_index int not null,
  position int not null default 0
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score int not null,
  total int not null,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_notes_class on public.notes(class_id);
create index if not exists idx_questions_quiz on public.questions(quiz_id);
create index if not exists idx_attempts_student on public.attempts(student_id);
create index if not exists idx_attempts_quiz on public.attempts(quiz_id);

-- ---------- VIFAA VYA USALAMA ----------
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin','teacher') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.can_access_note(p_note_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.notes n
    where n.id = p_note_id
      and n.published
      and (
        n.class_id is null
        or exists (select 1 from public.enrollments e
                   where e.class_id = n.class_id and e.student_id = auth.uid())
      )
  )
$$;

create or replace function public.can_access_quiz(p_quiz_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.quizzes q
    where q.id = p_quiz_id
      and q.published
      and (
        q.class_id is null
        or exists (select 1 from public.enrollments e
                   where e.class_id = q.class_id and e.student_id = auth.uid())
      )
  )
$$;

-- ---------- PROFILE OTOMATIKI MTU ANAPOJISAJILI ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_class_id uuid;
  v_role text;
begin
  v_role := case when not exists (select 1 from public.profiles) then 'admin' else 'student' end;

  insert into public.profiles (id, full_name, email, reg_no, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    nullif(trim(coalesce(new.raw_user_meta_data->>'reg_no', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), ''),
    v_role
  );

  begin
    if coalesce(new.raw_user_meta_data->>'class_id', '') <> '' then
      v_class_id := (new.raw_user_meta_data->>'class_id')::uuid;
      if exists (select 1 from public.classes where id = v_class_id) then
        insert into public.enrollments (class_id, student_id)
        values (v_class_id, new.id)
        on conflict do nothing;
      end if;
    end if;
  exception when others then
    null;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RLS (Row Level Security) ----------
alter table public.profiles    enable row level security;
alter table public.classes     enable row level security;
alter table public.enrollments enable row level security;
alter table public.notes       enable row level security;
alter table public.note_reads  enable row level security;
alter table public.quizzes     enable row level security;
alter table public.questions   enable row level security;
alter table public.attempts    enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "profiles_update_teacher" on public.profiles;
create policy "profiles_update_teacher" on public.profiles for update to authenticated
  using (public.my_role() = 'teacher' and role = 'student')
  with check (role = 'student');

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin" on public.profiles for delete to authenticated
  using (public.is_admin());

-- classes
drop policy if exists "classes_select" on public.classes;
create policy "classes_select" on public.classes for select to anon, authenticated using (true);
drop policy if exists "classes_write" on public.classes;
create policy "classes_write" on public.classes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- enrollments
drop policy if exists "enroll_select" on public.enrollments;
create policy "enroll_select" on public.enrollments for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
drop policy if exists "enroll_write" on public.enrollments;
create policy "enroll_write" on public.enrollments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- notes
drop policy if exists "notes_select" on public.notes;
create policy "notes_select" on public.notes for select to authenticated
  using (public.is_staff() or public.can_access_note(id));
drop policy if exists "notes_write" on public.notes;
create policy "notes_write" on public.notes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- note_reads
drop policy if exists "note_reads_select" on public.note_reads;
create policy "note_reads_select" on public.note_reads for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
drop policy if exists "note_reads_insert" on public.note_reads;
create policy "note_reads_insert" on public.note_reads for insert to authenticated
  with check (student_id = auth.uid());

-- quizzes
drop policy if exists "quizzes_select" on public.quizzes;
create policy "quizzes_select" on public.quizzes for select to authenticated
  using (public.is_staff() or public.can_access_quiz(id));
drop policy if exists "quizzes_write" on public.quizzes;
create policy "quizzes_write" on public.quizzes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- questions
drop policy if exists "questions_staff" on public.questions;
create policy "questions_staff" on public.questions for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- attempts
drop policy if exists "attempts_select" on public.attempts;
create policy "attempts_select" on public.attempts for select to authenticated
  using (student_id = auth.uid() or public.is_staff());
drop policy if exists "attempts_delete_staff" on public.attempts;
create policy "attempts_delete_staff" on public.attempts for delete to authenticated
  using (public.is_staff());

-- ---------- RPC: maswali bila majibu sahihi ----------
create or replace function public.get_quiz_questions(p_quiz_id uuid)
returns table (id uuid, text text, options jsonb, "position" int)
language plpgsql stable security definer set search_path = public as $$
declare
  v_note_id uuid;
begin
  if not (public.is_staff() or public.can_access_quiz(p_quiz_id)) then
    raise exception 'Huna ruhusa ya quiz hii';
  end if;

  if not public.is_staff() then
    select note_id into v_note_id from public.quizzes where id = p_quiz_id;
    if v_note_id is not null and not exists (
      select 1 from public.note_reads where note_id = v_note_id and student_id = auth.uid()
    ) then
      raise exception 'Tafadhali soma notes za somo hili kwanza kabla ya kuanza quiz.';
    end if;
  end if;

  return query
    select q.id, q.text, q.options, q.position
    from public.questions q
    where q.quiz_id = p_quiz_id
    order by q.position, q.id;
end;
$$;

-- ---------- RPC: kuwasilisha majibu na kusahihisha server-side ----------
create or replace function public.submit_attempt(p_quiz_id uuid, p_answers jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_total int;
  v_score int;
  v_id uuid;
  v_allow_retake boolean;
  v_note_id uuid;
begin
  if not public.can_access_quiz(p_quiz_id) then
    raise exception 'Huna ruhusa ya quiz hii';
  end if;

  select allow_retake, note_id into v_allow_retake, v_note_id from public.quizzes where id = p_quiz_id;

  if v_note_id is not null and not exists (
    select 1 from public.note_reads where note_id = v_note_id and student_id = auth.uid()
  ) then
    raise exception 'Tafadhali soma notes za somo hili kwanza kabla ya kuwasilisha quiz.';
  end if;

  if not coalesce(v_allow_retake, true) then
    if exists (select 1 from public.attempts where quiz_id = p_quiz_id and student_id = auth.uid()) then
      raise exception 'Tayari umeshafanya quiz hii. Hairuhusiwi kurudia.';
    end if;
  end if;

  select count(*),
         count(*) filter (where (p_answers ->> qs.id::text)::int = qs.correct_index)
    into v_total, v_score
  from public.questions qs
  where qs.quiz_id = p_quiz_id;

  if v_total = 0 then
    raise exception 'Quiz hii haina maswali';
  end if;

  insert into public.attempts (quiz_id, student_id, score, total, answers)
  values (p_quiz_id, auth.uid(), v_score, v_total, p_answers)
  returning id into v_id;

  return json_build_object('attempt_id', v_id, 'score', v_score, 'total', v_total);
end;
$$;

-- ---------- RPC: masahihisho ya jaribio baada ya mwanafunzi kumaliza ----------
create or replace function public.get_attempt_review(p_attempt_id uuid)
returns table (
  question_id uuid,
  text text,
  options jsonb,
  selected_index int,
  correct_index int,
  "position" int
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_quiz_id uuid;
  v_student_id uuid;
  v_answers jsonb;
begin
  select a.quiz_id, a.student_id, a.answers
    into v_quiz_id, v_student_id, v_answers
  from public.attempts a
  where a.id = p_attempt_id;

  if v_quiz_id is null then
    raise exception 'Jaribio halijapatikana';
  end if;

  if not (v_student_id = auth.uid() or public.is_staff()) then
    raise exception 'Huna ruhusa ya kuona masahihisho haya';
  end if;

  return query
    select
      q.id as question_id,
      q.text,
      q.options,
      (v_answers ->> q.id::text)::int as selected_index,
      q.correct_index,
      q.position
    from public.questions q
    where q.quiz_id = v_quiz_id
    order by q.position, q.id;
end;
$$;

grant execute on function public.get_quiz_questions(uuid) to authenticated;
grant execute on function public.submit_attempt(uuid, jsonb) to authenticated;
grant execute on function public.get_attempt_review(uuid) to authenticated;
'@ | Set-Content -Path supabase\schema.sql -Encoding UTF8