# چک‌لیست تست دستی Emergency Live-Pack

Build identity: `EMERGENCY-L2-CANDIDATE-2026-12-07.5`
Public QA entry: `https://mobinabinshun-beep.github.io/mobinabinshun-beep/index.html` → Main Home → Gate Pack → Emergency.
Internal Line-2 preview remains available at `http://localhost:8000/emergency-demo.html`.

> **مرز انتشار:** تسترها از مسیر عمومی Product و Gate Pack استفاده می‌کنند؛ خود مخزن Emergency همچنان Pages مستقل ندارد. این فقط QA Preview است، نه Production Release. عبور از چک‌لیست به‌تنهایی مجوز promotion نیست.


## A. بارگذاری پک
- [ ] از لینک canonical وارد Main می‌شوم و فقط با Gate Pack وارد candidate دقیق Emergency می‌شوم.
- [ ] متن Welcome مطابق مرجع نمایش داده می‌شود؛ شناسهٔ build و commit در گزارش tester ثبت می‌شود و در UI عمومی نمایش داده نمی‌شود.
- [ ] health probe برابر status=ok است.
- [ ] 62 فایل runtime با Git blob SHA-1 و byte-size تأیید می‌شوند؛ `.nojekyll` metadata از payload check مستثناست.
- [ ] در صورت hash mismatch یا HTTP error بازی بارگذاری نمی‌شود.
- [ ] هشدار asset اختیاریِ حذف‌شده نمایش داده می‌شود و fallback رندرر کار می‌کند.

## B. بازی‌ها
- [ ] صفحهٔ بازی از همان origin و Emergency-Live-Pack بارگذاری می‌شود.
- [ ] Bubble Hunt قابل شروع و تعامل است.
- [ ] Mana Collector قابل شروع و تعامل است.
- [ ] Chaos Attack قابل شروع و تعامل است.
- [ ] ناوبری Gateway، برگشت به Library و تغییر بازی کار می‌کند.
- [ ] خطای کنسول، فایل 404 یا خطای resource ثبت می‌شود.

## C. داده و ذخیره
- [ ] ذخیرهٔ محلی بعد از refresh باقی می‌ماند.
- [ ] کلیدهای Emergency با پیشوندهای `nu-emergency-*` و `nu.emergency.*` ذخیره می‌شوند.
- [ ] کلیدهای Main (`nu-world-save-v1` و سایر کلیدهای canonical) دست‌نخورده باقی می‌مانند.
- [ ] دادهٔ Emergency با Main origin قاطی نمی‌شود، با وجود origin مشترک GitHub Pages.
- [ ] رفتار Wallet و تراکنش‌ها بررسی می‌شود.
- [ ] مشخص است داده‌ها localStorage همین مرورگرند و server sync ندارند.

## D. دستگاه‌ها
- [ ] Desktop Chromium، viewport معمولی.
- [ ] Mobile Chromium، portrait.
- [ ] Mobile Chromium، landscape.
- [ ] لمس و صفحه‌کلید جداگانه بررسی شوند.

نتیجهٔ انسانی تا زمان ثبت گزارش tester برابر PENDING است. هیچ‌یک از checkboxها به‌صورت خودکار PASS نمی‌شوند.


## E. Generation 1 Random Games — intentional Emergency-only MiniGame chooser
- [ ] Random Game card is visible in Generation 1 Library and opens the MiniGame chooser.
- [ ] Pixel F1 Overtake starts, lane changes work, score increases on overtakes, collision ends the run.
- [ ] Pixel Tank Battle starts, movement and firing work, targets can be cleared.
- [ ] Pixel Blocks starts, pieces move/rotate/drop, completed rows clear and score increases.
- [ ] Pixel Pong starts, player paddle moves, ball rebounds, CPU score/loss is handled.
- [ ] Random Game selects one of the four mini-games.
- [ ] Pause/resume, restart and exit work for each mode.
- [ ] Keyboard and touch controls are usable.
- [ ] Best scores persist only under `nu-emergency-random-games-v1`; no shared Wallet/Save key is written.
- [ ] No console errors, missing resources or unexpected network calls.

These are manual checks, not auto-PASS. Record browser, viewport, exact candidate commit and evidence. Keep human acceptance PENDING until an actual tester report is recorded.


## G. Launcher Identities — Line-2 candidate checks

- [ ] Launcher opens and the CALIBRATION / IDENTITIES tabs are available.
- [ ] IDENTITIES tab loads the registry from `build-info.json`.
- [ ] Emergency candidate card displays the exact identity ID and pack version.
- [ ] Machine QA, Human QA, Owner Approval and deployment states are not conflated.
- [ ] COPY IDENTITY control copies the identity record without exposing local save data.
- [ ] Launcher calibration, preferences and motion state use Emergency-only storage keys.
- [ ] Main canonical storage keys remain untouched.


## H. Gate Pack، حافظهٔ موقت و گزارش انسانی
- [ ] ورود به لینک canonical همیشه Main را باز می‌کند.
- [ ] Gate Pack فقط در Home دیده می‌شود و از Gateway از نظر ظاهر و رفتار متمایز است.
- [ ] سؤال انگلیسی ورود به Emergency نمایش داده می‌شود؛ انصراف در Main می‌ماند.
- [ ] سؤال انگلیسی بازگشت به Live Pack نمایش داده می‌شود؛ انصراف در Emergency می‌ماند.
- [ ] Refresh و Gateway داخل Emergency کاربر را به Main برنمی‌گردانند.
- [ ] حافظهٔ Main پس از رفت‌وآمد حفظ می‌شود.
- [ ] حافظهٔ موقت Emergency پس از refresh حفظ و پس از 24 ساعت عدم فعالیت منقضی می‌شود.
- [ ] خروج تأییدشده از Emergency فقط حافظهٔ موقت Emergency را پاک می‌کند؛ ذخیرهٔ Main و گزارش ارسال‌شده باقی می‌ماند.
- [ ] شناسنامهٔ candidate، خلاصهٔ تغییرات، Machine QA و وضعیت Human QA بررسی می‌شوند.
- [ ] برای هر تغییر، درستی، خرابی، سودمندی، زیان، حس مثبت/منفی و رفتار پیش‌بینی‌نشده ثبت می‌شود.
- [ ] گزارش شامل دستگاه، مرورگر، سناریو، انتظار، نتیجهٔ واقعی، مراحل بازتولید و شواهد است.
- [ ] گزارش از مسیرهای موجود Manual-Testing-and-Reporting-Log ارسال می‌شود؛ local save یا دادهٔ خصوصی بازیکن ارسال نمی‌شود.

نتیجهٔ انسانی فقط پس از گزارش واقعی تستر ثبت می‌شود. Machine QA و public QA preview جایگزین Human QA یا Owner Acceptance نیستند.
