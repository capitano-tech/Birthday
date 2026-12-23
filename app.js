/* ============================================================
   محكمة الفرحة — المنطق
   مش محتاج تعدّل هنا خالص. كل حاجة بتتظبط من content.js
   ============================================================ */

(function () {
  'use strict';

  var TZ = 'Africa/Cairo';

  var CFG = (window.CASE && window.CASE.settings) || {};
  var DAYS = (window.CASE && window.CASE.days) || [];

  /* ------------------------------ أدوات ------------------------------ */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function parseISO(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s == null ? '' : s).trim());
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }

  function addDays(iso, n) {
    var p = parseISO(iso);
    if (!p) return iso;
    var t = new Date(Date.UTC(p.y, p.m - 1, p.d) + n * 86400000);
    return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
  }

  function diffDays(aISO, bISO) {
    var a = parseISO(aISO), b = parseISO(bISO);
    if (!a || !b) return 0;
    return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
  }

  function cairoToday() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      var o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      if (o.year && o.month && o.day) return o.year + '-' + o.month + '-' + o.day;
    } catch (e) { /* fallback under */ }
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  var AR_NUM = null;
  try { AR_NUM = new Intl.NumberFormat('ar-EG', { useGrouping: false }); } catch (e) { AR_NUM = null; }

  function num(n) {
    if (AR_NUM) {
      try { return AR_NUM.format(n); } catch (e) { /* fallback */ }
    }
    return String(n);
  }

  function arDate(iso, opts) {
    var p = parseISO(iso);
    if (!p) return '';
    var d = new Date(Date.UTC(p.y, p.m - 1, p.d, 12));
    var o = { timeZone: 'UTC', day: 'numeric', month: 'long' };
    if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    try {
      return new Intl.DateTimeFormat('ar-EG', o).format(d);
    } catch (e) {
      return iso;
    }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* نص غني: ==علامة== و ##محجوب## */
  function rich(s) {
    var t = esc(s);
    t = t.replace(/==([\s\S]+?)==/g, '<mark class="hl">$1</mark>');
    t = t.replace(/##([\s\S]+?)##/g, '<span class="redact" tabindex="0" role="button" aria-label="نص محجوب، دوس عليه يظهر">$1</span>');
    return t;
  }

  function reduceMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  function qs(sel) { return document.querySelector(sel); }

  /* ------------------------------ أيقونات ------------------------------ */

  var SCALES = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M32 13v39"/><path d="M24 52h16"/>'
    + '<path d="M22 52c0-2.5 4.5-3.4 10-3.4s10 .9 10 3.4"/>'
    + '<path d="M13 19h38"/><circle cx="32" cy="11" r="2.6"/>'
    + '<path d="M13 19v4M51 19v4"/>'
    + '<path d="M5 34a8 8 0 0 0 16 0z"/><path d="M43 34a8 8 0 0 0 16 0z"/></svg>';

  var ICON_IMG = '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="1.5"/>'
    + '<circle cx="8.5" cy="10" r="1.6"/><path d="M3.5 17l5-5 4 4 3-3 5 5"/></svg>';

  var ICON_PLAY = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/></svg>';

  /* ------------------------------ الحالة ------------------------------ */

  var params = new URLSearchParams(window.location.search);
  var PREVIEW = String(params.get('preview') || '') === '1' || CFG.preview === true;
  var NOW = parseISO(params.get('now')) ? String(params.get('now')) : cairoToday();

  var NAME = String(CFG.name || '').trim();

  var START = parseISO(CFG.start) ? String(CFG.start) : NOW;
  var BIRTHDAY = parseISO(CFG.birthday) ? String(CFG.birthday) : addDays(START, 24);
  var BP = parseISO(BIRTHDAY);

  var items = [];          /* { iso, day, index, isVerdict } */
  var todayEl = null;

  /* ------------------------------ بناء الأيام ------------------------------ */

  function buildItems() {
    items = [];
    for (var i = 0; i < DAYS.length; i++) {
      var iso = addDays(START, i);
      var d = DAYS[i] || {};
      if (d.date && parseISO(d.date)) iso = String(d.date);
      items.push({
        iso: iso,
        day: d,
        index: i,
        isVerdict: iso === BIRTHDAY
      });
    }

    var found = false;
    for (var k = 0; k < items.length; k++) if (items[k].isVerdict) found = true;
    if (!found && items.length) {
      var last = items[items.length - 1];
      last.isVerdict = true;
      last.iso = BIRTHDAY;
    }
  }

  function hasContent(day) {
    if (!day) return false;
    var t = String(day.type || 'text').toLowerCase();
    if (t === 'image' || t === 'video') return !!String(day.src || '').trim();
    return !!String(day.text || '').trim();
  }

  /* مستند بيفتح لو تاريخه عدّى وفيه محتوى فعلي.
     اليوم اللي مالوش محتوى بيفضل مقفول حتى بعد تاريخه. */
  function unlockedFor(it) {
    if (PREVIEW) return true;
    if (it.iso > NOW) return false;
    return hasContent(it.day);
  }

  /* ------------------------------ الترويسة ------------------------------ */

  function fillHead() {
    var caseNo = qs('#caseNo');
    var filedOn = qs('#filedOn');
    var sessionOn = qs('#sessionOn');

    if (caseNo) caseNo.textContent = num(BP.d) + ' لسنة ' + num(BP.y);
    if (filedOn) filedOn.textContent = arDate(START, { day: 'numeric', month: 'long', year: 'numeric' });
    if (sessionOn) sessionOn.textContent = arDate(BIRTHDAY, { day: 'numeric', month: 'long', year: 'numeric' });

    var pl = qs('#plaintiff');
    if (pl) pl.textContent = (CFG.plaintiff || '').trim() || '—';

    var df = qs('#defendant');
    if (df) df.textContent = (CFG.name || '').trim() || 'حضرة المحامية';

    var sig = qs('#signature');
    if (sig) sig.textContent = (CFG.plaintiff || '').trim() || '';

    var kick = qs('.head__kicker');
    if (kick) kick.textContent = 'باسم الصداقة' + (NAME ? ' — في شأن ' + NAME : '');

    var subj = qs('.subject');
    if (subj) subj.innerHTML = '<span>موضوع الدعوى</span> إثبات وقوع الضحك، وإلزام '
      + esc(NAME || 'المدعى عليها') + ' بالسعادة';

    document.title = 'ملف رقم ' + num(BP.d) + ' — محكمة الفرحة';

    if (PREVIEW) {
      var conf = qs('.confidential');
      if (conf) {
        conf.textContent = 'وضع المعاينة — كل المستندات مفتوحة مؤقتًا';
        conf.classList.add('confidential--preview');
      }
    }
  }

  /* ------------------------------ العد التنازلي ------------------------------ */

  function setNum(numEl, unit, d) {
    numEl.classList.remove('is-word');
    if (d === 1 || d === 2) {
      numEl.textContent = d === 1 ? 'يوم واحد' : 'يومين';
      numEl.classList.add('is-word');
      unit.style.display = 'none';
    } else {
      numEl.textContent = num(d);
      unit.style.display = '';
      unit.textContent = 'يوم';
    }
  }

  function fillSession() {
    var box = qs('#session');
    var label = qs('#sessionLabel');
    var numEl = qs('#daysNum');
    var unit = qs('#daysUnit');
    var sub = qs('#sessionSub');
    if (!box || !label || !numEl || !unit || !sub) return;

    var toBday = diffDays(NOW, BIRTHDAY);
    var toStart = diffDays(NOW, START);
    var fullDate = arDate(BIRTHDAY, { day: 'numeric', month: 'long', year: 'numeric' });

    box.classList.remove('session--today');

    if (toStart > 0) {
      label.textContent = 'افتتاح الملف بعد';
      setNum(numEl, unit, toStart);
      sub.textContent = 'أول مستند بيتفتح ' + arDate(START, { day: 'numeric', month: 'long', year: 'numeric' });
    } else if (toBday > 0) {
      label.textContent = 'الجلسة القادمة بعد';
      setNum(numEl, unit, toBday);
      sub.textContent = 'جلسة النطق بالحكم — ' + fullDate;
    } else if (toBday === 0) {
      box.classList.add('session--today');
      label.textContent = 'الجلسة النهاردة';
      numEl.textContent = arDate(BIRTHDAY, { day: 'numeric', month: 'long' });
      numEl.classList.add('is-word');
      unit.style.display = 'none';
      sub.textContent = 'النطق بالحكم — القاعة مفتوحة، والملف اتقفل.';
    } else {
      label.textContent = 'القضية اتقضت';
      numEl.textContent = arDate(BIRTHDAY, { day: 'numeric', month: 'long' });
      numEl.classList.add('is-word');
      unit.style.display = 'none';
      sub.textContent = 'الحكم نُفّذ، والسعادة بقت إجبارية.';
    }
  }

  function fillProgress() {
    var total = 0, open = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].isVerdict) continue;
      total++;
      if (unlockedFor(items[i])) open++;
    }

    var cnt = qs('#exhibitCount');
    if (cnt) cnt.textContent = num(total) + ' مستند · مستند كل يوم';

    var pt = qs('#progressText');
    if (pt) pt.textContent = 'اتفتح ' + num(open) + ' من ' + num(total) + ' مستند';

    var bar = qs('#progressBar');
    if (bar) {
      var pct = total ? Math.round((open / total) * 100) : 0;
      bar.style.width = pct + '%';
    }
  }

  /* ------------------------------ المستندات ------------------------------ */

  function slotHTML(kind, title, note) {
    var icon = kind === 'video' ? ICON_PLAY : ICON_IMG;
    return '<div class="slot">' + icon
      + '<b>' + esc(title) + '</b>'
      + '<span>' + esc(note) + '</span></div>';
  }

  function mediaHTML(day, iso) {
    var type = String(day.type || 'text').toLowerCase();
    var src = String(day.src || '').trim();
    var title = day.title || 'مستند';

    if (type === 'image') {
      if (!src) return slotHTML('image', 'المستند المصوّر لسه فاضي', 'حط اسم الصورة في content.js، أو ارفعها في فولدر media.');
      return '<figure class="doc-media"><div class="frame">'
        + '<img src="' + esc(src) + '" alt="' + esc(title) + '" loading="lazy" decoding="async" data-fallback="1">'
        + '</div></figure>';
    }

    if (type === 'video') {
      if (!src) return slotHTML('video', 'المستند المرئي لسه فاضي', 'حط لينك يوتيوب في content.js. يوتيوب أضمن من أي حاجة تانية.');
      var yt = youtubeId(src);
      if (yt) {
        return '<figure class="doc-media"><div class="frame frame--video">'
          + '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(yt) + '?rel=0&modestbranding=1'
          + '" title="' + esc(title) + '" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"'
          + ' referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
          + '</div></figure>';
      }
      /* #t=0.1 بتخلي المتصفح يعرض أول فريم بدل شاشة سودا */
      var vsrc = src.indexOf('#') < 0 ? src + '#t=0.1' : src;
      return '<figure class="doc-media"><div class="frame frame--file">'
        + '<video controls playsinline preload="metadata" src="' + esc(vsrc) + '"></video>'
        + '</div></figure>';
    }

    var raw = String(day.text || '');
    var parts = raw.split(/\n{2,}/);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i].trim()) continue;
      out += '<p class="doc-text">' + rich(parts[i]).replace(/\n/g, '<br>') + '</p>';
    }
    return out;
  }

  function youtubeId(url) {
    var u = String(url || '').trim();
    if (!u) return '';
    var m = /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/.exec(u);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(u)) return u;
    return '';
  }

  function exhibitHTML(it) {
    var open = unlockedFor(it);
    var isToday = it.iso === NOW && open;
    var day = it.day;
    var title = (day.title || '').trim() || ('مستند رقم ' + num(it.index + 1));
    var dateLabel = arDate(it.iso, { day: 'numeric', month: 'long' });
    var body;

    if (open) {
      body = mediaHTML(day, it.iso);
    } else {
      body = '<div class="sealed" data-locked="' + esc(it.iso) + '" role="button" tabindex="0"'
        + ' aria-label="مستند مقفول، بيتفتح في ' + esc(arDate(it.iso, { day: 'numeric', month: 'long', year: 'numeric' })) + '">'
        + '<span class="sealed__wm" aria-hidden="true">مؤجل</span>'
        + '<div class="in">'
        + '<span class="seal" aria-hidden="true">' + SCALES + '</span>'
        + '<p class="sealed__stamp">مؤجل</p>'
        + '<p class="sealed__when">يُفتح في <b>' + esc(arDate(it.iso, { weekday: 'long', day: 'numeric', month: 'long' })) + '</b></p>'
        + '<p class="sealed__note">' + (hasContent(day) ? 'المحكمة مش بتفتح مستند قبل ميعاده.' : 'المحكمة لسه بتجمع أوراق المستند ده.') + '</p>'
        + '</div></div>';
    }

    var cap = (open && (day.caption || '').trim())
      ? '<p class="doc-cap"><span>' + esc(day.caption) + '</span></p>'
      : '';
    var stampHTML = (open && (day.stamp || '').trim())
      ? '<span class="ex-stamp">' + esc(day.stamp) + '</span>'
      : '';
    var noteHTML = (open && (day.note || '').trim())
      ? '<p class="m-note">' + esc(day.note) + '</p>'
      : '';
    var fnHTML = (open && (day.footnote || '').trim())
      ? '<p class="fn"><b>*</b>' + esc(day.footnote) + '</p>'
      : '';

    return '<article class="exhibit reveal' + (open ? ' is-open' : '') + (isToday ? ' is-today' : '') + '"'
      + ' id="doc-' + (it.index + 1) + '" data-iso="' + esc(it.iso) + '">'
      + '<div class="exhibit__head">'
      + '<span class="ex__no"><small>مستند</small><b>' + num(it.index + 1) + '</b></span>'
      + '<h3 class="ex__title">' + esc(title) + '</h3>'
      + '<span class="ex__date">' + esc(dateLabel) + '</span>'
      + '</div>'
      + '<div class="exhibit__body">' + stampHTML + body + noteHTML + cap + fnHTML + '</div>'
      + '</article>';
  }

  function verdictHTML(it) {
    var open = unlockedFor(it);
    var dateFull = arDate(it.iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var text = (it.day && it.day.text) ? String(it.day.text) : 'كل سنة وأنتِ بخير.';
    if (NAME) text = text.replace('كل سنة وأنتِ بخير', 'كل سنة وأنتِ بخير يا ' + NAME);
    var cap = (it.day && it.day.caption) ? String(it.day.caption) : 'حكم نهائي، واجب النفاذ من أول لحظة.';

    /* يوم الحكم ممكن يبقى فيه فيديو أو صورة تحت نص الحكم.
       ينفع تحط  video: "اللينك"  من غير ما تلمس type، وينفع كمان
       type: "video" + src زي باقي الأيام. */
    var media = '';
    var direct = String((it.day && it.day.video) || '').trim();
    var mtype = String((it.day && it.day.type) || 'text').toLowerCase();
    var mkind = direct ? 'video' : ((mtype === 'video' || mtype === 'image') ? mtype : '');
    var msrc = direct || String((it.day && it.day.src) || '').trim();
    if (mkind && msrc) {
      var mcap = (it.day && it.day.videoCaption) ? String(it.day.videoCaption).trim() : '';
      var mday = { type: mkind, src: msrc, title: (it.day && it.day.title) || 'مستند' };
      media = '<div class="verdict__media">' + mediaHTML(mday, it.iso)
        + (mcap ? '<p class="verdict__mediaCap">' + esc(mcap) + '</p>' : '')
        + '</div>';
    }

    if (!open) {
      return '<p class="verdict__kicker">الحكم النهائي في القضية</p>'
        + '<h2>النطق بالحكم</h2>'
        + '<p class="verdict__date">جلسة ' + esc(dateFull) + '</p>'
        + '<span class="verdict__wm" aria-hidden="true">مختوم</span>'
        + '<div class="verdict__seal" aria-hidden="true">' + SCALES + '</div>'
        + '<p class="sealed__stamp">مختوم بالشمع</p>'
        + '<p class="verdict__when">الحكم بيتلى يوم <b>' + esc(dateFull) + '</b>، والملف مش هيتفتح قبل كده مهما حصل.</p>';
    }

    return '<p class="verdict__kicker">الحكم النهائي في القضية</p>'
      + '<h2>النطق بالحكم</h2>'
      + '<p class="verdict__date">جلسة ' + esc(dateFull) + '</p>'
      + '<div class="verdict__rule" aria-hidden="true"><i></i></div>'
      + '<div class="verdict__body" id="verdictBody" data-text="' + esc(text) + '"></div>'
      + media
      + '<p class="verdict__cap">' + esc(cap) + '</p>';
  }

  function render() {
    var host = qs('#exhibits');
    var vhost = qs('#verdict');
    if (!host || !vhost) return;

    var html = '';
    var verdictItem = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].isVerdict) { verdictItem = items[i]; continue; }
      html += exhibitHTML(items[i]);
    }
    host.innerHTML = html;

    if (!verdictItem) {
      verdictItem = { iso: BIRTHDAY, day: { text: 'كل سنة وأنتِ بخير.', caption: 'حكم نهائي، واجب النفاذ من أول لحظة.' }, index: items.length, isVerdict: true };
    }

    var open = unlockedFor(verdictItem);
    vhost.className = 'verdict reveal' + (open ? '' : ' is-locked');
    vhost.innerHTML = verdictHTML(verdictItem);
    if (!open) {
      vhost.setAttribute('data-locked', verdictItem.iso);
      vhost.setAttribute('role', 'button');
      vhost.setAttribute('tabindex', '0');
      vhost.setAttribute('aria-label', 'الحكم مختوم، بيتلى في ' + arDate(verdictItem.iso, { day: 'numeric', month: 'long', year: 'numeric' }));
    }

    bindImageFallbacks();
    bindRedactions();
    bindReveals();
    bindLocked();
  }

  function bindImageFallbacks() {
    var imgs = document.querySelectorAll('img[data-fallback]');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        img.addEventListener('error', function () {
          var frame = img.closest('.frame');
          if (!frame) return;
          var wrap = document.createElement('div');
          wrap.innerHTML = slotHTML('image', 'الصورة مش موجودة', 'اتأكد من الاسم في content.js، أو ارفع الصورة في فولدر media.');
          var slot = wrap.firstChild;
          frame.parentNode.replaceChild(slot, frame);
        });
      })(imgs[i]);
    }
  }

  function bindRedactions() {
    var els = document.querySelectorAll('.redact');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        if (el.dataset.bound === '1') return;
        el.dataset.bound = '1';
        function toggle() { el.classList.toggle('is-shown'); }
        el.addEventListener('click', toggle);
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            toggle();
          }
        });
      })(els[i]);
    }
  }

  /* ------------------------------ الحركة والدخول ------------------------------ */

  var revealed = false;

  function bindReveals() {
    var els = document.querySelectorAll('.reveal:not(.is-in)');
    if (!('IntersectionObserver' in window) || reduceMotion()) {
      for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
      if (!revealed) { revealed = true; maybeStartVerdict(); }
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      for (var k = 0; k < entries.length; k++) {
        if (entries[k].isIntersecting) {
          entries[k].target.classList.add('is-in');
          io.unobserve(entries[k].target);
          maybeStartVerdict();
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    for (var j = 0; j < els.length; j++) io.observe(els[j]);
  }

  /* ------------------------------ المقفول ------------------------------ */

  function toast(msg) {
    var el = qs('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-on'); }, 3600);
  }

  function shake(el) {
    if (reduceMotion()) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 500);
  }

  function bindLocked() {
    var els = document.querySelectorAll('[data-locked]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        if (el.dataset.bound === '1') return;
        el.dataset.bound = '1';

        var iso = el.getAttribute('data-locked');
        var when = arDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });
        var msg = (el.id === 'verdict')
          ? 'الحكم لسه مختوم بالشمع. بيتلى ' + when + ' الساعة ١٢ بالليل، ومش قبل كده.'
          : 'المستند ده مقفول. بيتفتح ' + when + ' الساعة ١٢ بالليل. المحكمة مش بتتسرّع.';

        el.addEventListener('click', function () {
          toast(msg);
          shake(el);
        });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            toast(msg);
            shake(el);
          }
        });
      })(els[i]);
    }
  }

  /* ------------------------------ الحكم: آلة كاتبة + احتفال ------------------------------ */

  var verdictDone = false;

  function maybeStartVerdict() {
    if (verdictDone) return;
    var body = qs('#verdictBody');
    if (!body) return;

    var box = qs('#verdict');
    var r = box ? box.getBoundingClientRect() : null;
    if (r && r.top > window.innerHeight) return;

    verdictDone = true;
    var text = body.getAttribute('data-text') || '';

    function paint(slice, done) {
      var parts = slice.split(/\n{2,}/);
      var html = '';
      for (var k = 0; k < parts.length; k++) {
        html += '<p class="v-p">' + esc(parts[k]).replace(/\n/g, '<br>') + '</p>';
      }
      if (!done) html = html.replace(/<\/p>\s*$/, '<span class="caret"></span></p>');
      body.innerHTML = html;
    }

    if (reduceMotion()) {
      paint(text, true);
      return;
    }

    var i = 0;
    var step = Math.max(2, Math.ceil(text.length / 120));

    function tick() {
      i = Math.min(text.length, i + step);
      paint(text.slice(0, i), i >= text.length);
      if (i < text.length) {
        setTimeout(tick, 26);
      } else {
        burst();
      }
    }
    paint('', false);
    setTimeout(tick, 240);
  }

  function burst() {
    if (reduceMotion()) return;
    var cv = qs('#confetti');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function size() {
      cv.width = Math.floor(window.innerWidth * dpr);
      cv.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    cv.classList.add('is-on');

    var colors = ['#b3862c', '#dfc07a', '#8f2f2f', '#f7f0e2', '#c9a227', '#e6d3a3'];
    var parts = [];
    var W = window.innerWidth;
    var pscale = Math.min(1, W / 620);
    for (var i = 0; i < 95; i++) {
      parts.push({
        x: W * (0.12 + 0.76 * Math.random()),
        y: -30 - Math.random() * window.innerHeight * 0.4,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.5 + Math.random() * 2.8,
        w: (4 + Math.random() * 5) * pscale,
        h: (6 + Math.random() * 8) * pscale,
        a: Math.random() * Math.PI,
        va: (Math.random() - 0.5) * 0.2,
        c: colors[(Math.random() * colors.length) | 0]
      });
    }

    var last = performance.now();
    var started = last;

    function frame(t) {
      var dt = Math.min(34, t - last);
      last = t;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var alive = 0;

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.vy += 0.0016 * dt;
        p.x += p.vx * dt * 0.062;
        p.y += p.vy * dt * 0.062;
        p.a += p.va;
        if (p.y < window.innerHeight + 50) alive++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (alive > 0 && t - started < 5600) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        cv.classList.remove('is-on');
      }
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------ التشغيل ------------------------------ */

  function boot() {
    if (!DAYS.length) {
      var host = qs('#exhibits');
      if (host) host.innerHTML = '<p class="doc-text">مفيش مستندات في الملف. اتأكد إن content.js موجود جنب الصفحة.</p>';
      return;
    }
    buildItems();
    fillHead();
    fillSession();
    fillProgress();
    render();
  }

  /* شبكة أمان: لو الحكم دخل الشاشة والمراقب فوّت اللحظة */
  var scrollTick = false;
  window.addEventListener('scroll', function () {
    if (scrollTick || verdictDone) return;
    scrollTick = true;
    setTimeout(function () { scrollTick = false; maybeStartVerdict(); }, 220);
  }, { passive: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* كل دقيقة: لو التاريخ اتغير (12 بالليل بتوقيت مصر) الصفحة تتحدّث لوحدها */
  var lastDay = NOW;
  setInterval(function () {
    if (PREVIEW || parseISO(params.get('now'))) return;
    var d = cairoToday();
    if (d !== lastDay) window.location.reload();
  }, 60000);

})();
