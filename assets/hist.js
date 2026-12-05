/* 轻量历史记录库：给单文件老页面用的补丁，和 tests/assets/engine.js 共用同一个 key */
(function(){
  var KEY = 'sqwp.history.v1';
  var MAX = 200;
  function read(){
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch(e){ return []; }
  }
  function write(a){ try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch(e){} }

  window.HIST = {
    key: KEY,
    add: function(rec){
      if (!rec || !rec.tid) return null;
      var out = {
        tid: String(rec.tid),
        tname: rec.tname || rec.tid,
        href: rec.href || location.pathname,
        icon: rec.icon || '🧪',
        name: rec.name || '',
        sub: rec.sub || '',
        badge: rec.badge || '',
        bars: rec.bars || [],
        sections: rec.sections || [],
        tags: rec.tags || [],
        at: Date.now()
      };
      var arr = read();
      var today = new Date().toDateString();
      if (arr.length && arr[0].tid === out.tid && arr[0].name === out.name &&
          new Date(arr[0].at).toDateString() === today) arr.shift();
      arr.unshift(out);
      write(arr);
      return out;
    },
    count: function(){ return read().length; },
    // 页面右上角/底部的「我的记录」入口
    mount: function(sel){
      var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
      if (!el) return;
      var n = read().length;
      el.innerHTML = '<a href="' + this.url() + '" target="_blank" rel="noopener">我的记录' +
        (n ? '（' + n + '）' : '') + ' ↗</a>';
      el.style.fontSize = '13px';
      el.style.textAlign = 'center';
      el.style.margin = '14px 0';
    },
    url: function(){
      // 页面在 /xxx/index.html 或 /xxx/xxx.html，都指向 /tests/history/
      var p = location.pathname;
      var depth = p.split('/').filter(Boolean).length - 1; // 目录层数
      var up = depth > 0 ? new Array(depth + 1).join('../') : '';
      return up + 'tests/history/index.html';
    }
  };
})();