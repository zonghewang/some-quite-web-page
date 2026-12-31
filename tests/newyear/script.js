(function () {
  'use strict';

  var container = document.querySelector('.container');
  var content = document.querySelector('.content');
  var face = document.querySelector('.face-slider');
  var btnHappy = document.querySelector('.button-happy');
  var btnUnhappy = document.querySelector('.button-unhappy');
  var title = document.querySelector('.title');
  var subtitle = document.querySelector('.subtitle');
  var sky = document.getElementById('sky');
  var cdEl = document.getElementById('countdown');
  var copyBtn = document.getElementById('copyBtn');
  var editLink = document.getElementById('editLink');
  var toast = document.getElementById('toast');

  /* ============ 自定义内容：从链接参数里读 ============
     t 标题 / s 副标题 / y 好啊 / n 再想想
     yt 说定了标题 / ys 说定了副标题 / bt 收着标题 / bs 收着副标题
     c1 c2 按钮渐变色 / nocd=1 藏掉倒计时
     ================================================== */
  var params = new URLSearchParams(location.search);

  function arg(key, fallback) {
    var v = params.get(key);
    if (v === null) return fallback;
    v = v.replace(/\s+/g, ' ').trim();
    return v ? v : fallback;
  }

  function clip(text, max) {
    return text.length > max ? text.slice(0, max) + '…' : text;
  }

  var COPY = {
    title: clip(arg('t', '你愿意陪我一起跨年吗？'), 24),
    sub: clip(arg('s', '12 月 31 日 23:59，我想和一个人一起数完最后十秒'), 44),
    yes: clip(arg('y', '好啊'), 8),
    no: clip(arg('n', '再想想'), 8),
    yesT: clip(arg('yt', '说定了'), 12),
    yesS: clip(arg('ys', '那晚我负责倒数，你负责在场。我提前十分钟到，不等你催'), 90),
    noT: clip(arg('bt', '那我先把话收着'), 12),
    noS: clip(arg('bs', '烟花照放，位置照留。想好了随时说一声'), 90)
  };

  /* 这个判断现在不用了（入口改由 edit=1 控制），留着备查 */
  var hasCustom = ['t', 's', 'y', 'n', 'yt', 'ys', 'bt', 'bs'].some(function (k) {
    return params.get(k);
  });

  /* ============ 倒计时：可以指定截止时间 ============ */
  var hideCountdown = params.get('nocd') === '1';

  /* 「距跨年」这样的前缀，可换成「距生日」「距见面」 */
  var cdLabel = arg('cl', '距跨年');

  /* 手写解析，别指望各浏览器对 'YYYY-MM-DDTHH:MM' 的解析一致 */
  function parseLocal(text) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/.exec(text || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return isNaN(d.getTime()) ? null : d;
  }

  var cdParam = params.get('cd');
  var cdTarget = cdParam ? parseLocal(cdParam) : null;
  var cdTargetTime = cdTarget ? cdTarget.getTime() : null;
  /* exp=1：到点后整页失效，只剩「页面不存在」。没设截止时间的链接不认这个参数 */
  var expireOn = params.get('exp') === '1' && !!cdTargetTime;

  /* 按钮配色 */
  function color(key, fallback) {
    var v = params.get(key);
    if (!v) return fallback;
    v = v.trim();
    if (!/^#?[0-9a-fA-F]{3,8}$/.test(v)) return fallback;
    return v.charAt(0) === '#' ? v : '#' + v;
  }
  document.documentElement.style.setProperty('--c1', color('c1', '#e8506b'));
  document.documentElement.style.setProperty('--c2', color('c2', '#f2835c'));

  /* 标题长时缩字号，别把卡片撑破 */
  if (COPY.title.length > 14) title.classList.add('long');
  if (COPY.sub.length > 30) subtitle.classList.add('long');

  document.title = COPY.title;
  title.textContent = COPY.title;
  subtitle.textContent = COPY.sub;
  btnHappy.textContent = COPY.yes;
  btnUnhappy.textContent = COPY.no;

  var descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute('content', COPY.sub);

  /* 「自定义这条」入口：默认不露，链接里带 edit=1 才显示 */
  if (editLink) editLink.hidden = params.get('edit') !== '1';

  /* 旧的规则留个记号：以前是「没带参数就显示入口」，现在改成默认不显示
  if (editLink && !hasCustom) editLink.hidden = false;
  */

  /* ============ 文案：全部写死在这里 ============ */
  var config = {
    /* 「再想想」点满几次后就认命 */
    maxUnhappyCount: 2,
    animationSpeed: 0.1,
    states: {
      normal: {
        face: { happiness: 0.9, derp: 1, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: COPY.yes,
          btnUnhappyText: COPY.no,
          titleText: COPY.title,
          subtitleText: COPY.sub
        }
      },
      happy: {
        face: { happiness: 1, derp: 0, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: '返回',
          btnUnhappyText: '返回',
          titleText: COPY.yesT,
          subtitleText: COPY.yesS
        }
      },
      unhappy: {
        face: { happiness: 0.2, derp: 0, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: '返回',
          btnUnhappyText: '返回',
          titleText: COPY.noT,
          subtitleText: COPY.noS
        }
      }
    }
  };

  var state = {
    rejectCount: 0,
    animationId: null,
    current: { happiness: 0.9, derp: 1, px: 0.5, py: 0.5 },
    target: { happiness: 0.9, derp: 1, px: 0.5, py: 0.5 }
  };

  function updateFaceCSS() {
    Object.keys(state.current).forEach(function (prop) {
      face.style.setProperty('--' + prop, String(state.current[prop]));
    });
  }

  function transitionToState(stateType, hideButton) {
    var targetState = config.states[stateType];
    Object.keys(targetState.face).forEach(function (k) {
      state.current[k] = targetState.face[k];
      state.target[k] = targetState.face[k];
    });
    btnHappy.innerHTML = targetState.ui.btnHappyText;
    btnUnhappy.innerHTML = targetState.ui.btnUnhappyText;
    title.innerHTML = targetState.ui.titleText;
    subtitle.innerHTML = targetState.ui.subtitleText;
    title.classList.toggle('long', title.textContent.length > 14);
    subtitle.classList.toggle('long', subtitle.textContent.length > 30);

    if (hideButton) {
      var keep = hideButton === btnHappy ? btnUnhappy : btnHappy;
      hideButton.style.display = 'none';
      keep.style.marginLeft = 'auto';
      keep.style.marginRight = 'auto';
      btnUnhappy.style.position = 'static';
      btnUnhappy.style.left = '';
      btnUnhappy.style.top = '';
      btnHappy.style.transform = 'scale(1)';
    } else {
      btnHappy.style.display = '';
      btnUnhappy.style.display = '';
      btnHappy.style.marginLeft = '';
      btnHappy.style.marginRight = '';
      btnUnhappy.style.marginLeft = '';
      btnUnhappy.style.marginRight = '';
      btnUnhappy.style.position = 'static';
      btnUnhappy.style.left = '';
      btnUnhappy.style.top = '';
    }
    updateFaceCSS();
  }

  function stopAnimation() {
    if (state.animationId) {
      cancelAnimationFrame(state.animationId);
      state.animationId = null;
    }
  }

  function startAnimation() {
    function updateFace() {
      var needsUpdate = false;
      for (var prop in state.target) {
        if (state.target[prop] === state.current[prop]) continue;
        needsUpdate = true;
        if (Math.abs(state.target[prop] - state.current[prop]) < 0.01) {
          state.current[prop] = state.target[prop];
        } else {
          state.current[prop] += (state.target[prop] - state.current[prop]) * config.animationSpeed;
        }
      }
      updateFaceCSS();
      if (needsUpdate) state.animationId = requestAnimationFrame(updateFace);
      else state.animationId = requestAnimationFrame(updateFace);
    }
    updateFace();
  }

  /* 光标 / 手指：离「再想想」越近，脸越勉强 */
  function trackPointer(x, y) {
    var unhappyRect = btnUnhappy.getBoundingClientRect();
    var happyRect = btnHappy.getBoundingClientRect();
    var containerRect = container.getBoundingClientRect();

    var dx1 = x - (unhappyRect.x + unhappyRect.width * 0.5);
    var dy1 = y - (unhappyRect.y + unhappyRect.height * 0.5);
    var dx2 = x - (happyRect.x + happyRect.width * 0.5);
    var dy2 = y - (happyRect.y + happyRect.height * 0.5);

    var px = (x - containerRect.x) / containerRect.width;
    var py = (y - containerRect.y) / containerRect.height;

    var distUnhappy = Math.sqrt(dx1 * dx1 + dy1 * dy1);
    var distHappy = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    var happiness = Math.pow(distUnhappy / (distHappy + distUnhappy + 0.0001), 0.75);

    state.target.happiness = happiness;
    state.target.derp = 0;
    state.target.px = Math.min(1, Math.max(0, px));
    state.target.py = Math.min(1, Math.max(0, py));
  }

  /* 手指抬起 / 鼠标移出：脸自己缓回正常，别僵在怪表情上 */
  function relax() {
    if (!state.animationId) return;
    state.target.happiness = config.states.normal.face.happiness;
    state.target.derp = 0;
    state.target.px = 0.5;
    state.target.py = 0.5;
  }

  var relaxToken = 0;

  function relaxLater(delay) {
    var token = ++relaxToken;
    setTimeout(function () {
      /* 这段延迟里用户要是又按下来了，就别再把他刚弄出来的表情抹掉 */
      if (token !== relaxToken) return;
      relax();
    }, delay || 0);
  }

  container.addEventListener('pointerdown', function (e) {
    relaxToken++;
    trackPointer(e.clientX, e.clientY);
  });

  container.addEventListener('pointermove', function (e) {
    trackPointer(e.clientX, e.clientY);
  });

  container.addEventListener('pointerup', function () {
    relaxLater(600);
  });

  container.addEventListener('pointercancel', function () {
    relaxLater(600);
  });

  /* 鼠标移出去才复位；触摸抬手不走这条，避免刚变色就跳回去 */
  container.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse') relaxLater(0);
  });

  /* 手机上点按钮的一瞬间就变色，不用等手指滑动 */
  btnHappy.addEventListener('pointerdown', function () {
    if (!state.animationId) return;
    relaxToken++;
    state.target.happiness = 1;
    state.target.px = 0.5;
    state.target.py = 0.5;
  });

  btnUnhappy.addEventListener('pointerdown', function () {
    if (!state.animationId) return;
    relaxToken++;
    state.target.happiness = 0.12;
    state.target.px = 0.5;
    state.target.py = 0.5;
  });

  btnHappy.addEventListener('click', function () {
    if (state.animationId) {
      btnHappy.style.transform = 'scale(1)';
      stopAnimation();
      transitionToState('happy', btnUnhappy);
      petals();
    } else {
      state.rejectCount = 0;
      transitionToState('normal');
      startAnimation();
    }
  });

  btnUnhappy.addEventListener('click', function () {
    if (state.animationId) {
      state.rejectCount++;

      if (state.rejectCount >= config.maxUnhappyCount) {
        stopAnimation();
        transitionToState('unhappy', btnHappy);
      } else {
        btnUnhappy.style.position = 'absolute';
        btnUnhappy.style.left = (Math.random() * 70 + 5) + '%';
        btnUnhappy.style.top = (Math.random() * 62 + 18) + '%';
        state.target.happiness = Math.max(0.1, state.target.happiness - 0.1);
        btnHappy.style.transform = 'scale(' + (1 + state.rejectCount * 0.1) + ')';
      }
    } else {
      state.rejectCount = 0;
      transitionToState('normal');
      startAnimation();
    }
  });

  /* ============ 点「好啊」时撒一把心 ============ */
  function petals() {
    var colors = ['#ff6b81', '#ffd166', '#8be0c4', '#ffb3c6', '#fff3d6'];
    var n = 26;
    for (var i = 0; i < n; i++) {
      (function (i) {
        var p = document.createElement('span');
        p.className = 'petal';
        var c = colors[i % colors.length];
        p.style.background = c;
        p.style.width = p.style.height = (6 + Math.random() * 8) + 'px';
        p.style.margin = '-4px 0 0 -4px';
        document.body.appendChild(p);

        var ang = Math.PI * 2 * (i / n) + Math.random() * 0.4;
        var dist = 120 + Math.random() * 220;
        var dx = Math.cos(ang) * dist;
        var dy = Math.sin(ang) * dist - 40;

        p.animate([
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(.4)', opacity: 0 }
        ], {
          duration: 900 + Math.random() * 700,
          easing: 'cubic-bezier(.2,.7,.3,1)'
        }).onfinish = function () { p.remove(); };
      })(i);
    }
  }

  /* ============ 星星 ============ */
  (function stars() {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 70; i++) {
      var s = document.createElement('span');
      s.className = 'star' + (Math.random() > 0.86 ? ' big' : '');
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 100).toFixed(2) + '%';
      s.style.setProperty('--dur', (2.6 + Math.random() * 4).toFixed(2) + 's');
      s.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
      frag.appendChild(s);
    }
    sky.appendChild(frag);
  })();

  /* ============ 跨年倒计时 ============ */
  function nextNewYear() {
    var now = new Date();
    var y = now.getFullYear();
    var t = new Date(y, 11, 31, 23, 59, 59);
    if (t.getTime() <= now.getTime()) t = new Date(y + 1, 11, 31, 23, 59, 59);
    return t;
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function tickCountdown() {
    /* 藏掉倒计时就把那行字整个收起来，别硬塞一句「跨年快乐」
       ——生日、约饭这些场合用不上这句 */
    if (hideCountdown) return;
    var now = Date.now();
    /* 指定了截止时间就按它算，不跳下一年 */
    var target = cdTargetTime || nextNewYear().getTime();
    var left = target - now;
    if (left <= 0) {
      if (expireOn) { showGone(); return; }
      if (cdTargetTime) {
        var bare = cdLabel.replace(/^距/, '');
        cdEl.textContent = bare ? bare + '已到' : '时间已到';
      } else {
        cdEl.textContent = '已经是新的一年了';
      }
      return;
    }
    var d = Math.floor(left / 86400000);
    var h = Math.floor(left % 86400000 / 3600000);
    var m = Math.floor(left % 3600000 / 60000);
    var s = Math.floor(left % 60000 / 1000);
    cdEl.textContent = d > 0
      ? cdLabel + ' ' + d + ' 天 ' + pad(h) + ':' + pad(m) + ':' + pad(s)
      : cdLabel + ' ' + pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  var cdTimer = null;

  /* 到点了：把整页换成一张「页面不存在」，按钮、链接一起没 */
  function showGone() {
    if (document.querySelector('.gone')) return;
    stopAnimation();
    clearInterval(cdTimer);
    var el = document.createElement('div');
    el.className = 'gone';
    el.innerHTML = '<div class="gone-inner">'
      + '<p class="gone-code">404</p>'
      + '<h1>页面不存在</h1>'
      + '<p class="gone-sub">这条邀请链接已经到期了。</p>'
      + '</div>';
    document.body.appendChild(el);
    document.title = '页面不存在';
  }

  if (hideCountdown) {
    /* 只留复制链接那侧，左边不留空位 */
    cdEl.hidden = true;
    cdEl.textContent = '';
    var bar = cdEl.parentNode;
    if (bar) bar.classList.add('no-count');
  }
  tickCountdown();
  cdTimer = setInterval(tickCountdown, 1000);

  /* ============ 复制邀请链接 ============ */
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { toast.classList.remove('show'); }, 2000);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return Promise.resolve();
  }

  copyBtn.addEventListener('click', function () {
    var url = location.href.split('#')[0];
    copy(url).then(function () {
      showToast('链接已复制，发给他吧');
    });
  });

  startAnimation();
})();
