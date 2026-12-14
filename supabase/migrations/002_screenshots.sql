-- =====================================================================
-- 002_screenshots.sql
-- Stretch goal: one screenshot (image) per use case.
--
--   - new column use_cases.screenshot_path
--   - private Storage bucket "screenshots" (images only, max 5 MB)
--   - Storage policies: only the author and managers can VIEW a screenshot;
--     only the author can UPLOAD or DELETE it
--   - the review-fields trigger is extended to protect screenshot_path
--
-- File path convention:  <user_id>/<use_case_id>/<file name>
-- The policies read the first folder (user_id) and the second (use_case_id).
--
-- Safe to run more than once. Run AFTER 001_schema_rls.sql.
-- Run it in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Column: where the screenshot is stored (null = no screenshot)
-- ---------------------------------------------------------------------

alter table public.use_cases
  add column if not exists screenshot_path text;


-- ---------------------------------------------------------------------
-- 2. Private bucket
-- public = false: files can only be opened with a short-lived signed link,
-- and only by someone the policies below allow.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'screenshots',
  'screenshots',
  false,
  5242880,                                            -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;


-- ---------------------------------------------------------------------
-- 3. Storage policies (on storage.objects, which already has RLS on)
-- (storage.foldername(name))[1] = first folder = the author's user id
-- (storage.foldername(name))[2] = second folder = the use case id
-- ---------------------------------------------------------------------

-- VIEW: the author, or any manager
drop policy if exists "screenshots: author or manager can view" on storage.objects;
create policy "screenshots: author or manager can view"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'screenshots'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_manager()
    )
  );

-- UPLOAD: only into your own folder, and only for a use case that is yours
drop policy if exists "screenshots: author can upload" on storage.objects;
create policy "screenshots: author can upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.use_cases u
      where u.id::text = (storage.foldername(name))[2]
        and u.user_id = auth.uid()
    )
  );

-- DELETE: only your own files (managers cannot delete them)
drop policy if exists "screenshots: author can delete" on storage.objects;
create policy "screenshots: author can delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- No UPDATE policy: a new screenshot is uploaded as a new file and the old one deleted.


-- ---------------------------------------------------------------------
-- 4. Trigger update (same as in 001, plus the two screenshot checks)
--   - screenshot_path must point into the author's own folder
--   - a manager reviewing someone else's use case cannot change it
-- ---------------------------------------------------------------------

create or replace function public.protect_use_case_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_app_request() then
    return new;
  end if;

  -- A screenshot must live in the author's own folder: <user_id>/...
  if new.screenshot_path is not null
     and split_part(new.screenshot_path, '/', 1) <> new.user_id::text then
    raise exception 'The screenshot must belong to the author of the use case.';
  end if;

  if tg_op = 'INSERT' then
    if not public.is_manager() then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if not public.is_manager() then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change the status or the manager comment.';
    end if;
  elsif old.user_id <> auth.uid() then
    -- a manager reviewing someone else's use case
    if new.user_id              is distinct from old.user_id
       or new.title             is distinct from old.title
       or new.problem           is distinct from old.problem
       or new.ai_tool           is distinct from old.ai_tool
       or new.department_id     is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week
       or new.screenshot_path   is distinct from old.screenshot_path then
      raise exception 'A manager can change only the status and the comment of another person''s use case.';
    end if;
  end if;

  return new;
end;
$$;
-- (the trigger itself already exists from 001 and keeps pointing to this function)
