# 0001. Keep navigation and scan progress available across views

Status: Accepted

Date: 2026-12-17

## Context

Krabbx has four primary destinations. A collapsible sidebar took space from data tables, while the mobile menu hid the destinations. Organization scans already published live progress, but a full-screen overlay prevented users from inspecting results.

## Decision

Render a single navigation list in the header at 1024 CSS pixels and above and as a labeled bottom bar below that width. Use a centered 1100px frame, with expandable rows on narrow screens. Keep organization scan progress and launch state in the shared provider above the protected routes. Display progress and limits inline, mark results as provisional, and refresh results when the scan ends.

## Alternatives considered

Keeping the sidebar would preserve desktop habits but duplicate navigation and constrain the tables. A dismissible progress dialog would still interrupt work and need a separate way to recover progress after dismissal.

## Consequences

Navigation no longer needs a collapse preference. Sticky controls require safe-area padding and focus clearance. Rows can change during a scan, so expansion must follow stable record IDs. All launch buttons must share the same pending state.
