\pset format unaligned
\pset fieldsep ' | '
select u.email, m.role, w.id as workspace_id, w.name as workspace_name, w."isSuspended",
       s.status as sub_status, p.name as plan,
       (select count(*) from "Brand" b where b."workspaceId"=w.id) as brands,
       (select coalesce(sum(ct.amount),0) from "CreditTransaction" ct where ct."workspaceId"=w.id) as credits,
       (u."passwordHash" is not null) as has_password
from "User" u
join "Membership" m on m."userId"=u.id
join "Workspace" w on w.id=m."workspaceId"
left join "Subscription" s on s."workspaceId"=w.id
left join "Plan" p on p.id=s."planId"
order by u."createdAt";
