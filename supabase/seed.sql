-- =====================================================================
-- seed.sql
-- Sample data so the dashboard shows real numbers:
--   1. Makes manager@demo.com the demo manager (role = manager)
--   2. Adds 12 sample use cases across 5 departments
--
-- BEFORE running: sign up in the app with
--   - manager@demo.com / Manager123!   (the demo manager)
--   - at least one normal employee account
-- The use cases are given to the existing EMPLOYEE profiles, looked up here
-- (no ids typed in). If there are no employees, the manager gets them.
--
-- Safe to run more than once: a use case with the same title is not added again.
-- Run it in Supabase: SQL Editor -> New query -> paste -> Run.
-- It needs 001_schema_rls.sql to have run first.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Demo manager
-- The SQL Editor is not "the app", so the role guard lets this through.
-- ---------------------------------------------------------------------

update public.profiles
set role = 'manager'
where id = (select id from auth.users where email = 'manager@demo.com');

do $$
begin
  if not exists (
    select 1 from public.profiles p
    join auth.users u on u.id = p.id
    where u.email = 'manager@demo.com' and p.role = 'manager'
  ) then
    raise notice 'manager@demo.com was not found. Sign up with it in the app, then run this file again.';
  end if;

  if not exists (select 1 from public.profiles) then
    raise exception 'No profiles yet. Sign up at least one account in the app, then run this file again.';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- 2. Sample use cases
-- n          = number used to share the use cases out between the authors
-- days_ago   = how long ago it was "created", so "newest first" looks real
-- ---------------------------------------------------------------------

with seed (n, title, problem, ai_tool, department, hours, status, manager_comment, days_ago) as (
  values
    (0,  'Drafting follow-up emails to leads',
         'Writing personal follow-up emails after sales calls took about 20 minutes each. Now I paste my call notes and get a first draft in seconds.',
         'ChatGPT', 'Sales', 4, 'In use', 'Great result. Please share your prompt with the team.', 30),
    (1,  'Summarising long customer contracts',
         'Before a renewal I had to read 30-page contracts to find the key terms. AI gives me a summary of prices, dates and notice periods.',
         'Claude', 'Sales', 3, 'In use', null, 27),
    (2,  'Social media post ideas',
         'Coming up with a week of LinkedIn posts took most of a Monday. AI suggests ideas and drafts that I edit.',
         'Gemini', 'Marketing', 2.5, 'In use', null, 25),
    (3,  'Blog article first drafts',
         'Turning an outline into a first draft of a blog article. I still rewrite it, but I no longer start from a blank page.',
         'Claude', 'Marketing', 3, 'Testing', 'Let us check the tone with the brand guide before rolling out.', 22),
    (4,  'Translating campaign texts',
         'Campaign texts must go out in three languages. AI translates them and a colleague only checks the result.',
         'ChatGPT', 'Marketing', 1.5, 'Idea', null, 20),
    (5,  'Explaining budget variances',
         'Every month I write comments on why costs differ from the budget. AI drafts the explanations from the variance table.',
         'Copilot', 'Finance', 2, 'In use', null, 18),
    (6,  'Excel formula help',
         'I lose time searching how to write complex Excel formulas. Copilot writes them for me from a plain description.',
         'Copilot', 'Finance', 1.5, 'In use', null, 15),
    (7,  'Checking invoices automatically',
         'Idea: let AI read supplier invoices and flag ones that do not match the purchase order.',
         'Other', 'Finance', 5, 'Rejected', 'Not with personal and supplier data in a public tool. Let us talk to IT first.', 13),
    (8,  'Writing job descriptions',
         'Each new job ad took half a day. AI creates a structured draft from a few bullet points about the role.',
         'ChatGPT', 'HR', 2, 'In use', null, 10),
    (9,  'Onboarding FAQ answers',
         'New employees ask the same questions. AI helps me write clear answers for the onboarding FAQ page.',
         'Claude', 'HR', 1, 'Testing', null, 8),
    (10, 'Writing scripts for routine tasks',
         'Small PowerShell and Python scripts for user accounts and reports. AI writes the first version and I test it.',
         'Copilot', 'IT', 4, 'In use', 'Good, but keep the code review step.', 5),
    (11, 'Answering helpdesk tickets',
         'AI suggests answers for common helpdesk tickets like password resets and printer problems.',
         'Claude', 'IT', 3, 'Idea', null, 2)
),
authors as (
  -- employees first; if there are none, everyone (so the file still works)
  select id, row_number() over (order by created_at, id) - 1 as rn
  from public.profiles
  where role = 'employee'
     or not exists (select 1 from public.profiles where role = 'employee')
),
author_count as (
  select count(*) as total from authors
)
insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id, hours_saved_per_week,
   status, manager_comment, created_at, updated_at)
select
  a.id,
  s.title,
  s.problem,
  s.ai_tool,
  d.id,
  s.hours,
  s.status,
  s.manager_comment,
  now() - make_interval(days => s.days_ago),
  now() - make_interval(days => s.days_ago)
from seed s
cross join author_count c
join authors a on a.rn = s.n % c.total
join public.departments d on d.name = s.department
where not exists (
  select 1 from public.use_cases u where u.title = s.title
);


-- ---------------------------------------------------------------------
-- 3. Check: what is in the database now
-- ---------------------------------------------------------------------

select d.name as department,
       count(u.id) as use_cases,
       coalesce(sum(u.hours_saved_per_week) filter (where u.status = 'In use'), 0) as hours_in_use
from public.departments d
left join public.use_cases u on u.department_id = d.id
group by d.name
order by d.name;
