\pset format unaligned
\pset fieldsep ' | '
select coalesce(p.name,'(no subscription)') as plan, s.status::text, count(*) as workspaces
from "Workspace" w
left join "Subscription" s on s."workspaceId" = w.id
left join "Plan" p on p.id = s."planId"
group by 1,2 order by 3 desc;
select '--- plan rows ---';
select name, "isActive", credits, "priceInr" from "Plan" order by credits;