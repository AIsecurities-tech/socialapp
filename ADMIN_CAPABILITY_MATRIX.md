# Admin Capability Matrix

| Capability | Existing Route | Existing API | Functional | RBAC | Admin UI | Status |
|---|---|---|---|---|---|---|
| **Operations** | | | | | | |
| User Management | `/admins/users` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Admin Access | `/admins/admins` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Background Jobs | `/admins/jobs` | BullMQ API | Yes | `requireAdmin` | Yes | VERIFIED |
| Content Moderation | `/admins/content` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| **AI Platform** | | | | | | |
| Prompt Management | `/admins/prompts` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Provider Config | `/admins/providers` | Registry | Yes | `requireAdmin` | Yes | VERIFIED |
| LLM Routing Policy | `/admins/routing` | Registry | Yes | `requireAdmin` | Yes | VERIFIED |
| System Templates | `/admins/templates` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Generation Audit | `/admins/audit` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| **Commercial** | | | | | | |
| Subscription Plans | `/admins/plans` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Credit Ledgers | `/admins/credits` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Usage Metrics | `/admins/usage` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| **Growth** | | | | | | |
| Contact Requests | `/admins/contact-requests` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| Testimonials | `/admins/testimonials` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
| **Platform** | | | | | | |
| Integrations | `/admins/integrations` | Settings | Yes | `requireAdmin` | Yes | VERIFIED |
| Design Settings | `/admins/design` | Settings | Yes | `requireAdmin` | Yes | VERIFIED |
| Feature Flags | `/admins/feature-flags` | Settings | Yes | `requireAdmin` | Yes | VERIFIED |
| **Reliability** | | | | | | |
| System Health | `/admins/health` | API | Yes | `requireAdmin` | Yes | VERIFIED |
| Observability | `/admins/observability` | Logs | Yes | `requireAdmin` | Yes | VERIFIED |
| Security Audit | `/admins/security` | Logs | Yes | `requireAdmin` | Yes | VERIFIED |
| Analytics | `/admins/analytics` | Prisma/DB | Yes | `requireAdmin` | Yes | VERIFIED |
