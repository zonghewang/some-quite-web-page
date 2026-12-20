/* 边玩边学 · 小游戏公共壳
 * 依赖 ../assets/engine.js（提供 QE.toast / QE.esc / QE.history.save / QE.fmtTime）
 * 页面用法：
 *   LP.init({ icon:'📦', title:'…', sub:'…', tip:'…' })
 *   LP.stage('<div>…</div>')       // 渲染游戏主体
 *   LP.end({ win:true, title:'…', desc:'…', record:{…} })   // 结算并存档
 */
window.LP = (function(){
  'use strict';

  var $ = function(id){ return document.getElementById(id); };
  var esc = function(s){ return QE.esc(s); };
  var shell = null;
  var cfg = {};

  function init(o){
    cfg = o || {};
    shell = $('shell');
    var back = cfg.back || '../index.html';
    shell.innerHTML = '' +
      '<div class="bar">' +
        '<span class="nm">边玩边学</span>' +
        '<span>' +
          '<a class="lk" href="' + esc(back) + '">全部游戏</a> ' +
          '<a class="lk" href="../../history/index.html" target="_blank" rel="noopener">我的记录</a>' +
        '</span>' +
      '</div>' +
      '<div class="lp-hero">' +
        '<div class="ico">' + (cfg.icon || '🎮') + '</div>' +
        '<h1>' + (cfg.title || '') + '</h1>' +
        (cfg.sub ? '<p>' + esc(cfg.sub) + '</p>' : '') +
        (cfg.tip ? '<p style="margin-top:8px;color:#4b3f7a">' + cfg.tip + '</p>' : '') +
      '</div>' +
      '<div class="lp-stage" id="lp-stage"></div>' +
      '<div style="height:16px"></div>';
  }

  function stage(html){
    var box = $('lp-stage');
    if (box) box.innerHTML = html;
    return box;
  }

  /** 结算：渲染结果卡 + 存档（record 里的 at/href 由这里补齐） */
  function end(o){
    o = o || {};
    var r = o.record || null;
    if (r){
      r.at = Date.now();
      r.href = r.href || location.pathname.replace(/^.*\/tests\//, '../') ;
      try { QE.history.save(r); } catch(e){}
    }
    var body = '' +
      '<div class="lp-end">' +
        '<div class="big">' + (o.win ? '🎉' : '😵') + '</div>' +
        '<h2>' + esc(o.title || (o.win ? '通关了' : '这一局没成')) + '</h2>' +
        (o.desc ? '<p class="sub">' + esc(o.desc) + '</p>' : '') +
        ((o.cards || []).map(function(c){
          return '<div class="lp-card"><h4>' + esc(c.t) + '</h4><p>' + c.body + '</p></div>';
        }).join('')) +
        '<div class="lp-row">' +
          '<button class="lp-btn" id="lp-again">再来一局</button>' +
          '<button class="lp-btn ghost" id="lp-home">换个游戏</button>' +
        '</div>' +
        '<p class="lp-note" style="text-align:left">结果已存进本地记录，' +
          '<a href="../../history/index.html" target="_blank" rel="noopener" style="color:#6b52d6">我的记录</a> 里能看到这一局。</p>' +
      '</div>';
    stage(body);
    window.scrollTo({ top:0, behavior:'smooth' });
    var again = $('lp-again'), home = $('lp-home');
    if (again) again.addEventListener('click', function(){ location.reload(); });
    if (home) home.addEventListener('click', function(){ location.href = cfg.back || '../index.html'; });
  }

  /* ---------------- 小工具 ---------------- */
  function randInt(min, max){ return min + Math.floor(Math.random() * (max - min + 1)); }
  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a){
    var r = a.slice();
    for (var i = r.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  /** 逆序对数量：相邻交换排序的最小交换次数 */
  function inversions(arr){
    var n = 0;
    for (var i = 0; i < arr.length; i++)
      for (var j = i + 1; j < arr.length; j++)
        if (arr[i] > arr[j]) n++;
    return n;
  }
  function isSorted(arr){
    for (var i = 1; i < arr.length; i++) if (arr[i - 1] > arr[i]) return false;
    return true;
  }
  function fmtNum(n, d){ return (Math.round(n * Math.pow(10, d === undefined ? 2 : d)) / Math.pow(10, d === undefined ? 2 : d)).toFixed(d === undefined ? 2 : d); }

  return {
    init: init,
    stage: stage,
    end: end,
    toast: function(m){ QE.toast(m); },
    randInt: randInt,
    pick: pick,
    shuffle: shuffle,
    inversions: inversions,
    isSorted: isSorted,
    fmtNum: fmtNum,
    esc: esc,
    fmtTime: function(ts){ return QE.fmtTime(ts); }
  };
})();
