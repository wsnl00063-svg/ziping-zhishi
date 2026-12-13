// 清代沈孝瞻《子平真诠》原著经典四柱命例库（仅收原著正文提及的经典四柱，附篇目与核对看点）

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
    quote: '“甲生酉月，庚透杂煞，妙在乙木合庚，合煞留官，清而不杂。”',
    focus: '核对正官格官杀混杂、月干乙合年干庚杀（合杀留官）与因败得成线索。'
  },
  {
    id: 'guan-fan',
    title: '范太傅',
    chapter: '论正官',
    gender: 'male',
    pillars: '丁丑 壬寅 己巳 丙寅',
    quote: '“己生寅月正官，丁壬合财而透丙印护官，格局清纯。”',
    focus: '核对寅月正官、丁壬五合及丙印护官之配合。'
  },
  {
    id: 'guan-xuan',
    title: '宣参国',
    chapter: '论正官',
    gender: 'male',
    pillars: '己卯 辛未 壬寅 辛亥',
    quote: '“壬生未月，透己正官，地支亥卯未会木伤官，赖双辛印制伤护官。”',
    focus: '核对杂气未月兼见亥卯未三合木局与双印制伤护官之势。'
  },

  // 二、《论财》
  {
    id: 'cai-ge',
    title: '葛参政',
    chapter: '论财',
    gender: 'male',
    pillars: '壬申 壬子 戊午 乙卯',
    quote: '“财旺生官，身强而财官有情。”',
    focus: '核对子月正财透壬、时透乙官成“财旺生官”，兼核日主根气。'
  },
  {
    id: 'cai-yang',
    title: '杨侍郎',
    chapter: '论财',
    gender: 'male',
    pillars: '壬寅 壬寅 庚辰 辛巳',
    quote: '“财用食生，身强有根，比劫帮身而不露官杀。”',
    focus: '核对寅月偏财透双壬食神、时透辛劫、日坐辰根，合“财用食生”全部条件。'
  },
  {
    id: 'cai-wu',
    title: '吴榜眼',
    chapter: '论财',
    gender: 'male',
    pillars: '庚戌 戊子 戊子 丙辰',
    quote: '“财用食生而兼透印，年庚时丙相隔，两不相碍。”',
    focus: '核对年干庚食与时干丙印分居两端隔位，不能直接判印克食神。'
  },
  {
    id: 'cai-wang-xueshi',
    title: '汪学士',
    chapter: '论财',
    gender: 'male',
    pillars: '甲子 辛未 辛酉 壬辰',
    quote: '“财轻比重，透一位伤官化劫生财；甲木出未库。”',
    focus: '核对未木库年干见甲、比劫与一位壬伤官并见之条件。'
  },
  {
    id: 'cai-wang-taipu',
    title: '王太仆',
    chapter: '论财',
    gender: 'male',
    pillars: '丙辰 癸巳 壬戌 壬寅',
    quote: '“巳中丙火透出，戊土七杀留支不露，先取偏财。”',
    focus: '核对巳月透丙偏财、不把藏支戊杀作透出论，兼核辰戌冲孤根。'
  },

  // 三、《论印绶》
  {
    id: 'yin-zhang',
    title: '张参政',
    chapter: '论印绶',
    gender: 'male',
    pillars: '丙寅 戊戌 辛酉 戊子',
    quote: '“印绶用官，官露印重，身旺印强。”',
    focus: '核对戌月戊印透干、年透丙官成官印相生，兼核《论印绶取运》喜忌。'
  },
  {
    id: 'yin-zhu',
    title: '朱尚书',
    chapter: '论印绶',
    gender: 'male',
    pillars: '丙戌 戊戌 辛未 壬辰',
    quote: '“印绶用官而带伤食，年丙时壬中隔戊印，伤不能越印克官。”',
    focus: '核对印格用官带伤官，且因中隔月干戊印而构成“因败得成”。'
  },
  {
    id: 'yin-li',
    title: '李状元',
    chapter: '论印绶',
    gender: 'male',
    pillars: '戊戌 乙卯 丙午 乙亥',
    quote: '“印绶而用伤食，身强印旺，泄身以为秀气。”',
    focus: '核对卯月正印身印两旺、年透戊食泄秀，以及《论印绶取运》忌行官运。'
  },
  {
    id: 'yin-wang',
    title: '汪侍郎',
    chapter: '论印绶',
    gender: 'male',
    pillars: '辛酉 丙申 壬申 辛亥',
    quote: '“印多而用财，印重身强，透丙财以损太过。”',
    focus: '核对申月偏印强旺、月干透丙财损印，辨别印重用财与贪财坏印。'
  },

  // 四、《论食神》
  {
    id: 'shi-shu',
    title: '舒尚书',
    chapter: '论食神',
    gender: 'male',
    pillars: '丁亥 壬子 辛巳 丁酉',
    quote: '“金水食神而用煞，冬金寒凝，透丁暖局兼成食神带杀。”',
    focus: '核对子月冬金透壬伤/食与双丁七杀，兼参《论用神配气候得失》调候。'
  },
  {
    id: 'shi-qian',
    title: '钱参政',
    chapter: '论食神',
    gender: 'male',
    pillars: '丙午 癸巳 甲子 丙寅',
    quote: '“食神本忌印，然夏木火炎土燥，透癸正印润局反为有情。”',
    focus: '核对巳月夏木食神当令、透癸正印济火调候，不作枭神夺食论。'
  },

  // 五、《论偏官》
  {
    id: 'sha-gui',
    title: '极等贵造',
    chapter: '论偏官',
    gender: 'male',
    pillars: '乙亥 乙酉 乙卯 丁丑',
    quote: '“煞用食制者，上也；煞旺食强而身健，极为贵格。”',
    focus: '核对酉月七杀透时干丁食神制杀，兼核卯酉冲及《论偏官取运》。'
  },
  {
    id: 'sha-tuo',
    title: '脱丞相',
    chapter: '论偏官',
    gender: 'male',
    pillars: '壬辰 甲辰 丙戌 戊戌',
    quote: '“辰月透壬七杀，土食重而透甲印护杀化杀。”',
    focus: '核对辰月壬杀戊食并透与甲偏印制食化杀、辰戌墓库相冲。'
  },
  {
    id: 'sha-yue',
    title: '岳统制',
    chapter: '论偏官',
    gender: 'male',
    pillars: '癸卯 丁巳 庚寅 庚辰',
    quote: '“月令偏官杂官，透癸伤官制官留煞，各从其重。”',
    focus: '核对巳月透丁官与癸伤官、去官留杀的取清辨析。'
  },

  // 六、《论伤官》
  {
    id: 'shang-shi',
    title: '史春芳',
    chapter: '论伤官',
    gender: 'male',
    pillars: '壬午 己酉 戊午 庚申',
    quote: '“戊生酉月伤官，身强有根，透壬生财而清纯。”',
    focus: '核对酉月伤官生财、身强有根，及《论伤官取运》忌正官相犯。'
  },
  {
    id: 'shang-cai',
    title: '蔡贵妃',
    chapter: '论伤官',
    gender: 'female',
    pillars: '己未 丙子 庚子 丙子',
    quote: '“冬金伤官，用丙煞生己印，既调候又制伤护身。”',
    focus: '核对子月冬金伤官用杀印，最忌财乡破印党杀。'
  },

  // 七、《论阳刃》
  {
    id: 'ren-guan',
    title: '丞相造（用官）',
    chapter: '论阳刃',
    gender: 'male',
    pillars: '己酉 丙子 壬寅 丙午',
    quote: '“壬生子月阳刃，己官透干有力，双丙旺财生之。”',
    focus: '核对阳刃用官、财旺生官，及《论阳刃取运》忌伤食合官。'
  },
  {
    id: 'ren-sha',
    title: '丞相造（用杀）',
    chapter: '论阳刃',
    gender: 'male',
    pillars: '辛酉 甲午 丙申 壬辰',
    quote: '“丙生午月阳刃，壬煞透干而根浅，赖财印相助以制刃。”',
    focus: '核对阳刃用杀、财印相随，及杀刃轻重权衡。'
  },

  // 八、《论建禄月劫》
  {
    id: 'lu-jin',
    title: '金丞相',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '庚戌 戊子 癸酉 癸亥',
    quote: '“癸生子月建禄，透戊正官，年干庚印护官生身。”',
    focus: '核对建禄用官佩印，《论建禄月劫取运》喜财乡生官而畏七杀混杂。'
  },
  {
    id: 'lu-wang',
    title: '王少师',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '庚午 戊子 癸卯 丁巳',
    quote: '“癸水建禄，庚印、戊官、丁财俱透，官星居中隔开财印。”',
    focus: '核对建禄用官兼见财印且相隔不碍之结构。'
  },
  {
    id: 'lu-zhang',
    title: '张状元',
    chapter: '论建禄月劫',
    gender: 'male',
    pillars: '甲子 丙寅 甲子 丙寅',
    quote: '“甲生寅月建禄，双透丙火食神，春木逢火成木火通明。”',
    focus: '核对建禄用食伤泄秀与《论用神配气候得失》春木木火通明忌见官。'
  },

  // 九、《论杂格》
  {
    id: 'za-wu',
    title: '吴相公',
    chapter: '论杂格',
    gender: 'male',
    pillars: '癸亥 乙卯 乙未 壬午',
    quote: '“乙木全亥卯未生春月，干头无官煞，喜印露而体纯，五行一方秀气。”',
    focus: '核对曲直格（木方秀气）、《论阴阳生死》乙见午辨伪及《论杂格取运》忌官杀逆旺。'
  },
  {
    id: 'za-hua',
    title: '一品贵格',
    chapter: '论杂格',
    gender: 'male',
    pillars: '甲戌 丁卯 壬寅 甲辰',
    quote: '“丁壬化木，生于春月得时乘令，运喜所化之木与水印，不利金官煞。”',
    focus: '核对丁壬化木格准入条件及《论杂格取运》顺化喜忌。'
  }
];

export function classicById(id) {
  return CLASSIC_CASES.find((item) => item.id === id) || null;
}
