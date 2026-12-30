"use strict";
/* دليل خدمات الجزائر — أدوات تعمل في المتصفح فقط، لا تُرسل أي بيانات */
document.addEventListener("DOMContentLoaded", function () {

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

  /* صفحة اتصل بنا: إظهار البريد عند الطلب فقط + نموذج يفتح تطبيق البريد */
  var revealBtn = document.getElementById("reveal-email");
  var contactForm = document.getElementById("contact-form");
  if (revealBtn || contactForm) {
    var addr = function(){
      var parts = ["rf.", "liamtoh", "@", "84nmb"];
      return parts.map(function(x){ return x.split("").reverse().join(""); }).reverse().join("");
    };
    if (revealBtn) revealBtn.addEventListener("click", function(){
      var slot = document.getElementById("email-slot");
      var a = addr();
      slot.innerHTML = "";
      var link = document.createElement("a");
      link.href = "mailto:" + a; link.textContent = a; link.className = "addr";
      var copy = document.createElement("button");
      copy.type = "button"; copy.className = "btn secondary"; copy.textContent = "نسخ البريد";
      copy.addEventListener("click", function(){
        var done = function(){ copy.textContent = "نُسخ البريد ✓"; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(a).then(done, function(){ copy.textContent = "انسخه يدويًا من الرابط"; });
        } else {
          var ta = document.createElement("textarea");
          ta.value = a; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (e) { copy.textContent = "انسخه يدويًا من الرابط"; }
          ta.remove();
        }
      });
      slot.appendChild(link); slot.appendChild(copy);
      revealBtn.hidden = true;
    });
    if (contactForm) contactForm.addEventListener("submit", function(e){
      e.preventDefault();
      var name = document.getElementById("cf-name").value.trim();
      var type = document.getElementById("cf-type").value;
      var msg = document.getElementById("cf-message").value.trim();
      var subject = "[" + type + "] رسالة من موقع دليل خدمات الجزائر" + (name ? " — " + name : "");
      var body = msg + (name ? "\n\n— " + name : "");
      window.location.href = "mailto:" + addr() + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }
});
