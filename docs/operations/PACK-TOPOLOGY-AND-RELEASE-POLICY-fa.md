# اصل حاکم پک‌ها و انتشار N.U — تصمیم مالک محصول

تاریخ ثبت: 2026-12-14

## تصمیم قطعی

1. در سطح محصول فقط دو جایگاه مجاز وجود دارد: **Main Live-Pack** و **Emergency موقت**. این دو جایگاه به معنی دو نسخهٔ عمومی یا دو Runtime هم‌زمان نیستند.
2. تنها Runtime اجرایی، مرجع کد و مقصد انتشار عمومی، مخزن `mobinabinshun-beep/Live-Pack` و شاخهٔ `main` است.
3. Emergency یک جایگاه موقت و غیرفعال برای نگهداری شواهد/آمادگی مسیر آزمون انسانی است؛ تا وقتی مسیر QA انسانی واقعی و ایمن آماده نشده، هیچ توسعه، انتشار، نمایش، لینک، انتخاب‌گر یا اجرای موازی در آن مجاز نیست.
4. تمام قابلیت‌های مفید Emergency و شاخه‌های موازی باید ابتدا با Live-Pack فعلی مقایسه شوند. فقط تغییرات غیرتکراری و سازگار، با حفظ رفتارهای جدیدتر Live-Pack و پس از Machine QA مقصد، به `main` منتقل می‌شوند. کپی کامل Snapshot قدیمی روی Main ممنوع است.
5. نسخه‌ها و شاخه‌های قدیمی پس از ثبت commit، فایل‌ها، تفاوت‌ها، تست‌ها و دلیل تصمیم، در تاریخچه/آرشیو نگهداری و از مسیر اجرا و انتشار خارج می‌شوند. حذف بی‌ردپای تاریخچه ممنوع است.
6. هیچ نسخهٔ سوم، شاخهٔ توسعهٔ موازی جدید، PR موازی یا Pages مستقل ایجاد نشود. تغییرات مجاز مستقیماً روی `main` انجام شوند.
7. دمو عمومی باید فقط یک ورودی و یک Runtime داشته باشد: `https://mobinabinshun-beep.github.io/mobinabinshun-beep/`. تا زمان تأیید انتشار، وضعیت باید QA-only و Human QA = PENDING بماند.
8. Machine QA، Human QA و Owner Product Approval سه شاهد مستقل‌اند. Machine PASS هرگز به‌جای تجربه و تأیید انسانی ثبت نمی‌شود.
9. شناسهٔ Runtime باید از artifact واقعی منتشرشده تولید شود. هیچ‌گاه Build ID یا Pack SHA را دستی و بدون ساخت/انتشار همان artifact تغییر ندهید.
10. هر بار که Runtime عمومی با Main هم‌تراز نیست، از مالک/تستر Human QA درخواست نشود؛ ابتدا نسخهٔ عمومی و شناسهٔ Runtime باید به commit تأییدشدهٔ Main برسند.

## وضعیت جاری — 2026-12-14

- Live-Pack `main`: `02916de4e45f9b43cf1d16e65073888ba2e4ff59`؛ نسخه `0.5.8-gen1-random-mini-games` و 67 فایل runtime.
- Machine QA روی همین commit: PASS، run `49186206422`؛ push validation PASS، run `49186206416`.
- قابلیت Emergency باقیماندهٔ قابل‌انتقال: چهار mini-game مستقل در `random-games.html` (F1، Tank، Blocks، Pong). این صفحه با کلید محلی `nu-random-games-v1` امتیازها را ذخیره می‌کند و Wallet مشترک را لمس نمی‌کند؛ لینک آن از Home اضافه شده و تست‌های static/browser دارد.
- Emergency `main`: `9e42ba8c946a632c91dfcb73968348b73d8cc9bb`؛ working tree فقط `.nojekyll`، 10 refs روی یک SHA، صفر PR باز. GitHub Pages setting همچنان ENABLED_UNVERIFIED است و خاموش‌بودنش تأیید نشده.
- انتشار عمومی commit `02916de4...` در حال انجام از مسیر Product تک‌پکی است؛ Human QA و Owner Approval تا دریافت تأیید انسانی PENDING می‌مانند.
- تجربه‌های دیگری مانند emergency-demo (صرفاً wrapper)، workflowهای اضطراری، validatorها و اسناد QA به Runtime منتقل نشدند؛ شواهدشان در آرشیو باقی است. کاندید Street Stars نیز به‌دلیل placeholder art و نبود Human QA وارد دمو نشد.

## قاعدهٔ انتقال Emergency

- منبع تاریخچه و شواهد: commit فوق و تمام refs/PRهای مخزن Emergency.
- مقصد واحد کد: Live-Pack `main`.
- انتقال runtime فقط به‌صورت انتخابی و با مقایسهٔ رفتار، namespace، migration داده، dependency closure و تست‌های مقصد انجام می‌شود.
- پس از ثبت کامل شواهد و انتقال موارد قابل‌قبول، Emergency از محتوای اجرایی خالی و به‌عنوان جایگاه رزروشدهٔ موقت غیرفعال می‌شود؛ تاریخچهٔ Git و شواهد ممیزی باید قابل‌بازیابی بمانند.
- تا زمانی که ابزار/API مجاز اجازهٔ حذف refs یا غیرفعال‌سازی تنظیمات Repository/Pages را ندهد، این محدودیت باید صریحاً گزارش شود و نباید ادعای خالی/آرشیو/غیرفعال‌سازی کامل شود.


## الحاقیهٔ نهایی یکپارچه‌سازی و انتشار — 2026-12-14

این الحاقیه وضعیت‌های قدیمی‌تر همین سند را در موارد متعارض جایگزین می‌کند.

### اصل قطعی تعداد پک‌ها

- در معماری محصول فقط دو جایگاه مجاز است: **Main Live-Pack** و **Emergency موقت**.
- فقط Main Live-Pack فعال، قابل اجرا و عمومی است. Emergency جایگاه پارک‌شده و خالی است؛ تا آماده‌شدن مسیر واقعی Human QA هیچ توسعه، انتشار، لینک، انتخاب‌گر یا اجرای موازی در آن انجام نمی‌شود.
- هیچ پک سوم، Runtime دوم، نسخهٔ عمومی موازی، branch-based demo یا dual-pack deployment مجاز نیست.
- تمام شاخه‌های تاریخی Live-Pack فقط برای بازیابی سابقه باقی می‌مانند: 31 ref همگی دقیقاً به commit واحد `9ae24819a0b7352f38c0527bf17eee272039adf0` اشاره می‌کنند؛ هیچ درخت کد موازی در این مخزن فعال نیست. PR باز: صفر.

### وضعیت دقیق Main Live-Pack و Runtime عمومی

- مخزن/شاخهٔ مرجع: `mobinabinshun-beep/Live-Pack@main`.
- commit دقیق: `9ae24819a0b7352f38c0527bf17eee272039adf0`.
- نسخه: `0.5.8-gen1-random-mini-games`.
- تعداد فایل‌های runtime منتشرشده: 67.
- Machine QA روی همین SHA: PASS، run `49186613061`.
- Push validation روی همین SHA: PASS، run `49186613025`.
- انتشار تک‌پکی در Pages: SUCCESS، run `49187703202`.
- workflow انتشار، artifact را از همین SHA ساخت، Build ID و Pack SHA را از commit واقعی ثبت کرد، همان شناسه را از `build-info.json` سرو‌شده خواند و برابری را تأیید کرد.
- شناسهٔ Runtime عمومی: `buildId = packSha = packCommit = runtimeCommit = 9ae24819a0b7352f38c0527bf17eee272039adf0`.
- Machine QA قابل نمایش در شناسنامهٔ عمومی: PASS؛ دو run هم‌SHA بالا ثبت شده‌اند.
- تنها URL عمومی: https://mobinabinshun-beep.github.io/mobinabinshun-beep/
- Human QA و Owner Product Approval همچنان PENDING هستند. انتشار، دمو عمومی QA است و به‌معنی Production Approval یا Human Acceptance نیست.

### نتیجهٔ ادغام انتخابی Emergency

- چهار mini-game مستقل F1، Tank، Blocks و Pong از Emergency با تست مقصد به `random-games.html` در Main منتقل شدند.
- امتیازها فقط در کلید localStorage مستقل `nu-random-games-v1` ذخیره می‌شوند؛ Wallet مشترک را تغییر نمی‌دهند.
- صفحه از Home Main قابل دسترسی است و تست‌های foundation/browser روی Main پوشش launch، pause/resume، keyboard و exit را دارند.
- wrapper اضطراری، validatorها و workflowهای QA اضطراری به Runtime عمومی منتقل نشدند؛ شواهدشان در آرشیو نگهداری می‌شود.
- Street Stars به‌دلیل placeholder art و نبود Human QA وارد دمو عمومی نشده است.

### وضعیت نهایی Emergency

- مخزن: `mobinabinshun-beep/Emergency-Live-Pack`.
- commit نهایی تخلیه: `39cc114fb774ebf7c1c550bfbdd791cb41876047`.
- درخت Git این commit خالی است (empty tree؛ صفر فایل).
- هر 10 ref روی همین commit واحد قرار دارند؛ PR باز: صفر.
- تاریخچهٔ قبلی و snapshot ممیزی در Git و `archive/emergency-l2/` حفظ شده‌اند.
- **محدودیت باقیمانده:** metadata مخزن هنوز `has_pages=true` گزارش می‌کند. ابزار متصل امکان خاموش‌کردن Repository Pages، آرشیوکردن تنظیمات مخزن یا حذف deploymentهای قبلی را در اختیار ندارد؛ بنابراین فقط خالی‌بودن درخت و پارک‌شدن refs تأیید شده است، نه خاموشی قطعی Pages. هیچ ادعای خلاف این ثبت نشود.

### قانون درخواست Human QA

تا زمانی که شناسهٔ Runtime جاری با commit و Pack SHA منتشرشده هم‌تراز و از URL عمومی read-back نشده باشد، از مالک یا تستر درخواست Human QA نکنید. اکنون انتشار و شناسه با SHA بالا هم‌تراز و Machine QA پاس است؛ مرحلهٔ بعدی فقط تجربه و گزارش انسانی است.


## اصلاحیهٔ نهایی شناسنامهٔ Runtime و پارک کاندیدها — 2026-12-14

این اصلاحیه وضعیت ثبت‌شده در بخش‌های قبلی را در مورد شناسنامهٔ جاری، نمایش کاندیدها و نسخهٔ اجرایی جایگزین می‌کند.

- در commit کد `370bd6774e5b4ac46ea1fbf25fe73e1ab09e077c`، شناسنامهٔ Current runtime در Launcher از `build-info.json` سرو‌شده خوانده می‌شود؛ دیگر به `pack-registry.json` یا `pack-passport.json` قدیمی و احتمالاً ناهماهنگ متکی نیست.
- UI فقط زمانی Runtime را `MAIN LIVE-PACK · RUNNING` نشان می‌دهد که `buildId`، `packSha`، `packCommit` و `runtimeCommit` دقیقاً برابر باشند، مخزن `Live-Pack` و ref برابر `main` باشد و Machine QA با همان SHA و حداقل دو run موفق ثبت شده باشد.
- کارت Runtime نسخه، Build SHA، Pack SHA، وضعیت Machine QA، شناسهٔ هر دو اجرای Machine QA و پیوند مستقیم به گزارش‌ها را نشان می‌دهد. Human QA و Owner Approval مستقل و PENDING باقی می‌مانند.
- تست مرورگر این قرارداد و عدم نمایش نسخه‌های موازی را پوشش می‌دهد؛ Machine QA و push validation روی commit کد فوق به‌ترتیب در runهای `49189077710` و `49189077683` موفق شدند.
- دو رکورد candidate قدیمی از فهرست جاری Runtime خارج و در `archive/candidate-identities/2026-12-14.json` نگهداری شدند. قابلیت Launcher Identities در Main پیاده‌سازی شده؛ کاندید قدیمی آن به‌عنوان هویت مستقل بازنشسته شد. کاندید Fading + Color-Mixing Brush بدون Human QA و بدون promotion، پارک و آرشیو شد.
- بخش Launcher به‌جای فهرست کاندیدهای فعال، فقط پیام آرشیو را نشان می‌دهد؛ هیچ candidate runtime موازی یا قابل‌انتخابی منتشر نمی‌شود.
- این الحاقیه فقط مستندات را به آخرین کد هم‌تراز می‌کند. پس از commit شدن این سند، workflowهای Main باید روی SHA حاصل اجرا شوند و Product فقط همان SHA نهایی را با Machine QA هم‌SHA به URL عمومی منتقل کند. شناسهٔ نهایی منتشرشده، مرجع حقیقت در `build-info.json` سرو‌شده خواهد بود.
- Emergency همچنان در commit خالی `39cc114fb774ebf7c1c550bfbdd791cb41876047` پارک است؛ هر 10 ref روی همان SHA قرار دارند. تنظیم Pages آن هنوز خاموش‌شده تأیید نشده است.
