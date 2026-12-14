# آرشیو و ممیزی Emergency-Live-Pack — 2026-12-14

این سند snapshot و سابقهٔ Emergency را پیش از هرگونه تخلیه یا غیرفعال‌سازی ثبت می‌کند. منبع اصلی تاریخچه Git همچنان مخزن Emergency و commitهای آن است؛ این سند جایگزین تاریخچه نیست.

- Repository: `mobinabinshun-beep/Emergency-Live-Pack`
- Default branch: `main`
- Exact audited main commit: `13d7e2fff4f72b3796c97733a92ba1659d4101f1`
- Machine QA identity in `build-info.json`: `EMERGENCY-L2-CANDIDATE-2026-12-07.5`
- Human QA: PENDING
- Owner approval: PENDING
- Emergency Pages setting was reported as enabled in its own contract; this audit did not disable repository settings.
- Tree inventory: 83 tracked files; 10 branch refs were returned by GitHub at audit time:
  `backup/pre-studio-gateway-alignment-2026-12-01`,
  `candidate/street-stars-beat-em-up-v1`,
  `codex/nugs-3line-correction-20261208`,
  `codex/nugs-line2-product-identity-20261208`,
  `feat/emergency-machine-qa-arm-2026-12-06`,
  `feat/emergency-session-cleanup-and-return-2026-12-06`,
  `fix/gateway-active-pack-identity-2026-12-11`,
  `l2/emergency-demo-alignment-2026-12-07`,
  `main`,
  `rework/emergency-candidate-guard-2026-12-06`.
- Emergency pull requests open at audit time: #4, #7, #8, #9.
- Main Live-Pack commit at audit time: `4de7f2147d39d3eb273fa84c319baf1e6bb56d6c`.

## نتیجهٔ مقایسهٔ درخت‌ها

مقایسه بر اساس Git blob SHA در سطح دو درخت دقیق انجام شد:
- فقط در Live-Pack: 14 مسیر.
- فقط در Emergency: 19 مسیر.
- مسیرهای مشترک با محتوای متفاوت: 24 مسیر.

Emergency snapshot از `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43` در Live-Pack منشأ گرفته و برای استقلال داده، namespaceهای `nu-emergency-*` و `nu.emergency.*` دارد. جایگزینی مستقیم فایل‌های Main با نسخه‌های Emergency باعث بازگشت بعضی قابلیت‌های جدیدتر Main می‌شود؛ از جمله مدل XP/level، رفتار Chaos، سیاست SVG-only و Settings/audio runtime. بنابراین snapshot به‌صورت یکپارچه روی Main کپی نمی‌شود.

## موارد قابل‌بررسی/انتقال انتخابی

- Arcane Shield، HP capsule و مواد تصویری: باید با implementation و assets فعلی Main تطبیق داده شوند؛ وجود markup/assets به‌تنهایی اثبات نمی‌کند تمام رفتارها در Main فعال‌اند.
- Launcher passport / calibration: فقط پس از تطبیق namespace و migration امن.
- اصلاحات Exchange و wallet: مدل XP و ledger در Main جدیدتر است؛ کپی Emergency ممنوع تا تست سازگاری.
- Emergency cleanup و return-to-Main: برای Runtime نهاییِ تک‌پکی لازم نیست؛ در صورت نیاز فقط قراردادهای ایزوله‌سازی به مستندات Main منتقل می‌شوند.
- Street Stars: کاندید محلی، placeholder art و Human QA pending؛ وارد دمو عمومی نمی‌شود.

## سیاست بایگانی

تاریخچهٔ commitها، refs و PRها شواهد provenance هستند. تخلیهٔ working tree به معنی حذف تاریخچه نیست. هر اقدام به تخلیه باید با یک commit قابل‌بازیابی و read-back انجام شود. اگر حذف refs، بستن Pages یا تنظیمات archive از دسترس ابزار نباشد، وضعیت «پارک‌شده ولی refs/settings باقی» گزارش می‌شود.


## نتیجهٔ اجرای تخلیه — 2026-12-14
- تاریخچهٔ تمام 10 ref در یک commit چندوالدی نگهداری شد: `9e42ba8c946a632c91dfcb73968348b73d8cc9bb`.
- تمام 10 branch ref با موفقیت به همان commit منتقل شدند.
- درخت فعال Emergency اکنون فقط فایل خالی `.nojekyll` را دارد؛ هیچ Runtime، صفحه، manifest، workflow یا محتوای اجرایی در شاخه‌های آن باقی نمانده است.
- PRهای باز #4، #7، #8 و #9 بسته شدند و متن/شواهد مهم آن‌ها در همین آرشیو و تاریخچهٔ Git حفظ شده است.
- تنظیم Repository Pages هنوز `has_pages=true` گزارش شده بود و ابزار فعلی امکان تغییر تنظیمات یا حذف deploymentهای قبلی را ندارد. بنابراین مخزن از نظر محتوا خالی و refs یکپارچه‌اند، اما خاموش‌بودن Pages و حذف URL قدیمی هنوز تأیید نشده است و نباید ادعا شود.
