// These are contemporary analogies, not translations of quotations or predictions.
// Each pair describes a topic and a question that can be checked in real life.
const TOPIC = {
  比肩: ['自己能做的事', '如果要独立完成一件事，哪些环节自己就能做，哪些需要别人配合？'],
  劫财: ['分工和分配', '几个人一起做事，谁出力、谁拍板，最后成果怎么分？'],
  食神: ['把熟练的本领用起来', '同一件事反复做，有没有一个步骤值得整理成别人也能用的方法？'],
  伤官: ['想办法改进做法', '发现老办法不好用，能不能先拿一件小事试出新办法的效果？'],
  正财: ['付出和回报', '做完一件事能得到什么，算上花掉的时间以后还值不值得？'],
  偏财: ['眼前的机会', '一件新事情看起来值得做，接下来要为它腾出多少时间？'],
  正官: ['职责和规则', '接手任务时，谁负责、按什么标准完成，双方有没有说清楚？'],
  七杀: ['有压力的任务', '碰到时间紧、要求高的事，哪些必须自己完成，哪些可以请人分担？'],
  正印: ['已有的支持', '遇到不熟悉的事，手头有没有可靠的范例，或者能请教的人？'],
  偏印: ['换个角度找办法', '自己琢磨了很久还拿不准，换份资料或请教有经验的人，能不能解决疑问？']
};

const OUTPUT = ['食神', '伤官'];
const HELP = ['正印', '偏印'];

export function plainBirth(reading) {
  const { stems, same } = reading.evidence;
  const ideas = stems.filter((s) => OUTPUT.includes(s.god));
  if (reading.wealth && ideas.length) {
    const names = [...new Set(ideas.map((s) => s.gan))];
    const name = names.length === 1 && ideas.length > 1 ? '出现' + (ideas.length === 2 ? '两' : '三') + '次的“' + names[0] + '”'
      : names.map((gan) => '“' + gan + '”').join('和');
    const link = '这里可以把' + name + '理解成你想出的办法，把“财”理解成你想取得的成果。';
    if (!same.length) return {
      title: '想得出办法，还要看有没有余力做完',
      text: link + '盘里代表持续支持的线索较少。比如接一件新任务，想好了怎么做，还得看看这周能腾出几小时。'
    };
    return {
      title: '有办法也有支持，回报还要看实际投入',
      text: link + '这里也能看到代表支持的线索。比如有工具能帮你做得更快，省下的时间够不够抵过学习成本？'
    };
  }
  const topic = TOPIC[reading.usefulGod];
  if (!topic) return {
    title: '目前还不能只用一个方向来概括',
    text: reading.status === '未成' || reading.pattern === '杂气月'
      ? '出生月份给出的线索有限，其他位置也没有提供足够的补充。先看下面各个时期具体多了什么条件。'
      : '出生月份和其他位置可以有不同的读法。只选其中一个容易漏掉另一面，下面把各个时期分开解释。'
  };
  const result = {
    成格: '这张盘里有几处线索指向同一个方向。',
    有破: '另有条件可能妨碍这件事，单看一个方向容易误判。',
    未纯: '盘里既有支持这个方向的条件，也有让它变复杂的地方。',
    未成: '目前能找到的线索还不足以确定这个方向。',
    待核: '这只是一种读法，单凭出生时间算不出实际结果。'
  };
  return { title: '先看' + topic[0], text: result[reading.status] + '拿日常生活打个比方，' + topic[1] };
}

export function plainPeriod(layer) {
  const f = layer.facts;
  if (!f) return { title: '还没进入第一个十年阶段', text: '这段时间只把所选年份和出生时的情况放在一起看。' };
  const [topic, example] = TOPIC[f.god];
  const [first, second] = layer.ganZhi;
  if (f.newRoot && ['七杀', '正官'].includes(f.god)) {
    return {
      title: '责任有多重，要和能得到的支持一起看',
      text: '用工作打个比方，“' + first + '”像是' + topic + '，“' + second + '”像是能用上的人手和办法。同样一件难事，有人分担和全靠自己，压力就差很多。'
    };
  }
  if (f.wealthAndPressure) {
    return {
      title: '衡量机会时，把额外的责任也算进去',
      text: (f.fromDecade ? '这一年的“' + first + '”代表回报，它和这十年里代表责任的部分有关。' :
        f.fromYear ? '这个月和这一年，一个侧重回报，一个侧重责任。' : '这里同时出现了代表回报和责任的线索。') +
        '比如一件事报酬更高，期限也更紧。接下它以后，原来的哪件事得往后排？'
    };
  }
  if (HELP.includes(f.god) && f.matchesOutput) {
    return {
      title: '先拿已有的记录，核对自己的判断',
      text: '可以把“' + first + '”比作别人的经验，把“' + f.matchesOutput + '”比作自己的想法。' +
        (f.clashes ? '如果两者对不上，可以翻出上次的记录，看看当时究竟靠什么解决了问题。'
          : '比如准备改一个做法，先找一次类似的经历，看看当时哪些条件和现在一样。')
    };
  }
  if (f.newRoot) return {
    title: '看自己能用上哪些帮助',
    text: '“' + second + '”里有和你自己同类的成分，可以理解成多了一份支持。联系' + topic + '来看，' + example
  };
  if (f.clashes && f.pairs) return {
    title: '有能配合的地方，也有互相牵制的地方',
    text: '拿' + topic + '来说，就像有人愿意一起做，时间却不一定能凑到一起。这两种情况可以同时存在。'
  };
  const branchTopic = TOPIC[f.branchGod][0];
  const context = f.clashes ? '“' + second + '”和前面的一部分互相冲突。用日常的话说，可以先查查两个安排会不会撞在一起。'
    : f.pairs ? '“' + second + '”和前面的一部分互相牵连。比如做一件事之前，得先和别人协调好。'
    : f.samePillar ? '图里有两个字整组重复。它提醒你可以对照相似的条件，不能说明同一件事会重演。'
    : topic === branchTopic ? '这个时期的两个字都可以用同一件日常小事来理解。'
    : '另一面还涉及' + branchTopic + '。';
  return { title: '可以留意' + topic, text: context + example };
}
