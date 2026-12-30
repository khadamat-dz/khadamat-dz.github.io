"use strict";
/* دليل خدمات الجزائر — أدوات تعمل في المتصفح فقط، لا تُرسل أي بيانات */
document.addEventListener("DOMContentLoaded", function () {

  /* شريط التصنيفات: قوائم منسدلة بتلاشٍ عند الفتح والإغلاق.
     قائمة واحدة مفتوحة في كل مرة، وإغلاق بـEsc أو النقر خارجها،
     ومزامنة aria-expanded. دون JS تعمل القوائم أصلًا بعنصر details. */
  var catMenus = Array.prototype.slice.call(document.querySelectorAll("details.cat"));
  var reduceMotion = !!(window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var CLOSE_MS = reduceMotion ? 0 : 190;
  var syncAria = function (d) {
    var s = d.querySelector("summary");
    if (s) s.setAttribute("aria-expanded",
      d.open && !d.classList.contains("closing") ? "true" : "false");
  };
  var cancelClose = function (d) {
    if (d._closeTimer) { clearTimeout(d._closeTimer); d._closeTimer = null; }
    d.classList.remove("closing");
  };
  var closeMenu = function (d) {
    if (!d.open || d.classList.contains("closing")) return;
    if (!CLOSE_MS) { d.open = false; syncAria(d); return; }
    d.classList.add("closing");
    syncAria(d);
    d._closeTimer = setTimeout(function () {
      d._closeTimer = null;
      d.open = false;
      d.classList.remove("closing");
      syncAria(d);
    }, CLOSE_MS);
  };
  var placeMenu = function (d) {
    /* على الهاتف: القائمة ثابتة الموضع أسفل الشريحة مباشرة،
       لأن شريط التصنيفات القابل للتمرير يقصّ القوائم المطلقة داخله */
    var menu = d.querySelector("ul.cat-menu");
    var s = d.querySelector("summary");
    if (!menu || !s) return;
    if (window.innerWidth <= 640) {
      var r = s.getBoundingClientRect();
      menu.style.position = "fixed";
      menu.style.top = Math.round(r.bottom + 8) + "px";
      menu.style.left = "12px";
      menu.style.right = "12px";
      menu.style.maxHeight = Math.max(180, window.innerHeight - r.bottom - 24) + "px";
    } else {
      menu.style.position = ""; menu.style.top = "";
      menu.style.left = ""; menu.style.right = ""; menu.style.maxHeight = "";
    }
  };
  var openMenu = function (d) {
    cancelClose(d);
    catMenus.forEach(function (o) { if (o !== d) closeMenu(o); });
    d.open = true;
    placeMenu(d);
    syncAria(d);
  };
  /* قوائم فرعية منسدلة داخل كل قائمة أم لتخفيف طولها:
     كل عنوان مجموعة يصبح قائمة فرعية قابلة للطي، واحدة مفتوحة في كل مرة */
  catMenus.forEach(function (d) {
    var menu = d.querySelector("ul.cat-menu");
    if (!menu) return;
    var heads = Array.prototype.slice.call(menu.querySelectorAll("li.cat-head"));
    if (heads.length < 2) return;
    heads.forEach(function (head) {
      var items = [];
      var n = head.nextElementSibling;
      while (n && !n.classList.contains("cat-head")) {
        var next = n.nextElementSibling;
        items.push(n);
        n = next;
      }
      var li = document.createElement("li");
      li.className = "sub";
      var det = document.createElement("details");
      det.className = "submenu";
      var sum = document.createElement("summary");
      sum.textContent = head.textContent;
      var ul = document.createElement("ul");
      ul.className = "sub-menu";
      items.forEach(function (it) { ul.appendChild(it); });
      det.appendChild(sum);
      det.appendChild(ul);
      li.appendChild(det);
      head.parentNode.replaceChild(li, head);
      if (ul.querySelector('a[aria-current="page"]')) det.open = true;
      sum.addEventListener("click", function () {
        menu.querySelectorAll("details.submenu").forEach(function (o) {
          if (o !== det) o.open = false;
        });
      });
    });
  });
  window.addEventListener("resize", function () {
    catMenus.forEach(function (d) { if (d.open) placeMenu(d); });
  });
  catMenus.forEach(function (d) {
    var s = d.querySelector("summary");
    if (!s) return;
    var menu = d.querySelector("ul.cat-menu");
    if (menu && !menu.querySelector(".menu-close")) {
      var li = document.createElement("li");
      li.className = "menu-close";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "إغلاق ✕";
      btn.addEventListener("click", function () { closeMenu(d); s.focus(); });
      li.appendChild(btn);
      menu.insertBefore(li, menu.firstChild);
    }
    syncAria(d);
    s.addEventListener("click", function (e) {
      e.preventDefault(); /* نتولى الفتح/الإغلاق بأنفسنا لأجل حركة التلاشي */
      if (d.classList.contains("closing")) { cancelClose(d); syncAria(d); }
      else if (d.open) closeMenu(d);
      else openMenu(d);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    catMenus.forEach(function (d) {
      if (d.open && !d.classList.contains("closing")) {
        closeMenu(d);
        var s = d.querySelector("summary");
        if (s) s.focus();
      }
    });
  });
  document.addEventListener("click", function (e) {
    catMenus.forEach(function (d) {
      if (d.open && !d.contains(e.target)) closeMenu(d);
    });
  });

  /* بحث الخدمات + فلتر الفئات (الصفحة الرئيسية) */
  var search = document.getElementById("service-search");
  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-search]"));
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var empty = document.getElementById("no-results");
  var activeCat = "all";
  function norm(s){return (s||"").toLowerCase().replace(/[إأآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").trim();}
  function applyFilter(){
    var q = norm(search ? search.value : "");
    var shown = 0;
    cards.forEach(function(c){
      var okCat = activeCat === "all" || c.getAttribute("data-cat") === activeCat;
      var okQ = !q || norm(c.getAttribute("data-search") + " " + c.textContent).indexOf(q) !== -1;
      var show = okCat && okQ;
      c.style.display = show ? "" : "none";
      if (show) shown++;
    });
    if (empty) empty.hidden = shown !== 0;
    /* إخفاء عناوين الفئات الفارغة والأقسام العامة أثناء البحث أو التصفية */
    document.querySelectorAll("[data-cat-section]").forEach(function(sec){
      var any = Array.prototype.some.call(sec.querySelectorAll("[data-search]"), function(c){ return c.style.display !== "none"; });
      sec.style.display = any ? "" : "none";
    });
    var filtering = !!q || activeCat !== "all";
    document.querySelectorAll("[data-hide-on-filter]").forEach(function(sec){
      sec.style.display = filtering ? "none" : "";
    });
  }
  if (search) search.addEventListener("input", applyFilter);
  var searchBtn = document.getElementById("service-search-btn");
  if (searchBtn && search) searchBtn.addEventListener("click", function(){ applyFilter(); search.focus(); });
  buttons.forEach(function(b){
    b.addEventListener("click", function(){
      activeCat = b.getAttribute("data-filter");
      buttons.forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      applyFilter();
    });
  });

  /* حاسبة المعدل الفصلي */
  var avgRows = document.getElementById("avg-rows");
  if (avgRows) {
    var addRow = function(name){
      var div = document.createElement("div");
      div.className = "row";
      div.innerHTML = '<div><label>المادة</label><input type="text" class="subj" placeholder="مثال: رياضيات"></div>' +
        '<div><label>العلامة /20</label><input type="number" class="grade" min="0" max="20" step="0.25" inputmode="decimal"></div>' +
        '<div><label>المعامل</label><input type="number" class="coef" min="1" max="10" step="1" value="1" inputmode="numeric"></div>' +
        '<button type="button" class="btn secondary del" aria-label="حذف المادة">حذف</button>';
      if (name) div.querySelector(".subj").value = name;
      div.querySelector(".del").addEventListener("click", function(){ div.remove(); calcAvg(); });
      div.addEventListener("input", calcAvg);
      avgRows.appendChild(div);
    };
    var calcAvg = function(){
      var sum = 0, coefs = 0, count = 0;
      avgRows.querySelectorAll(".row").forEach(function(r){
        var g = parseFloat(r.querySelector(".grade").value);
        var c = parseFloat(r.querySelector(".coef").value);
        if (!isNaN(g) && !isNaN(c) && c > 0 && g >= 0 && g <= 20) { sum += g * c; coefs += c; count++; }
      });
      var out = document.getElementById("avg-result");
      if (coefs > 0) {
        var avg = sum / coefs;
        var note = avg >= 10 ? "معدل فوق عتبة النجاح المعتادة (10/20)." : "معدل دون 10/20 — ركّز على المواد ذات المعامل الأكبر.";
        out.textContent = "المعدل التقديري: " + avg.toFixed(2) + " / 20 (من " + count + " مادة، مجموع المعاملات " + coefs + "). " + note;
      } else {
        out.textContent = "أدخل علامة مادة واحدة على الأقل لحساب المعدل.";
      }
    };
    ["رياضيات","لغة عربية","فرنسية","إنجليزية","علوم طبيعية","فيزياء"].forEach(addRow);
    document.getElementById("avg-add").addEventListener("click", function(){ addRow(""); });
    calcAvg();
  }

  /* فاحص أهلية منحة البطالة */
  var eligForm = document.getElementById("elig-form");
  if (eligForm) {
    eligForm.addEventListener("submit", function(e){
      e.preventDefault();
      var fails = [], missing = 0;
      eligForm.querySelectorAll("fieldset[data-q]").forEach(function(fs){
        var picked = fs.querySelector("input:checked");
        if (!picked) { missing++; return; }
        if (picked.value !== fs.getAttribute("data-good")) fails.push(fs.getAttribute("data-label"));
      });
      var out = document.getElementById("elig-result");
      if (missing) { out.textContent = "أجب عن كل الأسئلة أولًا (" + missing + " سؤال دون إجابة)."; return; }
      if (!fails.length) {
        out.innerHTML = "حسب إجاباتك، تبدو الشروط الأساسية متوفرة. هذه نتيجة إرشادية فقط وليست قرارًا رسميًا: القرار النهائي للوكالة الوطنية للتشغيل بعد التحقق من قواعد البيانات. الخطوة التالية: التسجيل في منصة منحة الرسمية.";
      } else {
        out.innerHTML = "حسب إجاباتك، يوجد شرط أو أكثر غير متوفر حاليًا: <strong>" + fails.join("؛ ") + "</strong>. هذه نتيجة إرشادية فقط؛ تحقق من وضعيتك لدى ملحقة الوكالة الوطنية للتشغيل قبل أي قرار.";
      }
    });
  }

  /* قائمة وثائق عدل */
  var checklist = document.getElementById("aadl-checklist");
  if (checklist) {
    var boxes = Array.prototype.slice.call(checklist.querySelectorAll("input[type=checkbox]"));
    var bar = document.getElementById("check-progress");
    var label = document.getElementById("check-label");
    var update = function(){
      var done = boxes.filter(function(b){ return b.checked; }).length;
      bar.max = boxes.length; bar.value = done;
      label.textContent = "جهّزت " + done + " من " + boxes.length + " وثيقة.";
    };
    boxes.forEach(function(b){ b.addEventListener("change", update); });
    update();
    var printBtn = document.getElementById("print-checklist");
    if (printBtn) printBtn.addEventListener("click", function(){ window.print(); });
  }

  /* حاسبة أشطر عدل */
  var aadlPrice = document.getElementById("aadl-price");
  if (aadlPrice) {
    var fmt = function(n){ return Math.round(n).toLocaleString("fr-DZ") + " دج"; };
    var calc = function(){
      var price = parseFloat(aadlPrice.value);
      var out = document.getElementById("aadl-result");
      if (isNaN(price) || price <= 0) { out.textContent = "أدخل الثمن الإجمالي للسكن كما هو في أمر الدفع الرسمي."; return; }
      var tranches = [["الشطر الأول 10% (عند القبول المؤقت)", .10],["الشطر الثاني 7% (انتهاء الأساسات)", .07],
        ["الشطر الثالث 7% (انتهاء الأشغال الكبرى)", .07],["الشطر الرابع 7% (الأشغال الثانوية والشبكات)", .07],
        ["الشطر الخامس 7% (إمضاء العقد وتسليم المفاتيح)", .07]];
      var html = "<table><thead><tr><th>الشطر</th><th>المبلغ التقديري</th></tr></thead><tbody>";
      tranches.forEach(function(t){ html += "<tr><td>" + t[0] + "</td><td>" + fmt(price * t[1]) + "</td></tr>"; });
      html += "<tr><th>مجموع الدفعة الأولى 38%</th><th>" + fmt(price * .38) + "</th></tr>";
      html += "<tr><td>الباقي 62% بأقساط شهرية</td><td>" + fmt(price * .62) + "</td></tr></tbody></table>";
      html += "<p>تقدير حسابي فقط؛ المبلغ الملزم هو ما يرد في أمر الدفع الصادر عن الوكالة.</p>";
      out.innerHTML = html;
    };
    aadlPrice.addEventListener("input", calc);
    calc();
  }


  /* فاحص أهلية منحة التمدرس */
  var tamForm = document.getElementById("tamdross-form");
  if (tamForm) {
    tamForm.addEventListener("submit", function(e){
      e.preventDefault();
      var fails = [], missing = 0;
      tamForm.querySelectorAll("fieldset[data-q]").forEach(function(fs){
        var picked = fs.querySelector("input:checked");
        if (!picked) { missing++; return; }
        if (picked.value !== fs.getAttribute("data-good")) fails.push(fs.getAttribute("data-label"));
      });
      var out = document.getElementById("tamdross-result");
      if (missing) { out.textContent = "أجب عن كل الأسئلة أولًا (" + missing + " سؤال دون إجابة)."; return; }
      if (!fails.length) {
        out.innerHTML = "حسب إجاباتك، تبدو الشروط الأساسية لمنحة التمدرس متوفرة. هذه نتيجة إرشادية فقط وليست قرارًا رسميًا: جهّز ملفك وأودعه لدى مؤسسة التمدرس في الأجل المعلن، والقرار بعد دراسة الملف والتحقق.";
      } else {
        out.innerHTML = "حسب إجاباتك، يوجد شرط أو وثيقة تحتاج معالجة: <strong>" + fails.join("؛ ") + "</strong>. هذه نتيجة إرشادية فقط؛ اسأل مؤسسة التمدرس أو مديرية النشاط الاجتماعي والتضامن قبل انتهاء أجل الإيداع.";
      }
    });
  }

  /* حاسبة معدل البكالوريا (معاملات قابلة للتحرير حسب الشعبة) */
  var bacRows = document.getElementById("bac-rows");
  if (bacRows) {
    var addBacRow = function(name){
      var div = document.createElement("div");
      div.className = "row";
      div.innerHTML = '<div><label>المادة</label><input type="text" class="subj" placeholder="مثال: رياضيات"></div>' +
        '<div><label>العلامة /20</label><input type="number" class="grade" min="0" max="20" step="0.25" inputmode="decimal"></div>' +
        '<div><label>المعامل</label><input type="number" class="coef" min="1" max="10" step="1" value="1" inputmode="numeric"></div>' +
        '<button type="button" class="btn secondary del" aria-label="حذف المادة">حذف</button>';
      if (name) div.querySelector(".subj").value = name;
      div.querySelector(".del").addEventListener("click", function(){ div.remove(); calcBac(); });
      div.addEventListener("input", calcBac);
      bacRows.appendChild(div);
    };
    var calcBac = function(){
      var sum = 0, coefs = 0, count = 0;
      bacRows.querySelectorAll(".row").forEach(function(r){
        var g = parseFloat(r.querySelector(".grade").value);
        var c = parseFloat(r.querySelector(".coef").value);
        if (!isNaN(g) && !isNaN(c) && c > 0 && g >= 0 && g <= 20) { sum += g * c; coefs += c; count++; }
      });
      var out = document.getElementById("bac-result");
      if (coefs > 0) {
        var avg = sum / coefs;
        var note = avg >= 10 ? "تقدير فوق عتبة النجاح المعتادة (10/20)." : "تقدير دون 10/20 — ركّز على المواد ذات المعامل الأكبر في شعبتك.";
        out.textContent = "المعدل التقديري: " + avg.toFixed(2) + " / 20 (من " + count + " مادة، مجموع المعاملات " + coefs + "). " + note + " المعدل الرسمي يصدر في كشف نقاط الديوان الوطني.";
      } else {
        out.textContent = "أدخل علامة مادة واحدة على الأقل لحساب المعدل.";
      }
    };
    ["رياضيات","لغة عربية","فرنسية","إنجليزية","علوم طبيعية","فيزياء","فلسفة","تاريخ وجغرافيا"].forEach(addBacRow);
    document.getElementById("bac-add").addEventListener("click", function(){ addBacRow(""); });
    calcBac();
  }


  /* حاسبة ضريبة المقاول الذاتي: IFU 0,5% بحد أدنى 10.000 دج + CASNOS جزافي اختياري */
  var mqRevenue = document.getElementById("mq-revenue");
  if (mqRevenue) {
    var mqCasnos = document.getElementById("mq-casnos");
    var fmt = function(n){ return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
    var calcMq = function(){
      var rev = parseFloat(mqRevenue.value);
      var out = document.getElementById("mq-result");
      if (isNaN(rev) || rev < 0) { out.textContent = "أدخل رقم أعمالك السنوي لحساب التقدير."; return; }
      var raw = rev * 0.005;
      var ifu = Math.max(raw, 10000);
      var casnos = (mqCasnos && mqCasnos.value === "flat") ? 24000 : 0;
      var msg = "الضريبة الجزافية التقديرية: " + fmt(ifu) + " دج في السنة";
      msg += raw < 10000 ? " (0,5% تساوي " + fmt(raw) + " دج، فيطبق الحد الأدنى 10.000 دج)" : " (0,5% من رقم الأعمال)";
      if (casnos) msg += "، واشتراك CASNOS الجزافي: " + fmt(casnos) + " دج، والمجموع التقديري: " + fmt(ifu + casnos) + " دج في السنة";
      msg += ". تقدير توضيحي فقط؛ المبلغ الملزم تحدده مصلحة الضرائب والصندوق.";
      if (rev > 5000000) msg += " تنبيه: رقم أعمالك يتجاوز سقف 5.000.000 دج المرتبط بنظام المقاول الذاتي؛ استشر مصلحة الضرائب حول الشكل القانوني المناسب.";
      out.textContent = msg;
    };
    mqRevenue.addEventListener("input", calcMq);
    if (mqCasnos) mqCasnos.addEventListener("change", calcMq);
    calcMq();
  }


  /* حاسبة سن التقاعد: تاريخ بلوغ 60 سنة (و55 للتنبيه) — في المتصفح فقط، دون حفظ */
  var retBtn = document.getElementById("retirement-calc");
  if (retBtn) {
    var fmtDate = function(d){
      return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
    };
    retBtn.addEventListener("click", function(){
      var out = document.getElementById("retirement-result");
      var val = document.getElementById("birth-date").value;
      if (!val) { out.textContent = "أدخل تاريخ ميلادك أولًا."; return; }
      var parts = val.split("-").map(Number);
      var birth = new Date(parts[0], parts[1]-1, parts[2]);
      if (isNaN(birth.getTime())) { out.textContent = "تاريخ غير صالح؛ تحقق من اليوم والشهر والسنة."; return; }
      var d60 = new Date(parts[0]+60, parts[1]-1, parts[2]);
      var d55 = new Date(parts[0]+55, parts[1]-1, parts[2]);
      var now = new Date(); now.setHours(0,0,0,0);
      var msg;
      if (d60 <= now) {
        msg = "بلغت 60 سنة في " + fmtDate(d60) + ". تحقق من شرط 15 سنة عمل لدى وكالة CNR إن لم تكن قد أودعت ملفك.";
      } else {
        var days = Math.round((d60 - now) / 86400000);
        var years = Math.floor(days/365.25);
        var months = Math.floor((days - years*365.25)/30.44);
        msg = "تبلغ 60 سنة في " + fmtDate(d60) + "، أي بعد نحو " + years + " سنة و" + months + " شهرًا من اليوم.";
      }
      msg += " وللتنبيه: المرأة العاملة يمكنها طلب التقاعد من 55 سنة كاملة، أي في " + fmtDate(d55) + "، بنفس شرط مدة العمل. هذه نتيجة تقديرية للقاعدة العامة؛ المعاش يشترط 15 سنة عمل منها 7 سنوات ونصف فعلية مع الاشتراكات.";
      out.textContent = msg;
    });
  }

  /* صفحة اتصل بنا: نموذج تعبئة تلقائية + معاينة + نسخ الرسالة.
     بريد التواصل فارغ حاليًا بقرار صاحب الموقع حتى يزوّدنا ببريد جديد.
     عند توفره: ضع أجزاءه هنا مقسمة ومعكوسة (كل جزء معكوس الحروف، والأجزاء بترتيب عكسي)
     وسيتحول الزر تلقائيًا إلى الإرسال عبر تطبيق البريد مع زر إظهار البريد. */
  const CONTACT_EMAIL_PARTS = [];
  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    var cfName = document.getElementById("cf-name");
    var cfEmail = document.getElementById("cf-email");
    var cfType = document.getElementById("cf-type");
    var cfPage = document.getElementById("cf-page");
    var cfMessage = document.getElementById("cf-message");
    var cfPreview = document.getElementById("cf-preview");
    var cfSubmit = document.getElementById("cf-submit");
    var cfClear = document.getElementById("cf-clear");
    var cfStatus = document.getElementById("cf-status");
    var STORE_KEY = "khadamat-dz-contact-v1";
    var TYPE_LABELS = { correction: "تصحيح معلومة", suggestion: "اقتراح دليل أو خدمة", problem: "مشكلة في الموقع", other: "أخرى" };
    var contactAddr = function(){
      if (!CONTACT_EMAIL_PARTS.length) return "";
      return CONTACT_EMAIL_PARTS.map(function(x){ return x.split("").reverse().join(""); }).reverse().join("");
    };
    var templateFor = function(type, page){
      var pg = page ? "«" + page + "»" : "…";
      var t = {
        correction: "السلام عليكم،\nلاحظت في صفحة " + pg + " ما يلي:\n- الجملة أو الخطوة المعنية: …\n- التصحيح المقترح: …\n- المصدر الرسمي الذي يثبت التصحيح: …\n- تاريخ ملاحظتي: …",
        suggestion: "السلام عليكم،\nأقترح إضافة دليل عن: …\n- لماذا يحتاجه المواطنون: …\n- الموقع أو الجهة الرسمية المعنية: …",
        problem: "السلام عليكم،\nواجهت مشكلة في صفحة " + pg + ":\n- ما حدث بالضبط: …\n- الجهاز والمتصفح المستعملان: …\n- متى حدثت المشكلة: …",
        other: "السلام عليكم،\n…"
      };
      return t[type] || t.other;
    };
    var lastTemplate = "";
    var applyTemplate = function(){
      var current = cfMessage.value.trim();
      if (!current || current === lastTemplate.trim()) {
        lastTemplate = templateFor(cfType.value, cfPage.value.trim());
        cfMessage.value = lastTemplate;
      }
    };
    var compose = function(){
      var typeLabel = TYPE_LABELS[cfType.value] || TYPE_LABELS.other;
      var page = cfPage.value.trim();
      var subject = "[" + typeLabel + "] رسالة من موقع دليل خدمات الجزائر" + (page ? " — " + page : "");
      var lines = [];
      if (cfName.value.trim()) lines.push("الاسم: " + cfName.value.trim());
      if (cfEmail.value.trim()) lines.push("بريد الرد: " + cfEmail.value.trim());
      if (page) lines.push("الصفحة المعنية: " + page);
      var body = (lines.length ? lines.join("\n") + "\n\n" : "") + cfMessage.value.trim();
      return { subject: subject, body: body };
    };
    var renderPreview = function(){
      var c = compose();
      cfPreview.textContent = "الموضوع: " + c.subject + "\n\n" + (c.body || "…");
    };
    var saveLocal = function(){
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ name: cfName.value, email: cfEmail.value, type: cfType.value })); } catch (e) {}
    };
    /* تعبئة تلقائية: المحفوظ محليًا أولًا، ثم معاملات الرابط تتغلب على النوع والصفحة */
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (saved) {
        if (saved.name) cfName.value = saved.name;
        if (saved.email) cfEmail.value = saved.email;
        if (saved.type && TYPE_LABELS[saved.type]) cfType.value = saved.type;
      }
    } catch (e) {}
    var params = new URLSearchParams(window.location.search);
    var pType = params.get("type");
    var pPage = (params.get("page") || "").replace(/[<>]/g, "").slice(0, 200).trim();
    if (pType && TYPE_LABELS[pType]) cfType.value = pType;
    if (pPage) cfPage.value = pPage;
    applyTemplate();
    renderPreview();
    [cfName, cfEmail, cfPage, cfMessage].forEach(function(el){
      el.addEventListener("input", function(){ saveLocal(); renderPreview(); });
    });
    cfType.addEventListener("change", function(){ applyTemplate(); saveLocal(); renderPreview(); });
    cfPage.addEventListener("input", function(){ applyTemplate(); renderPreview(); });
    cfClear.addEventListener("click", function(){
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      cfName.value = ""; cfEmail.value = "";
      renderPreview();
      cfStatus.textContent = "مُسحت بياناتك المحفوظة من هذا المتصفح ✓";
    });
    /* تفعيل البريد مستقبلًا: يظهر زر الإظهار ويتحول الإرسال إلى تطبيق البريد */
    var addr = contactAddr();
    if (addr) {
      var notice = document.getElementById("contact-email-notice");
      if (notice) notice.innerHTML = "<strong>بريد التواصل مخفي حمايةً من الرسائل المزعجة.</strong> اضغط الزر لإظهاره، أو املأ النموذج وسيفتح تطبيق البريد في جهازك لترسل منه مباشرة.";
      var slot = document.getElementById("email-slot");
      var reveal = document.createElement("button");
      reveal.type = "button"; reveal.className = "btn secondary"; reveal.textContent = "إظهار بريد التواصل";
      reveal.addEventListener("click", function(){
        var link = document.createElement("a");
        link.href = "mail" + "to:" + addr; link.textContent = addr; link.className = "addr";
        slot.appendChild(link); reveal.hidden = true;
      });
      slot.appendChild(reveal);
      cfSubmit.textContent = "إرسال عبر تطبيق البريد";
    }
    contactForm.addEventListener("submit", function(e){
      e.preventDefault();
      var c = compose();
      if (addr) {
        window.location.href = "mail" + "to:" + addr + "?subject=" + encodeURIComponent(c.subject) + "&body=" + encodeURIComponent(c.body);
        return;
      }
      var text = "الموضوع: " + c.subject + "\n\n" + c.body;
      var done = function(){
        cfStatus.textContent = "نُسخت رسالتك الجاهزة ✓ احتفظ بها وأرسلها عند تفعيل بريد التواصل.";
        cfSubmit.textContent = "نُسخت الرسالة ✓";
        setTimeout(function(){ cfSubmit.textContent = "نسخ الرسالة الجاهزة"; }, 3000);
      };
      var fail = function(){ cfStatus.textContent = "تعذر النسخ التلقائي؛ انسخ نص المعاينة أعلاه يدويًا."; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (err) { fail(); }
        ta.remove();
      }
    });
  }

  /* منظم مواعيد دفع الفواتير (تخزين محلي فقط) */
  var billTool = document.getElementById("bill-tool");
  if (billTool) {
    var KEY = "khadamat-dz-bills-v1";
    var load = function(){ try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch(e){ return []; } };
    var save = function(b){ try { localStorage.setItem(KEY, JSON.stringify(b)); } catch(e){} };
    var bills = load();
    var nextDue = function(b){
      var now = new Date(); var y = now.getFullYear(), m = now.getMonth();
      var due = new Date(y, m + (b.offset || 0), b.day);
      var today = new Date(y, m, now.getDate());
      if (due < today) due = new Date(y, m + (b.offset || 0) + 1, b.day);
      return due;
    };
    var render = function(){
      var list = document.getElementById("bill-list");
      var out = document.getElementById("bill-result");
      list.innerHTML = "";
      if (!bills.length) { out.textContent = "أضف فاتورتك الأولى لبدء التنظيم."; return; }
      var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var sorted = bills.slice().sort(function(a,b){ return nextDue(a) - nextDue(b); });
      var total = 0;
      sorted.forEach(function(b){
        var due = nextDue(b);
        var days = Math.round((due - today) / 86400000);
        if (b.amount) total += b.amount;
        var li = document.createElement("li");
        var when = days === 0 ? "اليوم" : days === 1 ? "غدًا" : "بعد " + days + " يومًا";
        li.textContent = b.name + " — الاستحقاق القادم: " + due.toLocaleDateString("ar-DZ") + " (" + when + ")" +
          (b.amount ? " — نحو " + b.amount.toLocaleString("ar-DZ") + " دج" : "") + " ";
        var paid = document.createElement("button");
        paid.type = "button"; paid.className = "btn secondary"; paid.textContent = "دفعت";
        paid.addEventListener("click", function(){
          var now = new Date();
          var cur = new Date(now.getFullYear(), now.getMonth() + (b.offset || 0), b.day);
          var t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          b.offset = (b.offset || 0) + (cur < t ? 2 : 1);
          save(bills); render();
        });
        var del = document.createElement("button");
        del.type = "button"; del.className = "btn secondary"; del.textContent = "حذف";
        del.setAttribute("aria-label", "حذف " + b.name);
        del.addEventListener("click", function(){
          bills = bills.filter(function(x){ return x !== b; }); save(bills); render();
        });
        li.appendChild(paid); li.appendChild(document.createTextNode(" ")); li.appendChild(del);
        list.appendChild(li);
      });
      out.textContent = "لديك " + bills.length + " فاتورة منظمة" +
        (total ? "، ومجموع مبالغها التقريبية " + total.toLocaleString("ar-DZ") + " دج" : "") +
        ". الأقرب أجلًا في الأعلى.";
    };
    document.getElementById("bill-add").addEventListener("click", function(){
      var name = document.getElementById("bill-name").value.trim();
      var day = parseInt(document.getElementById("bill-day").value, 10);
      var amount = parseFloat(document.getElementById("bill-amount").value);
      var out = document.getElementById("bill-result");
      if (!name) { out.textContent = "اكتب اسم الفاتورة أولًا."; return; }
      if (isNaN(day) || day < 1 || day > 28) { out.textContent = "أدخل يوم استحقاق بين 1 و28."; return; }
      bills.push({ name: name, day: day, amount: isNaN(amount) || amount < 0 ? 0 : amount, offset: 0 });
      save(bills);
      document.getElementById("bill-name").value = "";
      document.getElementById("bill-day").value = "";
      document.getElementById("bill-amount").value = "";
      render();
    });
    document.getElementById("bill-clear").addEventListener("click", function(){
      bills = []; save(bills); render();
    });
    render();
  }

  /* قائمة ملف المنحة والإيواء */
  var jamiaaBoxes = Array.prototype.slice.call(document.querySelectorAll("[data-jamiaa-check]"));
  if (jamiaaBoxes.length) {
    var JKEY = "khadamat-dz-jamiaa-checklist-v1";
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(JKEY) || "{}"); } catch (err) { saved = {}; }
    var jbar = document.getElementById("jamiaa-progress");
    var jlabel = document.getElementById("jamiaa-label");
    var jupdate = function(){
      var done = jamiaaBoxes.filter(function(b){ return b.checked; }).length;
      if (jbar) { jbar.max = jamiaaBoxes.length; jbar.value = done; }
      if (jlabel) jlabel.textContent = "جهّزت " + done + " من " + jamiaaBoxes.length + " وثيقة." +
        (done === jamiaaBoxes.length ? " ملفك مكتمل ظاهريًا؛ راجع الوثائق الدقيقة في المنصة قبل الإيداع." : "");
      var state = {};
      jamiaaBoxes.forEach(function(b){ state[b.getAttribute("data-jamiaa-check")] = b.checked; });
      try { localStorage.setItem(JKEY, JSON.stringify(state)); } catch (err) {}
    };
    jamiaaBoxes.forEach(function(b){
      b.checked = !!saved[b.getAttribute("data-jamiaa-check")];
      b.addEventListener("change", jupdate);
    });
    jupdate();
    var jprint = document.getElementById("jamiaa-print");
    if (jprint) jprint.addEventListener("click", function(){ window.print(); });
    var jclear = document.getElementById("jamiaa-clear");
    if (jclear) jclear.addEventListener("click", function(){
      jamiaaBoxes.forEach(function(b){ b.checked = false; });
      try { localStorage.removeItem(JKEY); } catch (err) {}
      jupdate();
    });
  }

  /* قائمة وثائق السيارة */
  var carBoxes = Array.prototype.slice.call(document.querySelectorAll("[data-car-check]"));
  if (carBoxes.length) {
    var CKEY = "khadamat-dz-car-checklist-v1";
    var csaved = {};
    try { csaved = JSON.parse(localStorage.getItem(CKEY) || "{}"); } catch (err) { csaved = {}; }
    var cbar = document.getElementById("car-progress");
    var clabel = document.getElementById("car-label");
    var cupdate = function(){
      var done = carBoxes.filter(function(b){ return b.checked; }).length;
      if (cbar) { cbar.max = carBoxes.length; cbar.value = done; }
      if (clabel) clabel.textContent = "جهّزت " + done + " من " + carBoxes.length + " عنصرًا." +
        (done === carBoxes.length ? " وثائق سيارتك مكتملة ظاهريًا؛ راجع آجال الانتهاء قبل السير." : "");
      var state = {};
      carBoxes.forEach(function(b){ state[b.getAttribute("data-car-check")] = b.checked; });
      try { localStorage.setItem(CKEY, JSON.stringify(state)); } catch (err) {}
    };
    carBoxes.forEach(function(b){
      b.checked = !!csaved[b.getAttribute("data-car-check")];
      b.addEventListener("change", cupdate);
    });
    cupdate();
    var cprint = document.getElementById("car-print");
    if (cprint) cprint.addEventListener("click", function(){ window.print(); });
    var cclear = document.getElementById("car-clear");
    if (cclear) cclear.addEventListener("click", function(){
      carBoxes.forEach(function(b){ b.checked = false; });
      try { localStorage.removeItem(CKEY); } catch (err) {}
      cupdate();
    });
  }
});
