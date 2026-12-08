/* 多相人格测验 · 配置
 * 59 题（55 道维度题 + 4 道一致性校验题），11 个维度 + 1 条可靠性评分
 * 计分：是 = 1，说不准 = 0.5，否 = 0；反向题取 1 - 值
 */
(function () {
  'use strict';

  var DIMS = [
    { k:'masc',  name:'男性认同', icon:'🗡️', desc:'与传统男性特质（自信、独立、竞争性、不示弱）的契合度' },
    { k:'fem',   name:'女性认同', icon:'🌷', desc:'与传统女性特质（共情、照顾、情绪表达）的契合度' },
    { k:'hyp',   name:'疑病倾向', icon:'🩺', desc:'对身体健康信号的敏感与担忧' },
    { k:'dep',   name:'抑郁倾向', icon:'🌧️', desc:'低落、失去兴趣与无望感的程度' },
    { k:'hys',   name:'压力躯体化', icon:'🫧', desc:'情绪压力转化为身体反应与情绪失控的倾向' },
    { k:'psy',   name:'冲动与越轨', icon:'🎲', desc:'冲动行事、无视规则、寻求刺激的倾向' },
    { k:'par',   name:'偏执倾向', icon:'🕵️', desc:'对他人的怀疑程度与威胁感知' },
    { k:'ast',   name:'焦虑与反刍', icon:'🌀', desc:'担忧、反复思虑与难以放松的程度' },
    { k:'scz',   name:'疏离与失真', icon:'🪞', desc:'不寻常的体验、被隔开的感觉与社交脱离' },
    { k:'mania', name:'轻躁倾向', icon:'⚡', desc:'精力、情绪高涨与冲动消费的波动' },
    { k:'intro', name:'社交内向', icon:'🌙', desc:'对独处的偏好与社交消耗程度' }
  ];

  /* 每个维度 5 道题：[题干, 是否反向] */
  var BANK = {
    masc: [
      ['遇到麻烦时，我更愿意自己扛，而不是找人倾诉。', false],
      ['我喜欢在竞争里赢，哪怕只是很小的事。', false],
      ['我很少示弱，哪怕心里其实很难受。', false],
      ['别人常说我太要强。', false],
      ['开口求人帮忙，对我来说不太难。', true]
    ],
    fem: [
      ['别人的情绪很容易影响到我。', false],
      ['我常常是朋友圈里那个负责安慰别人的人。', false],
      ['我喜欢照顾人，哪怕没人开口要求。', false],
      ['气氛和细节的变化，我总能第一时间察觉。', false],
      ['把感受说出口，对我来说很别扭。', true]
    ],
    hyp: [
      ['身体有一点不舒服，我就会去查资料。', false],
      ['我常担心自己得了没被查出来的病。', false],
      ['别人说过我太在意身体。', false],
      ['小的不适我可以不管，继续做手头的事。', true],
      ['体检前几天，我会明显紧张。', false]
    ],
    dep: [
      ['最近一段时间，我常觉得提不起劲。', false],
      ['以前喜欢的事，现在做起来没什么味道。', false],
      ['早上醒来时，我会觉得这一天很难熬。', false],
      ['我对自己的未来大体是乐观的。', true],
      ['有些时刻，我会觉得活着没什么意思。', false]
    ],
    hys: [
      ['压力大的时候，我会头痛、胃痛或者胸闷。', false],
      ['情绪上来时，我的身体会先失控（发抖、喘不上气）。', false],
      ['一紧张，我脑子里会一片空白。', false],
      ['压力再大，我的身体也基本扛得住。', true],
      ['身边的人会觉得我情绪起伏很大。', false]
    ],
    psy: [
      ['我经常先做，再想。', false],
      ['不合理的规矩，我基本不会遵守。', false],
      ['我常为一时冲动的决定后悔。', true],
      ['我享受一点点危险带来的刺激。', false],
      ['无聊但必要的规矩，我很难长期忍受。', false]
    ],
    par: [
      ['我常觉得别人话里有话。', false],
      ['别人对我好，我会先想他图什么。', false],
      ['我怀疑有人在背后议论我。', false],
      ['大多数时候，我相信别人是善意的。', true],
      ['别人对我不公平的地方，我会记很久。', false]
    ],
    ast: [
      ['还没发生的事，我也会提前担心。', false],
      ['事情没做完，我很难真正放松。', false],
      ['同一件事会在我脑子里反复过很多遍。', false],
      ['担心归担心，我能放下它先做眼前的事。', true],
      ['门锁、消息、决定，我需要反复确认才安心。', false]
    ],
    scz: [
      ['我有时觉得周围的一切不太真实。', false],
      ['我常觉得别人很难理解我在想什么。', false],
      ['在一群人中间，我常有种被隔开的感觉。', false],
      ['我的想法跳得很快，别人常跟不上。', false],
      ['我很少觉得自己和周围格格不入。', true]
    ],
    mania: [
      ['我会有几天特别有劲，几乎不用睡。', false],
      ['情绪高涨时，我会做平时不会做的决定。', false],
      ['我的花销和计划常常一阵一阵的。', false],
      ['我的精力一直比较平稳。', true],
      ['说起感兴趣的事，我会越说越快，停不下来。', false]
    ],
    intro: [
      ['聚会结束后，我需要独处才能恢复。', false],
      ['比起一大群人，我更喜欢一两个熟人。', false],
      ['主动和陌生人搭话，会让我消耗很大。', false],
      ['人多的场合，我一般都挺自在。', true],
      ['很多时候，我宁愿待在家里。', false]
    ]
  };

  /* 一致性校验：同义复述题，与前面某题配对 */
  var DUP = [
    { after:'ast',  pair:[0, 0],  text:'还没发生的事，我也常常提前就开始担心。' },   // 与 ast 第 1 题配对
    { after:'scz',  pair:[2, 0],  text:'即使在一群人中间，我也常觉得自己是局外人。' }, // 与 scz 第 3 题配对
    { after:'intro',pair:[1, 0],  text:'比起热闹的场合，我更愿意和少数熟人待着。' },  // 与 intro 第 2 题配对
    { after:'fem',  pair:[0, 0],  text:'周围人的情绪，很容易传染给我。' }             // 与 fem 第 1 题配对
  ];

  /* ---------- 组题：按维度轮转，避免同类题目扎堆 ---------- */
  var questions = [];
  var meta = [];          // 与 questions 一一对应：{dim, rev}
  var dupPairs = [];      // [原题下标, 复述题下标]

  var round, i, k;
  for (round = 0; round < 5; round++) {
    for (i = 0; i < DIMS.length; i++) {
      k = DIMS[i].k;
      var item = BANK[k][round];
      questions.push({ q: item[0], o: [{ t:'是' }, { t:'说不准' }, { t:'否' }] });
      meta.push({ dim:k, rev:item[1] });
    }
  }

  /* 把 4 道复述题插进第 12/24/36/48 位（从 0 计） */
  var insertAt = [12, 24, 36, 48];
  DUP.forEach(function (d, n) {
    var pos = Math.min(insertAt[n], questions.length);
    questions.splice(pos, 0, { q:d.text, o:[{ t:'是' }, { t:'说不准' }, { t:'否' }] });
    meta.splice(pos, 0, { dim:d.after, rev:false, dup:true });

    /* 重新定位原题：插入了 n 道题后，原题下标若 >= pos 需要 +1 */
    var origIdx = -1;
    var count = 0;
    for (var m = 0; m < meta.length; m++) {
      if (meta[m].dup) continue;
      if (meta[m].dim === d.after) {
        if (count === d.pair[0]) { origIdx = m; break; }
        count++;
      }
    }
    if (origIdx >= 0) dupPairs.push([origIdx, pos]);
  });

  /* ---------- 文案 ---------- */
  var TEXT = {
    masc: {
      high:'你身上有很传统的「硬」：遇事自己扛，不爱示弱，竞争里想赢。它让你可靠、扛得住事，但也容易把求助当成失败。',
      mid:'你能硬也能软：该扛的时候扛，该开口的时候也开得了口。',
      low:'你不太吃传统男性那一套：示弱、求助、退一步，对你都不难。'
    },
    fem: {
      high:'你对情绪很敏感，也愿意照顾人。共情是你的天赋，但别忘了，照顾别人之前先照顾自己。',
      mid:'你会共情，也守得住自己的边界，付出和保留之间大致平衡。',
      low:'你不太用情绪化的方式建立关系，更习惯用做事和边界表达在意。'
    },
    hyp: {
      high:'你对身体的信号很警觉，一点不适就会往坏处想。这份警觉有保护作用，但也在消耗你。',
      mid:'你会关注健康，偶尔紧张，但基本能回到理性判断。',
      low:'你对自己的身体比较信任，小毛病不太会放在心上。'
    },
    dep: {
      high:'低落、失去兴趣、觉得日子难熬，这些感受在你这儿出现得比较频繁。这不是矫情，值得被认真对待。',
      mid:'你会有情绪低谷，但通常能自己走出来，不至于长时间困住。',
      low:'你的情绪底色比较亮，遇到挫折也能比较快地回到常态。'
    },
    hys: {
      high:'压力在你这儿容易走身体：头痛、胸闷、发抖、大脑空白。身体常常比嘴巴更早知道你撑不住了。',
      mid:'压力大时你会有一些身体反应，但通常可控。',
      low:'压力不太会以身体症状的方式找上你，你有别的出口。'
    },
    psy: {
      high:'你倾向于先做后想，对规矩的容忍度低，也享受一点危险。这让你活得痛快，但代价常由未来的你买单。',
      mid:'你偶尔冲动、偶尔破例，但整体守得住底线。',
      low:'你做事偏谨慎，守规则，很少让自己陷入无法收拾的局面。'
    },
    par: {
      high:'你对他人的动机保持高度警觉，容易在无害的话里听出敌意。保护过你，也让你很累。',
      mid:'你会怀疑，但也留了信任的余地。',
      low:'你基本相信别人是善意的，不容易把中性的事读成针对。'
    },
    ast: {
      high:'担忧和反复思虑占用了你不少精力：事情还没发生，你已经演练了很多遍。',
      mid:'你会焦虑，但多数时候能把它按回原位。',
      low:'你不太内耗，能担心的事担心完就放下。'
    },
    scz: {
      high:'你常有被隔开的感觉，想法也和多数人不太一样。这是一种体验倾向，不是诊断。',
      mid:'你偶尔觉得格格不入，但大部分时候还能和人接上。',
      low:'你与现实、与人群的连接感比较稳。'
    },
    mania: {
      high:'你的精力和情绪起伏比较大：有几天特别有劲，也可能做出平时不会做的决定。',
      mid:'你会有情绪高涨的时期，但幅度在正常范围内。',
      low:'你的能量比较平稳，不太有大起大落。'
    },
    intro: {
      high:'社交对你是消耗型的：人多的场合待久了会空，独处才是充电。',
      mid:'你能社交也能独处，两种状态切换得过来。',
      low:'你偏外向，人群和热闹对你是加分项。'
    }
  };

  function band(p) { return p >= 65 ? 'high' : (p <= 35 ? 'low' : 'mid'); }

  /* ---------- 计分 ---------- */
  function compute(fields, state) {
    var answers = state.answers || [];
    var sum = {}, cnt = {};
    DIMS.forEach(function (d) { sum[d.k] = 0; cnt[d.k] = 0; });

    questions.forEach(function (q, qi) {
      var m = meta[qi];
      if (!m || m.dup) return;
      var ai = answers[qi];
      var v = ai === 0 ? 1 : (ai === 1 ? 0.5 : (ai === 2 ? 0 : 0.5));
      if (m.rev) v = 1 - v;
      sum[m.dim] += v; cnt[m.dim] += 1;
    });

    var pct = {};
    DIMS.forEach(function (d) {
      pct[d.k] = cnt[d.k] ? Math.round(sum[d.k] / cnt[d.k] * 100) : 0;
    });

    /* 可靠性：4 组同义题的答案差异越小越可靠 */
    var diffSum = 0, pairs = 0;
    dupPairs.forEach(function (p) {
      var a = answers[p[0]], b = answers[p[1]];
      if (a === undefined || b === undefined) return;
      var va = a === 0 ? 1 : (a === 1 ? 0.5 : 0);
      var vb = b === 0 ? 1 : (b === 1 ? 0.5 : 0);
      diffSum += Math.abs(va - vb); pairs++;
    });
    var reliability = pairs ? Math.round((1 - diffSum / pairs) * 100) : 50;
    reliability = Math.max(10, Math.min(100, reliability));
    pct.rel = reliability;

    /* 排序（可靠性不参与排名） */
    var list = DIMS.map(function (d) {
      return { k:d.k, name:d.name, icon:d.icon, v:pct[d.k] };
    }).sort(function (a, b) { return b.v - a.v; });

    var top = list[0], second = list[1], third = list[2];
    var bars = list.map(function (x, i) {
      return {
        n: x.icon + ' ' + x.name,
        v: x.v,
        note: i === 0 ? '最突出' : (i === 1 ? '次高' : (i === 2 ? '第三' : ''))
      };
    });
    bars.push({ n:'✅ 可靠性', v: reliability, note: reliability >= 70 ? '可参考' : '偏不稳定' });

    var secs = [top, second, third].map(function (x, i) {
      var d = DIMS.filter(function (dd) { return dd.k === x.k; })[0];
      return {
        t: (i === 0 ? '最突出 · ' : i === 1 ? '次高 · ' : '第三 · ') + x.name,
        cls: i === 0 ? '' : (i === 1 ? 'p' : 'a'),
        body: '<p style="margin:0 0 6px;color:#8a7f9b;font-size:13px">' + d.desc + '（' + x.v + '%）</p>' + TEXT[x.k][band(x.v)]
      };
    });

    /* 整体描述 */
    var avg = Math.round(DIMS.reduce(function (s, d) { return s + pct[d.k]; }, 0) / DIMS.length);
    var mood = avg >= 60 ? '整体看，你的情绪张力偏高，很多维度都在 60% 以上。'
      : avg >= 40 ? '整体看，你的多数维度落在中间地带，属于比较常见的分布。'
      : '整体看，你的多数维度偏低，情绪与行为都比较稳。';

    secs.push({
      t: '回答可靠性',
      cls: 'g',
      body: reliability >= 70
        ? '你的四组同义题前后一致（' + reliability + '%），说明作答比较认真，上面的分数可以参考。'
        : '你的同义题前后答案差异较大（' + reliability + '%），可能有些题是按「应该怎样」而不是「实际怎样」答的，建议重测一次。'
    });
    secs.push({
      t: '这份结果是什么、不是什么',
      cls: 'g',
      body: mood + '本测验受 MMPI 思路启发，但不是 MMPI，也不构成任何诊断。它只描述你此刻的倾向——倾向会变，也会被处境推着走。'
    });

    return {
      badge: '多相人格 · 11 维 + 可靠性',
      icon: top.icon,
      name: top.name + '最突出',
      sub: '次高是' + second.name + '（' + second.v + '%），第三是' + third.name + '（' + third.v + '%）',
      tags: [top.name + ' ' + top.v + '%', '可靠性 ' + reliability + '%', '11 维评估'],
      bars: bars,
      sections: secs,
      share: '我的多相人格测验：最突出「' + top.name + '」' + top.v + '%，可靠性 ' + reliability + '%'
    };
  }

  QE.mount({
    id: 'mmpi',
    name: '多相人格测验',
    pageTitle: '多相人格测验 · 11 维 + 可靠性',
    badge: '59 题 · 约 8 分钟',
    title:'你的人格，<em>由很多层组成</em>',
    sub:'11 个性格与情绪维度，外加一条作答可靠性评分',
    intro: [
      ['测什么', '情绪健康、思维方式、社交倾向等 11 个维度，参考 MMPI 的多相思路'],
      ['怎么答', '按「你实际是什么样」答，不是「你希望自己是什么样」；中间有 4 道同义题用于校验'],
      ['会保存', '结果自动存进「我的记录」，随时能回来看']
    ],
    hint: '这不是诊断量表，结果只描述倾向，不描述疾病',
    questions: questions,
    mode: 'custom',
    compute: compute,
    foot: '结果已保存在本机浏览器 · 本测验非临床工具，如有困扰请寻求专业帮助'
  });
})();