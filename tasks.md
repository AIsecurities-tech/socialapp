# Implementation Plan: SocialApp client journey — first three features

## Overview

Scope: public discovery, customer login, dashboard navigation, Captions, Images and Calendar.

## Notes

Preserve the other four feature tabs, existing memberships, paid plan terms, and provider gates. Use the local web origin on port 4700. This slice does not cover all 27 requirements.

## Tasks

- [~] 1. Stabilize the public hero and calls to action. Replace rotating headlines with the approved fixed headline and owner-facing subline; link pricing and demo actions to functioning destinations. Keep the sample post visible and labelled. _Requirements: 1.1, 2.6, 6.1, 6.2, 6.9_
- [-] 2. Add a keyboard-accessible persistent Pause motion control. Stop wall and marquee animation, keep revealed text visible, and respect reduced motion even before stored preferences load. Test with storage unavailable and after reload. _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 23.3_
- [-] 3. Refine the first three showcase panels around client outcomes: write a caption, create a post image, and see scheduled posts. Use one labelled example from the actual screen per panel; do not claim drag-to-reschedule. Support arrow keys, Home and End and keep selection stable when a pointer crosses other tabs. Preserve the seven destinations. _Requirements: 1.4, 9.1, 9.2, 9.3, 9.4, 9.6_
- [-] 4. Preserve feature intent across password login. Return eligible users to the requested same-origin dashboard path and query using a validated internal destination, with forced reset and onboarding retaining precedence. Keep generic sign-in going to Overview. Test all three deep links. _Requirements: 9.2, 27.1, 27.3_
- [~] 5. Align authenticated feature navigation with the public labels. Give the caption and image forms plain-language instructions, state credit costs and show a practical next action when unavailable. Ensure the mobile menu closes after navigation and the active item matches the destination. _Requirements: 1.3, 1.4, 4.6, 24.4, 27.1_
- [-] 6. Make Calendar Month, Week and List read and update the same URL state as the sidebar. Handle unknown views with Month and do not present missing views as available. Show an actionable error when filling gaps fails; preserve schedules and avoid automatic retries of billable work. _Requirements: 1.4, 4.6, 9.6, 27.1_
- [~] 7. Checkpoint: run local Playwright journeys at 390 and 1280 pixels. Traverse each showcase panel through sign-in, exercise the sidebar and mobile menu, verify selected calendar view after refresh, check pause persistence and reduced motion, and assert no document overflow. Use non-billable interactions and record any untested provider operation separately. _Requirements: 5.3, 5.4, 5.6, 9.3, 24.3, 27.1, 27.3_

- [~] 8. Build a public “Watch it work” example in `apps/web/src/components/landing`: use one fictional restaurant offer throughout the brief, caption, image and calendar preview. Put the finished example in server-rendered HTML. Animate the transition when the visitor chooses a step, provide a static reduced-motion version, and label examples explicitly. Show a tour play button only when a playable recording, captions and transcript exist. _Requirements: 1.1, 1.4, 8.1, 8.2, 8.4, 22.6, 23.1_
- [x] 9. Connect the public page and pricing comparison to active paid `Plan` rows. Share INR price, GST and credit-limit formatting across both views. Read upcoming `Festival` rows and published, enabled testimonials; render example festival content as samples when no dates exist, and omit an empty testimonial section. Test empty and populated states without changing local customer records. _Requirements: 2.1, 2.2, 2.4, 6.5, 13.3, 15.1, 15.2, 17.5_
- [~] 10. Update `apps/web/src/middleware.ts` and the login page alongside task 4: carry the dashboard query as well as the pathname, use a single destination resolver, and show destination-specific help such as “Sign in to open your calendar.” Replace the HttpOnly-cookie explanation with a link to password recovery or account support. Add tests for reset-required, onboarding and normal member routing. _Requirements: 1.4, 24.1, 27.1, 27.3_
- [~] 11. Refine `dashboard/page.tsx` using existing workspace-scoped counts. For ordinary login, show one priority action: open posts awaiting review, schedule an approved post, or create the first caption. Distinguish failed content from failed publishing unless a publishing record confirms the latter. Give missing setup and unavailable workspace states distinct recovery actions without exposing technical errors. _Requirements: 1.3, 1.4, 16.2, 27.1; UI_UX_REDESIGN_PLAN REQ-10, REQ-11_
- [~] 12. Add local regression tests for demo example controls, database-backed public copy, and contextual login into each feature. Assert that an existing member returns to Calendar Week, plain sign-in opens Overview, and the priority action opens only the relevant workspace content. Run desktop and mobile tests on port 4700 without generating or publishing content. _Requirements: 5.6, 8.2, 9.3, 13.3, 15.2, 17.5, 27.1, 27.3_

## Task Dependency Graph

```json
{"waves":[{"id":0,"tasks":["2","3","4","6","9"]},{"id":1,"tasks":["5","8","10","11"]},{"id":2,"tasks":["1"]},{"id":3,"tasks":["7","12"]}]}
```
