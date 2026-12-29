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
  var toast = document.getElementById('toast');

  /* ============ 文案：全部写死在这里 ============ */
  var config = {
    /* 「再想想」点满几次后就认命 */
    maxUnhappyCount: 2,
    animationSpeed: 0.1,
    states: {
      normal: {
        face: { happiness: 0.9, derp: 1, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: '好啊',
          btnUnhappyText: '再想想',
          titleText: '你愿意陪我一起跨年吗？',
          subtitleText: '12 月 31 日 23:59，我想和一个人一起数完最后十秒'
        }
      },
      happy: {
        face: { happiness: 1, derp: 0, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: '返回',
          btnUnhappyText: '返回',
          titleText: '说定了',
          subtitleText: '那晚我负责倒数，你负责在场。我提前十分钟到，不等你催'
        }
      },
      unhappy: {
        face: { happiness: 0.2, derp: 0, px: 0.5, py: 0.5 },
        ui: {
          btnHappyText: '返回',
          btnUnhappyText: '返回',
          titleText: '那我先把话收着',
          subtitleText: '烟花照放，位置照留。想好了随时说一声'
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
    });
    btnHappy.innerHTML = targetState.ui.btnHappyText;
    btnUnhappy.innerHTML = targetState.ui.btnUnhappyText;
    title.innerHTML = targetState.ui.titleText;
    subtitle.innerHTML = targetState.ui.subtitleText;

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

  container.addEventListener('pointermove', function (e) {
    trackPointer(e.clientX, e.clientY);
  });

  container.addEventListener('pointerleave', function () {
    if (state.animationId) {
      state.target.happiness = config.states.normal.face.happiness;
      state.target.px = 0.5;
      state.target.py = 0.5;
    }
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
    var now = Date.now();
    var target = nextNewYear().getTime();
    var left = target - now;
    if (left <= 0) { cdEl.textContent = '已经是新的一年了'; return; }
    var d = Math.floor(left / 86400000);
    var h = Math.floor(left % 86400000 / 3600000);
    var m = Math.floor(left % 3600000 / 60000);
    var s = Math.floor(left % 60000 / 1000);
    cdEl.textContent = d > 0
      ? '距跨年 ' + d + ' 天 ' + pad(h) + ':' + pad(m) + ':' + pad(s)
      : '距跨年 ' + pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  tickCountdown();
  setInterval(tickCountdown, 1000);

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
