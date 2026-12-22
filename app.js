/* =====================================================================
   المنطق — مش محتاج تعدّل هنا. عدّل في content.js وبس.
   ===================================================================== */
(function () {
  "use strict";

  var TZ = "Africa/Cairo";
  var S = (typeof SETTINGS !== "undefined" && SETTINGS) || {};
  var ENTRIES = (typeof DAYS !== "undefined" && Array.isArray(DAYS)) ? DAYS : [];
  var N = ENTRIES.length;

  function $(id) { return document.getElementById(id); }

  /* --- كل التواريخ بتتحسب بتوقيت القاهرة، عشان اليوم يتفتح نص الليل هناك --- */
  function parts(d) {
    var f = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    var o = {};
    f.formatToParts(d).forEach(function (p) { if (p.type !== "literal") o[p.type] = p.value; });
    return o;
  }
  function todayYmd() {
    var p = parts(new Date());
    return p.year + "-" + p.month + "-" + p.day;
  }
  function validYmd(s) {
    return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.trim()) && !isNaN(Date.parse(s.trim() + "T00:00:00Z"));
  }
  function ymdToUTC(ymd) {
    var a = ymd.split("-").map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]);
  }
  function addDays(ymd, n) {
    var a = ymd.split("-").map(Number);
    var t = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) { return Math.round((ymdToUTC(b) - ymdToUTC(a)) / 86400000); }
  function arDate(ymd) {
    try {
      return new Intl.DateTimeFormat("ar-EG", {
        weekday: "long", day: "numeric", month: "long", timeZone: "UTC"
      }).format(new Date(ymd + "T12:00:00Z"));
    } catch (e) { return ymd; }
  }

  var BIRTHDAY = validYmd(S.birthday) ? S.birthday.trim() : null;
  var START = BIRTHDAY
    ? (validYmd(S.start) ? S.start.trim() : addDays(BIRTHDAY, -(Math.max(N, 1) - 1)))
    : null;
  if (START && START > BIRTHDAY) START = BIRTHDAY;

  var SPAN = (BIRTHDAY && START) ? (daysBetween(START, BIRTHDAY) + 1) : 0;  // عدد أيام العد
  var TOTAL = Math.max(SPAN, N);                                            // عدد الكروت المعروضة

  function dayDate(i) { return addDays(START, i); }

  /* --- الوسائط: صورة / فيديو (يوتيوب، إنستجرام، mp4) / كلام --- */
  function ytId(url) {
    var m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url || "");
    return m ? m[1] : null;
  }
  function igId(url) {
    var m = /instagram\.com\/(?:p|reel|tv)\/([\w-]+)/.exec(url || "");
    return m ? m[1] : null;
  }

  function mediaFor(entry) {
    var type = String(entry.type || "image").toLowerCase();
    var s = String(entry.src || "").trim();

    if (type === "text") {
      var note = document.createElement("div");
      note.className = "note";
      note.textContent = entry.text || entry.caption || "";
      note.dataset.kind = "text";
      return note;
    }

    var yt = ytId(s);
    if (type === "video" || yt) {
      if (yt) {
        var f = document.createElement("iframe");
        f.src = "https://www.youtube-nocookie.com/embed/" + yt + "?rel=0";
        f.title = entry.caption || "فيديو";
        f.loading = "lazy";
        f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        f.allowFullscreen = true;
        f.dataset.kind = "video";
        return f;
      }
      var ig = igId(s);
      if (ig) {
        var fi = document.createElement("iframe");
        fi.src = "https://www.instagram.com/p/" + ig + "/embed";
        fi.title = entry.caption || "فيديو";
        fi.loading = "lazy";
        fi.dataset.kind = "video";
        return fi;
      }
      var v = document.createElement("video");
      v.src = s;
      v.controls = true;
      v.playsInline = true;
      v.preload = "metadata";
      if (entry.poster) v.poster = entry.poster;
      v.dataset.kind = "video";
      return v;
    }

    var img = document.createElement("img");
    img.src = s;
    img.alt = entry.caption || "صورة";
    img.loading = "lazy";
    img.dataset.kind = "image";
    img.addEventListener("error", function () {
      var box = document.createElement("div");
      box.className = "missing";
      box.textContent = "الملف مش موجود: " + s;
      img.replaceWith(box);
    });
    return img;
  }

  function lockNode() {
    var lock = document.createElement("div");
    lock.className = "lock";
    lock.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>' +
      '<circle cx="12" cy="15.6" r="1.2" fill="currentColor" stroke="none"/></svg>' +
      '<span class="lock-word">لسه</span>';
    return lock;
  }

  function renderGrid() {
    var grid = $("grid");
    var today = todayYmd();
    var opened = 0;
    grid.innerHTML = "";

    for (var i = 0; i < TOTAL; i++) {
      var entry = ENTRIES[i];
      var date = dayDate(i);
      var unlocked = !!entry && today >= date;
      if (unlocked) opened++;

      var card = document.createElement("article");
      card.className = "card " + (unlocked ? "unlocked" : "locked") + (date === today ? " today" : "");
      card.style.setProperty("--i", i);

      var media = document.createElement("div");
      media.className = "media";
      if (unlocked) {
        var node = mediaFor(entry);
        media.appendChild(node);
        media.classList.add("is-" + (node.dataset.kind || "image"));
      } else {
        media.appendChild(lockNode());
        media.classList.add("is-locked");
      }

      var cap = document.createElement("div");
      cap.className = "cap";
      var badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "اليوم " + (i + 1) + (date === today ? " · النهاردة" : "");
      cap.appendChild(badge);

      var line = document.createElement("p");
      line.className = "cap-text";
      if (unlocked) {
        line.textContent = entry.caption || "";
      } else {
        line.classList.add("muted");
        line.textContent = today >= date ? "" : "بتفتح " + arDate(date);
      }
      cap.appendChild(line);

      card.appendChild(media);
      card.appendChild(cap);
      grid.appendChild(card);
    }

    $("daysHint").textContent = TOTAL ? (opened + " من " + TOTAL + " اتفتحوا") : "";
  }

  function tick() {
    var today = todayYmd();
    var num = $("cdDays");
    var lbl = $("cdLabel");

    if (today < START) {
      num.textContent = daysBetween(today, START);
      lbl.textContent = "يوم على أول مفاجأة";
      $("nextLine").textContent = "المفاجآت بتبدأ " + arDate(START);
      return;
    }

    if (today >= BIRTHDAY) {
      document.body.classList.add("is-birthday");
      $("nextLine").textContent = "🎉 كل سنة وإنت طيب" + (S.name && S.name.trim() ? " يا " + S.name.trim() : "");
      return;
    }

    num.textContent = daysBetween(today, BIRTHDAY);
    lbl.textContent = daysBetween(today, BIRTHDAY) === 1 ? "يوم على عيد الميلاد" : "يوم على عيد الميلاد";

    var idx = daysBetween(START, today);
    var last = Math.min(SPAN, TOTAL) - 1;

    if (idx === last) {
      $("nextLine").textContent = "دي آخر مفاجأة — بكرة عيد الميلاد 🎂";
    } else if (ENTRIES[idx]) {
      $("nextLine").textContent = "مفاجأة النهاردة اتفتحت · اللي بعدها بتفتح بكرة";
    } else {
      $("nextLine").textContent = "اللي بعدها بتفتح بكرة";
    }
  }

  function showError(text) {
    var box = $("errorBox");
    box.hidden = false;
    box.textContent = text;
    $("countdown").hidden = true;
  }

  var lastToday = null;

  function loop() {
    var today = todayYmd();
    if (today !== lastToday) {
      lastToday = today;
      renderGrid();
    }
    tick();
  }

  function init() {
    var name = (S.name || "").trim();
    document.title = name ? ("عيد ميلاد " + name) : "عيد ميلاد سعيد";
    $("eyebrow").textContent = S.eyebrow || "عد تنازلي";
    $("heroTitle").textContent = name || "عيد ميلاد سعيد";
    $("heroSubtitle").textContent = S.headline || "";
    $("footNote").textContent = S.signature || "";

    if (!BIRTHDAY) {
      showError("تاريخ عيد الميلاد في content.js مش مظبوط. اكتبه بالشكل ده: 2027-01-16");
      return;
    }
    if (!SPAN) {
      showError("راجع تاريخ البداية في content.js — لازم يكون قبل تاريخ عيد الميلاد.");
      return;
    }

    loop();
    setInterval(loop, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
