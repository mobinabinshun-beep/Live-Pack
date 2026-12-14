# قرارداد عملیاتی Emergency Live-Pack

- شناسه: NUGS-EMERGENCY-LIVE-PACK-20261201
- نسخهٔ قرارداد: 2.0
- تاریخ اصلاح: 2026-12-07
- وضعیت: TEMPORARY LINE-2 CANDIDATE / PRODUCT-HOSTED PUBLIC QA PREVIEW / NOT A LIVE PACK
- مخزن کاندید: `mobinabinshun-beep/Emergency-Live-Pack`
- مخزن مرجع runtime: `mobinabinshun-beep/Live-Pack`
- میزبان آدرس عمومی دمو: `mobinabinshun-beep/mobinabinshun-beep`

## 1. اصل حاکم و تفکیک نقش مخازن

1. **Live-Pack تنها مرجع canonical runtime و تنها slot اصلی محصول است.** نسخهٔ اجرایی معتبر و جاری در شاخهٔ `main` این مخزن نگهداری می‌شود.
2. **Product repository میزبان انتشار و اتوماسیون تحویل است، نه منبع runtime مستقل.** آدرس عمومی دمو `https://mobinabinshun-beep.github.io/mobinabinshun-beep/` متعلق به Pages این مخزن است؛ اما فایل‌هایی که در آن آدرس نمایش داده می‌شوند باید از revision دقیق و تأییدشدهٔ Live-Pack دریافت شوند.
3. workflow با نام `deploy-live-pack-pages.yml` در Product repository، دو SHA مورد انتظار را می‌گیرد، Live-Pack را دریافت و SHA آن را pin می‌کند، Publication Guard و allowlist را اجرا می‌کند، فقط runtime مجاز را upload می‌کند و سپس همان آدرس عمومی را verify می‌کند.
4. workflow موجود در Live-Pack با نام `continuous-pages-deploy.yml` فقط runtime را validate می‌کند و deployment موازی انجام نمی‌دهد.
5. **Emergency یک workspace موقت خط دو و کاندید ممیزی است؛ نه Live-Pack دوم، نه source of truth، نه مقصد Pages و نه نسخهٔ عمومی.**
6. محتوای Emergency فقط برای پیش‌نمایش محلی، بررسی دستی و ثبت شواهد خط دو استفاده می‌شود. هیچ مسیر عمومی، iframe، selector یا لینک عمومی نباید آن را در دمو قابل انتخاب کند.

## 2. جایگاه و حدود خط دو

1. خط دو در همین مخزن کار دستی، محدود، افزایشی و قابل‌ردیابی انجام می‌دهد.
2. خط دو حق تغییر مستقیم Live-Pack، انتشار عمومی، deployment، promotion، تغییر secret/permission یا اعلام پذیرش محصول را ندارد.
3. هر تغییر runtime باید در `emergency-pack-manifest.json` با Git blob SHA-1 و byte-size دقیق ثبت شود؛ provenance و bootstrap source نباید بازنویسی شوند.
4. پیش‌نمایش فقط از ریشهٔ مخزن و به‌صورت local اجرا می‌شود:
   ```bash
   python3 -m http.server 8000
   ```
   سپس `http://localhost:8000/emergency-demo.html` باز می‌شود.
5. صفحهٔ محلی `emergency-demo.html` manifest، health probe و hash فایل‌های لازم را بررسی می‌کند و در صورت شکست، fail-closed می‌ماند. این سازوکار به‌هیچ‌وجه مجوز انتشار یا تأیید انسانی نیست.
6. کلیدهای Save/Wallet/Health/Launcher/Exchange و cache اضطراری با namespaceهای `nu-emergency-*` و `nu.emergency.*` جدا می‌مانند. داده‌ها browser-local هستند و نباید به GitHub منتقل شوند.

## 3. مسیر مجاز بررسی و ارتقا به Main

Emergency فقط در صورت عبور از تمام مراحل زیر می‌تواند نامزد ورود به تنها slot اصلی Live-Pack شود:

1. ثبت دقیق candidate ID، source commit، bootstrap provenance، تغییرات و manifest.
2. ممیزی کامل tree/diff، dependency closure، مجوز دارایی‌ها، امنیت، privacy، سازگاری و ریسک‌های runtime.
3. اجرای Static Integrity، Machine QA، regression و تست‌های مقصد روی revision دقیق.
4. ثبت Human QA واقعی و رفع blockerها؛ نتیجهٔ ماشینی جایگزین آزمون انسانی نیست.
5. تأیید صریح مالک محصول برای همان candidate و همان دامنهٔ تغییر.
6. اجرای مسیر Line 3 با backup قابل‌بازیابی، allowlist، provenance، destination tests، post-write verification و rollback evidence.
7. انتشار عمومی فقط از طریق Product deployment workflow و با دو SHA دقیق؛ هرگز از workflow یا Pages خود Emergency.
8. ثبت نتیجه، محدودیت‌ها، artifactها، run IDها و تصمیم نهایی در Repository مرجع عملیات.

تا زمانی که همهٔ مراحل و شواهد آن‌ها ثبت نشده‌اند، وضعیت candidate برابر PENDING / NOT PROMOTABLE باقی می‌ماند. موفقیت Machine QA به‌تنهایی مجوز merge، promotion یا deployment نیست.

## 4. وضعیت واقعی Candidate 0.5 در 2026-12-07

- Candidate: `EMERGENCY-L2-CANDIDATE-2026-12-07.5`
- Emergency main آخرین read-back: `bdd1ec91175f546a02b83288379f5e870907cd8f`
- Bootstrap source / `sourceRuntimeCommit`: `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43`
- Main comparison reference: `907ed843bdd00f9237afcc0ba74a0543f58d076c`؛ این فقط مرجع مقایسه و منشأ قابلیت portشده است و جایگزین bootstrap source نیست.
- Machine QA، Static Integrity و No-Deploy Guard روی commit ثبت‌شده PASS هستند.
- Human QA و Owner Product Approval: PENDING.
- Promotion eligibility: `false`.
- بنابراین این candidate هنوز به Live-Pack منتقل نشده و مجاز به نمایش عمومی نیست.

## 5. Guard، Pages و رخداد تاریخی

1. workflow `.github/workflows/deploy-emergency-pages.yml` یک no-op safety guard است و عمداً هیچ Pages deployment انجام نمی‌دهد.
2. این Guard فقط مسیر انتشار مستقیم از Emergency را می‌بندد؛ مانع deployment مجاز Product از Live-Pack نیست.
3. در 2026-12-02، workflow قدیمی Emergency به‌اشتباه چند deployment را اجرا کرد؛ runهای `46938871897`, `46939078577` و `46939758709` شواهد رخدادند. run `46939078577` شامل Deploy موفق بود.
4. Guard با commit `6585963d8fc06c8d6aab7de447f4e0ec3b951fa8` فعال شد. این Guard deploymentهای پیشین را حذف نمی‌کند و به‌تنهایی Pages setting را خاموش نمی‌کند.
5. در read-back مورخ 2026-12-07، metadata مخزن هنوز `has_pages=true` بود. غیرفعال‌سازی خود Pages نیازمند اقدام owner/admin در Settings → Pages است؛ این تغییر از این قرارداد یا workflow قابل‌ادعا نیست.
6. تا تأیید غیرفعال‌شدن Pages در تنظیمات، رخداد تنظیماتی Emergency به‌صورت OPEN ثبت می‌ماند؛ با این حال workflow فعلی نباید deployment جدیدی ایجاد کند.

## 6. قواعد ممنوع

- معرفی Emergency به‌عنوان پک زنده، نسخهٔ اصلی، محصول موازی یا مقصد Pages.
- نمایش، لینک‌کردن، embed کردن یا انتخاب Emergency در public demo.
- deployment مستقیم از Emergency یا خاموش‌کردن Guard برای راحتی انتشار Main.
- تغییر Live-Pack از خط دو یا promotion بدون Line 3 و تأیید صریح.
- تغییر `sourceRuntimeCommit` از `fef2eccca1cb0cb39b1e8a26040326f5b3f17f43` به comparison reference.
- ادعای Human QA، Owner Approval، promotion یا public deployment بدون read-back و شواهد دقیق.
- انتقال دادهٔ محلی بازیکن، token، secret یا اطلاعات خصوصی به GitHub.

## 7. مرجع و تقدم اسناد

این نسخهٔ 2.0 از 2026-12-07 به بعد قرارداد جاری Emergency است و تمام عبارات ناسازگار نسخه‌های قبلی، از جمله معرفی Emergency به‌عنوان live pack مستقل یا معرفی Live-Pack به‌عنوان URL عمومی Pages، را supersede می‌کند. گزارش مادر عملیات:
`Repository/Operations/2026-12-07/NUGS-LIVE-PACK-DELIVERY-AND-EMERGENCY-ROLE-CORRECTION-001-fa.md`.


## 8. اصلاحیهٔ مالک — تجربهٔ عمومی QA از طریق Gate Pack (2026-12-11)

این اصلاحیه بر تمام بندهای ناسازگار نسخهٔ 2.0، به‌ویژه ممنوعیت انتخاب یا embed شدن Emergency در دمو عمومی، تقدم دارد. ممنوعیت انتشار مستقیم از Pages خود مخزن Emergency همچنان برقرار است.

1. آدرس ورود تستر همان آدرس canonical محصول است: `https://mobinabinshun-beep.github.io/mobinabinshun-beep/index.html`. ورود همیشه با Main آغاز می‌شود.
2. فقط در صورت فعال بودن candidate دقیق Emergency، Gate Pack در صفحهٔ Home هر دو پک نمایش داده می‌شود. Gate Pack با Gateway یکی نیست: Gateway فقط Profile، List/Menu و Home را درون پک جاری ارائه می‌کند و هرگز روی Home نمایش داده نمی‌شود؛ Gate Pack فقط روی Home نمایش داده می‌شود.
3. تغییر پک فقط با نگه‌داشتن کنترل Gate Pack و تأیید صریح انجام می‌شود. Refresh، Gateway و مسیرهای داخلی نباید پک را تغییر دهند.
4. Product repository می‌تواند SHA دقیق Emergency را برای QA عمومی assemble کند؛ این مجوز فقط QA Preview است، نه Production Release. workflow no-deploy مخزن Emergency تغییر نمی‌کند.
5. حافظهٔ Main پایدار می‌ماند. حافظهٔ Emergency مستقل، موقت، قابل‌بازیابی پس از refresh و دارای انقضای 24 ساعت عدم فعالیت است؛ خروج تأییدشده از Gate Pack آن را پاک می‌کند. گزارش ارسال‌شده پاک نمی‌شود.
6. شناسنامهٔ candidate، خلاصهٔ تغییرات، Machine QA، وضعیت Human QA و چک‌لیست تست باید برای تستر قابل‌مشاهده باشند. Machine PASS به معنی Human PASS نیست.
7. پس از ادغام تأییدشده و بازنشستگی candidate، Gate Pack باید حذف شود؛ سابقه و شواهد candidate حفظ می‌شوند.

این اصلاحیه از 2026-12-11 مرجع جاری است. بندهای قدیمی «LOCAL QA ONLY» فقط به پیش‌نمایش داخلی خط دو و ممنوعیت Pages مستقل Emergency اشاره دارند و دیگر ممنوعیت QA عمومی از مسیر Product محسوب نمی‌شوند.
