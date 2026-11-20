/* ============ SZTU 快捷导航 · 交互逻辑 ============ */
(function () {
  'use strict';

  var DATA = window.SITE_DATA || { categories: [], sites: [] };
  var LS_FAV = 'sztu_nav_fav';
  var LS_RECENT = 'sztu_nav_recent';
  var LS_THEME = 'sztu_nav_theme';

  var PALETTE = ['#0a63c4', '#12c2b3', '#7b5cf0', '#ff8a2b', '#2eb872', '#e0488b'];
  var catColor = {};
  DATA.categories.forEach(function (c, i) { catColor[c.id] = PALETTE[i % PALETTE.length]; });

  var fav = readList(LS_FAV);
  var recent = readList(LS_RECENT);
  var onlyFav = false;

  var $ = function (s) { return document.querySelector(s); };
  var el = {
    nav: $('#sideNav'), chips: $('#chips'), sections: $('#sections'),
    favList: $('#favList'), favWrap: $('#favWrap'), favEmpty: $('#favEmpty'),
    recentList: $('#recentList'), recentWrap: $('#recentWrap'),
    search: $('#search'), emptyTip: $('#emptyTip'),
    favCount: $('#favCount'), favBtn: $('#favBtn'), themeBtn: $('#themeBtn'), themeIcon: $('#themeIcon'),
    statTotal: $('#statTotal'), statCat: $('#statCat'), statFav: $('#statFav'),
    clock: $('#clock'), greeting: $('#greeting'), toast: $('#toast')
  };

  function readList(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
  }
  function writeList(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) { /* 隐私模式忽略 */ }
  }
  function keyOf(site) { return site.url; }
  function isFav(url) { return fav.indexOf(url) > -1; }
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function letterOf(name) { return name.replace(/[^A-Za-z\u4e00-\u9fa5]/g, '').charAt(0) || '站'; }

  /* ---------- 初始化 ---------- */
  initTheme();
  buildNav();
  buildChips();
  buildSections();
  buildFav();
  buildRecent();
  updateStats();
  bindEvents();
  startClock();

  /* ---------- 主题 ---------- */
  function initTheme() {
    var t = localStorage.getItem(LS_THEME) || 'light';
    applyTheme(t);
  }
  function applyTheme(t) {
    document.body.classList.toggle('dark', t === 'dark');
    el.themeIcon.textContent = t === 'dark' ? '☀️' : '🌙';
    localStorage.setItem(LS_THEME, t);
  }

  /* ---------- 侧栏 & 分类标签 ---------- */
  function buildNav() {
    el.nav.innerHTML = '<a class="side-link" href="#top">🏠 全部站点<span class="cnt">' +
      DATA.sites.length + '</span></a>' +
      DATA.categories.map(function (c) {
        var n = DATA.sites.filter(function (s) { return s.cat === c.id; }).length;
        return '<a class="side-link" href="#cat-' + c.id + '" data-cat="' + c.id + '">' +
          '<span class="dot" style="width:8px;height:8px;border-radius:50%;background:' + catColor[c.id] + '"></span>' +
          c.name + '<span class="cnt">' + n + '</span></a>';
      }).join('') +
      '<a class="side-link" href="#favWrap">⭐ 我的收藏<span class="cnt">0</span></a>';
  }

  function buildChips() {
    el.chips.innerHTML = '<button class="chip active" data-cat="all" role="tab">全部</button>' +
      DATA.categories.map(function (c) {
        return '<button class="chip" data-cat="' + c.id + '" role="tab">' + c.name + '</button>';
      }).join('');
  }

  /* ---------- 站点区块 ---------- */
  function buildSections() {
    el.sections.innerHTML = DATA.categories.map(function (c) {
      var list = DATA.sites.filter(function (s) { return s.cat === c.id; });
      return '<div class="block" id="cat-' + c.id + '" data-cat="' + c.id + '">' +
        '<h2 class="block-title">' + c.name + '<span class="muted">' + c.desc + '</span></h2>' +
        '<div class="grid">' + list.map(cardHTML).join('') + '</div></div>';
    }).join('');
  }

  function cardHTML(site) {
    var color = catColor[site.cat] || '#0a63c4';
    var host = hostOf(site.url);
    var icon = '<div class="card-icon" style="background:linear-gradient(135deg,' + color + ',' + shade(color) + ')">' +
      '<img src="https://www.google.com/s2/favicons?sz=64&domain=' + encodeURIComponent(host || site.url) +
      '" alt="" onerror="this.style.display=\'none\';this.parentNode.setAttribute(\'data-letter\',\'' + letterOf(site.name) + '\')" />' +
      '</div>';
    var tags = (site.campus ? '<span class="tag tag-campus">校内</span>' : '') +
      (site.verify ? '<span class="tag tag-verify">待核对</span>' : '');
    return '<div class="card' + (isFav(site.url) ? ' fav' : '') + '" data-url="' + site.url + '" data-name="' +
      site.name + '" data-cat="' + site.cat + '" data-search="' +
      (site.name + ' ' + site.desc + ' ' + (site.tags || []).join(' ') + ' ' + host).toLowerCase() + '">' +
      '<a class="card-link" style="display:contents" href="' + site.url + '" target="_blank" rel="noopener">' +
      icon + '<div class="card-body"><h3 class="card-name">' + site.name + tags + '</h3>' +
      '<p class="card-desc">' + site.desc + '</p></div></a>' +
      '<button class="star' + (isFav(site.url) ? ' on' : '') + '" title="收藏" aria-label="收藏 ' + site.name + '">' +
      (isFav(site.url) ? '★' : '☆') + '</button></div>';
  }

  /* 图标加载失败时用首字兜底 */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t.tagName === 'IMG' && t.parentNode && t.parentNode.classList.contains('card-icon')) {
      var p = t.parentNode;
      if (!p.querySelector('.fallback')) {
        var span = document.createElement('span');
        span.className = 'fallback';
        span.textContent = p.getAttribute('data-letter') || '站';
        p.appendChild(span);
      }
    }
  }, true);

  function shade(hex) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, ((n >> 16) & 255) + 40);
    var g = Math.min(255, ((n >> 8) & 255) + 40);
    var b = Math.min(255, (n & 255) + 40);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- 收藏 / 最近访问 ---------- */
  function buildFav() {
    var list = DATA.sites.filter(function (s) { return isFav(s.url); });
    el.favEmpty.textContent = list.length ? '' : '（点击卡片右上角 ☆ 添加）';
    if (!list.length) { el.favWrap.classList.add('hidden'); el.favList.innerHTML = ''; return; }
    el.favWrap.classList.remove('hidden');
    el.favList.innerHTML = list.map(cardHTML).join('');
  }

  function buildRecent() {
    var list = recent.map(function (u) {
      return DATA.sites.filter(function (s) { return s.url === u; })[0];
    }).filter(Boolean).slice(0, 8);
    if (!list.length) { el.recentWrap.classList.add('hidden'); return; }
    el.recentWrap.classList.remove('hidden');
    el.recentList.innerHTML = list.map(cardHTML).join('');
  }

  function updateStats() {
    el.statTotal.textContent = DATA.sites.length;
    el.statCat.textContent = DATA.categories.length;
    el.statFav.textContent = fav.length;
    el.favCount.textContent = fav.length;
  }

  function toggleFav(url) {
    var i = fav.indexOf(url);
    if (i > -1) { fav.splice(i, 1); toast('已取消收藏'); }
    else { fav.unshift(url); toast('已加入收藏 ⭐'); }
    writeList(LS_FAV, fav);
    buildFav();
    updateStats();
    syncStars();
  }

  function syncStars() {
    document.querySelectorAll('.card').forEach(function (c) {
      var on = isFav(c.dataset.url);
      c.classList.toggle('fav', on);
      var s = c.querySelector('.star');
      if (s) { s.classList.toggle('on', on); s.textContent = on ? '★' : '☆'; }
    });
  }

  function pushRecent(url) {
    recent = [url].concat(recent.filter(function (u) { return u !== url; })).slice(0, 8);
    writeList(LS_RECENT, recent);
    buildRecent();
  }

  /* ---------- 搜索 ---------- */
  function doSearch(q) {
    q = q.trim().toLowerCase();
    var blocks = document.querySelectorAll('#sections .block');
    var shown = 0;
    blocks.forEach(function (b) {
      var n = 0;
      b.querySelectorAll('.card').forEach(function (c) {
        var hit = !q || c.dataset.search.indexOf(q) > -1;
        c.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      b.style.display = n ? '' : 'none';
      shown += n;
    });
    el.emptyTip.classList.toggle('hidden', !q || shown > 0);
    el.favWrap.classList.toggle('hidden', !!q || !fav.length);
    el.recentWrap.classList.toggle('hidden', !!q || !recent.length);
  }

  /* ---------- 办事说明查询（实验 3，对接 GET /api/faq?q=，约定见 docs/api.md） ---------- */
  function askFaq(q) {
    fetch('/api/faq?q=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.found) showFaqPanel(data);
        else toast(data.message || '暂无此说明'); // 未收录：按约定提示，不编造步骤
      })
      .catch(function () {
        toast('办事说明需先启动本机服务：在项目目录执行 node server.js');
      });
  }

  /* HTML 转义：说明库条目内容一律按纯文本渲染，防止标记被当 HTML 执行 */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showFaqPanel(data) {
    var old = document.getElementById('faqPanel');
    if (old) old.remove();
    var panel = document.createElement('div');
    panel.id = 'faqPanel';
    panel.innerHTML =
      '<div class="faq-mask"></div>' +
      '<div class="faq-box" role="dialog" aria-label="办事说明">' +
      '<button class="faq-close" aria-label="关闭">✕</button>' +
      '<h3 class="faq-title">📋 ' + escapeHtml(data.q) + '</h3>' +
      '<ol class="faq-steps">' + data.steps.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ol>' +
      '<div class="faq-refs">依据：' + data.refs.map(function (u) {
        return '<a href="' + escapeHtml(u) + '" target="_blank" rel="noopener">' + escapeHtml(u) + '</a>';
      }).join('、') + '</div>' +
      '<div class="faq-updated">更新于 ' + escapeHtml(data.updated) + '</div>' +
      '</div>';
    document.body.appendChild(panel);
    panel.querySelector('.faq-close').addEventListener('click', function () { panel.remove(); });
    panel.querySelector('.faq-mask').addEventListener('click', function () { panel.remove(); });
  }

  /* ---------- 事件 ---------- */
  function bindEvents() {
    el.search.addEventListener('input', function () { doSearch(this.value); });
    el.search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && this.value.trim()) askFaq(this.value.trim());
    });

    el.chips.addEventListener('click', function (e) {
      var btn = e.target.closest('.chip');
      if (!btn) return;
      el.chips.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      btn.classList.add('active');
      var cat = btn.dataset.cat;
      document.querySelectorAll('#sections .block').forEach(function (b) {
        b.style.display = (cat === 'all' || b.dataset.cat === cat) ? '' : 'none';
      });
      el.search.value = '';
      el.emptyTip.classList.add('hidden');
    });

    el.themeBtn.addEventListener('click', function () {
      applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark');
    });

    el.favBtn.addEventListener('click', function () {
      onlyFav = !onlyFav;
      el.favBtn.classList.toggle('active', onlyFav);
      document.querySelectorAll('#sections .block').forEach(function (b) { b.style.display = onlyFav ? 'none' : ''; });
      el.recentWrap.classList.toggle('hidden', onlyFav || !recent.length);
      toast(onlyFav ? '仅显示我的收藏' : '显示全部站点');
    });

    document.addEventListener('click', function (e) {
      var star = e.target.closest('.star');
      if (star) {
        e.preventDefault();
        toggleFav(star.closest('.card').dataset.url);
        return;
      }
      var card = e.target.closest('.card');
      if (card) pushRecent(card.dataset.url);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== el.search) {
        e.preventDefault(); el.search.focus();
      } else if (e.key === 'Escape' && document.activeElement === el.search) {
        el.search.value = ''; doSearch(''); el.search.blur();
      }
    });

    el.nav.addEventListener('click', function (e) {
      var a = e.target.closest('.side-link');
      if (!a) return;
      el.nav.querySelectorAll('.side-link').forEach(function (x) { x.classList.remove('active'); });
      a.classList.add('active');
    });
  }

  /* ---------- 时钟 ---------- */
  function startClock() {
    function tick() {
      var d = new Date();
      var p = function (n) { return n < 10 ? '0' + n : '' + n; };
      el.clock.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
      var h = d.getHours();
      el.greeting.textContent = h < 6 ? '夜深了，注意休息 🌙' :
        h < 11 ? '早上好，今天也要加油 ☀️' :
        h < 14 ? '中午好，记得按时吃饭 🍚' :
        h < 18 ? '下午好，效率拉满 💪' : '晚上好，别熬太晚哦 🌛';
    }
    tick();
    setInterval(tick, 1000);
  }

  var toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 1600);
  }
})();
