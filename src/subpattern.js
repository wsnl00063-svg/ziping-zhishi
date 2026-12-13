// 八大正格细分支识别与动态《取运》核对，忠实清代沈孝瞻《子平真诠》八篇《取运》原文。
import { HE, hideOf, roots, tenGod } from './branches.js';

const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];
const PEER = ['比肩', '劫财'];
const OUTPUT = ['食神', '伤官'];
const OFFICER = ['正官', '七杀'];

function godCategory(god) {
  if (god === '正官') return '正官';
  if (god === '七杀') return '七杀';
  if (WEALTH.includes(god)) return '财星';
  if (RESOURCE.includes(god)) return '印星';
  if (god === '食神') return '食神';
  if (god === '伤官') return '伤官';
  if (god === '劫财') return '劫财';
  return '比肩';
}

function hasAny(stems, names) {
  return stems.some((s) => names.includes(s.god));
}

function combined(stems, targetGod) {
  const targets = stems.filter((s) => s.god === targetGod);
  if (!targets.length) return [];
  const gans = new Set(targets.map((s) => s.gan));
  return stems.filter((s) => !gans.has(s.gan) && gans.has(HE[s.gan]));
}

// 一、识别八大正格的精确成局分支（供原局细核与动态《取运》交叉匹配）
export function detectSubPattern(reading) {
  if (reading.contextBranch) return reading.contextBranch;
  const { pattern, usefulGod: god, evidence } = reading;
  const stems = evidence.stems || [];
  if (!god) return null;

  const hasWealth = hasAny(stems, WEALTH);
  const hasSeal = hasAny(stems, RESOURCE);
  const hasFood = hasAny(stems, ['食神']);
  const hasHurt = hasAny(stems, ['伤官']);
  const hasOutput = hasFood || hasHurt;
  const hasOfficer = hasAny(stems, ['正官']);
  const hasKill = hasAny(stems, ['七杀']);
  const hasOwl = hasAny(stems, ['偏印']);
  const hasPeer = hasAny(stems, PEER);

  // 1. 建禄 / 月劫格（须先于所取十神判断，因《论建禄月劫取运》单独分论）
  if (pattern === '建禄格' || pattern === '月劫格') {
    const chapter = '论建禄月劫取运';
    if (hasOfficer && hasKill) {
      return { id: 'lujie_guansha', label: '禄劫官杀并出', chapter };
    }
    if (god === '正官') {
      if (hasSeal && !hasWealth) return { id: 'lujie_guan_yin', label: '禄劫用官佩印', chapter };
      if (hasWealth) return { id: 'lujie_guan_cai', label: '禄劫用官逢财', chapter };
      return { id: 'lujie_guan', label: '禄劫用官', chapter };
    }
    if (WEALTH.includes(god)) {
      if (hasKill) return { id: 'lujie_cai_sha', label: '禄劫用财带杀', chapter };
      if (hasOutput) return { id: 'lujie_cai_shishang', label: '禄劫用财带食伤', chapter };
      return { id: 'lujie_cai', label: '禄劫用财', chapter };
    }
    if (god === '七杀') {
      if (hasFood) return { id: 'lujie_sha_shi', label: '禄劫用杀食制', chapter };
      return { id: 'lujie_sha', label: '禄劫用杀', chapter };
    }
    if (OUTPUT.includes(god)) {
      return { id: 'lujie_shishang', label: '禄劫用食伤', chapter };
    }
    return null;
  }

  // 2. 阳刃格
  if (pattern === '阳刃格') {
    const chapter = '论阳刃取运';
    if (hasOfficer && hasKill) return { id: 'ren_guansha', label: '阳刃官杀并出', chapter };
    if (hasOfficer) return { id: 'ren_guan', label: '阳刃用官', chapter };
    if (hasKill) return { id: 'ren_sha', label: '阳刃用杀', chapter };
    return { id: 'ren_uncontrolled', label: '阳刃未见官杀', chapter };
  }

  // 3. 正官格
  if (god === '正官') {
    const chapter = '论正官取运';
    if (hasKill) return { id: 'guan_daisha', label: '正官带杀', chapter };
    if (hasHurt && hasSeal) return { id: 'guan_shang_yin', label: '正官带伤用印', chapter };
    if (hasHurt) return { id: 'guan_shang', label: '正官遇伤', chapter };
    if (hasWealth && hasSeal) return { id: 'guan_caiyin', label: '正官用财印', chapter };
    if (hasWealth) return { id: 'guan_cai', label: '正官用财', chapter };
    if (hasSeal) return { id: 'guan_yin', label: '正官佩印', chapter };
    return { id: 'guan_plain', label: '正官待配', chapter };
  }

  // 4. 财格（正财 / 偏财）
  if (WEALTH.includes(god)) {
    const chapter = '论财取运';
    if (hasKill) return { id: 'cai_sha', label: '财格带杀', chapter };
    if (hasOfficer && !hasHurt) return { id: 'cai_guan', label: '财旺生官', chapter };
    if (hasFood && !hasOfficer) return { id: 'cai_shisheng', label: '财用食生', chapter };
    if (hasHurt) {
      const oneHurt = stems.filter(s => s.god === '伤官').length === 1;
      if (oneHurt && hasPeer && !hasOfficer && !hasSeal && reading.strength.verdict === '偏强' &&
          reading.strength.factors.deepRoots && !reading.conflict) {
        return { id: 'cai_shangguan', label: '财用伤官（财轻待核）', chapter };
      }
      return { id: 'cai_hurt', label: '财格见伤官', chapter };
    }
    if (hasSeal) return { id: 'cai_peiyin', label: '财格佩印', chapter };
    return { id: 'cai_plain', label: '财格待核', chapter };
  }

  // 5. 印绶格（正印 / 偏印）
  if (RESOURCE.includes(god)) {
    const chapter = '论印绶取运';
    if (hasOfficer && hasKill) return { id: 'yin_guansha', label: '印格官杀竞透', chapter };
    if (hasKill && hasOutput) return { id: 'yin_sha_shishang', label: '印用杀兼食伤', chapter };
    if (hasKill) return { id: 'yin_sha', label: '印用七杀', chapter };
    if (hasOfficer && hasOutput) return { id: 'yin_guan_shishang', label: '印用官带食伤', chapter };
    if (hasOfficer) return { id: 'yin_guan', label: '印格用官', chapter };
    if (hasWealth) return { id: 'yin_cai', label: '印绶遇财', chapter };
    if (hasOutput) return { id: 'yin_shishang', label: '印格用食伤', chapter };
    return { id: 'yin_plain', label: '印格待配', chapter };
  }

  // 6. 食神格
  if (god === '食神') {
    const chapter = '论食神取运';
    if (hasOwl && hasWealth) return { id: 'shi_yin_cai', label: '食神带印透财', chapter };
    if (hasKill && hasSeal) return { id: 'shi_shaying', label: '食用杀印', chapter };
    if (hasKill && !hasWealth) return { id: 'shi_daisha', label: '食神带杀', chapter };
    if (hasWealth) return { id: 'shi_shengcai', label: '食神生财', chapter };
    if (hasOwl) return { id: 'shi_xiao', label: '食神遇枭', chapter };
    return { id: 'shi_plain', label: '食神待配', chapter };
  }

  // 7. 七杀格（偏官）
  if (god === '七杀') {
    const chapter = '论偏官取运';
    if (hasOfficer) return { id: 'sha_guan', label: '杀带正官', chapter };
    if (hasFood && hasSeal && hasWealth) return { id: 'sha_cai_quyin', label: '杀逢食制兼财印', chapter };
    if (hasFood) return { id: 'sha_shizhi', label: '杀用食制', chapter };
    if (hasSeal) return { id: 'sha_yinhua', label: '杀用印化', chapter };
    if (hasWealth) return { id: 'sha_cai', label: '七杀逢财', chapter };
    return { id: 'sha_plain', label: '七杀待制化', chapter };
  }

  // 8. 伤官格
  if (god === '伤官') {
    const chapter = '论伤官取运';
    if (hasOfficer) return { id: 'shang_guan', label: '伤官用官', chapter };
    if (hasKill && hasSeal) return { id: 'shang_shaying', label: '伤官用杀印', chapter };
    if (hasWealth && hasSeal) return { id: 'shang_caiyin', label: '伤官兼用财印', chapter };
    if (hasSeal) return { id: 'shang_peiyin', label: '伤官佩印', chapter };
    if (hasKill) return { id: 'shang_daisha', label: '伤官带杀', chapter };
    if (hasWealth) return { id: 'shang_shengcai', label: '伤官用财', chapter };
    return { id: 'shang_plain', label: '伤官待配', chapter };
  }

  return null;
}

// 二、动态《取运》规则库：逐分支映射原著《论XX取运》对所来十神的核对条款
const LUCK_RULES = {
  // 《论正官取运》
  guan_caiyin: {
    伤官: '正官用财印忌伤官克官，须核原局印星能否制伤护官',
    七杀: '正官露而忌杂杀，须核有无合杀或制杀条件',
    正官: '官露重逢正官，须核身强官轻抑或官重身轻',
    印星: '身稍轻则取印助身护官，须防紧贴财星相碍',
    财星: '官稍轻则取财助官，若身轻财重反增克泄'
  },
  guan_cai: {
    伤官: '正官用财切忌食伤破官，须重点核对',
    食神: '正官用财不喜食伤相犯，须核位置与制化',
    七杀: '官露忌杂杀，须核有无合杀留官条件',
    印星: '正官用财，运喜印绶助身，兼须防原局财星紧贴坏印',
    比肩: '正官用财，身稍轻则喜身旺比助，须核是否夺财',
    劫财: '正官用财遇劫财，身轻可助身，亦须防劫财夺财',
    财星: '若身旺财轻官弱，财运可助官；若身轻财重则反累日主'
  },
  guan_yin: {
    财星: '正官佩印，身印旺则运喜财乡；若官重身轻佩印则以助身为宜，不必财运',
    食神: '正官佩印，因有印护官，运逢食伤反可泄秀而不甚忌，仍须核印根',
    伤官: '正官佩印，逢伤官须核原局印星能否稳固制伤护官',
    七杀: '正官格逢七杀混杂，须核有无合杀留官条件'
  },
  guan_shang_yin: {
    财星: '正官带伤用印制，切忌财乡破印；唯原局印绶叠出时方减其害',
    正官: '正官带伤用印，喜官旺印旺之乡',
    印星: '正官带伤用印，运喜印旺助制伤护官',
    伤官: '再逢伤官加重克官之势，须核印星能否制住'
  },
  guan_shang: {
    印星: '正官遇伤，运逢印绶可制伤护官，须核印根与财星干扰',
    财星: '正官遇伤，运逢财星可查通关生官，须防伤官仍先克官',
    伤官: '正官遇伤再逢伤官，加重破官之患'
  },
  guan_plain: {
    财星: '正官待配，运逢财星可生官，须核日主能否任财官',
    印星: '正官待配，运逢印星可护官助身',
    伤官: '正官未见印护，逢伤官须防伤官见官',
    七杀: '正官逢七杀须防官杀混杂'
  },
  guan_daisha: {
    七杀: '正官带杀切忌复露七杀加重混杂',
    食神: '正官带杀，运逢食伤可制杀，原著谓“伤食反为不碍”',
    伤官: '正官带杀遇伤官，须辨原局用劫合杀抑或用伤合杀，及官星是否同受其伤',
    印星: '若原局用伤官合杀，则不宜逢印制伤；若用劫合杀则印绶可行'
  },

  // 《论财取运》
  cai_guan: {
    伤官: '财旺生官忌伤官破官，须核原局印星或合伤条件',
    七杀: '财格见七杀则财可党杀，须核有无合杀或食神制杀',
    印星: '财旺生官，身轻喜印比助身，同时核财印是否相碍',
    比肩: '财旺身轻喜比肩帮身任财官；身强财轻则防比劫夺财',
    劫财: '财格逢劫财，身轻可助身，财轻则防夺财'
  },
  cai_shisheng: {
    偏印: '财用食生畏枭神夺食，须核原局财星能否制枭护食',
    正官: '财用食生透官，须核是否符合《论财》“用食而不露官”之例，防食伤与官相碍',
    七杀: '财用食生见七杀，食可制杀亦可生财，财又生杀，须辨轻重',
    比肩: '身弱财食重者喜比助身；身强则须辨比劫是否夺财',
    劫财: '身弱喜帮身，身强财轻则防劫财夺财'
  },
  cai_shangguan: {
    正官: '财用伤官遇正官，易成伤官见官，须核位置与化解',
    印星: '财用伤官遇印星，须辨身弱喜印助身抑或印重克伤官',
    七杀: '财用伤官遇七杀，财可生杀，须核伤官能否兼制七杀'
  },
  cai_peiyin: {
    财星: '财格佩印再逢财乡，须防财重破印',
    正官: '财格佩印逢正官，官可通财生印，须核日主与印根',
    比肩: '财重身轻佩印者，比肩可助身护印',
    劫财: '财重身轻佩印者，劫财可分财护印，须核是否过夺财星',
    七杀: '财格佩印见七杀，须核印能否化杀，抑或财先坏印党杀'
  },
  cai_sha: {
    食神: '财格带杀遇食神，可查制杀生财，仍须辨财是否泄食党杀',
    财星: '财格带杀再见财星，财可生杀，须核日主与制化条件',
    印星: '财格带杀见印星，须核财印是否相碍及印能否化杀'
  },

  // 《论印绶取运》
  yin_guan: {
    财星: '印绶用官，若官露印重则财运反可损印生官；若印轻身弱则防贪财坏印',
    食神: '印绶用官且印重者，食伤可泄秀；若官轻印轻则防伤官破官',
    伤官: '印格用官遇伤官，须核原局印星能否护官制伤',
    七杀: '印格用官遇七杀，须核是否构成官杀混杂'
  },
  yin_guan_shishang: {
    伤官: '印用官而带伤食，再逢伤食易加重破官之患',
    正官: '印用官带伤食，运喜官旺印绶之乡',
    印星: '印用官带伤食，运喜印旺制伤护官',
    七杀: '原著谓“用官带伤食，逢煞不忌”，须结合原局伤食制杀与印化辨别'
  },
  yin_shishang: {
    财星: '印绶用食伤，身印旺则财运反吉；若印轻则不利见财坏印',
    正官: '原著谓“印绶用伤食，行官运反见其灾”，因伤官与正官相克，须重点核对',
    七杀: '印绶用食伤遇七杀，印能化杀、食伤亦能制杀，原著谓煞运反可为用',
    食神: '身印两旺者，食伤运可畅泄秀气'
  },
  yin_sha: {
    财星: '《论印绶取运》明言“印用七煞，一见财乡其凶立至”，财坏印又党杀，须重点核对',
    伤官: '印用七杀，运喜伤食制杀与身旺之方',
    食神: '印用七杀，运喜食伤兼制七杀，亦须核印是否夺食',
    比肩: '印用七杀，运喜身旺帮身任杀'
  },
  yin_sha_shishang: {
    财星: '印用杀兼带伤食，逢财既坏印又党杀，原著谓“逢官遇财皆不吉”',
    正官: '印用杀兼带伤食，逢正官易混杀又犯伤官，须重点核对',
    印星: '印用杀兼带伤食，运喜身旺印绶之乡',
    比肩: '印用杀兼带伤食，运喜身旺帮身'
  },
  yin_use_cai: {
    财星: '印重用财，先看财星能否得根，再看是否受合',
    食神: '食神能生财，可再看财能否制印',
    伤官: '伤官能生财，可再看财能否制印',
    印星: '原局印已重，再见印要看财星能否制衡',
    劫财: '原局需要财星制印，劫财可能削弱财星'
  },
  shi_summer: {
    印星: '夏木见水可润木，水多时还要看食神是否受制',
    食神: '火势又增，要看原局的水能否润木'
  },
  sha_quguan: {
    正官: '正官又来，需重新核对官杀并见',
    印星: '印能制伤，原有伤官能否制官要重新核对'
  },
  sha_food_seal: {
    食神: '食神已重，再见食神要看印能否制住',
    财星: '财星既能生杀，也可能损印，两面都要看'
  },
  yin_cai: {
    劫财: '印绶遇财，运喜劫地制财护印',
    财星: '印绶遇财再行财乡，须防加重贪财坏印',
    正官: '印绶遇财行官印之乡，官可通财生印、印可助身'
  },
  yin_guansha: {
    财星: '印格官杀竞透再行财运，财坏印而生官杀，原著谓立见其患',
    正官: '印格官杀竞透，再透官杀加重混杂',
    七杀: '印格官杀竞透，再透官杀加重混杂',
    食神: '印格官杀竞透，运喜食伤制清及身印旺乡',
    伤官: '印格官杀竞透，运喜伤食去留取清'
  },

  // 《论食神取运》
  shi_shengcai: {
    偏印: '食神生财畏偏印（枭神）夺食，须核原局财星能否护食',
    正官: '食神生财行官杀之方，原著谓“官煞之方俱为不美”，须防泄财克身',
    七杀: '食神生财逢七杀，财可党杀，须辨食神能否反制七杀',
    比肩: '财食重而身轻者，喜比劫帮身任财食；财轻食轻则仍喜财食'
  },
  shi_daisha: {
    财星: '食神带杀最忌财乡党杀（唯食太重而杀轻时，逢财反可调济），须先辨食杀轻重',
    印星: '食神带杀，若食重杀轻则喜印绶；若食轻杀重则须防印夺食',
    食神: '身旺而杀重食轻者，食伤运可助制杀'
  },
  shi_shaying: {
    财星: '食用杀印（弃食就杀），运喜印旺，切忌财乡坏印党杀',
    印星: '食用杀印，运喜印旺化杀护身',
    正官: '身旺印足者，官杀运亦可行，须核是否混杂'
  },
  shi_xiao: {
    财星: '食神遇枭，运逢财星可制枭护食',
    七杀: '食神遇枭逢七杀，可核是否转入弃食就杀配印',
    偏印: '食神遇枭再行偏印，加重枭神夺食之患'
  },
  shi_yin_cai: {
    财星: '食神带印透财以解，运喜财旺制枭护食',
    偏印: '食神带印透财以解，再行印乡易复夺食',
    正印: '食神带印透财以解，行印乡须核是否压制食神',
    正官: '原著谓食神带印透财，印与官杀皆忌，须核财生官杀泄气之患',
    七杀: '食神带印透财逢七杀，财可党杀，须加审辨'
  },

  // 《论偏官取运》
  sha_shizhi: {
    正官: '杀用食制忌正官混杂，须核有无合留取清条件',
    偏印: '杀用食制畏印绶夺食（尤忌偏印），须核有无财星解救',
    正印: '杀用食制遇印绶，须核是否克制食神护杀',
    财星: '杀用食制遇财星，须辨财是党杀破制，抑或原局有印可去印存食',
    食神: '杀重食轻则喜助食制杀；若杀轻食重则防制杀太过',
    七杀: '杀轻食重则喜助杀；杀重食轻则增克身压力',
    比肩: '杀食均而日主根轻者，喜比助身'
  },
  sha_yinhua: {
    财星: '《论偏官取运》明言“煞用印绶，不利财乡”，财恐坏印资杀',
    伤官: '杀用印绶，运逢伤官可兼制七杀，原著谓“伤官为美”，仍须核印根',
    印星: '杀用印绶，运喜印绶身旺之地',
    比肩: '杀用印绶，运喜身旺助日主受印化杀'
  },
  sha_cai_quyin: {
    劫财: '七杀用财去印存食，不利劫财夺财（夺财则印复夺食）',
    偏印: '去印存食之局再逢印乡，须防印旺复夺食神',
    财星: '去印存食之局喜财护食、怕印与劫财'
  },
  sha_cai: {
    食神: '七杀逢财资杀，运逢食神须核能否制杀，亦防财泄食党杀',
    印星: '七杀逢财资杀，运逢印星可核化杀，须防原局财星破印',
    财星: '七杀无制再逢财乡，加重财星党杀之势'
  },
  sha_guan: {
    比肩: '杀带正官，不论去官留杀或去杀留官，身轻均喜助身',
    食神: '杀带正官，食轻喜助食，须核“莫去取清之物，无伤制煞之神”'
  },

  // 《论伤官取运》
  shang_shengcai: {
    正官: '伤官用财遇正官，易成伤官见官，须核财能否通关',
    七杀: '伤官用财遇七杀，财可生杀，须核有无合杀或制杀',
    印星: '伤官用财，财旺身轻则利印比助身；身强财浅则忌印夺伤',
    财星: '身强财浅喜财运生发；财旺身轻则增耗泄'
  },
  shang_peiyin: {
    财星: '《论伤官取运》明言“伤官佩印，财地则凶”，因财恐坏印，须重点核对',
    正官: '伤官佩印，运行官杀可生印护局，原著谓“运行官煞为宜”，仍须核印根位置',
    七杀: '伤官佩印，运行官杀可生印护局，须核印能否化杀制伤',
    印星: '伤官佩印，印运可助印制伤护身'
  },
  shang_caiyin: {
    印星: '伤官兼用财印，若原局财多带印则喜助印；印多带财则喜助财',
    财星: '伤官兼用财印，若原局印多带财则喜助财；财多带印则防财重坏印'
  },
  shang_shaying: {
    财星: '伤官用杀印，原著谓“逢财即危”，财坏印又生杀',
    正官: '伤官用杀印，杂官非吉（既混杀又犯伤）',
    印星: '伤官用杀印，印运最利（化杀兼制伤）'
  },
  shang_daisha: {
    财星: '伤官带杀，杀重者逢财党杀为忌；唯伤重杀轻时，喜印而财亦可调济',
    印星: '伤官带杀喜印绶，兼可制伤化杀',
    伤官: '杀重伤轻者，伤食运可助制杀'
  },
  shang_guan: {
    财星: '伤官用官，运喜财印通关护官',
    印星: '伤官用官，运喜财印制伤护官',
    伤官: '伤官用官，不利再行食伤（唯财印两旺且官露时可减忌）'
  },

  // 《论阳刃取运》
  ren_guan: {
    伤官: '阳刃用官不喜伤食破官，须核原局印星护官条件',
    食神: '阳刃用官不喜伤食克官或合官',
    正官: '阳刃用官，官轻则喜助官；若官星根深则印比亦可'
  },
  ren_sha: {
    七杀: '阳刃用杀，杀不甚旺则喜助杀；杀太重则喜身旺印绶',
    印星: '阳刃用杀且杀重者，喜印绶化杀护身',
    伤官: '阳刃用杀且杀重者，伤食制杀亦不为忌；杀轻则防制杀太过'
  },
  ren_uncontrolled: {
    正官: '阳刃原局未见官杀，运逢正官可核制刃成格线索，忌伤官再犯',
    七杀: '阳刃原局未见官杀，运逢七杀可核杀刃相制线索'
  },
  ren_guansha: {
    财星: '阳刃官杀并出，原著谓“财地官乡反为不吉”，因财再生官杀加重混杂',
    正官: '阳刃官杀并出，再行官乡易加重混杂',
    伤官: '阳刃官杀并出，运喜制伏取清与身旺之方'
  },

  // 《论建禄月劫取运》
  lujie_guan_yin: {
    财星: '禄劫用官佩印者，运喜财乡生官（原局有印护）',
    七杀: '禄劫用官畏七杀相乘（官杀混杂）',
    伤官: '禄劫用官佩印，因有印护，伤食不甚为害，仍须核印根'
  },
  lujie_guan_cai: {
    印星: '禄劫用官逢财生，运喜印绶助身护官',
    伤官: '禄劫用官逢财生，畏伤食相侮破官',
    七杀: '禄劫用官逢财生，杂杀须防财生七杀',
    财星: '官星有根而财轻者，逢财可助官'
  },
  lujie_guan: {
    伤官: '禄劫用官须防伤官克官，查有无印护或合伤',
    七杀: '禄劫用官畏七杀混杂',
    财星: '禄劫用官喜财星生官或印星护官'
  },
  lujie_cai_shishang: {
    正官: '《论建禄月劫取运》：禄劫用财带伤食，遇官反易犯伤官（逢煞无伤、遇官非福）',
    印星: '禄劫用财带伤食，财食重则喜印绶助身；财食轻则忌印比夺食争财',
    财星: '财食轻者宜助财，财食重者须核日主承受'
  },
  lujie_cai_sha: {
    食神: '禄劫用财带杀，伤食可制杀生财，须辨原局合杀存财抑或合财存杀',
    财星: '禄劫用财带杀，若合杀存财则财运不忌；若杀未制化则防财党杀'
  },
  lujie_cai: {
    劫财: '禄劫用财再遇劫财，须防群劫争财，查有无食伤化劫或官星制劫',
    食神: '禄劫用财遇食神，可化劫生财'
  },
  lujie_sha_shi: {
    食神: '禄劫用杀食制，食轻杀重喜助食；食重杀轻则防制过',
    七杀: '禄劫用杀食制，食重杀轻宜助煞；食轻杀重则增压力',
    偏印: '禄劫用杀食制，须防枭神夺食'
  },
  lujie_sha: {
    食神: '禄劫用杀，须查食神制杀或印绶化杀条件',
    印星: '禄劫用杀遇印，可核印能否化杀生身'
  },
  lujie_shishang: {
    财星: '禄劫用食伤，财运最宜（泄食伤而成财）',
    印星: '禄劫用食伤，行印恐克食伤（唯原局伤食太重时，印方不忌）',
    正官: '禄劫用食伤，透官易成伤官见官，原著谓“透官不美”'
  }
};

// 通用合官/合杀提醒（如《论正官取运》“官露不可逢合”）
function checkUsefulCombined(reading, gan) {
  const { usefulGod, evidence, subPattern } = reading;
  if (!usefulGod || !['正官', '七杀'].includes(usefulGod)) return '';
  const exposed = (evidence.stems || []).filter((s) => s.god === usefulGod);
  const hit = exposed.find((s) => HE[s.gan] === gan);
  if (!hit) return '';
  const chapter = subPattern?.chapter || (usefulGod === '正官' ? '论正官取运' : '论偏官取运');
  if (usefulGod === '正官') {
    return `《${chapter}》：原局${hit.label}${hit.gan}正官透出，运干${gan}与官相合，须核“官露逢合”是否合绊清气`;
  }
  return `《${chapter}》：运干${gan}与原局${hit.label}${hit.gan}七杀相合，须核合杀留清抑或羁绊`;
}

// 针对单步大运/流年/流月，动态匹配原局细分支对应的《论XX取运》条款
export function evaluateLuckMatch(reading, detail, label) {
  if (!detail || !reading.subPattern) return [];
  const sub = reading.subPattern;
  const rules = LUCK_RULES[sub.id];
  const dayGan = reading.strength?.day;
  if (!dayGan) return [];

  const matches = [];
  const seenText = new Set();
  const add = (text) => {
    if (text && !seenText.has(text)) {
      seenText.add(text);
      matches.push(text);
    }
  };

  // 1. 运干十神匹配
  const ganGod = tenGod(dayGan, detail.gan);
  const ganCat = godCategory(ganGod);
  if (rules) {
    const stemRule = rules[ganGod] || rules[ganCat];
    if (stemRule) {
      add(`${label}干${detail.gan}（${ganGod}）：${stemRule}`);
    }
  }

  // 2. 官露逢合 / 合杀
  add(checkUsefulCombined(reading, detail.gan));

  // 3. 运支本气十神匹配（仅当与运干触发条款不同时补充，按《论喜忌干支有别》标明地支本气）
  const mainZhiGan = hideOf(detail.zhi)[0];
  if (mainZhiGan && rules) {
    const zhiGod = tenGod(dayGan, mainZhiGan);
    const zhiCat = godCategory(zhiGod);
    const branchRule = rules[zhiGod] || rules[zhiCat];
    if (branchRule && branchRule !== (rules[ganGod] || rules[ganCat])) {
      add(`${label}支${detail.zhi}本气${mainZhiGan}（${zhiGod}）：${branchRule}`);
    }
  }

  // 4. 结合日主强弱补充（如日主偏弱遇印/根，按取运篇“身轻喜助身”补一条客观提示）
  if (reading.strength?.verdict === '偏弱' && !matches.length) {
    const hasRoot = roots(dayGan, detail.zhi).length > 0;
    if (RESOURCE.includes(ganGod) || hasRoot) {
      add(`${label}${detail.gan}${detail.zhi}带${RESOURCE.includes(ganGod) ? ganGod : '日主同气根'}，原局日主偏弱，可核助身任格之力`);
    }
  }

  return matches;
}
