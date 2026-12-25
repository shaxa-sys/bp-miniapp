/* BP · Команда — аналитика для владельца и РОП */
(function () {
  'use strict';
  var B, S, R, CH = {}, chN = 0;
  var T = { per: lsGet('bp_per') || '7', page: [], lb: lsGet('bp_lb') || 'avg', trend: 'team', off: {}, weak: false, cf: 'all', sheet: null, anim: null, scroll: [], at: null, ref: null };
  var COLORS = ['#3b82f6', '#e8772e', '#16a34a', '#a855f7', '#e0457b', '#0ea5a4', '#b45309'];
  var SHORT = { 'Установление контакта': 'Контакт', 'Выявление потребностей': 'Потребности', 'Презентация возможностей': 'Презентация', 'Отработка возражений': 'Возражения', 'Завершение разговора': 'Завершение', 'Гигиена разговора': 'Гигиена' };
  var PER = [['7', '7 дней'], ['14', '14 дней'], ['m', 'Месяц'], ['90', 'Всё']];
  var GOAL = 60;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return B.esc(s); }
  function fmt(x) { return B.fmt(x); }
  function cls(p) { return B.cls(p); }
  function col(p) { return B.col(p); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function pk(k) { var a = k.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function dk(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dd(k) { return k.slice(8, 10) + '.' + k.slice(5, 7); }
  function addD(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function pl(n, a, b, c) { return B.plural(n, a, b, c); }
  function heat(p) { return p == null ? 'var(--track)' : 'hsl(' + Math.round(8 + p * 1.32) + ' 62% ' + (p >= 50 && p < 75 ? 40 : 44) + '%)'; }
  function dpill(v, suf) {
    if (v == null) return '';
    if (Math.abs(v) < 0.05) return '<span class="dp eq">= ' + (suf || '') + '</span>';
    return '<span class="dp ' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(r1(v))) + (suf || '') + '</span>';
  }

  // ---------- период ----------
  function range(shift) {
    var t = pk(R.today), p = T.per;
    if (p === '90') return shift ? null : ['0000-00-00', R.today];
    if (p === 'm') {
      if (!shift) return [dk(new Date(t.getFullYear(), t.getMonth(), 1)), R.today];
      var last = new Date(t.getFullYear(), t.getMonth(), 0).getDate();
      return [dk(new Date(t.getFullYear(), t.getMonth() - 1, 1)), dk(new Date(t.getFullYear(), t.getMonth() - 1, Math.min(t.getDate(), last)))];
    }
    var n = +p, to = addD(t, shift ? -n : 0);
    return [dk(addD(to, 1 - n)), dk(to)];
  }
  function rLabel(r) { return !r ? '' : r[0] === '0000-00-00' ? 'все данные' : dd(r[0]) + '–' + dd(r[1]); }
  function inR(r) { return function (c) { return !!r && c.d >= r[0] && c.d <= r[1]; }; }

  // ---------- расчёты (тот же принцип, что в боте: да / клиент сам / слабо = засчитано) ----------
  function stat(cs) {
    if (!cs.length) return { n: 0, avg: null, goal: null, hit: 0 };
    var s = 0, g = 0;
    cs.forEach(function (c) { s += c.p; if (c.p >= GOAL) g++; });
    return { n: cs.length, avg: r1(s / cs.length), goal: Math.round(g / cs.length * 100), hit: g };
  }
  function critRates(cs) {
    return R.crit.map(function (cr, i) {
      var a = 0, d = 0;
      cs.forEach(function (c) { var ch = c.k.charAt(i); if (!ch || ch === '-') return; a++; if (ch !== 'n') d++; });
      return { i: i, n: cr.n, name: cr.name, full: cr.full, st: cr.st, w: cr.w, on: cr.on, tip: cr.tip, all: a, done: d, pct: a ? Math.round(d / a * 100) : null };
    });
  }
  function stages(cs) {
    var order = [], m = {};
    R.crit.forEach(function (cr) { if (!m[cr.st]) { m[cr.st] = { got: 0, max: 0 }; order.push(cr.st); } });
    cs.forEach(function (c) { R.crit.forEach(function (cr, i) { var b = m[cr.st], ch = c.k.charAt(i); b.max += cr.w; if (ch === 'y' || ch === 'c') b.got += cr.w; }); });
    return order.map(function (k) { return { name: k, short: SHORT[k] || k, got: m[k].got, max: m[k].max, pct: m[k].max ? Math.round(m[k].got / m[k].max * 100) : null }; });
  }
  function prep() {
    R = S.team.raw;
    var cur = range(0), prev = range(1);
    var cs = R.calls.filter(inR(cur)), ps = prev ? R.calls.filter(inR(prev)) : [];
    var unop = {};
    (S.team.unopened || []).forEach(function (f) { var u = unop[f.name] = unop[f.name] || { n: 0, old: 0 }; u.n++; u.old = Math.max(u.old, f.days); });
    var mg = S.team.managers.map(function (m, i) {
      var mine = function (c) { return c.m === m.name; };
      var mc = cs.filter(mine), mp = ps.filter(mine), all = R.calls.filter(mine);
      var st = stat(mc), sp = stat(mp);
      return { name: m.name, role: m.role || '', color: COLORS[i % COLORS.length], calls: mc, all: all, st: st, prev: sp,
        delta: st.n && sp.n ? r1(st.avg - sp.avg) : null, last: all.length ? all[all.length - 1].d : null,
        fbAll: m.fbAll, fbOpen: m.fbOpen, unop: unop[m.name] || { n: 0, old: 0 }, sig: m.sig || [], sigSent: m.sigSent || '' };
    });
    var rk = mg.filter(function (m) { return m.st.n; }).sort(function (a, b) { return b.st.avg - a.st.avg || b.st.n - a.st.n; });
    rk.forEach(function (m, i) { m.rank = i + 1; });
    var by = {}; mg.forEach(function (m) { by[m.name] = m; });
    return { cur: cur, prev: prev, cs: cs, ps: ps, team: stat(cs), teamPrev: stat(ps), mg: mg, by: by, ranked: rk.length };
  }

  // ---------- общий каркас ----------
  function header(title, sub, av, color) {
    return '<div class="top"><div class="av"' + (color ? ' style="background:color-mix(in srgb,' + color + ' 18%,transparent);color:' + color + '"' : '') + '>' + esc(av) + '</div><div class="grow"><h1>' + esc(title) + '</h1><div class="sub">' + sub + '</div></div>' +
      (T.page.length ? '' : '<button class="fsb" id="rfb" aria-label="Обновить данные"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>') + B.fsBtn() + '</div>';
  }
  function perSeg() {
    var p = range(1);
    return '<div class="seg" id="per">' + PER.map(function (x) { return '<button data-p="' + x[0] + '" class="' + (T.per === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sub perl">' + rLabel(range(0)) + (p ? ' · сравнение с ' + rLabel(p) : '') + '</div>';
  }

  function render() {
    B = window.BP; S = B.S; CH = {};
    if (T.ref !== S.team) { T.ref = S.team; T.at = new Date(); }
    var D = prep(), pg = T.page[T.page.length - 1], h;
    if (pg) {
      B.navOff();
      if (pg.t === 'mgr') h = mgrPage(D, D.by[pg.name]); else h = callPage(D, pg.id);
      B.show(h);
    } else {
      var n = S.team.managers.length;
      h = header('Команда', n + ' ' + pl(n, 'менеджер', 'менеджера', 'менеджеров') + ' · обновлено ' + pad(T.at.getHours()) + ':' + pad(T.at.getMinutes()), S.team.role === 'rop' ? 'Р' : '★') + '<div class="wrap" data-bpt="1">';
      if (S.tab === 'adm' && isAdm()) h += admHtml();
      else if (S.tab === 'cmp') h += cmpHtml(D);
      else if (S.tab === 'unread') h += B.unreadHtml(S.team);
      else h += overHtml(D);
      B.show(h + '</div>');
      B.nav([['team', 'team', 'Обзор'], ['cmp', 'cmp', 'Сравнение'], ['unread', 'fb', 'Не открыто', (S.team.unopened || []).length || '']].concat(isAdm() ? [['adm', 'adm', 'Управление']] : []));
      if (S.tab === 'unread') B.bindUnread();
      if (S.tab === 'adm' && isAdm()) bindAdm();
    }
    var w = document.querySelector('.wrap');
    if (w && T.anim) { w.classList.add('pg-' + T.anim); }
    if (T.anim === 'back' && T.restore != null) { window.scrollTo(0, T.restore); }
    T.anim = null; T.restore = null;
    applyBack();
    bind(D);
  }
  function applyBack() { if (T.sheet) return; B.setBack(T.page.length ? back : null); }
  function go(p) { closeSheet(true); T.scroll.push(window.scrollY); T.page.push(p); T.anim = 'in'; B.haptic('light'); render(); }
  function back() { closeSheet(true); T.page.pop(); T.restore = T.scroll.pop(); T.anim = 'back'; render(); }

  // ---------- ОБЗОР ----------
  function overHtml(D) {
    var t = D.team, tp = D.teamPrev, h = dayHtml(D) + perSeg();
    var fbA = S.team.fbAll, fbO = S.team.fbOpen;
    h += '<div class="kpis">' +
      kpi('Средний балл', t.avg != null ? '<b class="' + cls(t.avg) + '" data-cu="' + t.avg + '" data-suf="%">' + fmt(t.avg) + '%</b>' : '<b>—</b>', D.prev ? (t.n && tp.n ? dpill(t.avg - tp.avg) + ' <span class="sub">было ' + fmt(tp.avg) + '%</span>' : '<span class="sub">нет данных для сравнения</span>') : '<span class="sub">за всё время</span>') +
      kpi('Звонков', '<b data-cu="' + t.n + '">' + t.n + '</b>', D.prev && tp.n ? dpill(t.n - tp.n) + ' <span class="sub">было ' + tp.n + '</span>' : '<span class="sub">' + (t.n ? '≈ ' + fmt(r1(t.n / Math.max(1, uniqDays(D.cs)))) + ' в рабочий день' : '') + '</span>') +
      kpi('Достигли цели ' + GOAL + '%', t.n ? '<b class="' + (t.goal >= 50 ? 'good' : 'bad') + '" data-cu="' + t.goal + '" data-suf="%">' + t.goal + '%</b>' : '<b>—</b>', '<span class="sub">' + (t.n ? t.hit + ' из ' + t.n + ' звонков' : '') + '</span>') +
      kpi('Разборы открыты', '<b class="' + (fbO < fbA ? 'bad' : 'good') + '">' + fbO + '/' + fbA + '</b>', '<span class="sub">' + (fbA - fbO ? 'ждут ' + (fbA - fbO) : 'все открыты ✓') + ' · за всё время</span>') + '</div>';
    h += decHtml(D);
    h += '<div class="card"><div class="hh"><h2>Динамика</h2><div class="seg sm" id="trm"><button data-v="team" class="' + (T.trend === 'team' ? 'on' : '') + '">Команда</button><button data-v="mgr" class="' + (T.trend === 'mgr' ? 'on' : '') + '">По менеджерам</button></div></div><div id="trend">' + trendHtml(D) + '</div></div>';
    h += '<div class="card"><div class="hh"><h2>Рейтинг</h2><div class="seg sm" id="lbs">' + [['avg', 'Балл'], ['delta', 'Рост'], ['n', 'Звонки']].map(function (x) { return '<button data-v="' + x[0] + '" class="' + (T.lb === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div><div id="lb">' + lbHtml(D) + '</div></div>';
    var cr = critRates(D.cs).filter(function (x) { return x.on && x.all; }).sort(function (a, b) { return a.pct - b.pct || b.w - a.w; }).slice(0, 5);
    if (cr.length) {
      h += '<div class="card"><h2>Команда чаще всего пропускает</h2><div class="sub" style="margin:-6px 0 8px;font-size:12px">Нажмите — увидите, у кого именно</div>';
      cr.forEach(function (x) {
        h += '<button class="crow" data-ci="' + x.i + '"><span class="grow"><span class="cn">' + esc(x.name) + '</span><span class="track"><i data-w="' + x.pct + '" style="background:' + col(x.pct) + '"></i></span></span><span class="cv"><b class="' + cls(x.pct) + '">' + x.pct + '%</b><span class="sub">' + x.done + ' из ' + x.all + '</span></span><span class="chev">›</span></button>';
      });
      h += '</div>';
    }
    return h;
  }
  // ---------- итоги дня ----------
  function dayKeys(cs) { var o = {}; cs.forEach(function (c) { o[c.d] = 1; }); return Object.keys(o).sort(); }
  function prevDay(cs, k) { var ks = dayKeys(cs.filter(function (c) { return c.d < k; })); return ks.length ? ks[ks.length - 1] : null; }
  function onDay(cs, k) { return cs.filter(function (c) { return c.d === k; }); }
  function dayName(k) { var t = R.today, y = dk(addD(pk(t), -1)); return k === t ? 'Сегодня' : k === y ? 'Вчера' : dd(k); }
  function dayHtml(D) {
    var ks = dayKeys(R.calls);
    if (!ks.length) return '';
    if (!T.day || ks.indexOf(T.day) < 0) T.day = ks[ks.length - 1];
    var k = T.day, i = ks.indexOf(k), cur = onDay(R.calls, k), pk0 = prevDay(R.calls, k), prv = pk0 ? onDay(R.calls, pk0) : [];
    var st = stat(cur), sp = stat(prv), dl = sp.n ? r1(st.avg - sp.avg) : null;
    var h = '<div class="card dayc" id="dayc"><div class="hh"><button class="dnav" data-dn="-1"' + (i ? '' : ' disabled') + ' aria-label="Предыдущий день">‹</button><div class="grow" style="text-align:center"><h2>Итоги дня · ' + dayName(k) + (dayName(k) !== dd(k) ? ' <span class="sub">' + dd(k) + '</span>' : '') + '</h2>' +
      (k !== R.today && i === ks.length - 1 ? '<div class="sub" style="font-size:11.5px">сегодня проверенных звонков ещё нет</div>' : '') + '</div><button class="dnav" data-dn="1"' + (i < ks.length - 1 ? '' : ' disabled') + ' aria-label="Следующий день">›</button></div>';
    h += '<div class="dtop"><div><span class="sub">Команда</span><b class="' + cls(st.avg) + '">' + fmt(st.avg) + '%</b><span class="sub">' + st.n + ' ' + pl(st.n, 'звонок', 'звонка', 'звонков') + '</span></div>' +
      '<div class="dcmp">' + (dl != null ? '<span class="dbig ' + (Math.abs(dl) < 0.05 ? 'eq' : dl > 0 ? 'up' : 'dn') + '">' + (Math.abs(dl) < 0.05 ? '=' : (dl > 0 ? '▲ +' : '▼ −') + fmt(Math.abs(dl))) + '</span><span class="sub">' + (Math.abs(dl) < 0.05 ? 'как' : dl > 0 ? 'лучше, чем' : 'хуже, чем') + ' ' + dd(pk0) + ' (' + fmt(sp.avg) + '%)</span>' : '<span class="sub">не с чем сравнить</span>') + '</div></div>';
    var rows = D.mg.map(function (m) {
      var mc = onDay(m.all, k), p = prevDay(m.all, k), mp = p ? onDay(m.all, p) : [], a = stat(mc), b = stat(mp);
      return { m: m, a: a, b: b, p: p, d: a.n && b.n ? r1(a.avg - b.avg) : null };
    }).sort(function (x, y) { if (!x.a.n !== !y.a.n) return x.a.n ? -1 : 1; return (y.a.avg || 0) - (x.a.avg || 0); });
    rows.forEach(function (r) {
      var m = r.m;
      if (!r.a.n) { h += '<button class="drow dim" data-m="' + esc(m.name) + '"><i class="cdot" style="background:' + m.color + '"></i><span class="grow">' + esc(m.name) + '</span><span class="sub">нет звонков</span></button>'; return; }
      h += '<button class="drow" data-m="' + esc(m.name) + '"><i class="cdot" style="background:' + m.color + '"></i><span class="grow"><span class="nm">' + esc(m.name) + '</span><span class="sub">' + r.a.n + ' зв.' + (r.p ? ' · ' + dd(r.p) + ': ' + fmt(r.b.avg) + '%' : ' · первый день') + '</span></span>' +
        '<span class="dbar"><i style="width:' + r.a.avg + '%;background:' + col(r.a.avg) + '"></i><b style="left:' + GOAL + '%"></b></span><b class="dv ' + cls(r.a.avg) + '">' + fmt(r.a.avg) + '%</b><span class="dd2">' + (r.d != null ? dpill(r.d) : '') + '</span></button>';
    });
    var up = rows.filter(function (r) { return r.d != null && r.d > 0; }).length, dn = rows.filter(function (r) { return r.d != null && r.d < 0; }).length;
    if (up || dn) h += '<div class="sub cnote">К своему прошлому рабочему дню: ' + (up ? '<span class="good">▲ лучше — ' + up + '</span>' : '') + (up && dn ? ' · ' : '') + (dn ? '<span class="bad">▼ хуже — ' + dn + '</span>' : '') + '. Стрелками ‹ › листайте дни.</div>';
    return h + '</div>';
  }
  function bindDay(D) {
    var c = $('dayc'); if (!c) return;
    on('.dnav', function (b) { var ks = dayKeys(R.calls), i = ks.indexOf(T.day) + (+b.getAttribute('data-dn')); if (i < 0 || i >= ks.length) return; T.day = ks[i]; B.haptic('sel'); c.outerHTML = dayHtml(D); bindDay(D); var n = $('dayc'); n.classList.add(+b.getAttribute('data-dn') > 0 ? 'pg-in' : 'pg-back'); }, c);
    on('.drow', function (b) { go({ t: 'mgr', name: b.getAttribute('data-m') }); }, c);
  }
  function mgrDays(m) {
    var ks = dayKeys(m.all).slice(-10).reverse();
    if (!ks.length) return '';
    var h = '<div class="card"><h2>По дням</h2><div class="sub" style="margin:-6px 0 6px;font-size:12px">Каждый рабочий день против предыдущего</div>';
    ks.forEach(function (k) {
      var a = stat(onDay(m.all, k)), p = prevDay(m.all, k), b = p ? stat(onDay(m.all, p)) : null, d = b ? r1(a.avg - b.avg) : null;
      h += '<div class="drow st"><span class="grow"><span class="nm">' + dayName(k) + (dayName(k) !== dd(k) ? ' <span class="sub">' + dd(k) + '</span>' : '') + '</span><span class="sub">' + a.n + ' зв. · лучший ' + Math.round(Math.max.apply(null, onDay(m.all, k).map(function (c) { return c.p; }))) + '%</span></span>' +
        '<span class="dbar"><i style="width:' + a.avg + '%;background:' + col(a.avg) + '"></i><b style="left:' + GOAL + '%"></b></span><b class="dv ' + cls(a.avg) + '">' + fmt(a.avg) + '%</b><span class="dd2">' + (d != null ? dpill(d) : '<span class="sub" style="font-size:11px">старт</span>') + '</span></div>';
    });
    return h + '</div>';
  }
  function uniqDays(cs) { var o = {}; cs.forEach(function (c) { o[c.d] = 1; }); return Object.keys(o).length; }
  function kpi(t, v, s) { return '<div class="kp"><span class="sub">' + t + '</span>' + v + '<div class="ks">' + s + '</div></div>'; }

  // ---------- что требует внимания ----------
  function decisions(D) {
    var out = [], nud = S.team.nudged || [], today = pk(R.today);
    D.mg.forEach(function (m) {
      if (m.unop.n >= 2) out.push({ lv: m.unop.n >= 4 || m.unop.old >= 3 ? 3 : 2, m: m, ic: '📭', t: m.unop.n + ' ' + pl(m.unop.n, 'разбор не открыт', 'разбора не открыто', 'разборов не открыто'),
        s: m.unop.old ? 'самый старый ждёт ' + m.unop.old + ' дн.' : 'отправлены сегодня', act: nud.indexOf(m.name) >= 0 ? '<span class="dact done">✓ напомнили</span>' : '<button class="dact" data-act="nudge" data-m="' + esc(m.name) + '">🔔 Напомнить</button>' });
      if (m.delta != null && m.delta <= -5) out.push({ lv: 3, m: m, ic: '📉', t: 'балл упал на ' + fmt(Math.abs(m.delta)), s: fmt(m.prev.avg) + '% → ' + fmt(m.st.avg) + '% · стоит разобрать последние звонки' });
      if (m.st.n >= 3 && m.st.avg < GOAL - 5) {
        var gap = critRates(m.calls).filter(function (x) { return x.on && x.all; }).sort(function (a, b) { return a.pct - b.pct || b.w - a.w; })[0];
        out.push({ lv: 2, m: m, ic: '🎯', t: fmt(m.st.avg) + '% — ниже цели ' + GOAL + '%', s: gap ? 'главный пробел: ' + esc(gap.name) + ' (' + gap.done + ' из ' + gap.all + ', −' + gap.w + ' б.)' : '' });
      }
      if (m.sig.length && !m.sigSent) out.push({ lv: 2, m: m, ic: '⚠️', t: m.sig.length + ' ' + pl(m.sig.length, 'ошибка повторяется', 'ошибки повторяются', 'ошибок повторяются'),
        s: esc(m.sig.map(function (x) { return x.name; }).join(', ')), act: '<button class="dact" data-act="sig" data-m="' + esc(m.name) + '">📤 Отправить сигналы</button>' });
      if (m.last && (today - pk(m.last)) / 864e5 >= 5) out.push({ lv: 1, m: m, ic: '💤', t: 'нет проверенных звонков с ' + dd(m.last), s: 'проверьте, приходят ли записи в бота' });
      if (m.delta != null && m.delta >= 5) out.push({ lv: 0, m: m, ic: '🚀', t: 'рост +' + fmt(m.delta), s: fmt(m.prev.avg) + '% → ' + fmt(m.st.avg) + '% · стоит похвалить' });
    });
    var best = D.mg.filter(function (m) { return m.rank === 1 && m.st.n >= 3 && m.st.avg >= GOAL; })[0];
    if (best && !out.some(function (x) { return x.lv === 0 && x.m === best; })) out.push({ lv: 0, m: best, ic: '🏆', t: 'лучший результат: ' + fmt(best.st.avg) + '%', s: best.st.n + ' ' + pl(best.st.n, 'звонок', 'звонка', 'звонков') + ' · ' + best.st.goal + '% достигли цели' });
    return out.sort(function (a, b) { return b.lv - a.lv; });
  }
  function decHtml(D) {
    var l = decisions(D);
    if (!l.length) return '<div class="card"><h2>✅ Всё под контролем</h2><div class="sub">Срочных вопросов нет</div></div>';
    var g = {}, order = [];
    l.forEach(function (x) { if (!g[x.m.name]) { g[x.m.name] = []; order.push(x.m.name); } g[x.m.name].push(x); });
    order.sort(function (a, b) { var la = Math.max.apply(null, g[a].map(function (x) { return x.lv; })), lb = Math.max.apply(null, g[b].map(function (x) { return x.lv; })); return lb - la || g[b].length - g[a].length; });
    var bad = order.filter(function (n) { return g[n].some(function (x) { return x.lv >= 2; }); }).length;
    var h = '<div class="card"><div class="hh"><h2>Требует внимания</h2>' + (bad ? '<span class="cnt2">' + bad + '</span>' : '') + '</div>';
    order.forEach(function (n, k) {
      var it = g[n], m = it[0].m, lv = Math.max.apply(null, it.map(function (x) { return x.lv; }));
      h += '<div class="dec l' + lv + '" data-m="' + esc(n) + '" role="button" tabindex="0"' + (k >= 4 ? ' hidden' : '') + '><div class="dhd"><span class="av sm" style="background:color-mix(in srgb,' + m.color + ' 18%,transparent);color:' + m.color + '">' + esc(n.charAt(0)) + '</span><b class="grow">' + esc(n) + '</b>' + (m.st.n ? '<span class="' + cls(m.st.avg) + '" style="font-weight:750">' + fmt(m.st.avg) + '%</span>' : '') + '<span class="chev">›</span></div>' +
        it.map(function (x) { return '<div class="dli"><span class="dic" aria-hidden="true">' + x.ic + '</span><div class="grow"><div class="dtx">' + x.t + '</div>' + (x.s ? '<div class="sub">' + x.s + '</div>' : '') + '</div></div>'; }).join('');
      var acts = it.filter(function (x) { return x.act; }).map(function (x) { return x.act; }).join('');
      if (acts) h += '<div class="dacts">' + acts + '</div>';
      h += '</div>';
    });
    if (order.length > 4) h += '<button class="more" id="decm">Показать ещё ' + (order.length - 4) + '</button>';
    return h + '</div>';
  }

  // ---------- графики ----------
  function chart(o) {
    var id = 'ch' + (++chN); CH[id] = o;
    var W = 340, H = o.h || 176, L = 26, Rp = 12, Tp = 14, Bt = o.bars ? 38 : 24;
    var vals = [];
    o.series.forEach(function (s) { s.v.forEach(function (v) { if (v != null) vals.push(v); }); });
    if (!vals.length) return '<div class="sub" style="padding:18px 0;text-align:center">Нет звонков за этот период</div>';
    var lo = Math.max(0, Math.floor((Math.min.apply(null, vals.concat([GOAL])) - 6) / 10) * 10);
    var hi = Math.min(100, Math.ceil((Math.max.apply(null, vals.concat([GOAL])) + 6) / 10) * 10);
    var n = o.xs.length, step = n > 1 ? (W - L - Rp) / (n - 1) : 0;
    var X = function (i) { return n > 1 ? L + i * step : (L + W - Rp) / 2; };
    var Y = function (v) { return Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - Bt); };
    o.X = X; o.W = W; o.L = L; o.step = step; o.n = n;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="ic" role="img" aria-label="' + esc(o.label || 'График') + '">';
    var gs = hi - lo > 40 ? 20 : 10;
    for (var g = lo; g <= hi; g += gs) s += '<line x1="' + L + '" x2="' + (W - Rp) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" class="gl"/><text x="' + (L - 6) + '" y="' + (Y(g) + 3.5).toFixed(1) + '" class="gy">' + g + '</text>';
    s += '<line x1="' + L + '" x2="' + (W - Rp) + '" y1="' + Y(GOAL).toFixed(1) + '" y2="' + Y(GOAL).toFixed(1) + '" class="goal"/>';
    if (o.bars) {
      var bm = Math.max.apply(null, o.bars) || 1, bw = Math.max(3, Math.min(14, n > 1 ? step * 0.55 : 14));
      o.bars.forEach(function (b, i) { var bh = Math.max(1.5, b / bm * 13); s += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + (H - 19 - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" class="vb"/>'; });
    }
    o.series.forEach(function (sr) {
      var pts = [];
      sr.v.forEach(function (v, i) { if (v != null) pts.push([X(i), Y(v), i, v]); });
      if (!pts.length) return;
      var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
      if (sr.area && pts.length > 1) s += '<path d="' + d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - Bt) + 'L' + pts[0][0].toFixed(1) + ' ' + (H - Bt) + 'Z" fill="' + sr.color + '" class="ar"/>';
      if (pts.length > 1) s += '<path d="' + d + '" stroke="' + sr.color + '" class="ln' + (sr.dash ? ' dash' : '') + '"' + (sr.dash ? '' : ' pathLength="1"') + ' style="stroke-width:' + (sr.w || 2.4) + '"/>';
      if (!sr.dash && sr.dots !== false) pts.forEach(function (p) { s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (sr.r || 3.2) + '" fill="' + (sr.heat ? col(p[3]) : sr.color) + '" class="pt"/>'; });
      if (sr.last) { var lp = pts[pts.length - 1]; s += '<text x="' + Math.min(lp[0], W - Rp - 4).toFixed(1) + '" y="' + (lp[1] - 9).toFixed(1) + '" class="lv" fill="' + sr.color + '">' + Math.round(lp[3]) + '</text>'; }
    });
        var shown = [], lastLab = null, minGap = (W - L - Rp) / 6.5;
    o.xs.forEach(function (x, i) { if (x === lastLab) return; lastLab = x; shown.push(i); });
    var keep = [], lastX = -999;
    shown.forEach(function (i, k) { var isLast = k === shown.length - 1; if (X(i) - lastX >= minGap || isLast) { if (isLast && keep.length && X(i) - lastX < minGap) keep.pop(); keep.push(i); lastX = X(i); } });
    keep.forEach(function (i) { s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 4) + '" class="gx">' + esc(o.xs[i]) + '</text>'; });
    s += '<text x="' + (W - Rp) + '" y="' + (Y(GOAL) - 4).toFixed(1) + '" class="gt">цель ' + GOAL + '</text>';
    s += '<line class="gd" x1="0" x2="0" y1="' + Tp + '" y2="' + (H - Bt) + '"/></svg>';
    return '<div class="ichart" data-ch="' + id + '">' + s + '<div class="ctip" aria-live="polite"></div></div>';
  }
  function bindCharts(root) {
    qa('.ichart', root).forEach(function (el) {
      var o = CH[el.getAttribute('data-ch')]; if (!o) return;
      var svg = el.querySelector('svg'), gd = svg.querySelector('.gd'), tip = el.querySelector('.ctip'), cur = -1, downAt = -1;
      var at = function (ev) { var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * o.W; return o.n > 1 ? Math.max(0, Math.min(o.n - 1, Math.round((x - o.L) / o.step))) : 0; };
      var showI = function (i) {
        if (i === cur) return; cur = i;
        var r = svg.getBoundingClientRect(), px = o.X(i) / o.W * r.width;
        gd.setAttribute('x1', o.X(i)); gd.setAttribute('x2', o.X(i)); gd.classList.add('on');
        tip.innerHTML = o.tip(i); tip.classList.add('on');
        var tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(r.width - tw, px - tw / 2)) + 'px';
        B.haptic('sel');
      };
      el.addEventListener('pointerdown', function (e) { downAt = cur; showI(at(e)); });
      el.addEventListener('pointermove', function (e) { showI(at(e)); });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { cur = -1; gd.classList.remove('on'); tip.classList.remove('on'); } });
      el.addEventListener('click', function (e) { var i = at(e); if (o.onTap && downAt === i) o.onTap(i); });
    });
  }
  function trendHtml(D) {
    var days = {}; D.cs.forEach(function (c) { (days[c.d] = days[c.d] || []).push(c); });
    var keys = Object.keys(days).sort();
    if (!keys.length) return chart({ xs: [], series: [] });
    var xs = keys.map(dd);
    if (T.trend === 'team') {
      var v = keys.map(function (k) { return stat(days[k]).avg; });
      return chart({ label: 'Средний балл команды по дням', xs: xs, bars: keys.map(function (k) { return days[k].length; }),
        series: [{ v: v, color: 'var(--btn)', area: true, heat: true, last: true }],
        tip: function (i) {
          var k = keys[i], st = stat(days[k]), per = {};
          days[k].forEach(function (c) { (per[c.m] = per[c.m] || []).push(c.p); });
          return '<b>' + dd(k) + ' · <span class="' + cls(st.avg) + '">' + fmt(st.avg) + '%</span></b><div class="sub">' + st.n + ' ' + pl(st.n, 'звонок', 'звонка', 'звонков') + '</div>' +
            Object.keys(per).map(function (m) { var a = r1(per[m].reduce(function (x, y) { return x + y; }, 0) / per[m].length); return '<div class="tr"><i style="background:' + D.by[m].color + '"></i>' + esc(m) + ' <b class="' + cls(a) + '">' + fmt(a) + '%</b></div>'; }).join('');
        } }) + '<div class="sub cnote">Столбики внизу — сколько звонков проверено. Ведите пальцем по графику.</div>';
    }
    var act = D.mg.filter(function (m) { return m.st.n; });
    var series = act.filter(function (m) { return !T.off[m.name]; }).map(function (m) {
      return { color: m.color, w: 2.2, r: 2.8, v: keys.map(function (k) { var a = days[k].filter(function (c) { return c.m === m.name; }); return a.length ? stat(a).avg : null; }) };
    });
    return '<div class="chips">' + act.map(function (m) { return '<button class="chip' + (T.off[m.name] ? ' off' : '') + '" data-tm="' + esc(m.name) + '"><i style="background:' + m.color + '"></i>' + esc(m.name) + '</button>'; }).join('') + '</div>' +
      chart({ label: 'Средний балл менеджеров по дням', xs: xs, series: series, tip: function (i) {
        var k = keys[i];
        var rows = act.filter(function (m) { return !T.off[m.name]; }).map(function (m) { var a = days[k].filter(function (c) { return c.m === m.name; }); return a.length ? [m, stat(a)] : null; }).filter(Boolean).sort(function (a, b) { return b[1].avg - a[1].avg; });
        return '<b>' + dd(k) + '</b>' + (rows.length ? rows.map(function (r) { return '<div class="tr"><i style="background:' + r[0].color + '"></i>' + esc(r[0].name) + ' <b class="' + cls(r[1].avg) + '">' + fmt(r[1].avg) + '%</b> <span class="sub">(' + r[1].n + ')</span></div>'; }).join('') : '<div class="sub">нет звонков</div>');
      } }) + '<div class="sub cnote">Нажмите на имя, чтобы скрыть или показать линию.</div>';
  }

  // ---------- рейтинг ----------
  function spark(cs, color) {
    var v = cs.slice(-10).map(function (c) { return c.p; });
    if (v.length < 2) return '<svg class="spk" viewBox="0 0 64 24" aria-hidden="true"></svg>';
    var lo = Math.min.apply(null, v) - 4, hi = Math.max.apply(null, v) + 4, w = 64, h = 24;
    var pts = v.map(function (x, i) { return [(i / (v.length - 1) * (w - 6) + 3).toFixed(1), (h - 3 - (x - lo) / (hi - lo) * (h - 6)).toFixed(1)]; });
    var l = pts[pts.length - 1];
    return '<svg class="spk" viewBox="0 0 64 24" aria-hidden="true"><path d="M' + pts.map(function (p) { return p.join(' '); }).join('L') + '" stroke="' + color + '"/><circle cx="' + l[0] + '" cy="' + l[1] + '" r="2.6" fill="' + color + '"/></svg>';
  }
  function lbSorted(D) {
    var a = D.mg.slice();
    var key = { avg: function (m) { return m.st.avg; }, delta: function (m) { return m.delta; }, n: function (m) { return m.st.n; } }[T.lb];
    return a.sort(function (x, y) {
      if (!x.st.n !== !y.st.n) return x.st.n ? -1 : 1;
      var kx = key(x), ky = key(y);
      if (kx == null && ky == null) return (y.st.avg || 0) - (x.st.avg || 0);
      if (kx == null) return 1; if (ky == null) return -1;
      return ky - kx || (y.st.avg || 0) - (x.st.avg || 0);
    });
  }
  function lbHtml(D) {
    return lbSorted(D).map(function (m) {
      var meta = [];
      if (m.st.n) meta.push(m.st.n + ' зв.', '🎯' + m.st.goal + '%');
      else meta.push('нет звонков за период' + (m.last ? ' · последний ' + dd(m.last) : ''));
      if (m.sig.length) meta.push('<span class="bad">⚠ ' + m.sig.length + '</span>');
      if (m.unop.n) meta.push('<span class="bad">📭 ' + m.unop.n + '</span>');
      return '<button class="lbr' + (m.st.n ? '' : ' dim') + '" data-m="' + esc(m.name) + '"><span class="rk r' + (m.rank || 0) + '">' + (m.rank || '–') + '</span>' +
        '<span class="av sm" style="background:color-mix(in srgb,' + m.color + ' 18%,transparent);color:' + m.color + '">' + esc(m.name.charAt(0)) + '</span>' +
        '<span class="grow"><span class="nm">' + esc(m.name) + '</span><span class="sub">' + meta.join(' · ') + '</span></span>' + (m.st.n ? spark(m.all, m.color) : '') +
        '<span class="lbv"><b class="' + (m.st.n ? cls(m.st.avg) : '') + '">' + (m.st.n ? fmt(m.st.avg) + '%' : '—') + '</b>' + (D.prev ? dpill(m.delta) : '') + '</span></button>';
    }).join('') + '<div class="sub cnote">Линия — последние 10 звонков. ' + (D.prev ? 'Стрелка — изменение к ' + rLabel(D.prev) + '.' : '') + '</div>';
  }
  function flip(container, html) {
    var before = {};
    qa('.lbr', container).forEach(function (el) { before[el.getAttribute('data-m')] = el.getBoundingClientRect().top; });
    container.innerHTML = html;
    if (reduce) return;
    qa('.lbr', container).forEach(function (el) {
      var b = before[el.getAttribute('data-m')]; if (b == null) return;
      var dy = b - el.getBoundingClientRect().top; if (!dy) return;
      el.style.transform = 'translateY(' + dy + 'px)'; el.style.transition = 'none';
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; }); });
    });
  }

  // ---------- СРАВНЕНИЕ ----------
  function cmpHtml(D) {
    var act = D.mg.filter(function (m) { return m.st.n; }), idle = D.mg.filter(function (m) { return !m.st.n; });
    var h = perSeg();
    if (!act.length) return h + '<div class="card empty"><div class="emo">📭</div><h2>Нет звонков за период</h2><div class="sub">Выберите период побольше</div></div>';
    var team = critRates(D.cs), per = {};
    act.forEach(function (m) { per[m.name] = critRates(m.calls); });
    var cols = 'minmax(0,1fr) repeat(' + act.length + ',minmax(40px,50px))';
    h += '<div class="card"><div class="hh"><h2>Кто что делает</h2><button class="tgl' + (T.weak ? ' on' : '') + '" id="weak">Только слабые</button></div>' +
      '<div class="sub" style="margin:-4px 0 10px;font-size:12px">% звонков, где пункт выполнен. Нажмите на клетку — подробности.</div>';
    h += '<div class="hm" style="grid-template-columns:' + cols + '"><div></div>' + act.map(function (m) { return '<button class="hmh" data-m="' + esc(m.name) + '" style="color:' + m.color + '">' + esc(m.name) + '</button>'; }).join('');
    var stTeam = {}; act.forEach(function (m) { stTeam[m.name] = stages(m.calls); });
    var lastSt = null, k = 0;
    team.forEach(function (tc, i) {
      if (!tc.on || !tc.all) return;
      if (T.weak && tc.pct >= 50) return;
      if (tc.st !== lastSt) {
        lastSt = tc.st;
        var si = stages(D.cs).map(function (x) { return x.name; }).indexOf(tc.st);
        h += '<div class="hms">' + esc(SHORT[tc.st] || tc.st) + '</div>' + act.map(function (m) { var p = stTeam[m.name][si].pct; return '<div class="hsc" style="color:' + col(p) + '">' + p + '</div>'; }).join('');
      }
      h += '<div class="hmn" title="' + esc(tc.full) + '">' + esc(tc.name) + '<span class="sub"> · ' + tc.pct + '%</span></div>' + act.map(function (m) {
        var x = per[m.name][i];
        return x.pct == null ? '<div class="hc na">—</div>' : '<button class="hc" data-ci="' + i + '" data-m="' + esc(m.name) + '" style="background:' + heat(x.pct) + ';animation-delay:' + Math.min(600, (k++) * 6) + 'ms" aria-label="' + esc(m.name + ', ' + tc.name + ': ' + x.pct + '%') + '">' + x.pct + '</button>';
      }).join('');
    });
    h += '</div><div class="hleg"><span>0%</span><i></i><span>100%</span></div>' + (idle.length ? '<div class="sub cnote">Без звонков за период: ' + esc(idle.map(function (m) { return m.name; }).join(', ')) + '</div>' : '') + '</div>';
    // этапы — точечный график
    var tst = stages(D.cs);
    h += '<div class="card"><h2>Этапы разговора</h2><div class="sub" style="margin:-6px 0 6px;font-size:12px">Каждая точка — менеджер, черта — команда</div>';
    tst.forEach(function (st, si) {
      h += '<div class="dpr"><span class="dpl">' + esc(st.short) + '</span><span class="dpt"><span class="dtm" style="left:' + st.pct + '%"></span>' +
        act.map(function (m, j) { var p = stTeam[m.name][si].pct; return '<span class="dot" style="left:' + p + '%;background:' + m.color + ';top:calc(50% + ' + ((j - (act.length - 1) / 2) * 3) + 'px)" title="' + esc(m.name + ': ' + p + '%') + '">' + esc(m.name.charAt(0)) + '</span>'; }).join('') +
        '</span><span class="dpv">' + st.pct + '%</span></div>';
    });
    h += '<div class="chips static">' + act.map(function (m) { return '<span class="chip"><i style="background:' + m.color + '"></i>' + esc(m.name) + '</span>'; }).join('') + '</div></div>';
    // распределение
    var bk = [[0, 50, 'ниже 50', 'var(--bad)'], [50, 60, '50–59', 'var(--mid)'], [60, 70, '60–69', '#5fb985'], [70, 101, '70+', '#178048']];
    h += '<div class="card"><h2>Стабильность</h2><div class="sub" style="margin:-6px 0 10px;font-size:12px">Как распределяются баллы звонков</div>';
    act.forEach(function (m) {
      h += '<button class="dsr" data-m="' + esc(m.name) + '"><span class="dsl">' + esc(m.name) + '</span><span class="dsb">' + bk.map(function (b) {
        var c = m.calls.filter(function (x) { return x.p >= b[0] && x.p < b[1]; }).length; return c ? '<i style="flex:' + c + ';background:' + b[3] + '">' + c + '</i>' : '';
      }).join('') + '</span></button>';
    });
    h += '<div class="hleg2">' + bk.map(function (b) { return '<span><i style="background:' + b[3] + '"></i>' + b[2] + '</span>'; }).join('') + '</div></div>';
    return h;
  }

  // ---------- страница менеджера ----------
  function mgrPage(D, m) {
    if (!m) { T.page.pop(); return mgrPage(D, D.mg[0]); }
    var h = header(m.name, [esc(m.role), m.rank ? 'место ' + m.rank + ' из ' + D.ranked + ' за период' : 'нет звонков за период'].filter(Boolean).join(' · '), m.name.charAt(0), m.color) + '<div class="wrap">' + perSeg();
    var st = m.st;
    if (!st.n) h += '<div class="card empty"><div class="emo">💤</div><h2>Нет звонков за период</h2><div class="sub">' + (m.last ? 'Последний проверенный звонок — ' + dd(m.last) : 'Звонков пока нет') + '</div></div>';
    else {
      var tAvg = D.team.avg;
      h += '<div class="card mhero"><div><div class="sub">Средний балл</div><div class="big ' + cls(st.avg) + '" data-cu="' + st.avg + '" data-suf="%">' + fmt(st.avg) + '%</div>' +
        '<div class="sub">' + (D.prev ? (m.prev.n ? dpill(m.delta) + ' было ' + fmt(m.prev.avg) + '%' : 'нет данных для сравнения') : '') + '</div></div>' +
        '<div class="vs"><div><span class="sub">Команда</span><b>' + fmt(tAvg) + '%</b></div><div><span class="sub">Разница</span><b class="' + (st.avg >= tAvg ? 'good' : 'bad') + '">' + (st.avg >= tAvg ? '+' : '−') + fmt(Math.abs(r1(st.avg - tAvg))) + '</b></div></div></div>';
      h += '<div class="kpis k3">' + kpi('Звонков', '<b>' + st.n + '</b>', '') + kpi('Цель ' + GOAL + '%', '<b class="' + (st.goal >= 50 ? 'good' : 'bad') + '">' + st.goal + '%</b>', '<span class="sub">' + st.hit + ' из ' + st.n + '</span>') +
        kpi('Разборы', '<b class="' + (m.fbOpen < m.fbAll ? 'bad' : 'good') + '">' + m.fbOpen + '/' + m.fbAll + '</b>', '<span class="sub">открыто</span>') + '</div>';
      var cs = m.calls, roll = cs.map(function (c, i) { var a = cs.slice(Math.max(0, i - 2), i + 1); return r1(a.reduce(function (s, x) { return s + x.p; }, 0) / a.length); });
      h += '<div class="card"><h2>Каждый звонок</h2>' + chart({ label: 'Баллы звонков ' + m.name, xs: cs.map(function (c) { return dd(c.d); }), h: 186,
        series: [{ v: cs.map(function () { return tAvg; }), color: 'var(--hint)', dash: true, w: 1.4 }, { v: cs.map(function (c) { return c.p; }), color: m.color, w: 1.4, heat: true, r: 4, area: true }, { v: roll, color: m.color, w: 2.6, dots: false, last: false }],
        tip: function (i) { var c = cs[i]; return '<b>' + dd(c.d) + ' · <span class="' + cls(c.p) + '">' + fmt(c.p) + '%</span></b><div class="sub">' + esc(c.ph) + '</div><div class="sub">среднее за 3 звонка: ' + fmt(roll[i]) + '%</div><div class="tap">нажмите ещё раз — открыть звонок</div>'; },
        onTap: function (i) { go({ t: 'call', id: cs[i].id }); } }) +
        '<div class="sub cnote">Точки — звонки, толстая линия — среднее за 3 звонка, пунктир — команда.</div></div>';
      h += mgrDays(m);
      // этапы vs команда
      var ms = stages(cs), ts = stages(D.cs);
      h += '<div class="card"><h2>Этапы против команды</h2>';
      ms.forEach(function (s, i) {
        var df = s.pct - ts[i].pct;
        h += '<div class="stg2"><span class="n">' + esc(s.short) + '</span><span class="track"><i data-w="' + s.pct + '" style="background:' + col(s.pct) + '"></i><b class="tm" style="left:' + ts[i].pct + '%"></b></span><span class="v">' + s.pct + '%</span><span class="df ' + (df >= 0 ? 'good' : 'bad') + '">' + (df >= 0 ? '+' : '−') + Math.abs(df) + '</span></div>';
      });
      h += '<div class="sub cnote">Чёрточка — средний уровень команды.</div></div>';
      // сильные / слабые
      var cr = critRates(cs).filter(function (x) { return x.on && x.all; }), tr = critRates(D.cs);
      var strong = cr.slice().sort(function (a, b) { return b.pct - a.pct || b.w - a.w; }).filter(function (x) { return x.pct >= 80; }).slice(0, 4);
      var weak = cr.slice().sort(function (a, b) { return a.pct - b.pct || b.w - a.w; }).filter(function (x) { return x.pct < 50; }).slice(0, 4);
      h += '<div class="card"><h2>Сильные стороны</h2><div class="chips static">' + (strong.length ? strong.map(function (x) { return '<span class="chip ok">✓ ' + esc(x.name) + ' <b>' + x.pct + '%</b></span>'; }).join('') : '<span class="sub">Пока нет пунктов выше 80%</span>') + '</div>' +
        '<h2 style="margin-top:14px">Точки роста</h2><div class="chips static">' + (weak.length ? weak.map(function (x) { return '<button class="chip no" data-ci="' + x.i + '" data-m="' + esc(m.name) + '">✗ ' + esc(x.name) + ' <b>' + x.pct + '%</b> <span class="sub">−' + x.w + '</span></button>'; }).join('') : '<span class="sub">Нет пунктов ниже 50% 👏</span>') + '</div></div>';
      // сигналы
      h += '<div class="card sig"><div class="hh"><h2>⚠️ Повторяющиеся ошибки</h2></div>';
      if (!m.sig.length) h += '<div class="sub">В последних звонках повторяющихся ошибок нет 👏</div>';
      else {
        m.sig.forEach(function (x) {
          var why = x.streak >= 3 ? 'не было ' + x.streak + ' ' + pl(x.streak, 'звонок', 'звонка', 'звонков') + ' подряд' : 'пропущено в ' + x.miss + ' из ' + x.of;
          h += '<div class="sgi ' + x.level + '"><span class="sgd" aria-hidden="true"></span><div class="grow"><div style="font-size:14px;font-weight:650">' + esc(x.name) + '</div><div class="sub" style="font-size:12px">' + why + ' · −' + x.w + ' б.</div><div class="sgt">💡 ' + esc(x.tip) + '</div></div></div>';
        });
        h += '<button class="nudge" id="psig" data-m="' + esc(m.name) + '">📤 Отправить сигналы</button><div class="sub" style="text-align:center;font-size:12px;margin-top:8px">' + (m.sigSent ? 'Последний раз отправлено ' + esc(m.sigSent) : 'Ещё не отправляли') + '</div>';
      }
      h += '</div>';
      // все критерии
      h += '<details class="card dtl"><summary><h2 style="margin:0">Все пункты чек-листа</h2><span class="chev">›</span></summary><div style="margin-top:10px">';
      cr.slice().sort(function (a, b) { return a.pct - b.pct || b.w - a.w; }).forEach(function (x) {
        var tp = tr[x.i].pct, df = x.pct - tp;
        h += '<button class="crow" data-ci="' + x.i + '" data-m="' + esc(m.name) + '"><span class="grow"><span class="cn">' + esc(x.name) + ' <span class="sub">−' + x.w + '</span></span><span class="track"><i data-w="' + x.pct + '" style="background:' + col(x.pct) + '"></i><b class="tm" style="left:' + tp + '%"></b></span></span><span class="cv"><b class="' + cls(x.pct) + '">' + x.pct + '%</b><span class="sub ' + (df >= 0 ? 'good' : 'bad') + '">' + (df >= 0 ? '+' : '−') + Math.abs(df) + ' к ком.</span></span></button>';
      });
      h += '</div></details>';
    }
    // звонки
    var all = st.n ? m.calls : m.all.slice(-10);
    var f = { all: function () { return true; }, low: function (c) { return c.p < GOAL; }, nofb: function (c) { return !c.fb; }, unop: function (c) { return c.fb === 1; } };
    var cnt = {}; Object.keys(f).forEach(function (k) { cnt[k] = all.filter(f[k]).length; });
    if (!f[T.cf]) T.cf = 'all';
    h += '<div class="card"><h2>' + (st.n ? 'Звонки за период' : 'Последние звонки') + '</h2><div class="seg sm wide" id="cf">' + [['all', 'Все'], ['low', 'Ниже ' + GOAL], ['nofb', 'Без разбора'], ['unop', 'Не открыт']].map(function (x) { return '<button data-v="' + x[0] + '" class="' + (T.cf === x[0] ? 'on' : '') + '">' + x[1] + ' <span class="sub">' + cnt[x[0]] + '</span></button>'; }).join('') + '</div><div id="cl">' + callRows(all.filter(f[T.cf])) + '</div></div>';
    var acts = '';
    if (m.unop.n) acts += (S.team.nudged || []).indexOf(m.name) >= 0 ? '<button class="nudge done" disabled>✓ Напомнили недавно</button>' : '<button class="nudge" id="pnud" data-m="' + esc(m.name) + '">🔔 Напомнить про ' + m.unop.n + ' ' + pl(m.unop.n, 'разбор', 'разбора', 'разборов') + '</button>';
    acts += '<button class="nudge ghost" id="asm" data-m="' + esc(m.name) + '">👁 Как видит менеджер</button>';
    return h + acts + '</div>';
  }
  function callRows(list) {
    if (!list.length) return '<div class="sub" style="padding:12px 0;text-align:center">Нет звонков</div>';
    return list.slice().reverse().map(function (c) {
      var fb = c.fb === 2 ? '<span class="fbi ok" title="Разбор открыт">✓</span>' : c.fb === 1 ? '<span class="fbi no" title="Разбор не открыт">📭</span>' : '<span class="fbi" title="Разбор не отправлялся">—</span>';
      return '<button class="cr" data-id="' + esc(c.id) + '"><span class="grow"><span class="nm">' + dd(c.d) + ' · ' + esc(c.ph) + '</span><span class="mini">' + miniBar(c) + '</span></span>' + fb + '<span class="spill ' + cls(c.p) + '">' + Math.round(c.p) + '%</span><span class="chev">›</span></button>';
    }).join('');
  }
  function miniBar(c) { return R.crit.map(function (cr, i) { var ch = c.k.charAt(i); return cr.on ? '<i class="' + (ch === 'n' ? 'n' : ch === '-' ? 'x' : 'y') + '"></i>' : ''; }).join(''); }

  // ---------- страница звонка ----------
  function callPage(D, id) {
    var c = R.calls.filter(function (x) { return x.id === id; })[0];
    if (!c) return header('Звонок', '', '☎') + '<div class="wrap"><div class="card msg">Звонок не найден</div></div>';
    var m = D.by[c.m], cc = col(c.p), tot = Math.round(c.p * 2.5);
    var h = header('Звонок · ' + dd(c.d), esc(c.m) + ' · ' + esc(c.ph), c.m.charAt(0), m && m.color) + '<div class="wrap">';
    var mAvg = m && m.st.n ? m.st.avg : null;
    h += '<div class="card" style="display:flex;align-items:center;gap:18px"><div class="ring" style="background:conic-gradient(' + cc + ' 0 ' + c.p + '%,var(--track) ' + c.p + '% 100%)"><div><b style="font-size:22px">' + Math.round(c.p) + '%</b><span class="sub" style="font-size:11px">' + tot + '/250</span></div></div>' +
      '<div class="grow"><div style="font-size:15px;font-weight:650">' + (c.p >= 65 ? 'Хороший звонок' : c.p >= GOAL ? 'Цель достигнута' : c.p >= 50 ? 'Немного не дотянул' : 'Слабый звонок') + '</div>' +
      (mAvg != null ? '<div class="sub" style="margin-top:6px">в среднем у менеджера: ' + fmt(mAvg) + '% ' + dpill(c.p - mAvg) + '</div>' : '') +
      (D.team.avg != null ? '<div class="sub" style="margin-top:4px">команда: ' + fmt(D.team.avg) + '% ' + dpill(c.p - D.team.avg) + '</div>' : '') + '</div></div>';
    h += '<div class="card"><h2>Маршрут звонка</h2>';
    stages([c]).forEach(function (s) { h += '<div class="stg"><span class="n">' + esc(s.short) + '</span><span class="track"><i data-w="' + s.pct + '" style="background:' + col(s.pct) + '"></i></span><span class="v">' + s.got + '/' + s.max + '</span></div>'; });
    h += '</div>';
    var lost = [];
    R.crit.forEach(function (cr, i) { if (cr.on && c.k.charAt(i) === 'n') lost.push(cr); });
    lost.sort(function (a, b) { return b.w - a.w; });
    if (lost.length) {
      var lp = lost.reduce(function (s, x) { return s + x.w; }, 0);
      var na = R.crit.filter(function (cr, i) { return c.k.charAt(i) === '-'; }).reduce(function (s, x) { return s + x.w; }, 0);
      h += '<div class="card"><h2>Где потеряны баллы <span class="bad">−' + lp + '</span></h2>' + (na ? '<div class="sub" style="font-size:12px;margin:-6px 0 6px">Ещё ' + na + ' б. — классификация лида, бот её не оценивает</div>' : '') + '<div class="lost">' + lost.map(function (x, k) { return '<div class="lr"' + (k >= 6 ? ' hidden' : '') + '><span class="grow">' + esc(x.name) + '<div class="sub">💡 ' + esc(x.tip) + '</div></span><b class="bad">−' + x.w + '</b></div>'; }).join('') + '</div>' + (lost.length > 6 ? '<button class="more" id="lostm">Показать все ' + lost.length + '</button>' : '') + '</div>';
    }
    h += '<details class="card dtl"><summary><h2 style="margin:0">Весь чек-лист</h2><span class="chev">›</span></summary>';
    var lastSt = null;
    R.crit.forEach(function (cr, i) {
      var ch = c.k.charAt(i);
      if (!cr.on && ch !== 'y') return;
      if (cr.st !== lastSt) { lastSt = cr.st; h += '<div class="ckh">' + esc(SHORT[cr.st] || cr.st) + '</div>'; }
      h += '<div class="ck ' + (ch === 'n' ? 'n' : 'y') + '"><span class="cki">' + (ch === 'n' ? '✗' : '✓') + '</span><span class="grow">' + esc(cr.name) + (ch === 'c' ? ' <span class="sub">(засчитано)</span>' : '') + '</span><span class="sub">' + (ch === 'n' ? '0' : cr.w) + '/' + cr.w + '</span></div>';
    });
    h += '</details>';
    if (c.fb) h += '<button class="nudge" id="ofb" data-id="' + esc(c.id) + '" data-m="' + esc(c.m) + '">📝 Открыть отправленный разбор' + (c.fb === 1 ? ' · менеджер ещё не открыл' : ' · открыт ✓') + '</button>';
    else h += '<div class="sub" style="text-align:center;font-size:12px">Разбор по этому звонку не отправлялся</div>';
    return h + '</div>';
  }

  // ---------- нижняя панель ----------
  function sheet(html, bindFn) {
    closeSheet(true);
    var bg = document.createElement('div');
    bg.className = 'shbg';
    bg.innerHTML = '<div class="sh" role="dialog" aria-modal="true"><div class="shh"><i></i></div><div class="shc">' + html + '</div></div>';
    document.body.appendChild(bg);
    T.sheet = bg;
    requestAnimationFrame(function () { bg.classList.add('on'); });
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    var sh = bg.querySelector('.sh'), y0 = null, dy = 0;
    bg.querySelector('.shh').addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; sh.style.transition = 'none'; }, { passive: true });
    bg.querySelector('.shh').addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    bg.querySelector('.shh').addEventListener('touchend', function () { sh.style.transition = ''; if (dy > 80) closeSheet(); else sh.style.transform = ''; y0 = null; dy = 0; });
    B.setBack(function () { closeSheet(); });
    B.haptic('light');
    if (bindFn) bindFn(bg);
    animBars(bg);
  }
  function closeSheet(now) {
    var bg = T.sheet; if (!bg) return;
    T.sheet = null;
    if (now) bg.remove(); else { bg.classList.remove('on'); setTimeout(function () { bg.remove(); }, 260); }
    applyBack();
  }
  function critSheet(D, i, name) {
    var cr = R.crit[i], tr = critRates(D.cs)[i];
    var h = '<div class="sub">' + esc(SHORT[cr.st] || cr.st) + ' · −' + cr.w + ' баллов, если пропущен</div><h2 style="font-size:18px;margin:4px 0 2px">' + esc(cr.name) + '</h2><div class="sub" style="font-size:12px">' + esc(cr.full) + '</div>';
    if (cr.tip) h += '<div class="sgt" style="margin:10px 0">💡 ' + esc(cr.tip) + '</div>';
    if (name) {
      var m = D.by[name], x = critRates(m.calls)[i];
      h += '<div class="shk"><div><span class="sub">' + esc(name) + '</span><b class="' + cls(x.pct) + '">' + x.pct + '%</b><span class="sub">' + x.done + ' из ' + x.all + '</span></div><div><span class="sub">Команда</span><b>' + tr.pct + '%</b><span class="sub">' + tr.done + ' из ' + tr.all + '</span></div></div>';
      h += '<h2 style="margin-top:14px">Звонки · ' + esc(name) + '</h2>' + m.calls.slice().reverse().map(function (c) {
        var ch = c.k.charAt(i), ok = ch !== 'n' && ch !== '-';
        return '<button class="cr" data-id="' + esc(c.id) + '"><span class="cki ' + (ok ? 'y' : 'n') + '">' + (ok ? '✓' : '✗') + '</span><span class="grow"><span class="nm">' + dd(c.d) + ' · ' + esc(c.ph) + '</span></span><span class="spill ' + cls(c.p) + '">' + Math.round(c.p) + '%</span><span class="chev">›</span></button>';
      }).join('');
    } else {
      h += '<div class="shk"><div><span class="sub">Команда</span><b class="' + cls(tr.pct) + '">' + tr.pct + '%</b><span class="sub">' + tr.done + ' из ' + tr.all + '</span></div></div><h2 style="margin-top:14px">По менеджерам</h2>';
      D.mg.filter(function (m) { return m.st.n; }).map(function (m) { return [m, critRates(m.calls)[i]]; }).sort(function (a, b) { return a[1].pct - b[1].pct; }).forEach(function (r) {
        h += '<button class="crow" data-sm="' + esc(r[0].name) + '"><span class="grow"><span class="cn"><i class="cdot" style="background:' + r[0].color + '"></i>' + esc(r[0].name) + '</span><span class="track"><i data-w="' + r[1].pct + '" style="background:' + col(r[1].pct) + '"></i></span></span><span class="cv"><b class="' + cls(r[1].pct) + '">' + r[1].pct + '%</b><span class="sub">' + r[1].done + ' из ' + r[1].all + '</span></span><span class="chev">›</span></button>';
      });
    }
    sheet(h, function (bg) {
      qa('.cr[data-id]', bg).forEach(function (b) { b.onclick = function () { go({ t: 'call', id: b.getAttribute('data-id') }); }; });
      qa('[data-sm]', bg).forEach(function (b) { b.onclick = function () { go({ t: 'mgr', name: b.getAttribute('data-sm') }); }; });
    });
  }

  // ---------- действия ----------
  function doNudge(name, btn) {
    btn.disabled = true; var old = btn.innerHTML; btn.innerHTML = 'Отправляю…'; B.haptic('medium');
    B.api({ api: 'nudge', name: name }).then(function (r) {
      if (S.team.nudged.indexOf(name) < 0) S.team.nudged.push(name);
      btn.innerHTML = r.none ? 'Всё открыто ✓' : '✓ Напомнили'; btn.classList.add('done');
      try { B.tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
    }).catch(function (e) { btn.disabled = false; btn.innerHTML = old; B.alertMsg(e.message); });
  }
  function doSig(name, btn) {
    btn.disabled = true; var old = btn.innerHTML; btn.innerHTML = 'Отправляю…'; B.haptic('medium');
    B.api({ api: 'sig', name: name }).then(function (r) {
      S.team.managers.forEach(function (m) { if (m.name === name && r.rec) m.sigSent = r.rec.date; });
      btn.innerHTML = r.none ? 'Ошибок нет ✓' : '✓ Отправлено'; btn.classList.add('done');
      try { B.tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
    }).catch(function (e) { btn.disabled = false; btn.innerHTML = old; B.alertMsg(e.message); });
  }

  // ---------- привязка событий ----------
  function animBars(root) {
    requestAnimationFrame(function () { requestAnimationFrame(function () { qa('.track i[data-w]', root).forEach(function (x) { x.style.width = x.getAttribute('data-w') + '%'; }); }); });
  }
  function countUp() {
    if (reduce) return;
    qa('[data-cu]').forEach(function (el) {
      var v = parseFloat(el.getAttribute('data-cu')), suf = el.getAttribute('data-suf') || '', dec = Math.round(v) !== v, t0 = null;
      var f = function (ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 650), e = 1 - Math.pow(1 - k, 3), x = v * e; el.textContent = (dec ? fmt(r1(x)) : Math.round(x)) + suf; if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }
  function on(sel, fn, root) { qa(sel, root).forEach(function (b) { b.addEventListener('click', function (e) { fn(b, e); }); }); }
  function bind(D) {
    animBars(document); countUp(); bindCharts(document); bindDay(D);
    var rf = $('rfb'); if (rf) rf.onclick = function () { B.haptic('light'); rf.classList.add('spin'); B.load(); };
    on('#per button', function (b) { if (T.per === b.getAttribute('data-p')) return; T.per = b.getAttribute('data-p'); lsSet('bp_per', T.per); B.haptic('sel'); var y = window.scrollY; render(); window.scrollTo(0, y); });
    on('#trm button', function (b) { T.trend = b.getAttribute('data-v'); B.haptic('sel'); qa('#trm button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('trend').innerHTML = trendHtml(D); bindTrend(D); });
    bindTrend(D);
    on('#lbs button', function (b) { T.lb = b.getAttribute('data-v'); lsSet('bp_lb', T.lb); B.haptic('sel'); qa('#lbs button').forEach(function (x) { x.classList.toggle('on', x === b); }); flip($('lb'), lbHtml(D)); bindLb(); });
    bindLb();
    on('.dec', function (b, e) { if (e.target.closest('.dact')) return; go({ t: 'mgr', name: b.getAttribute('data-m') }); });
    on('.dact[data-act]', function (b, e) { e.stopPropagation(); if (b.getAttribute('data-act') === 'nudge') doNudge(b.getAttribute('data-m'), b); else doSig(b.getAttribute('data-m'), b); });
    var dm = $('decm'); if (dm) dm.onclick = function () { qa('.dec[hidden]').forEach(function (x) { x.hidden = false; }); dm.remove(); };
    on('.crow[data-ci]', function (b) { critSheet(D, +b.getAttribute('data-ci'), b.getAttribute('data-m')); });
    on('.chip.no[data-ci]', function (b) { critSheet(D, +b.getAttribute('data-ci'), b.getAttribute('data-m')); });
    on('.hc[data-ci]', function (b) { critSheet(D, +b.getAttribute('data-ci'), b.getAttribute('data-m')); });
    on('.hmh, .dsr', function (b) { go({ t: 'mgr', name: b.getAttribute('data-m') }); });
    var wk = $('weak'); if (wk) wk.onclick = function () { T.weak = !T.weak; B.haptic('sel'); var y = window.scrollY; render(); window.scrollTo(0, y); };
    on('#cf button', function (b) {
      T.cf = b.getAttribute('data-v'); B.haptic('sel'); qa('#cf button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var pg = T.page[T.page.length - 1], m = D.by[pg.name], list = m.st.n ? m.calls : m.all.slice(-10);
      var f = { all: function () { return true; }, low: function (c) { return c.p < GOAL; }, nofb: function (c) { return !c.fb; }, unop: function (c) { return c.fb === 1; } }[T.cf];
      $('cl').innerHTML = callRows(list.filter(f)); bindCalls();
    });
    bindCalls();
    var ps = $('psig'); if (ps) ps.onclick = function () { doSig(ps.getAttribute('data-m'), ps); };
    var pn = $('pnud'); if (pn) pn.onclick = function () { doNudge(pn.getAttribute('data-m'), pn); };
    var as = $('asm'); if (as) as.onclick = function () { B.haptic('light'); T.page = []; T.scroll = []; S.as = as.getAttribute('data-m'); S.tab = 'home'; B.load(); };
    var lm = $('lostm'); if (lm) lm.onclick = function () { qa('.lr[hidden]').forEach(function (x) { x.hidden = false; }); lm.remove(); };
    var of = $('ofb'); if (of) of.onclick = function () { B.haptic('light'); B.openFb(of.getAttribute('data-id'), of.getAttribute('data-m'), function () { T.anim = 'back'; render(); }); };
  }
  function bindLb() { on('.lbr', function (b) { go({ t: 'mgr', name: b.getAttribute('data-m') }); }, $('lb') || document.createElement('div')); }
  function bindCalls() { on('.cr[data-id]', function (b) { go({ t: 'call', id: b.getAttribute('data-id') }); }, $('cl') || document.createElement('div')); }
  function bindTrend(D) {
    var tr = $('trend'); if (!tr) return;
    bindCharts(tr);
    on('.chip[data-tm]', function (b) {
      var n = b.getAttribute('data-tm'); T.off[n] = !T.off[n];
      var act = D.mg.filter(function (m) { return m.st.n && !T.off[m.name]; });
      if (!act.length) T.off[n] = false;
      B.haptic('sel'); tr.innerHTML = trendHtml(D); bindTrend(D);
    }, tr);
  }

  // ---------- УПРАВЛЕНИЕ (владелец и админ) ----------
  function isAdm() { return !!(window.BP && BP.S.team && BP.S.team.role === 'owner'); }
  function admHtml() {
    var u = T.users;
    if (!u) {
      if (!T.usersLoading) loadUsers();
      return '<div class="card"><div class="sk" style="height:22px;width:50%;margin-bottom:14px"></div><div class="sk" style="height:56px;margin-bottom:8px"></div><div class="sk" style="height:56px;margin-bottom:8px"></div><div class="sk" style="height:56px"></div></div>';
    }
    if (u.error) return '<div class="card msg">' + esc(u.error) + '</div>';
    var h = '<div class="card admi"><div class="sub" style="font-size:12.5px;line-height:1.5">❌ <b>Удалить</b> — перестанет получать разборы и не откроет приложение; если снова нажмёт Start, придёт запрос.<br>🚫 <b>Заблокировать</b> — бот полностью игнорирует этого человека.<br><i>История звонков и оценки сохраняются.</i></div></div>';
    h += '<div class="card"><div class="hh"><h2>Менеджеры в боте</h2><span class="cnt2 n">' + u.staff.length + '</span></div>';
    if (!u.staff.length) h += '<div class="sub">Пока никого</div>';
    u.staff.forEach(function (x) {
      var test = x.name === 'Тест';
      h += '<div class="urow"><span class="av sm' + (test ? ' t' : '') + '">' + esc(test ? '🧪' : x.name.charAt(0)) + '</span><span class="grow"><span class="nm">' + esc(x.name) + ' ' + (x.lang === 'uz' ? '🇺🇿' : '🇷🇺') + '</span><span class="sub">' + esc(x.tg || x.id) + '</span></span>' +
        '<button class="ub del" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '" data-m="del">Удалить</button><button class="ub blk" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '" data-m="block">🚫</button></div>';
    });
    h += '</div>';
    if (u.blocked.length) {
      h += '<div class="card"><div class="hh"><h2>Заблокированы</h2><span class="cnt2">' + u.blocked.length + '</span></div>';
      u.blocked.forEach(function (x) {
        h += '<div class="urow"><span class="av sm b">🚫</span><span class="grow"><span class="nm">' + esc(x.name) + '</span><span class="sub">' + esc(x.tg || x.id) + (x.at ? ' · с ' + esc(x.at) : '') + '</span></span><button class="ub unb" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '" data-m="unblock">Разблокировать</button></div>';
      });
      h += '</div>';
    }
    h += '<div class="card"><h2>Админы и РОП</h2>' + u.admins.map(function (a) { return '<div class="urow"><span class="av sm">' + (a.owner ? '👑' : '★') + '</span><span class="grow"><span class="nm">' + esc(a.tg) + '</span><span class="sub">' + (a.owner ? 'владелец' : 'админ') + (a.id === u.me ? ' · это вы' : '') + '</span></span></div>'; }).join('') +
      u.rops.map(function (r) { return '<div class="urow"><span class="av sm">Р</span><span class="grow"><span class="nm">' + esc(r.tg) + '</span><span class="sub">РОП · видит отчёты</span></span></div>'; }).join('') +
      '<div class="sub cnote">Админов и РОП ' + (u.owner ? 'меняют в боте: «👥 Пользователи».' : 'может менять только владелец.') + '</div></div>';
    if (T.admMsg) { h += '<div class="admmsg">' + T.admMsg + '</div>'; T.admMsg = ''; }
    return h;
  }
  function loadUsers() {
    T.usersLoading = true;
    B.api({ api: 'users' }).then(function (r) { T.users = r; }).catch(function (e) { T.users = { error: e.message }; })
      .then(function () { T.usersLoading = false; if (B.S.tab === 'adm' && !T.page.length) { var y = window.scrollY; render(); window.scrollTo(0, y); } });
  }
  function askConfirm(text, cb) {
    var tg = B.tg;
    try { if (tg && tg.showConfirm && tg.isVersionAtLeast && tg.isVersionAtLeast('6.2')) return tg.showConfirm(text, cb); } catch (e) {}
    cb(window.confirm(text));
  }
  function bindAdm() {
    on('.ub[data-m]', function (b) {
      var mode = b.getAttribute('data-m'), name = b.getAttribute('data-n'), id = b.getAttribute('data-id');
      var q = mode === 'block' ? 'Заблокировать: ' + name + '? Бот перестанет отвечать этому человеку и присылать от него запросы.' : mode === 'del' ? 'Удалить из бота: ' + name + '? Разборы больше не будут приходить.' : 'Разблокировать: ' + name + '?';
      B.haptic('medium');
      askConfirm(q, function (ok) {
        if (!ok) return;
        b.disabled = true; b.textContent = '…';
        B.api({ api: 'kick', id: id, mode: mode }).then(function (r) {
          T.users = r;
          T.admMsg = (mode === 'block' ? '🚫 Заблокировано: ' + esc(name) : mode === 'del' ? '❌ Удалено из бота: ' + esc(name) : '↩️ Разблокировано: ' + esc(name));
          try { B.tg.HapticFeedback.notificationOccurred('success'); } catch (e) {}
          var y = window.scrollY; render(); window.scrollTo(0, y);
        }).catch(function (e) { b.disabled = false; b.textContent = mode === 'block' ? '🚫' : mode === 'del' ? 'Удалить' : 'Разблокировать'; B.alertMsg(e.message); });
      });
    });
  }

  // ---------- свайп между вкладками ----------
  var sx = 0, sy = 0, sOk = false;
  document.addEventListener('touchstart', function (e) {
    var w = document.querySelector('.wrap[data-bpt]');
    sOk = !!w && !T.sheet && !e.target.closest('.ichart,.hm,.seg,.chips,.shbg');
    if (sOk) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!sOk || !document.querySelector('.wrap[data-bpt]')) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return;
    var tabs = ['team', 'cmp', 'unread'].concat(isAdm() ? ['adm'] : []), i = tabs.indexOf(B.S.tab), j = i + (dx < 0 ? 1 : -1);
    if (i < 0 || j < 0 || j >= tabs.length) return;
    B.S.tab = tabs[j]; T.anim = dx < 0 ? 'in' : 'back'; B.haptic('sel'); render();
  }, { passive: true });

  window.BPT = { render: render, reset: function () { T.page = []; T.scroll = []; closeSheet(true); } };
})();
