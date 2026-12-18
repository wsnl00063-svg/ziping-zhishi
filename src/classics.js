// 短引取自各篇标为原文的段落。focus 为转述，reference 是用于对照的解读，不能传入取格逻辑。
const chapters = {
  论十干得时不旺失时不弱: '008', 论用神变化: '012', 论用神纯杂: '013', 论杂气如何取用: '018',
  论墓库刑冲之说: '019', 论四吉神能破格: '020', 论四凶神能成格: '021',
  论十干配合性情: '006', 论十干合而不合: '007', 论刑冲会合解法: '009', 论用神: '010', 论用神成败救应: '011',
  论用神因成得败因败得成: '015', 论相神紧要: '017', 论生克先后分吉凶: '022',
  论行运: '027', 论行运成格变格: '028', 论喜忌干支有别: '029', 论支中喜忌逢运透清: '030',
  论正官取运: '034', 论财取运: '036', 论印绶取运: '038', 论食神取运: '040',
  论偏官取运: '042', 论伤官取运: '044', 论阳刃取运: '046', 论建禄月劫取运: '048',
  论正官: '033', 论财: '035', 论印绶: '037', 论食神: '039', 论偏官: '041',
  论伤官: '043', 论阳刃: '045', 论建禄月劫: '047', 论杂格: '049'
};

export function chapterUrl(example) {
  return 'https://luckclub.cn/bazi/002/' + chapters[example.chapter] + '/';
}

// 只比较书中列明的项目，格局名称相同不等于成败、喜忌和行运都相同。
export function compareClassic(example, reading) {
  const ref = example.reference;
  const special = example.chapter === '论杂格';
  const branch = special ? reading.specialPattern?.kind : reading.subPattern?.id;
  const label = special ? reading.specialPattern?.label : reading.subPattern?.label;
  const actual = special && label ? label : [reading.pattern, label].filter(Boolean).join(' · ');
  const differences = [];
  const open = [];
  if (!special && ref.pattern !== reading.pattern) {
    (reading.usefulGod ? differences : open).push('书中按' + ref.pattern + '讨论');
  } else if (branch !== ref.branch) {
    (branch ? differences : open).push('取用与书中所述仍需对照');
  }
  if (ref.strength && ref.strength !== reading.strength.verdict) {
    (reading.strength.verdict === '强弱未定' ? open : differences).push('书中按日主' + ref.strength + '看，程序为' + reading.strength.verdict);
  }
  if (!special) {
    if (['有破', '未成'].includes(reading.status)) differences.push('书里认可这种用法，程序判为' + reading.status);
    else if (reading.status !== '成格' && !open.length && !differences.length) {
      if (reading.conflict) open.push('月支受冲，成败还要再看');
      else if (reading.primaryNote) open.push(reading.primaryNote.replace(/。$/, ''));
      else if (reading.strength.verdict === '强弱未定') open.push('日主强弱还不能确定，暂不判断成败');
      else open.push('取格方向相同，成败还不能确定');
    }
  } else if (branch) open.push('只识别出杂格条件，是否成立仍需核对');
  const state = differences.length ? '有分歧' : open.length ? '待核对' : '取格相符';
  const detail = [...differences, ...open].join('。');
  return { state, actual, detail: detail ? detail + '。' : '仅核对取格和书中明确提到的强弱。' };
}

export const CLASSIC_GROUPS = [
  '全部',
  '论正官',
  '论财',
  '论印绶',
  '论食神',
  '论偏官',
  '论伤官',
  '论阳刃',
  '论建禄月劫',
  '论杂格'
];

export const CLASSIC_CASES = [
  // 一、《论正官》
  {
    id: 'guan-li',
    title: '李参政',
    chapter: '论正官',
    gender: 'male',
    pillars: '庚寅 乙酉 甲子 戊辰',
    quote: '合煞留官',
    focus: '乙与庚相合，书里据此保留正官。',
    reference: { pattern: '正官格', branch: 'guan_daisha' }
  },
  {
    id: 'guan-fan',
    title: '范太傅',
    chapter: '论正官',
    gender: 'male',
    pillars: '丁丑 壬寅 己巳 丙寅',
    quote: '以丙制伤而官清',
    focus: '丁和壬相合，丙还能护官。',
    reference: { pattern: '正官格', branch: 'guan_yin' }
  },
  {
    id: 'guan-xuan',
    title: '宣参国',
    chapter: '论正官',
    gender: 'male',
    pillars: '己卯 辛未 壬寅 辛亥',
    quote: '两辛解之',
    focus: '己土正官透出，两个辛金可以制伤官。',
    reference: { pattern: '正官格', branch: 'guan_shang_yin' }
  },

  // 二、《论财》
  {
    id: 'cai-ge',
    title: '葛参政',
    chapter: '论财',
    gender: 'male',
    pillars: '壬申 壬子 戊午 乙卯',
    quote: '唯其生官',
    focus: '两个壬水都透出，能生乙木正官。',
    reference: { pattern: '正财格', branch: 'cai_guan' }
  },
  {
    id: 'cai-yang',
    title: '杨侍郎',
    chapter: '论财',
    gender: 'male',
    pillars: '壬寅 壬寅 庚辰 辛巳',
    quote: '财用食生',
    focus: '庚金有根，壬水生财，还有辛金帮身。',
    reference: { pattern: '偏财格', branch: 'cai_shisheng', strength: '偏强' }
  },
  {
    id: 'cai-wu',
    title: '吴榜眼',
    chapter: '论财',
    gender: 'male',
    pillars: '庚戌 戊子 戊子 丙辰',
    quote: '食与印不相碍',
    focus: '庚和丙之间隔着两个戊，食神和印可以并用。',
    reference: { pattern: '正财格', branch: 'cai_shisheng' }
  },
  {
    id: 'cai-wang-xueshi',
    title: '汪学士',
    chapter: '论财',
    gender: 'male',
    pillars: '甲子 辛未 辛酉 壬辰',
    quote: '壬以化劫生财',
    focus: '比劫强，财较轻，一位壬水伤官能生财。',
    reference: { pattern: '正财格', branch: 'cai_shangguan' }
  },
  {
    id: 'cai-wang-taipu',
    title: '王太仆',
    chapter: '论财',
    gender: 'male',
    pillars: '丙辰 癸巳 壬戌 壬寅',
    quote: '透丙藏戊',
    focus: '丙火透出，戊土藏在地支，先看偏财。',
    reference: { pattern: '偏财格', branch: 'cai_plain' }
  },

  // 三、《论印绶》
  {
    id: 'yin-zhang',
    title: '张参政',
    chapter: '论印绶',
    gender: 'male',
    pillars: '丙寅 戊戌 辛酉 戊子',
    quote: '只要官星清纯',
    focus: '印星多，丙火正官可以用。',
    reference: { pattern: '正印格', branch: 'yin_guan', strength: '偏强' }
  },
  {
    id: 'yin-zhu',
    title: '朱尚书',
    chapter: '论印绶',
    gender: 'male',
    pillars: '丙戌 戊戌 辛未 壬辰',
    quote: '壬为戊制',
    focus: '戊土隔在丙和壬之间，壬水难伤丙火。',
    reference: { pattern: '正印格', branch: 'yin_guan_shishang' }
  },
  {
    id: 'yin-li',
    title: '李状元',
    chapter: '论印绶',
    gender: 'male',
    pillars: '戊戌 乙卯 丙午 乙亥',
    quote: '泄身以为秀气',
    focus: '日主和印都强，戊土食神能泄火。',
    reference: { pattern: '正印格', branch: 'yin_shishang', strength: '偏强' }
  },
  {
    id: 'yin-wang',
    title: '汪侍郎',
    chapter: '论印绶',
    gender: 'male',
    pillars: '辛酉 丙申 壬申 辛亥',
    quote: '透财以抑太过',
    focus: '印太多，日主又强，丙火财星能制印。',
    reference: { pattern: '偏印格', branch: 'yin_use_cai', strength: '偏强' }
  },

  // 四、《论食神》
  {
    id: 'shi-shu',
    title: '舒尚书',
    chapter: '论食神',
    gender: 'male',
    pillars: '丁亥 壬子 辛巳 丁酉',
    quote: '金水食神而用煞',
    focus: '辛金生在子月，取丁火七杀。',
    reference: { pattern: '食神格', branch: 'shi_daisha' }
  },
  {
    id: 'shi-qian',
    title: '钱参政',
    chapter: '论食神',
    gender: 'male',
    pillars: '丙午 癸巳 甲子 丙寅',
    quote: '夏火太炎而木焦，透印不碍',
    focus: '夏天火旺，癸水正印能润木。',
    reference: { pattern: '食神格', branch: 'shi_summer' }
  },

  // 五、《论偏官》
  {
    id: 'sha-gui',
    title: '乙日酉月例',
    chapter: '论偏官',
    gender: 'male',
    pillars: '乙亥 乙酉 乙卯 丁丑',
    quote: '煞用食制',
    focus: '书里看重丁火食神制杀，也认为日主有力。',
    reference: { pattern: '七杀格', branch: 'sha_shizhi', strength: '偏强' }
  },
  {
    id: 'sha-tuo',
    title: '脱丞相',
    chapter: '论偏官',
    gender: 'male',
    pillars: '壬辰 甲辰 丙戌 戊戌',
    quote: '食太重而透甲印',
    focus: '四支都是土，食神过重，甲木能制土。',
    reference: { pattern: '七杀格', branch: 'sha_food_seal' }
  },
  {
    id: 'sha-yue',
    title: '岳统制',
    chapter: '论偏官',
    gender: 'male',
    pillars: '癸卯 丁巳 庚寅 庚辰',
    quote: '去官留煞',
    focus: '癸水制丁火正官，保留月令七杀。',
    reference: { pattern: '七杀格', branch: 'sha_quguan' }
  },

  // 六、《论伤官》
  {
    id: 'shang-shi',
    title: '史春芳',
    chapter: '论伤官',
    gender: 'male',
    pillars: '壬午 己酉 戊午 庚申',
    quote: '伤官生财',
    focus: '书里以日主有根、伤官能生财为重。',
    reference: { pattern: '伤官格', branch: 'shang_shengcai', strength: '偏强' }
  },
  {
    id: 'shang-cai',
    title: '蔡贵妃',
    chapter: '论伤官',
    gender: 'female',
    pillars: '己未 丙子 庚子 丙子',
    quote: '赖煞生印以帮身而制伤',
    focus: '日主弱，丙火生己土，印星既帮身又制伤官。',
    reference: { pattern: '伤官格', branch: 'shang_shaying', strength: '偏弱' }
  },

  // 七、《论阳刃》
  {
    id: 'ren-guan',
    title: '丞相造（用官）',
    chapter: '论阳刃',
    gender: 'male',
    pillars: '己酉 丙子 壬寅 丙午',
    quote: '官透有力，旺财生之',
    focus: '丙火生己土，正官有力，能制阳刃。',
    reference: { pattern: '阳刃格', branch: 'ren_guan' }
  },
  {
    id: 'ren-sha',
    title: '丞相造（用杀）',
    chapter: '论阳刃',
    gender: 'male',
    pillars: '辛酉 甲午 丙申 壬辰',
    quote: '透煞根浅，财印助之',
    focus: '壬水七杀根浅，还要看财和印的帮助。',
    reference: { pattern: '阳刃格', branch: 'ren_sha' }
  },

  // 八、《论建禄月劫》
  {
    id: 'lu-jin',
    title: '金丞相',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '庚戌 戊子 癸酉 癸亥',
    quote: '用官而印护',
    focus: '用戊土正官，庚金为印。',
    reference: { pattern: '建禄格', branch: 'lujie_guan_yin' }
  },
  {
    id: 'lu-wang',
    title: '王少师',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '庚午 戊子 癸卯 丁巳',
    quote: '以官隔之',
    focus: '戊土正官隔开财和印，二者可以并用。',
    reference: { pattern: '建禄格', branch: 'lujie_guan_cai' }
  },
  {
    id: 'lu-zhang',
    title: '张状元',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '甲子 丙寅 甲子 丙寅',
    quote: '木火通明',
    focus: '春木旺，丙火食神能泄秀。',
    reference: { pattern: '建禄格', branch: 'lujie_shishang' }
  },

  // 九、《论杂格》
  {
    id: 'za-wu',
    title: '吴相公',
    chapter: '论杂格',
    gender: 'male',
    pillars: '癸亥 乙卯 乙未 壬午',
    quote: '五行一方秀气',
    focus: '亥卯未齐全，生在春天，木势集中。',
    reference: { pattern: '五行一方秀气', branch: 'mono' }
  },
  {
    id: 'za-hua',
    title: '丁壬化木例',
    chapter: '论杂格',
    gender: 'male',
    pillars: '甲戌 丁卯 壬寅 甲辰',
    quote: '丁壬化木',
    focus: '丁壬相合，寅卯辰齐全，书里按化木讨论。',
    reference: { pattern: '丁壬化木', branch: 'hua' }
  }
];

export function classicById(id) {
  return CLASSIC_CASES.find((item) => item.id === id) || null;
}
