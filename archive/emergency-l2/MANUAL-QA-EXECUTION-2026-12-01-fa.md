# گزارش اجرای دستی خط دو — Emergency Live-Pack

- تاریخ بررسی: 2026-12-01
- مخزن هدف: `mobinabinshun-beep/Emergency-Live-Pack`
- شاخه: `main`
- HEAD بررسی‌شده: `41015f81602bd07aece1c460c6bb6c5338cc1419`
- نسخه پک: `EMERGENCY-SNAPSHOT-2026-12-01.1`
- Main Live-Pack: `mobinabinshun-beep/Live-Pack`
- Main source commit: `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43`
- وضعیت کلی: `SOURCE-INTEGRITY-VERIFIED / PAGES-DEPLOYMENT-BLOCKED / HUMAN-BROWSER-QA-PENDING`

## 1. مرزبندی مخازن

طبق `AGENTS.md`، `README.md` و `EMERGENCY-PACK-CONTRACT-fa.md`:

- این مخزن Emergency Live-Pack موقت و مستقل است.
- `mobinabinshun-beep/Live-Pack` مرجع Main است.
- خط دو فقط در Emergency تغییر می‌دهد و نباید Main را تغییر دهد.
- ادغام Emergency در Main وظیفهٔ خط سه و مشروط به backup، inventory، hash verification، dependency checks و QA gates است.
- حذف یا archive کردن Emergency تا زمان تصمیم مالک و انتقال تأییدشده مجاز نیست.

## 2. ممیزی Manifest و محتوای مخزن

Manifest: `emergency-pack-manifest.json`

- تعداد ورودی‌های manifest: 62
- تعداد فایل‌های دارای بررسی payload: 61
- استثنا: `.nojekyll` با `verify=false`
- فایل‌های مفقود در Git tree: 0
- اختلاف Git blob SHA-1: 0
- اختلاف byte-size: 0

روش بررسی: Git tree شاخهٔ `main` از GitHub خوانده شد و برای تک‌تک ورودی‌های manifest، مسیر، Git blob SHA و byte-size با tree مقایسه شد. نتیجه برای همهٔ 62 ورودی منطبق بود.

**محدودیت این شاهد:** این بررسی صحت محتوای ذخیره‌شده در Git را ثابت می‌کند؛ هنوز اثبات نمی‌کند که همان فایل‌ها از GitHub Pages به مرورگر سرو شده‌اند. آن مرحله پس از فعال‌شدن Pages و اجرای workflow باید با HTTP/browser انجام شود.

## 3. بررسی منطق صفحهٔ مستقل

فایل `emergency-demo.html` بررسی شد. منطق موجود:

1. Manifest را با query cache-busting و `cache: no-store` می‌خواند.
2. سازگاری schema و pack ID را بررسی می‌کند.
3. `health.txt` را می‌خواند و `status=ok` را الزامی می‌داند.
4. 61 فایل ردیابی‌شده را با چهار worker دریافت می‌کند.
5. byte-size و Git blob SHA-1 هر فایل را در مرورگر محاسبه و مقایسه می‌کند.
6. در HTTP error، hash mismatch یا مرورگر فاقد Web Crypto، صفحه را fail-closed می‌کند و بازی را باز نمی‌کند.
7. فقط پس از موفقیت بررسی‌ها، `index.html` همین Emergency origin را در iframe باز می‌کند.
8. asset اختیاری حذف‌شده را هشدار می‌دهد و fallback رندرر را اعلام می‌کند؛ داده یا gameplay ساختگی جایگزین نمی‌کند.

## 4. جداسازی دادهٔ Emergency

در کدهای بررسی‌شده، کلیدهای Emergency مستقل مشاهده شدند:

- `nu-engine.js`: `nu-emergency-world-save-v1`
- `nu-health.js`: `nu-emergency-health-records-v1`
- `nu-motion.js`: `nu-emergency-motion-level-v1`
- `nu-launcher.js`: کلیدهای preferences و calibration با پیشوند Emergency
- `nu-games.js`: save و shop-guide با پیشوند Emergency
- `nu-exchange-engines.js`: `nu.emergency.exchange.protocols.v1`
- `nu-exchange-sw.js`: cache با پیشوند `nu-emergency-exchange-offline-`

مدل ذخیره همچنان localStorage همین مرورگر است؛ این گزارش وجود Wallet سرورمحور، حساب مرکزی یا cross-device sync را تأیید نمی‌کند.

## 5. بررسی انتشار Pages

Workflow موجود: `.github/workflows/deploy-emergency-pages.yml`

Run بررسی‌شده:
https://github.com/mobinabinshun-beep/Emergency-Live-Pack/actions/runs/46608237381

- Run ID: `46608237381`
- Commit: `41015f81602bd07aece1c460c6bb6c5338cc1419`
- Checkout: PASS
- Configure Pages: FAIL
- Upload Pages artifact: SKIPPED
- Deploy Pages: SKIPPED

خطای دقیق ثبت‌شده در log:

`Create Pages site failed. Error: Resource not accessible by integration`

بنابراین workflow فعلی نتوانسته Pages site را ایجاد کند. این یک محدودیت دسترسی/تنظیمات Pages است، نه خطای Manifest یا runtime. هیچ ادعای deployment یا URL زنده در این گزارش ثبت نمی‌شود.

### اقدام لازم برای بازکردن مسیر انتشار

در تنظیمات همین مخزن `Emergency-Live-Pack`:

1. Settings → Pages
2. Build and deployment → Source = GitHub Actions
3. سپس Actions → Deploy Emergency Live-Pack Pages → Run workflow

این اقدام فقط Pages همین مخزن اضطراری را فعال می‌کند؛ Main Live-Pack را تغییر نمی‌دهد و به معنی merge یا release نیست.

## 6. وضعیت تست انسانی

چک‌لیست اصلی `MANUAL-QA-CHECKLIST-fa.md` مرجع تست انسانی باقی می‌ماند.

- Source manifest/tree consistency: PASS
- Browser-delivered HTTP integrity: PENDING
- Public Pages deployment: BLOCKED
- Desktop browser gameplay: PENDING
- Mobile portrait/landscape: PENDING
- Bubble Hunt / Mana Collector / Chaos Attack interaction: PENDING
- Save persistence / Emergency namespace isolation: PENDING
- Human acceptance: PENDING

هیچ checkbox انسانی به‌صورت خودکار PASS نشده است.

## 7. مرز تغییرات

- هیچ فایلی در Main Live-Pack تغییر نکرده است.
- هیچ merge یا promotion انجام نشده است.
- Emergency Live-Pack همچنان snapshot موقت مستقل است.
- asset اختیاری `assets/nu-celestial-city.png` در این snapshot وجود ندارد؛ Manifest حذف آن را ثبت کرده و fallback رندرر را اعلام می‌کند.
- این build دمو/محیط QA است، نه release محصول.

