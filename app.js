(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzFNDKLYLij7Agr9UL0MfIEGlMm4FXHdmicTuI21ftngk0F6D4L_rqxNcs-_JWF4Ys/exec';
  var tg = window.Telegram && window.Telegram.WebApp;
  var INIT = tg ? tg.initData : '';
  var S = { as: '', home: null, team: null, tab: '', boss: false, fb: null };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg>',
    adm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.4 0 2.6.3 3.6 1"/><circle cx="18" cy="17" r="2.2"/><path d="M18 12.8v1.6M18 19.6v1.6M21.6 17H20M16 17h-1.6M20.6 14.4l-1.1 1.1M16.5 18.5l-1.1 1.1M20.6 19.6l-1.1-1.1M16.5 15.5l-1.1-1.1"/></svg>',
    cmp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    sig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    calls: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 4 6"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(x) { return String(x).replace('.', ','); }
  function cls(p) { return p >= 65 ? 'good' : p >= 55 ? 'mid' : 'bad'; }
  function col(p) { return p >= 65 ? 'var(--good)' : p >= 55 ? 'var(--mid)' : 'var(--bad)'; }
  function haptic(kind) { try { if (kind === 'sel') tg.HapticFeedback.selectionChanged(); else tg.HapticFeedback.impactOccurred(kind || 'light'); } catch (e) {} }
  function show(h) { $('app').innerHTML = h; window.scrollTo(0, 0); hideTip(); var fb = $('fsb'); if (fb) fb.onclick = toggleFs; }
  function fsOk() { return tg && typeof tg.requestFullscreen === 'function' && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0'); }
  function fsBtn() {
    if (!fsOk()) return '';
    var on = !!tg.isFullscreen;
    return '<button class="fsb" id="fsb" aria-label="' + (on ? 'Выйти из полного экрана' : 'На весь экран') + '">' + (on
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>') + '</button>';
  }
  function toggleFs() {
    haptic('light');
    try {
      if (tg.isFullscreen) { tg.exitFullscreen(); localStorage.setItem('bp_fs', '0'); }
      else { tg.requestFullscreen(); localStorage.setItem('bp_fs', '1'); }
    } catch (e) {}
  }
  function navOff() { $('nav').hidden = true; }
  function fail(msg) { navOff(); setBack(null); show('<div class="msg">' + esc(msg) + '</div>'); }
  function skel() { return '<div class="wrap" style="padding-top:20px"><div class="sk" style="height:260px"></div><div class="tiles"><div class="sk" style="height:78px"></div><div class="sk" style="height:78px"></div><div class="sk" style="height:78px"></div></div><div class="sk" style="height:190px"></div></div>'; }

  var backFn = null;
  function setBack(fn) {
    backFn = fn;
    if (!tg || !tg.BackButton) return;
    if (fn) tg.BackButton.show(); else tg.BackButton.hide();
  }
  if (tg && tg.BackButton) tg.BackButton.onClick(function () { if (backFn) { haptic('light'); backFn(); } });

  function api(params) {
    var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(API + '?' + q + '&init=' + encodeURIComponent(INIT), { redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.error) throw new Error(d.error); return d; });
  }

  // ---------- навигация ----------
  function nav(items) {
    var n = $('nav');
    n.innerHTML = items.map(function (it) {
      return '<button data-t="' + it[0] + '" class="' + (S.tab === it[0] ? 'on' : '') + '" aria-label="' + it[2] + '">' + ICON[it[1]] +
        '<span>' + it[2] + '</span>' + (it[3] ? '<span class="cnt">' + it[3] + '</span>' : '') + '</button>';
    }).join('');
    n.hidden = false;
    Array.prototype.forEach.call(n.querySelectorAll('button'), function (b) {
      b.onclick = function () { if (S.tab !== b.getAttribute('data-t')) { haptic('sel'); S.tab = b.getAttribute('data-t'); render(); } };
    });
  }

  function load() {
    if (S.fbDone && tg && tg.MainButton) { tg.MainButton.offClick(S.fbDone); tg.MainButton.hide(); S.fbDone = null; }
    show(skel());
    api({ api: 'home', as: S.as }).then(function (d) {
      if (d.team) { S.team = d; S.boss = true; S.home = null; if (['team', 'cmp', 'unread', 'adm'].indexOf(S.tab) < 0 || (S.tab === 'adm' && d.role !== 'owner')) S.tab = 'team'; }
      else { S.home = d; S.boss = !!d.canPick; if (['home', 'fb', 'sig'].indexOf(S.tab) < 0) S.tab = 'home'; }
      render();
    }).catch(function (e) { fail(e.message || 'Не удалось загрузить данные'); });
  }
  function render() { if (S.home && !(S.boss && !S.as)) renderMgr(); else if (S.team) renderTeam(); }

  // ---------- менеджер ----------
  function head(d) {
    return '<div class="top"><div class="av">' + esc(d.name.charAt(0)) + '</div><div class="grow"><h1>' + esc(d.name) +
      '</h1><div class="sub">Качество звонков</div></div>' + (d.unread ? '<span class="badge">' + d.unread + ' нов.</span>' : '') + fsBtn() + '</div>';
  }
  function renderMgr() {
    var d = S.home, h = head(d) + '<div class="wrap">';
    if (S.tab === 'home') h += homeHtml(d);
    else if (S.tab === 'fb') h += fbListHtml(d);
    else h += sigHtml(d);
    show(h + '</div>');
    var sgN = d.sentSig && d.sentSig.list ? d.sentSig.list.length : 0;
    nav([['home', 'home', 'Главная'], ['fb', 'fb', 'Разборы', d.unread || ''], ['sig', 'sig', 'Сигналы', S.boss ? (d.signals || []).length || '' : sgN || '']]);
    var gs = $('gosig'); if (gs) gs.onclick = function () { haptic('light'); S.tab = 'sig'; render(); };
    var ss = $('sigsend'); if (ss) ss.onclick = function () {
      if (ss.disabled) return; ss.disabled = true; ss.innerHTML = 'Отправляю…'; haptic('medium');
      api({ api: 'sig', name: d.name }).then(function (r) {
        if (r.rec) d.sentSig = r.rec;
        try { tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
        render();
        var b = $('sigsend'); if (b) { b.innerHTML = r.none ? 'Повторяющихся ошибок нет ✓' : '✓ Отправлено менеджеру'; b.classList.add('done'); b.disabled = true; }
      }).catch(function (e) { ss.disabled = false; ss.innerHTML = '📤 Отправить сигналы'; alertMsg(e.message); });
    };
    setBack(S.boss ? function () { S.as = ''; S.home = null; S.tab = 'team'; if (S.team) render(); else load(); } : null);
    var g = $('gofb'); if (g) g.onclick = function () { haptic('light'); S.tab = 'fb'; render(); };
    Array.prototype.forEach.call(document.querySelectorAll('.li[data-id]'), function (b) { b.onclick = function () { haptic('light'); openFb(b.getAttribute('data-id')); }; });
    if (S.tab === 'home' && d.count) animateHome(d);
  }

  function homeHtml(d) {
    if (!d.count) return '<div class="card msg">В этом месяце пока нет проверенных звонков.</div>';
    var h = dayCard(d.daily, 'Мой день') + sigBanner(d) + '<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><div class="sub">Средний результат за месяц</div>' +
      '<div class="big ' + cls(d.avg) + '" id="bigv">' + fmt(d.avg) + '%</div><div class="sub">' + d.count + ' звонков · цель 60%</div></div>' +
      (d.delta != null ? '<span class="pill ' + (d.delta >= 0 ? 'good' : 'bad') + '">' + (d.delta >= 0 ? '▲ +' : '▼ ') + fmt(Math.abs(d.delta)) + ' за неделю</span>' : '') + '</div>';
    h += '<div class="chart" id="chart"><div class="goal" style="bottom:78px" aria-hidden="true"></div><div class="cols">';
    d.bars.forEach(function (b, i) {
      h += '<button class="col" data-i="' + i + '" aria-label="Звонок ' + esc(b.date) + ', ' + b.pct + '%"><span class="val ' + cls(b.pct) + '">' + b.pct + '</span>' +
        '<span class="bar" data-h="' + Math.max(4, b.pct) + '" style="background:' + col(b.pct) + ';opacity:' + (b.recent ? 1 : .45) + '"></span></button>';
    });
    h += '</div></div><div class="dates">';
    d.bars.forEach(function (b) { h += '<span>' + esc(b.date) + '</span>'; });
    h += '</div><div class="sub" style="font-size:12px;margin-top:10px">Яркие — последние 7 дней · нажмите на столбик</div></div>';
    h += '<div class="tiles"><div class="tile"><span class="sub" style="font-size:12px">Эта неделя</span><b class="' + (d.week != null ? cls(d.week) : '') + '">' + (d.week != null ? fmt(d.week) + '%' : '—') + '</b><small>' + d.weekN + ' зв.</small></div>' +
      '<div class="tile"><span class="sub" style="font-size:12px">Лучший</span><b class="good">' + (d.best ? d.best.pct + '%' : '—') + '</b><small>' + (d.best ? esc(d.best.date) : '') + '</small></div>' +
      '<div class="tile"><span class="sub" style="font-size:12px">Слабый</span><b class="bad">' + (d.worst ? d.worst.pct + '%' : '—') + '</b><small>' + (d.worst ? esc(d.worst.date) : '') + '</small></div></div>';
    if (d.stages && d.stages.length) {
      h += '<div class="card"><h2>Этапы разговора</h2>';
      d.stages.forEach(function (s) { h += '<div class="stg"><span class="n">' + esc(s.name) + '</span><span class="track"><i data-w="' + s.pct + '" style="background:' + col(s.pct) + '"></i></span><span class="v ' + cls(s.pct) + '">' + s.pct + '%</span></div>'; });
      h += '</div>';
    }
    var sgN = (d.signals || []).map(function (x) { return x.name; });
    var top = d.top.filter(function (t) { return sgN.indexOf(t.name) < 0; });
    if (top.length) {
      h += '<div class="card" style="padding-bottom:6px"><h2>Ещё стоит подтянуть</h2>';
      top.forEach(function (t, i) {
        var p = t.all ? Math.round(t.done / t.all * 100) : 0;
        h += '<details class="pri"><summary><span class="num">' + (i + 1) + '</span><span class="grow"><div style="font-size:14px;font-weight:550">' + esc(t.name) + '</div><div class="mini"><i style="width:' + Math.max(3, p) + '%"></i></div></span>' +
          '<span class="pv"><b class="bad">' + p + '%</b><small>' + t.done + ' из ' + t.all + '</small></span><span class="chev" aria-hidden="true">›</span></summary>' +
          '<div class="tipbox">💡 ' + esc(t.tip || '') + (t.w ? '<br><span class="sub" style="font-size:12px">Стоит ' + t.w + ' баллов в каждом звонке</span>' : '') + '</div></details>';
      });
      h += '</div>';
    }
    if (d.unread) h += '<button class="btn" id="gofb">Открыть новые разборы (' + d.unread + ')</button>';
    return h;
  }

  function animateHome(d) {
    var bv = $('bigv');
    if (bv && !reduce) { var t0 = null, to = d.avg; var st = function (ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 700); bv.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)) * 10) / 10) + '%'; if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      Array.prototype.forEach.call(document.querySelectorAll('.col .bar'), function (b) { b.style.height = (b.getAttribute('data-h') * 1.3) + 'px'; });
      Array.prototype.forEach.call(document.querySelectorAll('.col .val'), function (v) { v.style.opacity = 1; });
      Array.prototype.forEach.call(document.querySelectorAll('.stg i'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; });
    }); });
    Array.prototype.forEach.call(document.querySelectorAll('.col'), function (cb) {
      var fn = function (e) {
        var b = d.bars[+cb.getAttribute('data-i')];
        Array.prototype.forEach.call(document.querySelectorAll('.col'), function (x) { x.classList.toggle('sel', x === cb); x.classList.toggle('dim', x !== cb); });
        var tt = $('tt'), r = cb.querySelector('.bar').getBoundingClientRect();
        tt.innerHTML = '<b>' + b.pct + '%</b> · ' + esc(b.date) + (b.phone ? '<br>' + esc(b.phone) : '');
        tt.style.left = Math.max(80, Math.min(window.innerWidth - 80, r.left + r.width / 2)) + 'px';
        tt.style.top = (r.top - 26) + 'px';
        tt.classList.add('on');
        if (e && e.type === 'click') haptic('sel');
      };
      cb.addEventListener('mouseenter', fn); cb.addEventListener('click', fn); cb.addEventListener('focus', fn);
    });
    var ch = $('chart'); if (ch) ch.addEventListener('mouseleave', hideTip);
  }
  function hideTip() {
    var tt = $('tt'); if (tt) tt.classList.remove('on');
    Array.prototype.forEach.call(document.querySelectorAll('.col'), function (x) { x.classList.remove('sel', 'dim'); });
  }
  window.addEventListener('scroll', hideTip, { passive: true });

  function fbListHtml(d) {
    var h = '<div class="card"><h2>Разборы</h2>';
    if (!d.feedback.length) h += '<div class="sub">Пока нет разборов.</div>';
    d.feedback.forEach(function (f, i) {
      h += '<button class="li' + (i ? '' : ' f') + '" data-id="' + esc(f.id) + '"><span class="dot' + (f.opened ? '' : ' n') + '"></span><span class="grow"><div style="font-size:14px;font-weight:' + (f.opened ? 500 : 650) + '">' +
        esc(String(f.date).slice(0, 5)) + (f.phone ? ' · ' + esc(f.phone) : '') + '</div><div class="sub" style="font-size:12px">' + (f.opened ? 'Открыт' : 'Новый разбор') + '</div></span>' +
        (f.pct != null ? '<span class="' + cls(f.pct) + '" style="font-weight:750">' + f.pct + '%</span>' : '') + '</button>';
    });
    return h + '</div>';
  }
  function callsHtml(d) {
    var h = '<div class="card"><h2>Звонки этого месяца</h2>';
    if (!d.calls.length) h += '<div class="sub">Пока нет звонков.</div>';
    d.calls.forEach(function (x, i) {
      h += '<div class="li' + (i ? '' : ' f') + '" style="cursor:default"><span class="grow"><div style="font-size:14px;font-weight:550">' + esc(x.date) + ' · ' + esc(x.phone) +
        '</div><div class="sub" style="font-size:12px">' + esc(x.type || '') + '</div></span><span class="' + cls(x.pct) + '" style="font-weight:750">' + x.pct + '%</span></div>';
    });
    return h + '</div>';
  }

  // ---------- команда (владелец / РОП) ----------
  function renderTeam() {
    if (window.BPT && S.team.raw) return window.BPT.render();
    var d = S.team, h = '<div class="top"><div class="av">' + (d.role === 'rop' ? 'Р' : '★') + '</div><div class="grow"><h1>Команда</h1><div class="sub">Качество звонков</div></div>' + fsBtn() + '</div><div class="wrap">';
    if (S.tab === 'team') {
      h += '<div class="kpi"><div><span class="sub">Средний</span><b class="' + (d.avg != null ? cls(d.avg) : '') + '">' + (d.avg != null ? fmt(d.avg) + '%' : '—') + '</b></div><div><span class="sub">Звонков</span><b>' + d.count + '</b></div>' +
        '<div><span class="sub">Разборы</span><b class="' + (d.fbOpen < d.fbAll ? 'bad' : 'good') + '">' + d.fbOpen + '/' + d.fbAll + '</b></div></div>';
      h += dayCard(d.daily, 'Команда по дням');
      h += '<div class="card" style="padding:6px 16px"><h2 style="margin:12px 0 4px">Менеджеры</h2>';
      d.managers.forEach(function (x, i) {
        var miss = x.fbAll - x.fbOpen;
        h += '<button class="mg' + (i ? '' : ' f') + '" data-m="' + esc(x.name) + '"><div style="display:flex;align-items:center;gap:8px"><span class="grow" style="font-size:14px;font-weight:650">' + esc(x.name) + '</span>' +
          (x.delta != null ? '<span class="' + (x.delta >= 0 ? 'good' : 'bad') + '" style="font-size:13px;font-weight:650">' + (x.delta >= 0 ? '▲ ' : '▼ ') + fmt(Math.abs(x.delta)) + '</span>' : '') +
          '<span class="' + (x.avg != null ? cls(x.avg) : '') + '" style="width:58px;text-align:right;font-weight:750">' + (x.avg != null ? fmt(x.avg) + '%' : '—') + '</span></div>' +
          '<div class="track" style="margin:8px 0 6px"><i data-w="' + (x.avg || 0) + '" style="background:' + (x.avg != null ? col(x.avg) : 'transparent') + '"></i></div>' +
          mgrDayLine(x) + '<div class="sub" style="font-size:12px">' + x.count + ' зв. · ' + (x.fbAll ? (miss ? '<span class="bad">не открыто ' + miss + ' из ' + x.fbAll + '</span>' : '<span class="good">разборы открыты ' + x.fbOpen + '/' + x.fbAll + ' ✓</span>') : 'разборов нет') + '</div></button>';
      });
      h += '</div>';
      if (d.top.length) {
        h += '<div class="card"><h2>Команда чаще всего пропускает</h2>';
        d.top.forEach(function (t) { var p = t.all ? Math.round(t.done / t.all * 100) : 0; h += '<div class="stg"><span class="n" style="width:auto;flex:1;color:var(--text)">' + esc(t.name) + '</span><span class="bad" style="font-weight:700;font-size:13px">' + p + '% · ' + t.done + ' из ' + t.all + '</span></div>'; });
        h += '</div>';
      }
    } else {
      h += unreadHtml(d);
    }
    show(h + '</div>');
    nav([['team', 'team', 'Команда'], ['unread', 'fb', 'Не открыто', d.unopened.length || '']]);
    setBack(null);
    requestAnimationFrame(function () { requestAnimationFrame(function () { Array.prototype.forEach.call(document.querySelectorAll('.track i'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; }); }); });
    Array.prototype.forEach.call(document.querySelectorAll('.mg'), function (b) { b.onclick = function () { haptic('light'); S.as = b.getAttribute('data-m'); S.tab = 'home'; load(); }; });
    bindUnread();
  }
  function bindUnread() {
    requestAnimationFrame(function () { requestAnimationFrame(function () { Array.prototype.forEach.call(document.querySelectorAll('.track i[data-w]'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; }); }); });
    Array.prototype.forEach.call(document.querySelectorAll('.uitem'), function (b) { b.onclick = function () { haptic('light'); openFb(b.getAttribute('data-id'), b.getAttribute('data-m'), function () { S.tab = 'unread'; render(); }); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.more'), function (b) { b.onclick = function () { haptic('sel'); var g = b.getAttribute('data-g'); Array.prototype.forEach.call(document.querySelectorAll('.uitem[data-g="' + g + '"]'), function (x) { x.hidden = false; }); b.remove(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.nudge'), function (b) { b.onclick = function () {
      if (b.disabled) return; b.disabled = true; b.innerHTML = 'Отправляю…'; haptic('medium');
      var name = b.getAttribute('data-m');
      api({ api: 'nudge', name: name }).then(function (r) {
        b.innerHTML = r.none ? 'Всё открыто ✓' : '✓ Напомнили' + (r.sent ? ' (' + r.sent + ')' : ''); b.classList.add('done');
        if (S.team && S.team.nudged.indexOf(name) < 0) S.team.nudged.push(name);
        try { tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
      }).catch(function (e) { b.disabled = false; b.innerHTML = '🔔 Напомнить'; alertMsg(e.message); });
    }; });
  }

  function alertMsg(t) { try { tg.showAlert(t); } catch (e) { alert(t); } }
  function waitTxt(f) { return f.days >= 1 ? 'ждёт ' + f.days + ' дн.' : f.hours >= 1 ? 'ждёт ' + f.hours + ' ч' : 'только что'; }
  function ageCls(f) { return f.days >= 3 ? 'a3' : f.days >= 1 ? 'a2' : 'a1'; }
  function unreadHtml(d) {
    var list = d.unopened || [];
    if (!list.length) return '<div class="card empty"><div class="emo">🎉</div><h2>Все разборы открыты</h2><div class="sub">Менеджеры посмотрели всю обратную связь</div></div>';
    var groups = {}, order = [];
    list.forEach(function (f) { if (!groups[f.name]) { groups[f.name] = []; order.push(f.name); } groups[f.name].push(f); });
    order.sort(function (a, b) { return groups[b].length - groups[a].length; });
    var oldest = list.reduce(function (m, f) { return Math.max(m, f.days); }, 0);
    var h = '<div class="card uhero"><div class="sub">Ждут просмотра</div><div class="big bad">' + list.length + '</div><div class="sub">' + order.length + ' ' + (order.length === 1 ? 'менеджер' : 'менеджера') + (oldest ? ' · самый старый ждёт ' + oldest + ' дн.' : '') + '</div>' +
      '<div class="legend"><span><i class="a1"></i>сегодня</span><span><i class="a2"></i>1–2 дня</span><span><i class="a3"></i>3+ дня</span></div></div>';
    order.forEach(function (name, gi) {
      var g = groups[name], mgr = (d.managers || []).filter(function (x) { return x.name === name; })[0] || {};
      var old = g.reduce(function (m, f) { return Math.max(m, f.days); }, 0);
      var nudged = (d.nudged || []).indexOf(name) >= 0;
      h += '<div class="card ugroup"><div class="uhead"><div class="av">' + esc(name.charAt(0)) + '</div><div class="grow"><div style="font-size:16px;font-weight:650">' + esc(name) + '</div><div class="sub" style="font-size:12px">' +
        [mgr.fbAll ? 'открыто ' + mgr.fbOpen + ' из ' + mgr.fbAll : '', old ? 'самый старый ' + old + ' дн.' : 'всё свежее'].filter(Boolean).join(' · ') + '</div></div><span class="ucount">' + g.length + '</span></div>';
      if (mgr.fbAll) h += '<div class="track" style="margin:2px 0 8px"><i data-w="' + Math.round(mgr.fbOpen / mgr.fbAll * 100) + '" style="background:var(--good)"></i></div>';
      g.forEach(function (f, i) {
        h += '<button class="uitem ' + ageCls(f) + '" data-id="' + esc(f.id) + '" data-m="' + esc(name) + '" data-g="' + gi + '"' + (i >= 4 ? ' hidden' : '') + '><span class="age"></span><span class="grow"><div style="font-size:14px;font-weight:600">Звонок ' + esc(f.date) + (f.phone ? ' <span class="sub" style="font-weight:400">· ' + esc(f.phone) + '</span>' : '') + '</div>' +
          '<div class="sub" style="font-size:12px">' + waitTxt(f) + ' · отправлен ' + esc(f.sent || '') + '</div></span>' + (f.pct != null ? '<span class="spill ' + cls(f.pct) + '">' + f.pct + '%</span>' : '') + '<span class="chev" aria-hidden="true">›</span></button>';
      });
      if (g.length > 4) h += '<button class="more" data-g="' + gi + '">Показать ещё ' + (g.length - 4) + '</button>';
      h += '<button class="nudge' + (nudged ? ' done' : '') + '" data-m="' + esc(name) + '"' + (nudged ? ' disabled' : '') + '>' + (nudged ? '✓ Напомнили недавно' : '🔔 Напомнить') + '</button></div>';
    });
    return h;
  }

  // ---------- день к дню и сигналы ----------
  function dayLabel(dl) { return dl.mode === 'calendar' ? ['Сегодня', 'вчера'] : [dl.today.date, dl.yesterday ? dl.yesterday.date : '']; }
  function dayCard(dl, title) {
    if (!dl || !dl.today) return '';
    var lb = dayLabel(dl), t = dl.today, y = dl.yesterday;
    var h = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><div class="sub">' + esc(title) + ' · ' + esc(lb[0]) + '</div>' +
      '<div class="big ' + cls(t.avg) + '" style="font-size:36px">' + fmt(t.avg) + '%</div><div class="sub">' + t.n + ' ' + plural(t.n, 'звонок', 'звонка', 'звонков') +
      (y ? '<br>' + esc(lb[1]) + ' было ' + fmt(y.avg) + '%' : '') + '</div></div>';
    if (dl.delta != null) {
      var up = dl.delta >= 0, same = Math.abs(dl.delta) < 1;
      h += '<div style="text-align:right"><span class="pill ' + (same ? '' : up ? 'good' : 'bad') + '" style="' + (same ? 'background:var(--track)' : '') + '">' + (same ? '= как ' : up ? '▲ +' + fmt(dl.delta) + ' к ' : '▼ ' + fmt(Math.abs(dl.delta)) + ' к ') + esc(lb[1]) + '</span>' +
        '<div class="sub" style="font-size:12px;margin-top:6px">' + (same ? 'стабильно' : up ? 'лучше 👍' : 'хуже') + '</div></div>';
    }
    h += '</div>';
    if (dl.days && dl.days.length >= 2) h += lineChart(dl.days);
    if (dl.mode !== 'calendar') h += '<div class="sub" style="font-size:12px;margin-top:6px">Сегодня проверенных звонков ещё нет — сравниваю два последних дня со звонками.</div>';
    return h + '</div>';
  }
  function lineChart(days) {
    var W = 320, H = 96, pad = 14, n = days.length;
    var vals = days.map(function (x) { return x.avg; }), lo = Math.min.apply(null, vals.concat([60])) - 6, hi = Math.max.apply(null, vals.concat([60])) + 6;
    var X = function (i) { return n === 1 ? W / 2 : pad + i * (W - pad * 2) / (n - 1); }, Y = function (v) { return 8 + (hi - v) / (hi - lo) * (H - 26); };
    var pts = days.map(function (x, i) { return X(i).toFixed(1) + ',' + Y(x.avg).toFixed(1); }).join(' ');
    var area = 'M' + X(0).toFixed(1) + ',' + (H - 18) + ' L' + pts.split(' ').join(' L') + ' L' + X(n - 1).toFixed(1) + ',' + (H - 18) + ' Z';
    var h = '<svg class="line" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Средний результат по дням">' +
      '<line x1="0" x2="' + W + '" y1="' + Y(60).toFixed(1) + '" y2="' + Y(60).toFixed(1) + '" class="g60"/>' +
      '<path d="' + area + '" class="area"/><polyline points="' + pts + '" class="ln"/>';
    days.forEach(function (x, i) {
      var last = i === n - 1;
      h += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x.avg).toFixed(1) + '" r="' + (last ? 4.5 : 3) + '" style="fill:' + col(x.avg) + '"/>' +
        '<text x="' + X(i).toFixed(1) + '" y="' + (Y(x.avg) - 8).toFixed(1) + '" class="pv' + (last ? ' last' : '') + '">' + Math.round(x.avg) + '</text>' +
        '<text x="' + X(i).toFixed(1) + '" y="' + (H - 3) + '" class="dt">' + esc(x.date) + '</text>';
    });
    return h + '</svg>';
  }
  function sigBanner(d) {
    var l = S.boss ? d.signals : d.sentSig && d.sentSig.list;
    if (!l || !l.length) return '';
    return '<button class="card sigban" id="gosig"><span class="sgd" aria-hidden="true"></span><span class="grow"><b>' + l.length + ' ' + plural(l.length, 'ошибка повторяется', 'ошибки повторяются', 'ошибок повторяются') + '</b><div class="sub" style="font-size:12px">' +
      esc(l.map(function (x) { return x.name; }).slice(0, 3).join(', ')) + '</div></span><span class="chev" aria-hidden="true">›</span></button>';
  }
  function sigHtml(d) {
    var sent = d.sentSig, h = '';
    if (S.boss) {
      var live = d.signals || [];
      h += live.length ? signalsCard(live, false, 'Сейчас повторяется в последних звонках ' + d.name) : '<div class="card empty"><div class="emo">👏</div><h2>Повторяющихся ошибок нет</h2><div class="sub">В последних 5 звонках всё в порядке</div></div>';
      if (live.length) h += '<button class="nudge" id="sigsend">📤 Отправить сигналы</button>';
      h += '<div class="sub" style="font-size:12px;text-align:center;margin:10px 0 4px">' + (sent ? 'Последний раз отправлено ' + esc(sent.date) + (sent.by ? ' · ' + esc(sent.by) : '') : 'Ещё не отправляли') + '</div>';
      return h;
    }
    if (!sent || !sent.list || !sent.list.length) return '<div class="card empty"><div class="emo">👏</div><h2>Сигналов пока нет</h2><div class="sub">Когда руководитель заметит повторяющиеся ошибки, они появятся здесь</div></div>';
    return signalsCard(sent.list, false, 'От руководителя · ' + sent.date);
  }
  function signalsCard(sg, compact, sub) {
    if (!sg || !sg.length) return '';
    var h = '<div class="card sig"><h2>⚠️ Обратите внимание</h2><div class="sub" style="font-size:12px;margin:-4px 0 6px">' + esc(sub || 'Эти ошибки повторяются в последних звонках') + '</div>';
    sg.forEach(function (x) {
      var why = x.streak >= 3 ? 'не было ' + x.streak + ' ' + plural(x.streak, 'звонок', 'звонка', 'звонков') + ' подряд' : 'пропущено в ' + x.miss + ' из ' + x.of + ' последних звонков';
      h += '<div class="sgi ' + x.level + '"><span class="sgd" aria-hidden="true"></span><div class="grow"><div style="font-size:14px;font-weight:650">' + esc(x.name) + '</div><div class="sub" style="font-size:12px">' + why + ' · −' + x.w + ' баллов каждый раз</div>' +
        (compact ? '' : '<div class="sgt">💡 ' + esc(x.tip) + '</div>') + '</div></div>';
    });
    return h + '</div>';
  }
  function mgrDayLine(x) {
    var parts = [];
    if (x.today) {
      var dlt = x.today && x.yesterday ? Math.round((x.today.avg - x.yesterday.avg) * 10) / 10 : null;
      parts.push(esc(x.today.date) + ': <b class="' + cls(x.today.avg) + '">' + fmt(x.today.avg) + '%</b>' + (dlt != null ? ' <span class="' + (dlt >= 0 ? 'good' : 'bad') + '">' + (dlt >= 0 ? '▲' : '▼') + fmt(Math.abs(dlt)) + '</span> к ' + esc(x.yesterday.date) : ''));
    }
    if (x.signals) parts.push('<span class="bad">⚠ ' + x.signals + ' ' + plural(x.signals, 'сигнал', 'сигнала', 'сигналов') + '</span>');
    return parts.length ? '<div class="sub" style="font-size:12px;margin-bottom:3px">' + parts.join(' · ') + '</div>' : '';
  }
  function plural(n, a, b, c) { var m = Math.abs(n) % 100, k = m % 10; if (m > 10 && m < 20) return c; if (k === 1) return a; if (k >= 2 && k <= 4) return b; return c; }

  // ---------- разбор звонка ----------
  function openFb(id, asName, ret) {
    navOff(); show(skel());
    var back = ret || function () { S.tab = 'fb'; load(); };
    setBack(back);
    api({ api: 'fb', id: id, as: asName || S.as }).then(function (f) {
      var c = col(f.pct);
      var h = '<div class="top"><div class="grow"><h1 style="font-size:16px">Разбор звонка · ' + esc(f.date) + '</h1><div class="sub" style="font-size:12px">' + esc(f.phone) + (f.type ? ' · ' + esc(f.type) : '') + '</div></div></div><div class="wrap">';
      h += '<div class="card" style="display:flex;align-items:center;gap:18px"><div class="ring" style="background:conic-gradient(' + c + ' 0 ' + f.pct + '%,var(--track) ' + f.pct + '% 100%)"><div><b style="font-size:22px">' + f.pct + '%</b><span class="sub" style="font-size:11px">' + f.total + '/250</span></div></div>' +
        '<div><div style="font-size:15px;font-weight:650">' + (f.pct >= 65 ? 'Хороший звонок' : f.pct >= 55 ? 'Неплохо, есть что улучшить' : 'Есть над чем поработать') + '</div>' +
        (f.delta != null ? '<div class="' + (f.delta >= 0 ? 'good' : 'bad') + '" style="font-size:13px;font-weight:650;margin-top:6px">' + (f.delta >= 0 ? '▲ +' : '▼ ') + Math.abs(f.delta) + ' к прошлому звонку</div>' : '') + '</div></div>';
      h += '<div class="card"><h2>Маршрут звонка</h2>';
      f.blocks.forEach(function (b) { var p = b.max ? Math.round(b.got / b.max * 100) : 0; h += '<div class="stg"><span class="n">' + esc(b.name) + '</span><span class="track"><i data-w="' + p + '" style="background:' + col(p) + '"></i></span><span class="v">' + b.got + '/' + b.max + '</span></div>'; });
      h += '</div><div class="card"><h2>На что обратить внимание</h2>';
      if (!f.tips.length) h += '<div class="sub">Всё отлично! 👏</div>';
      f.tips.forEach(function (t, i) { h += '<div class="tip"><b>' + (i + 1) + '. ' + esc(t.name) + '</b> <span class="sub">' + (t.red ? '(слабо)' : '(−' + t.w + ')') + '</span><div>💡 ' + esc(t.tip) + '</div>' + (t.ev ? '<div class="ev">' + esc(t.ev) + '</div>' : '') + '</div>'; });
      if (f.comment) h += '<div class="cm"><b>Комментарий руководителя:</b> ' + esc(f.comment) + '</div>';
      h += '</div>';
      if (!tg || !tg.MainButton) h += '<button class="btn" id="ok">Понятно ✓</button>';
      show(h + '</div>');
      requestAnimationFrame(function () { requestAnimationFrame(function () { Array.prototype.forEach.call(document.querySelectorAll('.track i'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; }); }); });
      if (tg && tg.MainButton) {
        var done = function () { tg.MainButton.offClick(done); tg.MainButton.hide(); haptic('medium'); back(); };
        tg.MainButton.setText('Понятно ✓'); tg.MainButton.onClick(done); tg.MainButton.show();
        S.fbDone = done;
      } else { var ok = $('ok'); if (ok) ok.onclick = back; }
    }).catch(function (e) { fail(e.message || 'Не удалось открыть разбор'); });
  }

  window.BP = { S: S, tg: tg, api: api, esc: esc, fmt: fmt, cls: cls, col: col, haptic: haptic, show: show, nav: nav, navOff: navOff,
    setBack: function (fn) { setBack(fn); }, openFb: openFb, alertMsg: alertMsg, unreadHtml: unreadHtml, bindUnread: bindUnread, fsBtn: fsBtn,
    load: function () { load(); }, plural: plural, render: function () { render(); } };

  // ---------- старт ----------
  if (tg) {
    try { tg.ready(); tg.expand(); tg.setHeaderColor('secondary_bg_color'); tg.setBackgroundColor('secondary_bg_color'); } catch (e) {}
    try { if (localStorage.getItem('bp_fs') === '1' && fsOk()) tg.requestFullscreen(); } catch (e) {}
    try { tg.onEvent('fullscreenChanged', function () { var b = $('fsb'); if (b) { var tmp = document.createElement('div'); tmp.innerHTML = fsBtn(); var nb = tmp.firstChild; nb.onclick = toggleFs; b.replaceWith(nb); } }); } catch (e) {}
    try { tg.onEvent('fullscreenFailed', function () { alertMsg('Полноэкранный режим недоступен в этой версии Telegram. Обновите Telegram.'); }); } catch (e) {}
    var origBack = setBack;
    setBack = function (fn) { if (!fn && S.fbDone && tg.MainButton) { tg.MainButton.offClick(S.fbDone); tg.MainButton.hide(); S.fbDone = null; } origBack(fn); };
  }
  if (!INIT) fail('Откройте приложение кнопкой «📊 Мои звонки» в боте @BP_Call_Converter_bot.');
  else load();
})();
