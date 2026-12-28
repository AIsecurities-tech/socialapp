\pset format unaligned
\pset fieldsep ' | '
select w.name, 'post' as kind, p.id, p.status::text as detail
from "Workspace" w join "Brand" b on b."workspaceId"=w.id join "Post" p on p."brandId"=b.id
where w.name in ('Bellavista Trattoria','IronCore Fitness')
union all
select w.name, 'automation', a.id, a."isActive"::text
from "Workspace" w join "Brand" b on b."workspaceId"=w.id join "Automation" a on a."brandId"=b.id
where w.name in ('Bellavista Trattoria','IronCore Fitness')
union all
select w.name, 'brand', b.id, b.name
from "Workspace" w join "Brand" b on b."workspaceId"=w.id
where w.name in ('Bellavista Trattoria','IronCore Fitness')
union all
select w.name, 'product', pr.id, pr.name
from "Workspace" w join "Brand" b on b."workspaceId"=w.id join "Product" pr on pr."brandId"=b.id
where w.name in ('Bellavista Trattoria','IronCore Fitness')
union all
select w.name, 'socialaccount', sa.id, sa.platform::text
from "Workspace" w join "Brand" b on b."workspaceId"=w.id join "SocialAccount" sa on sa."brandId"=b.id
where w.name in ('Bellavista Trattoria','IronCore Fitness')
order by 1,2;
