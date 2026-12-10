# NUGS Issue Mentor Gen1 Demo

- Static page: `issue-mentor-demo.html`
- Local logic: `issue-mentor-demo.js`
- No backend, network calls, persistence, browser storage, GitHub token or API key.
- Inputs are processed in the browser only; output is advisory and uses textContent, not HTML injection.
- Content length is bounded; likely token/secret strings are flagged P0 and never displayed.
- All actions are READ_ONLY. The demo cannot create issues, change labels, edit repositories, run tools or deploy.
- This is a deterministic heuristic baseline, not a trained neural model.
- The page is intentionally standalone and not linked from the public landing page until exact browser QA and owner release approval.
