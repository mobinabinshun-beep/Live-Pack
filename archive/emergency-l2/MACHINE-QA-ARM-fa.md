# بازوی آزمون ماشینی Emergency Live-Pack

- شناسه: NUGS-EMERGENCY-MACHINE-QA-ARM-001
- وضعیت: MERGED-TO-EMERGENCY-MAIN / NON-PUBLISHING / HUMAN-QA-SEPARATE
- مخزن هدف: mobinabinshun-beep/Emergency-Live-Pack
- نقش: اجرای آزمون ماشینی مکمل برای کاندید خط دو و تولید شواهد قابل مصرف در ممیزی خط سه

## 1. هدف و مرز اختیار

این بازو نسخه Emergency را در محیط محلی و ایزوله بررسی می‌کند. بازو جایگزین کار دستی خط دو نیست؛ آن را تکمیل می‌کند و شواهد ماشینی مستقل تولید می‌کند. نتیجه ماشینی نیز به‌تنهایی Human QA، پذیرش مالک، مجوز انتشار یا promotion به Main نیست.

این workflow صرفاً QA است. با دستور مالک درباره ممنوعیت انتشار Emergency تعارض ندارد و نباید به workflow انتشار تبدیل شود.

## 2. نحوه اجرا

- `tools/emergency_machine_qa.py`: بررسی manifest، هویت پک، Git blob SHA-1، اندازه فایل، مسیرهای امن، health probe و آزمون مرورگر.
- `tests/test_emergency_machine_qa.py`: آزمون واحد بازو، از جمله رد path traversal و تفکیک Machine PASS از Publication BLOCKED.
- `.github/workflows/emergency-machine-qa.yml`: اجرای خودکار در Pull Request، push به main و اجرای دستی.
- گزارش‌های `artifacts/emergency-machine-qa.json` و `artifacts/emergency-machine-qa.md`: artifact با نگهداری محدود ۱۴ روز.

آزمون مرورگر با static server محلی و Chromium اجرا می‌شود؛ wrapper اضطراری باید manifest و فایل‌های runtime را بررسی کند، سپس library نمایش داده شود، حداقل یک Game با فعال‌سازی دسترس‌پذیر صفحه‌کلید باز شود و بازگشت به Library کار کند. دو viewport دسکتاپ و موبایل بررسی می‌شوند. داده بازیکن در context موقت مرورگر است و به GitHub ارسال نمی‌شود.

## 3. خروجی و تفسیر

- `machine_qa_status`: نتیجه آزمون ماشینی؛ PASS یا FAIL.
- `publication_gate`: مجازبودن مسیر انتشار؛ PASS یا BLOCKED.
- `overall_status`: نتیجه کلی؛ ممکن است `BLOCKED_FOR_PUBLICATION` باشد حتی وقتی آزمون ماشینی PASS شده است.

در وضعیت فعلی manifest، مقدار deployment.pages برابر `UNAUTHORIZED-DEPLOYMENT-INCIDENT-OPEN` است؛ بنابراین انتظار درست این است که بازو آزمون محلی را اجرا کند، اما Publication Gate را BLOCKED گزارش کند. این دو نتیجه تناقض ندارند.

## 4. ممنوعیت‌ها

- این workflow هرگز GitHub Pages را deploy یا فعال نمی‌کند.
- workflow قدیمی `deploy-emergency-pages.yml` همچنان safety guard/no-op باقی می‌ماند؛ آن را تغییر ندهید.
- هیچ فایل یا branch از Main Live-Pack در این مخزن تغییر نمی‌کند.
- manifest یا وضعیت deployment برای سبز نشان‌دادن نتیجه دستکاری نمی‌شود.
- Machine PASS به manualBrowserQa یا humanAcceptance منتقل نمی‌شود.
- هیچ credential، save بازیکن یا داده خصوصی در artifact/log قرار نمی‌گیرد.
- خطاهای integrity، path traversal، hash mismatch یا runtime browser باید نتیجه FAIL ایجاد کنند؛ نبود شواهد PASS نیست.

## 5. عملیات و مسئولیت‌ها

1. خط دو همچنان ممیزی دستی و گزارش انسانی را طبق `MANUAL-QA-CHECKLIST-fa.md` انجام می‌دهد.
2. بازوی ماشینی در هر PR، push به main و اجرای دستی آزمون را اجرا می‌کند.
3. گزارش ماشین با run ID، commit SHA و artifact ثبت می‌شود.
4. خط سه فقط پس از بررسی provenance، machine report، manual report، manifest و gateهای خودش می‌تواند candidate را ارزیابی کند.
5. هر تغییر در تست‌ها باید همراه با آزمون منفی و مثبت باشد؛ حذف یا تضعیف gate برای گرفتن PASS ممنوع است.

## 6. معیار پذیرش

- [ ] Unit tests پاس شوند.
- [ ] تمام فایل‌های manifest مطابق Git blob SHA و byte-size باشند.
- [ ] مسیرهای نامطمئن و symlink رد شوند.
- [ ] health probe سالم باشد.
- [ ] wrapper فقط پس از integrity verification بازی را باز کند.
- [ ] library، شروع یک Game و بازگشت به Library در Chromium دسکتاپ و موبایل کار کند.
- [ ] گزارش ماشینی در artifact و Step Summary ثبت شود.
- [ ] publication gate در وضعیت فعلی Emergency همچنان BLOCKED بماند.
- [ ] هیچ Pages deployment، تغییر Main، Human QA یا Owner Approval خودکار رخ ندهد.

تا زمانی که workflow روی exact commit اجرا نشده و گزارش واقعی آن بررسی نشده است، این بازو `CODE-ADDED / CI-UNVERIFIED` است، نه MACHINE-PASS.


## 7. Merge and verified run — 2026-12-07

- PR #5 was merged to Emergency `main` by commit `dd542321ad9674e16f6b88bea2c9b2c646d5af6c`.
- Exact tested head before merge: `9287698df7703ee986cb3ea73601ffe7b40dda06`.
- Run [47705664853](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47705664853) completed successfully. Unit tests, manifest integrity, health probe, wrapper, desktop Chromium and mobile Chromium all passed.
- Artifact: `emergency-machine-qa-47705664853`, ID `16009954418`, SHA-256 `3bee02e698fbeb41e703a0982ab5c44e564370aa95ff82482629c19015cc661f`, expiry `2026-12-20T21:44:13Z`.
- The workflow is now installed on Emergency `main`. The merge commit itself has not yet been independently rerun; do not extend the pre-merge PASS to a new SHA without a run.
- Publication Gate remains BLOCKED; Human QA and Owner Approval remain PENDING.


## 8. Static integrity gate — installed 2026-12-07

- Added `scripts/validate-emergency-pack.mjs` and six negative/positive fixture checks in `scripts/test-emergency-pack-validator.mjs`.
- Added read-only workflow `.github/workflows/emergency-candidate-validation.yml`; it checks manifest lifecycle, provenance, safe paths, symlink rejection, file count/size limits, Git blob SHA-1, required files, optional assets and no-publication guard.
- Manifest inventory read-back: 63 entries; 62 payload files (`verify=true`); empty `.nojekyll` is the only `verify=false` metadata exception. `integrityCheckedFileCount` was corrected to 62.
- The manifest now explicitly records `NO_PUBLIC_DEPLOYMENT`, the historical incident URL (not an active test URL), and the observed repository setting `has_pages=true` with owner/admin action required.
- The validator is not allowed to clear the Pages incident, alter QA states or promote the candidate.
- Static validator run [47773869259](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47773869259) passed on exact SHA `fe62b395232cfb0d852bed8445c2bed60c0fa005`; the new `.2` runtime candidate requires a fresh run.


## 9. Emergency demo shell and Launcher Identities alignment — 2026-12-07

- `emergency-demo.html` now uses the same public demo visual language and approved welcome text: `Welcome to N.U — Public Test Demo`.
- Pack version/source identifiers are kept out of the visible demo shell; exact build identity remains available in the manifest and Launcher Identities registry.
- Current Main `launcher.html` and `nu-launcher.css` are ported; `nu-launcher.js` is ported with Emergency-only calibration, preference and motion keys.
- `build-info.json` now matches the Emergency manifest source snapshot and package version and includes the current identity registry.
- The machine QA wrapper check accepts the public demo status `DEMO READY` as well as the previous `EMERGENCY PACK VERIFIED` status.
- The static validator now checks build-info/manifest consistency, Launcher Identities markup/registry UI and Emergency-only storage namespaces.
- Generation-1 Random Games remains an intentional Emergency-only MiniGame chooser per the Line-1 classification and manual checklist; it is not to be deleted just because Main lacks that route.
- Candidate version: `EMERGENCY-L2-CANDIDATE-2026-12-07.3`. Exact-candidate machine/static QA is pending until workflows finish on the new main SHA. Human QA and owner approval remain PENDING.


## 10. Error diagnostics and expanded browser gate — 2026-12-07

- Failure panel now preserves the exact failed path and reason; the game iframe remains closed on verification failure.
- Optional-asset warning lists the missing asset path and fallback reason.
- Desktop/mobile Chromium smoke now opens Launcher Identities, checks the Emergency identity card and COPY IDENTITY control, in addition to the game-launch/Gateway-return path.
- Static validator checks the same wrapper diagnostic contract and includes a negative fixture for generic-only error output.
- Candidate version: `EMERGENCY-L2-CANDIDATE-2026-12-07.3`. Exact-candidate machine QA, static validation and no-deploy guard are pending.


## 11. Full runtime parity disposition — 2026-12-07

- Bootstrap provenance remains Live-Pack commit `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43`. Live-Pack/main `907ed843bdd00f9237afcc0ba74a0543f58d076c` is only the comparison reference; no full rebase was performed.
- 62 manifest-verified paths: 47 identical to Main, 14 intentionally different, and `random-games.html` absent from Main by design.
- Eight files differ only in Emergency localStorage/cache namespaces: `nu-engine.js`, `nu-exchange-engines.js`, `nu-exchange-guard.js`, `nu-exchange-lock.js`, `nu-exchange-sw.js`, `nu-exchange-visuals.js`, `nu-exchange.js`, `nu-health.js`.
- `nu-launcher.js` and `nu-motion.js` preserve Emergency-specific storage keys. `launcher.html` and `nu-launcher.css` are now aligned with Main.
- `nu-games.js` retains the separate Generation-1 Random Games chooser and Emergency shop-guide key; `random-games.html` is intentional candidate-only functionality.
- `index.html` remains the Emergency runtime entry, not the public Main host/picker. `build-info.json` is candidate-specific. `pixel-art-studio.html` retains the Human-QA candidate banner.
- `N.U-G.S-NAMING.md` is a superseded historical note outside the runtime manifest; it remains untouched.
- Candidate version 0.4 passed all machine/static/no-deploy gates on its exact SHA. Candidate version 0.5 restores the original bootstrap provenance in Manifest/build-info and must rerun the gates. Human QA and owner approval remain PENDING.


## 12. Candidate 0.4 exact-SHA gate evidence — 2026-12-07

- Machine QA PASS: run [47775694619](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47775694619), exact commit `bdacf2715fb6fea2656657278ba1d617845d7fd9`; desktop/mobile browser flow included game launch, Gateway return, Launcher Identities card and copy control visibility, and error-diagnostic contract.
- Evidence artifact ID `16040540544`, SHA-256 `d04018be0c3874137aaf65e88fa2aa9c262cf1bab4c754d6b72e8eca4be8a761`, expires 2026-12-21.
- Static Integrity Gate PASS: run [47775694426](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47775694426).
- No-Deploy Guard PASS: run [47775694504](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47775694504). No public deployment occurred.
- Human QA and Owner Product Approval remain PENDING; Pages setting remains enabled and requires owner/admin action.


## 13. Provenance correction — 2026-12-07

- Per `AGENTS.md` and the Emergency contract, `sourceRuntimeCommit` remains the original bootstrap commit `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43`; it must not be rewritten merely because a newer Main commit was used for comparison.
- `907ed843bdd00f9237afcc0ba74a0543f58d076c` is recorded separately as `comparisonMainCommit` / `sourceComparisonCommit`; the Launcher Identities port is explicitly attributed to this reference.
- The current candidate is not declared fully rebased. Line 2 preserves provenance; any later full rebase/merge belongs to the Line-3 gated process.
- Candidate version 0.5: `EMERGENCY-L2-CANDIDATE-2026-12-07.5`. Exact-candidate static/machine/no-deploy gates are pending after this metadata correction; previous 0.4 PASS evidence remains historical.


## 14. Candidate 0.5 exact-SHA evidence — 2026-12-07

- Machine QA PASS: [run 47776325949](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47776325949), exact commit `e0975611500284f1a327836eecdbe17bdf231fb0`, artifact `16040815772`, SHA-256 `6163d54cafd96cecb50944880a28c8cd7db0be193e252e1ab50baba5c665be3c`.
- Static Integrity Gate PASS: [run 47776326126](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47776326126).
- No-Deploy Guard PASS: [run 47776325987](https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/47776325987).
- Bootstrap provenance preserved at `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43`; `907ed843bdd00f9237afcc0ba74a0543f58d076c` remains comparison/ported-feature reference only.
- Manual QA, Human QA and Owner Approval remain PENDING; Pages setting remains enabled and requires owner/admin action.
