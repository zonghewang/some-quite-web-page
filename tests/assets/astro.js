/* 简易命理计算：太阳/月亮黄经、24 节气、四柱干支、五行、星座、双人合盘
 * 说明：太阳黄经采用 Meeus 低精度算法（约 ±0.01°，对应节气时刻误差约 ±15 分钟），
 * 月亮采用截断 ELP 级数（误差约 0.3°）。用于娱乐与自我参照，不作专业排盘。
 */
(function(){
  'use strict';

  var RAD = Math.PI / 180;
  var norm360 = function(x){ return ((x % 360) + 360) % 360; };

  /* 公历 → 儒略日（UTC） */
  function solarToJD(y, m, d, h, mi, tz){
    h = h || 0; mi = mi || 0; tz = (tz === undefined) ? 8 : tz;
    if (m <= 2){ y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    var jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    jd += (h + mi / 60 - tz) / 24;
    return jd;
  }

  /* 太阳视黄经（度） */
  function sunLon(jd){
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * RAD;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
          + 0.000289 * Math.sin(3 * Mr);
    var trueLon = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var app = trueLon - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    return norm360(app);
  }

  /* 月亮黄经（度，低精度） */
  function moonLon(jd){
    var T = (jd - 2451545.0) / 36525;
    var Lp = 218.3164477 + 481267.88123421 * T;
    var D  = 297.8501921 + 445267.1114034 * T;
    var M  = 357.5291092 + 35999.0502909 * T;
    var Mp = 134.9633964 + 477198.8675055 * T;
    var F  = 93.2720950 + 483202.0175233 * T;
    var lon = Lp
      + 6.288774 * Math.sin(Mp * RAD)
      + 1.274027 * Math.sin((2 * D - Mp) * RAD)
      + 0.658314 * Math.sin(2 * D * RAD)
      + 0.213618 * Math.sin(2 * Mp * RAD)
      - 0.185116 * Math.sin(M * RAD)
      - 0.114332 * Math.sin(2 * F * RAD)
      + 0.058793 * Math.sin((2 * D - 2 * Mp) * RAD)
      + 0.057066 * Math.sin((2 * D - M - Mp) * RAD)
      + 0.053322 * Math.sin((2 * D + Mp) * RAD)
      + 0.045758 * Math.sin((2 * D - M) * RAD);
    return norm360(lon);
  }

  /* 求某年太阳黄经到达 lon 的时刻（JD，UT） */
  function termJD(year, lon){
    var start = solarToJD(year, 1, 1, 0, 0, 0);
    var jd = start + norm360(lon - 280) / 0.985647;
    for (var i = 0; i < 8; i++){
      var diff = lon - sunLon(jd);
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      jd += diff / 0.985647;
    }
    return jd;
  }

  /* JD → 北京时间字符串 */
  function jdToCn(jd){
    var ms = (jd - 2440587.5) * 86400000 + 8 * 3600000;
    var d = new Date(Math.round(ms));
    function p(n){ return n < 10 ? '0' + n : '' + n; }
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }

  var GAN = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  var ZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  var GAN_WX = ['木','木','火','火','土','土','金','金','水','水'];
  var ZHI_WX = ['水','土','木','木','土','火','火','土','金','金','土','水'];
  // 地支藏干（本气、中气、余气）
  var ZHI_HIDE = {
    '子':[['癸',1]], '丑':[['己',.6],['癸',.3],['辛',.1]], '寅':[['甲',.6],['丙',.3],['戊',.1]],
    '卯':[['乙',1]], '辰':[['戊',.6],['乙',.3],['癸',.1]], '巳':[['丙',.6],['庚',.3],['戊',.1]],
    '午':[['丁',.7],['己',.3]], '未':[['己',.6],['丁',.3],['乙',.1]], '申':[['庚',.6],['壬',.3],['戊',.1]],
    '酉':[['辛',1]], '戌':[['戊',.6],['辛',.3],['丁',.1]], '亥':[['壬',.7],['甲',.3]]
  };
  var SHENG = { '木':'火', '火':'土', '土':'金', '金':'水', '水':'木' };      // 我生
  var KE    = { '木':'土', '火':'金', '土':'水', '金':'木', '水':'火' };      // 我克
  var BEI_KE= { '木':'金', '火':'水', '土':'木', '金':'火', '水':'土' };      // 克我
  var BEI_SHENG = { '木':'水', '火':'木', '土':'火', '金':'土', '水':'金' };  // 生我

  function ganzhi(i){ i = ((i % 60) + 60) % 60; return { g:GAN[i % 10], z:ZHI[i % 12], i:i }; }

  /* 日柱偏移：以 JDN 计算干支序号（已按公开万年历校准） */
  var DAY_OFFSET = 49;

  function jdnLocal(y, m, d){
    return Math.floor(solarToJD(y, m, d, 12, 0, 0) + 0.5);
  }

  function dayGanzhi(y, m, d){
    var idx = ((jdnLocal(y, m, d) + DAY_OFFSET) % 60 + 60) % 60;
    return ganzhi(idx);
  }

  function dayOfYear(y, m, d){
    var t = Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1);
    return Math.round(t / 86400000) + 1;
  }

  /* 四柱排盘
   * opts: { lon: 经度(默认 null), trueSolar: 是否用真太阳时, lateZi: 晚子时算次日 }
   */
  function pillars(y, m, d, h, mi, opts){
    opts = opts || {};
    h = (h === undefined) ? 12 : h; mi = mi || 0;
    var shift = 0;
    if (opts.trueSolar && opts.lon != null){
      shift += (opts.lon - 120) * 4;
      var B = 2 * Math.PI * (dayOfYear(y, m, d) - 81) / 364;
      shift += 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    }
    var total = h * 60 + mi + shift;
    var dayAdd = Math.floor(total / 1440);
    total = ((total % 1440) + 1440) % 1440;
    var hh = Math.floor(total / 60), mm = Math.round(total % 60);
    if (mm === 60){ mm = 0; hh = (hh + 1) % 24; if (hh === 0) dayAdd++; }

    // 校正后的当地日期
    var base = new Date(Date.UTC(y, m - 1, d));
    base.setUTCDate(base.getUTCDate() + dayAdd);
    var cy = base.getUTCFullYear(), cm = base.getUTCMonth() + 1, cd = base.getUTCDate();

    var jd = solarToJD(cy, cm, cd, hh, mm, 8);

    // 年柱：以立春为界
    var lichun = termJD(cy, 315);
    var yearForPillar = (jd >= lichun) ? cy : cy - 1;
    var yearIdx = ((yearForPillar - 4) % 60 + 60) % 60;
    var yearGZ = ganzhi(yearIdx);

    // 月柱：从立春起每过一个“节”进一个月，寅月=0
    var seq = [
      [yearForPillar, 315], [yearForPillar, 345], [yearForPillar, 15], [yearForPillar, 45],
      [yearForPillar, 75], [yearForPillar, 105], [yearForPillar, 135], [yearForPillar, 165],
      [yearForPillar, 195], [yearForPillar, 225], [yearForPillar, 255], [yearForPillar + 1, 285]
    ];
    var monthOrder = 0;
    for (var i = 0; i < 12; i++){
      if (termJD(seq[i][0], seq[i][1]) <= jd) monthOrder = i;
    }
    var monthBranchIdx = (2 + monthOrder) % 12; // 寅=2
    var yearStemIdx = GAN.indexOf(yearGZ.g);
    var monthStemIdx = (2 + (yearStemIdx % 5) * 2 + monthOrder) % 10;
    var monthGZ = { g:GAN[monthStemIdx], z:ZHI[monthBranchIdx] };

    // 日柱：23:00 后按次日（晚子时）
    var dayY = cy, dayM = cm, dayD = cd;
    if (hh >= 23 && opts.lateZi !== false){
      var nd = new Date(Date.UTC(cy, cm - 1, cd));
      nd.setUTCDate(nd.getUTCDate() + 1);
      dayY = nd.getUTCFullYear(); dayM = nd.getUTCMonth() + 1; dayD = nd.getUTCDate();
    }
    var dayGZ = dayGanzhi(dayY, dayM, dayD);

    // 时柱
    var hourBranch = Math.floor(((hh + 1) % 24) / 2) % 12;
    var dayStemIdx = GAN.indexOf(dayGZ.g);
    var hourStemIdx = (dayStemIdx * 2 + hourBranch) % 10;
    var hourGZ = { g:GAN[hourStemIdx], z:ZHI[hourBranch] };

    // 五行力量
    var wx = { '木':0, '火':0, '土':0, '金':0, '水':0 };
    [yearGZ, monthGZ, dayGZ, hourGZ].forEach(function(gz, pos){
      var wStem = pos === 0 ? 1.0 : (pos === 1 ? 1.2 : (pos === 2 ? 1.0 : 0.9));
      var wBranch = pos === 0 ? 0.8 : (pos === 1 ? 1.6 : (pos === 2 ? 1.2 : 1.0));
      wx[GAN_WX[GAN.indexOf(gz.g)]] += wStem;
      (ZHI_HIDE[gz.z] || []).forEach(function(pair){
        wx[GAN_WX[GAN.indexOf(pair[0])]] += wBranch * pair[1];
      });
    });
    var totalWx = 0;
    Object.keys(wx).forEach(function(k){ totalWx += wx[k]; });
    var wxPct = {};
    Object.keys(wx).forEach(function(k){ wxPct[k] = Math.round(wx[k] / totalWx * 100); });

    // 日主强弱
    var me = GAN_WX[dayStemIdx];
    var same = wx[me] + wx[BEI_SHENG[me]];
    var other = wx[SHENG[me]] + wx[KE[me]] + wx[BEI_KE[me]];
    var strength = Math.round(same / (same + other) * 100);

    return {
      year: yearGZ, month: monthGZ, day: dayGZ, hour: hourGZ,
      me: me, meStem: dayGZ.g,
      strength: strength,
      strong: strength >= 50,
      wx: wx, wxPct: wxPct, totalWx: totalWx,
      corrected: { y:cy, m:cm, d:cd, h:hh, mi:mm, shift: Math.round(shift) },
      lichunText: jdToCn(lichun)
    };
  }

  /* 黄经 0° = 白羊 0°，故数组从白羊起 */
  var SIGNS = ['白羊','金牛','双子','巨蟹','狮子','处女','天秤','天蝎','射手','摩羯','水瓶','双鱼'];
  var SIGNS_FULL = ['摩羯座','水瓶座','双鱼座','白羊座','金牛座','双子座','巨蟹座','狮子座','处女座','天秤座','天蝎座','射手座'];
  var SIGN_ELEMENT = {
    '白羊':'火','狮子':'火','射手':'火',
    '金牛':'土','处女':'土','摩羯':'土',
    '双子':'风','天秤':'风','水瓶':'风',
    '巨蟹':'水','天蝎':'水','双鱼':'水'
  };
  var SIGN_MODE = {
    '白羊':'本位','巨蟹':'本位','天秤':'本位','摩羯':'本位',
    '金牛':'固定','狮子':'固定','天蝎':'固定','水瓶':'固定',
    '双子':'变动','处女':'变动','射手':'变动','双鱼':'变动'
  };
  function signOfLon(lon){ return SIGNS[Math.floor(norm360(lon) / 30)]; }
  function signFull(name){ return name + '座'; }

  /* 上升星座近似：以地方平太阳时 6 点升起太阳所在星座为基准，每两小时推进一宫 */
  function ascApprox(sunSign, hour, minute){
    var base = SIGNS.indexOf(sunSign);
    var t = hour + (minute || 0) / 60;
    var step = Math.round((t - 6) / 2);
    var idx = ((base + step) % 12 + 12) % 12;
    return SIGNS[idx];
  }

  /* 生肖 */
  function zodiac(year){
    var Z = ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];
    return Z[((year - 4) % 12 + 12) % 12];
  }

  window.ASTRO = {
    solarToJD: solarToJD,
    sunLon: sunLon,
    moonLon: moonLon,
    termJD: termJD,
    jdToCn: jdToCn,
    pillars: pillars,
    ganzhi: ganzhi,
    dayGanzhi: dayGanzhi,
    signOfLon: signOfLon,
    signFull: signFull,
    ascApprox: ascApprox,
    zodiac: zodiac,
    GAN: GAN, ZHI: ZHI, GAN_WX: GAN_WX, ZHI_WX: ZHI_WX,
    SIGN_ELEMENT: SIGN_ELEMENT, SIGN_MODE: SIGN_MODE,
    SIGNS: SIGNS
  };
})();