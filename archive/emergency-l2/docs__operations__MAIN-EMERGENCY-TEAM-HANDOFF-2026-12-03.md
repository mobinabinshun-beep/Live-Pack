# Emergency Live-Pack — Team Handoff Pointer
**Updated:** 2026-12-03

The authoritative cross-repository operating runbook is maintained in Product Source:
https://github.com/mobinabinshun-beep/mobinabinshun-beep/blob/Official-public-information-and-discovery-hub-for-N.U-(Niroo-Universe),-its-publishing-network,-projects,-publications-and-related-creative-works/docs/operations/LIVE-PACK-MAIN-EMERGENCY-TEAM-HANDOFF-2026-12-03.md

## Emergency repository state
- Repository: `mobinabinshun-beep/Emergency-Live-Pack`
- Change commit recorded during the handoff: `bd77e89d628174eea6d491aa1717bc9ca4daac18`
- Recovery branch: `backup/pre-studio-gateway-alignment-2026-12-01`
- Pack manifest version: `EMERGENCY-SNAPSHOT-2026-12-01.2`
- Studio page duplicate Game Library link was removed; manifest Studio blob SHA and byte count were refreshed.
- Pages workflow was amended to deploy on pushes to `main`; verify the resulting deployment run and deployed asset identity before claiming it is live.

## Rules for Emergency contributors
1. Keep Emergency a separately versioned temporary Live-Pack. Do not silently merge or overwrite Main.
2. Continue manual Line 2 work while Line 3 automation is repaired.
3. For every candidate, record exact commit SHA, manifest version, file blob IDs, byte sizes and test evidence.
4. The only tester entry URL is:
   https://mobinabinshun-beep.github.io/mobinabinshun-beep/index.html#library-section
5. Do not publish a second tester URL or call a candidate deployed without checking the actual Pages deployment and served build identity.
6. Coordinate Main promotion through the authoritative runbook. Archive authentication failure is tracked in Issue #2; never share credentials in source, comments or chat.

## Current known Line 3 blocker
Product Source Actions reports an invalid/unauthorized `NUGS_ARCHIVE_TOKEN` during private Archive clone. An authorized owner must rotate the credential and rerun the documented baseline and promotion workflows. This does not invalidate already-passing code regression checks, but it does mean the canonical deployment is not yet verified.
