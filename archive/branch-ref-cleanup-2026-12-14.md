# بایگانی شاخه‌های موازی Live-Pack — 2026-12-14

هدف این اقدام: حفظ کامل تاریخچهٔ شاخه‌ها، اما حذف اختلاف نسخه‌های فعال و پارک‌کردن تمام refs روی یک درخت واحد `main`. هیچ کد شاخه‌ای بدون بررسی به Main کپی نمی‌شود.

## وضعیت مرجع
- Main قبل از یکپارچه‌سازی refs: `ae6c0b6cf24e9077bab794286ab93a717942871d`.
- شاخهٔ Main شامل Settings/Accessibility/Avatar/Sonification، SVG-only graphics policy، Issue Mentor demo و آزمون‌های جاری است.
- بررسی مقایسه‌ای نشان داد `feat/settings-accessibility-avatar-audio-suite` و شاخه‌های QA مربوط به SVG-only و browser smoke از Main عقب هستند.
- `sync/product-runtime-allowlist-2026-12-13` با وجود 28 commit جلوتر، 140 commit عقب‌تر و دارای پیاده‌سازی قدیمی‌تر Chaos/XP است؛ ادغام کامل آن موجب regression می‌شود.
- Issue Mentor demo و تست‌هایش قبلاً در Main هستند؛ شاخه‌های issue-mentor قدیمی‌تر/تغییرمسیر داده‌شده‌اند.
- Audio Lab و Conditional Pack Switcher فقط کاندیدهای PR باز هستند و Human QA ندارند؛ در ناوبری عمومی وارد نمی‌شوند.
- شاخهٔ playtest station یک صفحهٔ آزمایشی مستقل است و در دمو اصلی ادغام نمی‌شود.
- شاخه‌های backup/pre-promotion فقط شواهد rollback و snapshot هستند و نباید به‌عنوان نسخهٔ اجرایی مستقل شناخته شوند.

## refs ثبت‌شده پیش از پارک

| Branch | SHA | طبقه‌بندی |
|---|---|---|
| automation/continuous-pages-deploy-2026-11-30 | 3d8cd5c3f638612f2f1e984da815e6081e0d61ea | historical workflow snapshot |
| backup/pre-livepack-2026-11-29-9e64604 | 9e64604bcd94fa71295613667aa2ab6928ec9e16 | rollback archive |
| backup/pre-promotion-2151170970f7-47554794848 | 2151170970f746f73c06741c2220ff5277b7b037 | rollback archive |
| backup/pre-promotion-40d3befd62df-49179309171 | 40d3befd62df4afe9c3f31bf1e16ccb5c7dec2f3 | verified prior runtime |
| backup/pre-promotion-49a0c5be7bdc-47557900028 | 49a0c5be7bdc8ff3a518b831abe3c5e79bfcb6d0 | rollback archive |
| backup/pre-promotion-517b67381983-49067130307 | 517b67381983617b340678cbcbeb1431a27763e3 | rollback archive |
| backup/pre-promotion-5f735f1cc65b-49066238896 | 5f735f1cc65be4a6eb11d0a3be54b6d586f7f3b5 | owner-reported runtime identity; not current Main |
| backup/pre-promotion-627a470c3a83-48489497003 | 627a470c3a832bac7b358e0c003e585cdc603922 | rollback archive |
| backup/pre-promotion-68dcb069e049-48696116875 | 68dcb069e0491494f8a64f077bbb763be5db071f | rollback archive |
| backup/pre-promotion-907ed843bdd0-47810368536 | 907ed843bdd00f9237afcc0ba74a0543f58d076c | comparison baseline |
| backup/pre-promotion-b4805fa61c2e-49113620776 | b4805fa61c2e19f88a4c310b75a79f7cd9b670de | rollback archive |
| backup/pre-promotion-bf835cb33598-47553980972 | bf835cb33598a2b5b3e302825a2a73a323e91581 | rollback archive |
| backup/pre-promotion-cd44708b0b96-49068369747 | cd44708b0b96da6412176db7d514eb6e9378ea0a | rollback archive |
| backup/pre-promotion-cd44708b0b96-49082087890 | cd44708b0b96da6412176db7d514eb6e9378ea0a | duplicate rollback ref |
| backup/pre-promotion-de5d82c8fc80-47558949404 | de5d82c8fc803a6ba07723673ac3df825072bb8c | rollback archive |
| codex/nugs-3line-correction-20261208 | 627a470c3a832bac7b358e0c003e585cdc603922 | same SHA as archived backup |
| feat/conditional-canonical-pack-switcher-2026-12-06 | 5533b4f027c1648ed7d0bd03de5fb6767b0b8840 | unapproved PR #5; park |
| feat/issue-mentor-demo-001 | 4867894d357deef6921d3b7a7fdd7a1ed465cf79 | superseded; feature already in Main |
| feat/public-audio-lab-candidate-001 | b3c326a4e32c5f12bd544c7624e0685780c554f3 | unapproved PR #4; park |
| feat/settings-accessibility-avatar-audio-suite | 87584a2a1b9ad2ecfa9db09f61a56de4a64d2e74 | superseded; Main is newer |
| fix/gate-pack-scope-and-launcher-gateway-2026-12-13 | fc34dd5fb6a3da2088796bcf635397338cde1740 | superseded/park |
| fix/gateway-active-pack-identity-2026-12-11 | 6eb170b7c78b90d9d4d7f20556a25e0878abee45 | superseded/park |
| fix/issue-mentor-demo-layout-001 | 1305f5305d4282e77fd34f6688a4bb5d11b3f8a9 | superseded; Main contains relocated demo |
| fix/issue-mentor-package-boundary-001 | 9289b5bccbcfce1e59c8aa0db9bc7a461b2f6892 | superseded; Main contains package boundary |
| fix/live-pack-push-validation-only-2026-11-30 | e2db862964e4e6f1c71bb183d95fd5424893a7ba | superseded; Main validation workflow newer |
| main | ae6c0b6cf24e9077bab794286ab93a717942871d | canonical |
| qa/final-runtime-browser-smoke-2026-12-14 | 72b5c12656e547c21cfe9e5d3d768833f11716ed | QA snapshot; superseded by Main |
| qa/validate-svg-only-runtime-2026-12-14 | 56215cf1279ce66f2ddb1a7bc89656c5d533ee0c | QA snapshot; superseded by Main |
| qa/validate-svg-only-runtime-final-2026-12-14 | 160584c53a81eb1758b48c60e96ac2135b2c3483 | QA snapshot; superseded by Main |
| reconstruction/playtest-station-20261129 | f32e48a46128b8fe85d3e5ec6005c8c257c2ab9c | standalone playtest candidate; park |
| sync/product-runtime-allowlist-2026-12-13 | bbdbdb9781b39749c483effbe8c92004bb229401 | older runtime parity candidate; not merged due regressions |

## روش پارک

یک commit یکپارچه با درخت دقیق Main و parentهای تمام branch tipهای فوق ساخته می‌شود. سپس تمام refs به همان commit منتقل می‌شوند. بدین ترتیب:
- همهٔ commitها و شاخه‌های تاریخی از طریق parent graph قابل‌بازیابی می‌مانند.
- هیچ branch ref با درخت کد متفاوت فعال باقی نمی‌ماند.
- فقط یک snapshot کد روی همهٔ refs وجود خواهد داشت؛ نام refs تا وقتی ابزار حذف ref در دسترس نباشد باقی می‌ماند.
- PRهای باز کاندیدهای پارک‌شده بسته می‌شوند، نه اینکه به‌عنوان محصول پذیرفته‌شده merge شوند.

این اقدام حذف تاریخچه یا ادعای Human QA نیست.


## نتیجهٔ اجرا
- یک commit چندوالدی برای نگهداری تاریخچهٔ تمام 30 ref ساخته شد: `03109e6f9ee17d6a8bddcce0c404487a6d74c737`.
- تمام 30 شاخهٔ ثبت‌شده، از جمله `main`، با موفقیت به همین commit و همین درخت واحد منتقل شدند. محتوای نسخه‌های شاخه‌ای در تاریخچهٔ والدها باقی است؛ هیچ کد شاخه‌ای به‌صورت کورکورانه جایگزین Main نشد.
- PRهای باز #4 و #5 بسته شدند؛ هیچ‌کدام merge یا تأیید محصول نشدند.
- ref names به‌دلیل نبود ابزار حذف ref باقی می‌مانند، اما همهٔ آن‌ها دقیقاً یک SHA و یک درخت دارند و نسخهٔ موازی فعال نیستند.
