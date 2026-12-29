(function () {
  'use strict';

  /* ============ 参数读取 ============ */
  var params = new URLSearchParams(window.location.search);
  function pick(key) {
    var v = params.get(key);
    return v == null ? '' : v.trim();
  }

  var MAX_NAME = 20;
  var name = pick('name').slice(0, MAX_NAME);
  var subject = pick('subject');
  var yesLabel = pick('yes') || '可以';
  var noLabel = pick('no') || '不要';
  var endText = pick('end');
  var flowRaw = pick('nt');
  var titleInput = pick('title');
  var descriptionInput = pick('description');
  var picInput = pick('pic');
  var accent = toColor(pick('c1'));

  var DEFAULT_NO_TEXTS = [
    '？你认真的吗…',
    '要不再想想？',
    '不许选这个！',
    '我会很伤心…',
    '不行:('
  ];

  var noTexts = flowRaw
    ? flowRaw.split('|').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 5)
    : DEFAULT_NO_TEXTS;
  if (!noTexts.length) noTexts = DEFAULT_NO_TEXTS;

  /* ============ 工具 ============ */
  function toColor(v) {
    v = (v || '').replace('#', '');
    if (!/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)) return '';
    if (v.length === 3) {
      v = v.split('').map(function (c) { return c + c; }).join('');
    }
    return '#' + v.toLowerCase();
  }

  function hexToRgba(hex, alpha) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function fillName(str) {
    return str.replace(/\{name\}/g, name || '你');
  }

  /* ============ 应用外观 ============ */
  if (accent) {
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-soft', hexToRgba(accent, .24));
  }

  /* ============ 文案 ============ */
  var questionEl = document.getElementById('question');
  var yesButton = document.getElementById('yes');
  var noButton = document.getElementById('no');
  var mainImage = document.getElementById('mainImage');

  var question = subject || '你愿意吗？';
  if (question.indexOf('{name}') >= 0) {
    question = fillName(question);
  } else if (name) {
    // 兼容旧链接：问题后面直接接称呼，句末没有标点就补个空格
    var endsWithPunct = /[，。！？、；：,.!?;:~～\s]$/.test(question);
    question = question + (endsWithPunct ? '' : ' ') + name;
  }
  questionEl.textContent = question;

  yesButton.textContent = yesLabel;
  noButton.textContent = noLabel;

  document.title = titleInput || question;

  /* 页面内把这几个标签一起对齐，浏览器标签、收藏、右上方「…」里的复制链接都一致。
     注意：微信抓分享卡片时不执行这段脚本，卡片文案以 HTML 里写死的值为准。 */
  var ogTitle = document.getElementById('ogTitle');
  if (ogTitle) ogTitle.setAttribute('content', document.title);
  ['ipName', 'twTitle'].forEach(function (id) {
    var n = document.getElementById(id);
    if (n) n.setAttribute('content', document.title);
  });
  var ogUrl = document.getElementById('ogUrl');
  if (ogUrl) ogUrl.setAttribute('content', location.href);

  if (descriptionInput) {
    ['ogDescription', 'twDescription', 'ipDescription'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.setAttribute('content', descriptionInput);
    });
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute('content', descriptionInput);
  }

  if (picInput) {
    // 加时间戳强制刷新微信缓存
    var stamp = Date.now();
    ['ogImage', 'twImage', 'ipImage'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.setAttribute('content', picInput + (picInput.indexOf('?') >= 0 ? '&' : '?') + 'v=' + stamp);
    });
  }

  /* ============ 禁止页面滑动 ============ */
  document.addEventListener('touchmove', function (event) {
    event.preventDefault();
  }, { passive: false });

  /* ============ 「不要」的逃跑逻辑 ============ */
  var clickCount = 0;

  noButton.addEventListener('click', function () {
    clickCount++;

    yesButton.style.transform = 'scale(' + (1 + clickCount * 0.5) + ')';
    noButton.style.transform = 'translateX(' + (clickCount * 25) + 'px)';

    var moveUp = clickCount * 11;
    mainImage.style.transform = 'translateY(-' + moveUp + 'px)';
    questionEl.style.transform = 'translateY(-' + moveUp + 'px)';

    if (clickCount <= noTexts.length) {
      noButton.textContent = noTexts[clickCount - 1];
    }

    if (clickCount === 1) mainImage.src = 'images/shocked.png';
    if (clickCount === 2) mainImage.src = 'images/think.png';
    if (clickCount === 3) mainImage.src = 'images/angry.png';
    if (clickCount >= 4) mainImage.src = 'images/crying.png';
  });

  /* ============ 点了「可以」之后 ============ */
  var finalText = endText
    ? (endText.indexOf('{name}') >= 0 ? fillName(endText) : endText)
    : '!!!喜欢你!! ( >᎑<)♡︎ᐝ' + (name ? '  ' + name + '  ♡︎ᐝ(>᎑< )' : '');

  yesButton.addEventListener('click', function () {
    document.body.innerHTML =
      '<div class="yes-screen">' +
        '<h1 class="yes-text"></h1>' +
        '<img src="images/hug.png" alt="拥抱" class="yes-image">' +
      '</div>';

    document.querySelector('.yes-text').textContent = finalText;
    document.body.style.overflow = 'hidden';
  });

  /* ============ 没带参数时，露出「自定义」入口 ============ */
  // 生成器里的预览用 iframe 不显示这个入口，免得看着像页面的一部分
  if (!window.location.search && window.self === window.top) {
    var makeLink = document.getElementById('makeLink');
    if (makeLink) makeLink.hidden = false;
  }
})();