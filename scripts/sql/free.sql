\pset format unaligned
\pset fieldsep ' | '
select u.email, w.name, w."createdAt"::date
from "Workspace" w
join "Subscription" s on s."workspaceId"=w.id
join "Plan" p on p.id=s."planId"
join "Membership" m on m."workspaceId"=w.id
join "User" u on u.id=m."userId"
where p.name='FREE' order by w."createdAt";
select '--- plan columns ---';
select column_name from information_schema.columns where table_name='Plan' order by ordinal_position;