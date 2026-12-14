/* Independent N.U City Library: local summaries, glass shelf and scroll-page reader. */
(function(g){
 "use strict";
 const $=id=>g.document.getElementById(id);
 const books={
  world:{title:"N.U — The World of Niroo",subtitle:"معرفی جهان N.U و هویت جهان نیرو",source:"https://medium.com/@The.World.of.Niroo.TWoN.N.C/n-u-bea66efc81e0",pages:[
   "این عنوان به معرفی جهان N.U و هویت منتشرشدهٔ آن می‌پردازد. این پنجره یک معرفی محلی و خلاصهٔ راهنماست؛ متن کامل اثر در منبع اصلی ناشر باقی می‌ماند.",
   "در تجربهٔ کتابخانه، هر عنوان با عطف مستقل، رنگ مشخص و پنجرهٔ مطالعهٔ شیشه‌ای ارائه می‌شود. کاربر می‌تواند بدون خروج از محیط، خلاصه را بخواند و سپس در صورت تمایل منبع اصلی را باز کند.",
   "برای مطالعهٔ نسخهٔ کامل، از پیوند منبع اصلی استفاده کنید. کتابخانه محتوای اصلی را کپی یا جایگزین نمی‌کند."
  ]},
  publishing:{title:"Niroo Universe — Publishing Network",subtitle:"شبکهٔ نشر و معرفی آثار",source:"https://medium.com/@Black.Fox.writes/niro-univere-n-u-99081528028d",pages:[
   "این عنوان، شبکهٔ نشر Niroo Universe و معرفی Black Fox Writes را در قالب یک راهنمای کوتاه معرفی می‌کند.",
   "قفسهٔ کتابخانه می‌تواند برای هر اثر، معرفی، وضعیت، دسته‌بندی و پیوند به منبع اصلی نگه دارد. محتوای هر کتاب در پنجرهٔ مطالعهٔ مستقل باز می‌شود.",
   "برای دسترسی به متن کامل و نسخهٔ معتبر اثر، پیوند منبع اصلی را باز کنید."
  ]},
  "sim-pixel":{title:"SIM PIXEL — City Life Simulation",subtitle:"شهر، محله، کوچه و زندگی روزمره",source:"https://github.com/mobinabinshun-beep/Repository/blob/main/RESEARCH/SIM-PIXEL-GAME-CONCEPT-fa.md",pages:[
   "SIM PIXEL یک شبیه‌ساز زندگی روزمره و جهان‌باز است. سند مادر، شهر را جهان بازی تعریف می‌کند؛ کوچهٔ قابل بازی باید بخشی از یک محله و آن محله بخشی از شهر باشد، نه یک اتاق یا شبکهٔ کوچک جداافتاده.",
   "مقیاس مستند خیابان چنین است: ساختمان، باغچهٔ ۲ متری، پیاده‌روی ۱ متری، سواره‌روی ۴ متری، پیاده‌روی ۱ متری، باغچهٔ ۲ متری و ساختمان. هر خانهٔ Pixel یک متر در یک متر تعریف شده است.",
   "دوربین از نمای کلی شهر تا جزئیات کوچه و ساختمان ده سطح زوم دارد. این خلاصه جایگزین سند مادر، دفتر تصمیم‌ها یا مستندات تفصیلی SIM PIXEL نیست."
  ]},
  nugs:{title:"NUGS — Game Studio Handbook",subtitle:"ساختار مخزن‌ها، آزمون و چرخهٔ تحویل",source:"https://github.com/mobinabinshun-beep/Repository",pages:[
   "NUGS یک شبکهٔ مستندات، ابزارها، runtime و مخزن‌های آرشیو دارد. هر مخزن نقش مشخص دارد و نباید منبع حقیقت، runtime یا تاریخچهٔ آن با مخزن دیگری اشتباه شود.",
   "Live-Pack منبع runtime زنده است؛ Archive برای snapshot و بازیابی؛ QA Ledger برای شواهد تست؛ Documentation برای روایت و تاریخچه؛ و Protocols برای قواعد و مرزهای عملیاتی استفاده می‌شوند.",
   "Machine QA، Human QA و پذیرش مالک سه مرحلهٔ جدا هستند. موفقیت آزمون ماشینی به‌تنهایی به معنی تأیید انسانی یا انتشار محصول نیست."
  ]}
 };
 const view=$("library-view"),menuButton=$("menu-library"),shelf=$("library-shelf"),reader=$("library-reading-window"),pages=$("library-page-content"),preview=$("library-preview");
 let current=null;
 function pageIndex(){return Math.max(0,Math.min((pages.children.length||1)-1,Math.round(pages.scrollTop/Math.max(1,pages.clientHeight))));}
 function updatePageStatus(){if(!current)return;const index=pageIndex(),count=pages.children.length||1;$("library-page-indicator").textContent="صفحه "+(index+1)+" از "+count;$("library-page-prev").disabled=index<=0;$("library-page-next").disabled=index>=count-1;}
 function showBook(id,focus=true){
  const book=books[id];if(!book)return;current=id;$("library-reading-title").textContent=book.title;$("library-reading-subtitle").textContent=book.subtitle;$("library-source-link").href=book.source;pages.replaceChildren();
  book.pages.forEach((text,index)=>{const article=g.document.createElement("article");article.className="library-page";article.setAttribute("aria-label","صفحه "+(index+1));const number=g.document.createElement("span");number.className="library-page-number";number.textContent="PAGE "+String(index+1).padStart(2,"0");const p=g.document.createElement("p");p.textContent=text;article.append(number,p);pages.append(article);});
  pages.scrollTop=0;reader.hidden=false;reader.classList.add("is-open");shelf.classList.add("is-reading");updatePageStatus();if(focus)$("library-reading-title").focus?.({preventScroll:true});if(g.NUAudioMixer)g.NUAudioMixer.playCue("open");
 }
 function closeBook(){reader.classList.remove("is-open");reader.hidden=true;shelf.classList.remove("is-reading");const button=current&&g.document.querySelector('[data-book="'+current+'"]');if(button)button.focus({preventScroll:true});current=null;if(g.NUAudioMixer)g.NUAudioMixer.playCue("close");}
 function showLibrary(){if($("game-view")&&$("game-view").classList.contains("active"))$("back-home")?.click();$("menu-close")?.click();g.document.querySelectorAll(".view").forEach(el=>el.classList.remove("active"));view.classList.add("active");const heading=view.querySelector(".view-head h2");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
 function showHome(){closeBook();view.classList.remove("active");$("home-view").classList.add("active");const heading=g.document.querySelector("#home-view .hero h1");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
 if(menuButton)menuButton.addEventListener("click",showLibrary);
 g.document.querySelectorAll("[data-book]").forEach(button=>{const id=button.dataset.book;button.addEventListener("pointerenter",()=>{if(preview&&books[id])preview.textContent=books[id].title+" — برای مطالعه انتخاب کنید.";});button.addEventListener("focus",()=>{if(preview&&books[id])preview.textContent=books[id].title+" — برای مطالعه انتخاب کنید.";});button.addEventListener("click",()=>showBook(id));});
 $("library-close")?.addEventListener("click",closeBook);$("library-home")?.addEventListener("click",showHome);pages?.addEventListener("scroll",updatePageStatus,{passive:true});
 $("library-page-prev")?.addEventListener("click",()=>{const index=pageIndex();pages.scrollTo({top:Math.max(0,index-1)*pages.clientHeight,behavior:g.matchMedia&&g.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});});
 $("library-page-next")?.addEventListener("click",()=>{const index=pageIndex();pages.scrollTo({top:Math.min(pages.children.length-1,index+1)*pages.clientHeight,behavior:g.matchMedia&&g.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});});
 g.NULibrary={open:showLibrary,openBook:showBook,closeBook,books:Object.keys(books)};
})(window);
