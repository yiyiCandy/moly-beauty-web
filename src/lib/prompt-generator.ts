import type { StyleData, Look, Scene, Prop } from '../types/style';
import type { GenerateOptions, PromptResult, PromptOutline } from '../types/prompt';
import { compressPrompt } from './compression';

/**
 * Core prompt generation engine for moly-beauty
 * Implements the complete rule set from SKILL.md
 */

// 明确要求大模型禁止拼图行为
const FIXED_OPENING = '以上传照片人物为原型，保留原生五官与面部特征，去掉耳饰，生成系列写真（⚠️注意：请为每个分镜独立调用生图插件生成单张完整画面，严禁生成拼图/九宫格/多画幅拼接！）';


/**
 * Generate a complete prompt pack for Doubao AI
 */
export function generatePrompt(
  style: StyleData,
  options: GenerateOptions
): PromptResult {
  const { lookId, sceneId, propIds = [], N = 5, ratio = '3:4' } = options;

  // 1. Extract variables
  const look = style.looks.find(l => l.id === lookId);
  const scene = style.scenes.find(s => s.id === sceneId);
  const props = propIds.map(id => style.props.find(p => p.id === id)).filter(Boolean) as Prop[];

  if (!look || !scene) {
    throw new Error('Invalid look or scene ID');
  }

  // 2. Build outline
  const outline = buildOutline(style, look, scene, props, N);

  // 3. Generate prompt pack
  let promptPack = buildPromptPack(style, look, scene, props, N, ratio);

  // 4. Check length and compress if needed
  let charCount = promptPack.length;
  let compressed = false;
  const compressionSteps: string[] = [];

  if (charCount > 2000) {
    const result = compressPrompt(promptPack, 2000);
    promptPack = result.compressed;
    charCount = promptPack.length;
    compressed = true;
    compressionSteps.push(...result.steps);
  }

  return {
    outline,
    promptPack,
    charCount,
    compressed,
    compressionSteps: compressed ? compressionSteps : undefined
  };
}

/**
 * Build the shooting outline (拍摄大纲)
 */
function buildOutline(
  style: StyleData,
  look: Look,
  scene: Scene,
  props: Prop[],
  N: number
): PromptOutline {
  // Extract performance core from style
  const performanceCore = extractPerformanceCore(style, scene);

  // Generate shot list
  const shots = generateShotList(style, look, scene, props, N);

  return {
    look: `${look.name}: ${look.description}${look.hair ? ` | ${look.hair}` : ''}`,
    scene: `${scene.name}: ${scene.description}`,
    performanceCore,
    shots: shots.map((shot, i) => `${i + 1}. ${shot.description}`)
  };
}

/**
 * Build the complete prompt pack
 */
function buildPromptPack(
  style: StyleData,
  look: Look,
  scene: Scene,
  props: Prop[],
  N: number,
  ratio: string
): string {
  const lines: string[] = [];

  // Line 1: Fixed opening + N + ratio
  lines.push(`${FIXED_OPENING}；N=${N}；比例=${ratio}`);

  // Line 2: Stable anchor zone
  const line2 = buildStableAnchorZone(style, look, scene);
  lines.push(line2);

  // Shot lines (N shots × 2 lines each)
  const shots = generateShotList(style, look, scene, props, N);
  shots.forEach((shot, i) => {
    lines.push(`#${i + 1} ${shot.title}｜${shot.framing}`);
    lines.push(shot.line2);
  });

  return lines.join('\n');
}

/**
 * Build Line 2: Stable anchor zone
 */
function buildStableAnchorZone(
  style: StyleData,
  look: Look,
  scene: Scene
): string {
  const parts: string[] = [];

  // 风格
  let styleName = style.name;
  if (styleName.includes('mina')) styleName = 'mina日杂';
  parts.push(`风格=${styleName}`);

  // makeup (extract from immutableRules)
  const makeup = extractMakeup(style);
  if (makeup) {
    parts.push(`makeup=${makeup}`);
  }

  // hair (must be complete from look)
  if (look.hair) {
    parts.push(`hair=${look.hair}`);
  }

  // look (complete description, excluding feet/carry)
  parts.push(`look=${look.description}`);

  // scene (full detail)
  parts.push(`scene=${scene.name}，${scene.description}`);

  // state (performance core)
  const state = extractPerformanceCore(style, scene);
  parts.push(`state=${state}`);

  // tone (extract from immutableRules)
  const tone = extractTone(style, scene);
  parts.push(`tone=${tone}`);

  // finish
  const finish = extractFinish(style, scene);
  parts.push(`finish=${finish}`);

  // negative
  const negative = extractNegative(style, scene);
  parts.push(`负面=${negative}`);

  return parts.join('；');
}

/**
 * Extract makeup anchor from immutableRules
 */
function extractMakeup(style: StyleData): string {
  // Look for makeup-related rules in immutableRules
  const makeupRule = style.immutableRules.find(rule =>
    rule.includes('妆') || rule.includes('肌') || rule.includes('腮红') || rule.includes('唇')
  );

  if (!makeupRule) return '自然妆容';

  // Compress to 6-18 characters
  let makeup = makeupRule;

  // Extract key elements
  if (makeup.includes('伪素颜') || makeup.includes('原生肌')) {
    return '原生肌+无腮红+淡唇';
  }
  if (makeup.includes('水光肌')) {
    return '水光肌+淡粉腮红+自然唇';
  }
  if (makeup.includes('哑光')) {
    return '全哑光无腮红+裸棕唇';
  }

  return '自然透亮妆容';
}

/**
 * Extract tone from immutableRules
 */
function extractTone(style: StyleData, scene?: Scene): string {
  if (scene?.visualMode === 'snapshot' && style.snapshotOverrides?.tone) {
    return style.snapshotOverrides.tone;
  }

  const toneRule = style.immutableRules.find(rule =>
    rule.includes('色调') || rule.includes('胶片') || rule.includes('光')
  );

  if (!toneRule) return '自然光线';

  // Compress to key elements
  if (toneRule.includes('冷青') || toneRule.includes('水蓝')) {
    return '富士冷青低饱和';
  }
  if (toneRule.includes('暖') && toneRule.includes('米')) {
    return 'Portra暖米色蜂蜜调';
  }
  if (toneRule.includes('蓝调') || toneRule.includes('深靛蓝')) {
    return '深靛蓝蓝灰+暖点光';
  }

  return style.camera.body || '自然光线';
}

/**
 * Extract finish from style
 */
function extractFinish(style: StyleData, scene?: Scene): string {
  if (scene?.visualMode === 'snapshot' && style.snapshotOverrides?.camera) {
    return style.snapshotOverrides.camera.body + " " + style.snapshotOverrides.camera.artifacts.join(' / ');
  }

  const artifacts = style.camera.artifacts.slice(0, 2).join('+');
  return artifacts ? `真实肤质+${artifacts}` : '真实肤质纹理';
}

/**
 * Extract negative constraints
 */
function extractNegative(style: StyleData, scene?: Scene): string {
  const negatives: string[] = [];

  if (scene?.visualMode === 'snapshot' && style.snapshotOverrides?.antiPatternOverride) {
    negatives.push(style.snapshotOverrides.antiPatternOverride);
  } else {
    // 辐射到所有风格：禁止一切影楼感和夸张的肢体动作
    negatives.push('禁止任何摆拍感、模特感。禁止夸张张开双臂、禁止双臂大张大合、禁止跳跃等影楼感动作，手部必须克制自然。自然真实视觉风格，极度生活化');
  }

  // Check for text prohibition
  if (style.immutableRules.some(r => r.includes('不允许') && r.includes('字'))) {
    negatives.push('无文字');
  }

  // 强制增加防拼图负面词
  negatives.push('无耳饰', '不过度精修', '不网红风', '无拼图', '非多视角拼接');

  return negatives.join('、');
}

/**
 * Extract performance core state
 */
function extractPerformanceCore(style: StyleData, scene?: Scene): string {
  if (scene?.visualMode === 'snapshot' && style.snapshotOverrides?.state) {
    return style.snapshotOverrides.state;
  }

  if (style.performanceState && style.performanceState.length > 0) {
    // Extract the base state description
    const baseState = style.performanceState[0];
    // Compress to 4-10 characters
    if (baseState.includes('安静')) return '安静停顿';
    if (baseState.includes('清冷')) return '清冷松弛';
    if (baseState.includes('慵懒')) return '慵懒自然';
    if (baseState.includes('轻松')) return '轻松呼吸感';
  }
  return '自然松弛';
}

/**
 * Scene & Look Extractors (Simulates NLP context awareness)
 */
function getLookGarment(look: Look): string {
  const keywords = ['衬衫裙', '连衣裙', '纱裙', '长裙', '半身裙', '百褶裙', '衬衫', '短袖衬衫', '风衣', '马甲', '卫衣', '针织衫', '外套', '打底衫', '西装长裤', '阔腿裤', '棉麻裙', '白裙', 'T恤', '亚麻马甲'];
  for (const kw of keywords) {
    if (look.description.includes(kw)) return kw;
  }
  return '衣摆';
}

function getSceneBoundary(scene: Scene): string {
  const keywords = ['铁道口栏杆', '铁道口', '斑马线', '电线杆', '铁丝网', '天台边缘', '贩卖机', '绣球花丛', '花道', '花丛', '木质长椅', '石阶', '防波堤', '堤坝', '布帘', '玻璃窗', '路沿', '庭院墙角', '白墙', '街道', '珊瑚沙滩', '石墙', '草坡', '田野'];
  for (const kw of keywords) {
    if (scene.description.includes(kw)) return kw;
  }
  return scene.name;
}

function getSceneBackground(scene: Scene): string {
  const keywords = ['蔚蓝大海', '大海', '海面', '蓝天白云', '天空', '城市远处', '街道远处', '街道', '树冠漏光', '树影', '树冠', '窄巷', '花道远处', '绿意', '留白', '沙滩', '悬崖', '日出峰'];
  for (const kw of keywords) {
    if (scene.description.includes(kw)) return kw;
  }
  return '远处'; 
}

function getSceneLight(scene: Scene): string {
  const desc = scene.description || '';
  if (desc.includes('阳光') || desc.includes('晴') || desc.includes('蓝天') || desc.includes('大海') || desc.includes('漏光')) return '阳光';
  if (desc.includes('微光') || desc.includes('灯光') || desc.includes('路灯') || desc.includes('夜')) return '路灯微光';
  if (desc.includes('窗') || desc.includes('室内')) return '侧窗柔光';
  return '自然光';
}

function extractPropCoreName(propName: string): string {
  if (propName.includes('猫')) return '猫咪';
  if (propName.includes('香') || propName.includes('青烟')) return '线香';
  if (propName.includes('椅')) return '椅子';
  if (propName.includes('布巾')) return '布巾';
  if (propName.includes('杯') || propName.includes('水特') || propName.includes('汽水')) return '杯子/饮品';
  if (propName.includes('书') || propName.includes('杂志')) return '杂志/书';
  if (propName.includes('伞') || propName.includes('扇')) return '伞/扇';
  if (propName.includes('花') || propName.includes('树枝') || propName.includes('莲蓬') || propName.includes('芦苇') || propName.includes('蒲苇')) return '植物/花束';
  if (propName.includes('相机')) return '相机';
  if (propName.includes('自行车')) return '自行车';
  if (propName.includes('西瓜')) return '西瓜';
  if (propName.includes('冰棍')) return '冰棍';
  if (propName.includes('耳机')) return '耳机';
  if (propName.includes('泡泡')) return '泡泡';
  if (propName.includes('烟花') || propName.includes('仙女棒')) return '仙女棒';
  if (propName.includes('金鱼')) return '金鱼袋';
  return '道具';
}

function buildRelationLine2(prop: Prop | null, isSecondary: boolean = false): string {
  if (!prop) {
    return '双手轻放在身前，低头看向脚边，嘴唇轻放松';
  }
  
  const propName = extractPropCoreName(prop.name);
  let verb = '手拿';
  let action = '';
  
  let cleanName = prop.name
    .replace('一把标志性的日式', '')
    .replace('一本厚厚的日文文艺书或', '')
    .replace('《POPEYE》《FUDGE》外文', '')
    .replace('一个极具胶片感的', '')
    .replace('一台挂在脖子上或拿在手里的银色复古老式', '')
    .replace('一辆带有车筐的复古日式通勤', '')
    .replace('一束用牛皮纸简单包裹的纯白', '')
    .replace('一根吹泡泡的透明', '')
    .replace('一瓶透明玻璃瓶装的', '');

  if (propName === '雨伞' || propName === '伞/扇') {
    verb = '手拿'; action = '低头看向手中道具';
  } else if (propName === '植物/花束') {
    verb = '手轻触'; action = '视线落在植物边缘';
  } else if (propName === '相机') {
    verb = '手举'; action = '侧头看向取景器方向';
  } else if (propName === '西瓜' || propName === '冰棍') {
    verb = '手捧'; action = '正咬一口，低头专注手上动作';
  } else if (propName === '杂志/书') {
    verb = '手翻开'; action = '低头看向书页';
  } else if (propName === '耳机') {
    verb = '手轻碰挂在脖子上的'; action = '低头看向耳机线';
  } else if (propName === '杯子/饮品') {
    verb = '双手捧着'; action = '低头看向水面或杯沿';
  } else if (propName === '泡泡') {
    verb = '手拿'; action = '泡泡漫天飞舞，低头看向泡泡管';
    cleanName = '塑料管正在吹泡泡';
  } else if (propName === '自行车') {
    verb = '手扶'; action = '低头看向车筐方向';
  } else if (propName === '猫咪') {
    verb = '轻轻抚摸'; action = '低头注视小猫';
  } else if (propName === '线香' || propName === '仙女棒') {
    verb = '静静看'; action = '视线跟随光影或烟雾';
  } else if (propName === '椅子') {
    verb = '手扶着'; action = '身体轻靠，视线偏开';
  } else if (propName === '布巾') {
    verb = '手轻捏'; action = '低头看向布料边缘';
  } else if (propName === '金鱼袋') {
    verb = '双手提着'; action = '低头看向水里游动的金鱼';
  }

  if (isSecondary && propName === '相机') {
    action = '对准背景盲拍，侧头看向取景器';
  }

  return `${verb}${cleanName}，${action}，嘴唇轻放松`;
}

function getEndingLine(style: StyleData, light: string, bg: string, scene?: Scene): string {
  if (style.id === '01') {
    return `极近景正面特写，灿烂笑容眼角弯弯，${light}落在脸上，发丝被风带起，背景虚化为${bg}`;
  } else if (style.id === '02') {
    return `极近景正面特写，灿烂笑容眼角弯弯，${light}落在脸上，海风吹乱碎发，背景虚化为${bg}`;
  } else if (style.id === '03') {
    return `极近景半侧脸特写，视线垂落，神态极致克制松弛，${light}落在脸侧勾勒出清晰的明暗颌骨，无情绪，背景深邃融入暗部`;
  } else if (style.id === '08' && scene?.visualMode === 'snapshot') {
    return `极近景正面特写，灿烂开心的露齿大笑，零修图真实质感，${light}直射在脸上导致轻微过曝，背景虚化为${bg}`;
  }
  return `极近景正面特写，自然微笑着，${light}落在脸上，背景虚化为${bg}`;
}

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getDynamicPose(styleId: string, type: 'motion' | 'low_angle' | 'close_up' | 'high_angle' | 'peeping' | 'over_shoulder' | 'full_body'): string {
  const pools: Record<string, Record<string, string[]>> = {
    '01': {
      motion: ['步伐轻快地走过', '小步轻快地向前迈进', '正在轻微地转圈摇晃裙摆', '像是在漫步，回头看了一眼'],
      low_angle: ['微微前倾看向镜头方向', '单手半遮着阳光看向远方', '闭着眼睛感受微风', '抬手理了理头发，眼神明亮'],
      close_up: ['眼神带有初恋般的清澈感，微微偏头', '眼底含笑，嘴唇轻松微张', '眼神发亮，充满好奇地看着画面外', '轻轻咬了一下下唇，带有俏皮感'],
      high_angle: ['随意地半靠在角落，抬头看向天空', '双腿放松地微屈，低头正玩着手指', '像是在角落里发呆，松弛天然', '坐在高低差的台阶或地面上，看着侧边'],
      peeping: ['像是在寻找什么东西，眼神左右看', '正无忧无虑地低头轻笑', '对着空气发呆，神态放松', '像在等人，轻轻踢着脚边的东西'],
      over_shoulder: ['身体微微向后转，回眸带来一丝灵动', '肩膀放松下沉，双手自然在身侧轻摆', '似乎刚听到呼唤，正准备转身'],
      full_body: ['双脚轻快地分开站立，身体微微倾向一侧', '一条腿微曲，脚尖点地，姿态活泼', '正轻盈地向前迈出一步', '身体轻倚靠在旁边的环境上，单手叉腰']
    },
    '02': {
      motion: ['漫无目的地向前走去，背影孤独', '双手插兜走在路上', '正大步流星但漫不经心地走过', '走走停停，步伐带有沉重感或迷茫'],
      low_angle: ['视线垂落，带有强烈的清冷倔强感', '闭眼感受海风，面无表情', '眼神放空向下看，不带明显的喜怒', '下巴微抬，眼神里有青春的疏离感'],
      close_up: ['眼神清冷而深邃，直视镜头带来距离感', '半垂着眼睑，神态带着一点点厌世', '风吹乱了碎发扫过眼睛，眼神倔强', '嘴唇微抿，有一种不愿诉说的情绪'],
      high_angle: ['整个人颓废地蹲坐着，头埋在臂弯里或低垂', '无力地靠在支撑物上，失去重心', '像是在角落避风，身体轻微蜷缩', '盘腿或随意坐在地上，目光越过画面边缘'],
      peeping: ['眼神正看向海平线或极远的地方', '如同一个孤独的流浪者在发呆', '背对着我们，只能看到风中凌乱的发丝', '眼神没有焦点地看着虚空中'],
      over_shoulder: ['双手抱臂，背影显得有些孤傲', '单肩微微塌下，重心有一点失衡的破碎感', '只是静静地站着，背影透出疏离'],
      full_body: ['双脚并拢站得笔直，但在风中略显孤独', '身体重心全在一侧腿上，姿态慵懒而倔强', '背对着镜头走出两步后，微微侧过半个身位', '迎风站立，躯干保持着一种清冷的张力']
    },
    '03': {
      motion: ['极其缓慢地度步，仿佛时间静止', '走动间毫无局促感，身姿挺拔且克制', '轻柔地走过，如同不愿打扰室内的宁静', '带着某种仪式感般安静地停步'],
      low_angle: ['视线完全垂下，眼观鼻鼻观心，极度内敛', '脸部微微偏转，用轮廓线面对光影', '眼神深邃无波澜，仿佛老僧入定', '轻轻合眼，面部完全放松'],
      close_up: ['眼神像深潭一样平静，没有一丝社交性的表情', '唇角平直，下颌骨线条在光下极度克制', '目光落在一粒微尘上般专注且空灵', '神态有一种特有的枯槁与高级感'],
      high_angle: ['正坐或盘腿坐在低处，如同在冥想', '上半身绝对放松地前倾，视线落在木地板上', '静止如同雕像，与周围的老旧器物融为一体', '身体重心稳稳扎在地上，姿态极具秩序感'],
      peeping: ['融入了昏暗的背景中，只有一截轮廓', '在光影的边缘静默，不发一语', '像古典画作中的人物一样沉静', '低头沉思，完全沉浸在自己的世界里'],
      over_shoulder: ['背脊挺直，但肩膀线条柔和，极为从容', '带着隐士般的淡然，背对镜头不为所动', '站姿有极强的雕塑感和稳定感'],
      full_body: ['极致安定的站立姿态，双臂自然垂落，如同一尊雕塑', '稳稳立于地面上，肩颈完全放松，展现极强的秩序感', '安静地端坐在空间内，姿态极具对称的美感', '侧身站立，留给镜头一个修长克制的极简剪影']
    },
    '08_snapshot': {
      motion: ['步伐轻盈地走过，双手背在身后', '微侧着身子，像是在倾听画外音', '正随意地漫步，双臂自然垂在身侧', '身体微微前倾，带着轻盈的动态感'],
      low_angle: ['低头看向镜头，露出清爽自然的笑容', '发丝被海风吹乱，单手扶着被风吹跑的头发', '随性地单手遮阳，眼神明亮开心', '表情极度自然，带着温柔的笑意'],
      close_up: ['灿烂自然的露齿笑，眼角弯弯', '表情生动，像是在和熟人日常聊天', '非常真实的喜悦瞬间，完全没有摆拍感', '鼻翼微皱，笑得毫无防备'],
      high_angle: ['十分随意地坐在地上，双手抱住膝盖', '几乎要躺下的放松姿势，双手撑在身后', '毫无形象包袱地蹲着，双手交叠', '以一种极其舒服随性的姿态坐着，十分惬意'],
      peeping: ['正在和看不见的朋友随性互动，笑颜如花', '完全没注意到镜头，手部动作克制放松', '一边走路一边回头，手臂自然摆动', '正专注于某一事物，面带明媚的微笑'],
      over_shoulder: ['转头回望的同时露出明媚的笑容', '极为放松的肩颈线条，甚至有些随意的歪斜', '回头开玩笑，双手乖巧地放在身前'],
      full_body: ['双腿随意站立，单手插兜，毫无模特感', '以一种极其日常的游客姿态站立，双手交握在身前', '双手背在身后，笑得极其灿烂', '不顾构图的随性站姿，完全融入度假氛围']
    }
  };

  if (styleId.endsWith('_snapshot')) {
    styleId = '08_snapshot';
  }

  const pool = pools[styleId] || pools['01'];
  const options = pool[type] || pools['01'][type];
  return getRandomItem(options);
}

function getOutfitAwareHandAction(look: Look, boundary: string, isSnapshot?: boolean): string {
  const actions: string[] = [];
  
  // 1. Hand props or bags
  if (look.carry) {
    actions.push(`手自然地抓着${look.carry}的背带`, `单手拎着${look.carry}`);
  }
  
  // 2. Boundary interactions
  if (boundary.includes('栏杆') || boundary.includes('墙') || boundary.includes('铁网') || boundary.includes('窗')) {
    actions.push(`单手闲散地搭在旁边的${boundary}上`, `指尖漫不经心地划过面前的${boundary}`);
  }
  
  // 3. Add snapshot dynamic poses to the pool (if applicable)
  if (isSnapshot) {
    actions.push(
      '单手自然地撩了一下耳边的碎发',
      '两手随意地交叠在身前或兜肚',
      '单手随意地叉腰，姿态活泼',
      '双手背在身后，像是在轻松散步',
      '一只手插进裤兜，另一只手自然垂下',
      '单手举起像是在开心地打招呼',
      '随意地将手搭在脖颈侧边'
    );
  } else {
    // 4. Fallback default poses for non-snapshot
    actions.push(
      '双手插进口袋中，肩膀微耸',
      '单手不经意地抬起理了理耳边的发丝',
      '手指交叠在身前，姿态闲散',
      '单手手臂随意地撑在身侧'
    );
  }
  
  return getRandomItem(actions);
}

/**
 * Generate shot list using dynamic narrative arc
 */
function generateShotList(
  style: StyleData,
  look: Look,
  scene: Scene,
  props: Prop[],
  N: number
): Array<{ title: string; framing: string; line2: string; description: string }> {
  const boundary = getSceneBoundary(scene);
  const bg = getSceneBackground(scene);
  const garment = getLookGarment(look);
  const light = getSceneLight(scene);
  const prop1 = props.length > 0 ? props[0] : null;
  const prop2 = props.length > 1 ? props[1] : (props.length > 0 ? props[0] : null);
  const hasWind = style.id !== '03';
  const isSnapshot = scene.visualMode === 'snapshot';
  const poseStyleId = isSnapshot ? `${style.id}_snapshot` : style.id;
  const framingOverride = isSnapshot && style.snapshotOverrides?.framingOverride ? `构图注意：${style.snapshotOverrides.framingOverride}` : '';
  const closeupOverride = isSnapshot && style.snapshotOverrides?.closeupOverride ? `特写注意：${style.snapshotOverrides.closeupOverride}` : '';

  const arc10 = [
    { 
      role: '开场', framing: '大广角/远景', 
      title: '环境全景',
      desc: '极宽阔视野，人在画面中极小',
      line2: `${framingOverride}35mm大广角远景（35mm wide-angle），${boundary}和${bg}占据大面积留白，人物在画面边缘占比极小，${garment}${hasWind ? '被风轻带起' : '在光影中显出质感'}${look.feet ? `，穿${look.feet}` : ''}`
    },
    { 
      role: '抓拍', framing: '中景抓拍', 
      title: '动感抓拍',
      desc: '带有不经意的动态感与行进感',
      line2: `${framingOverride}50mm标准镜头抓拍视角，经过${boundary}，${getDynamicPose(poseStyleId, 'motion')}，${hasWind ? '风吹起衣摆，画面带有极轻微的动感模糊' : '光线勾勒出衣物走动时的动态感'}`
    },
    { 
      role: '仰拍', framing: '低角度仰拍', 
      title: '仰拍半身',
      desc: '利用天空或高点做背景，压低视平线',
      line2: `${framingOverride}摄影师从低角度仰拍（Low angle shot），留出大量上方空间，${garment}在逆光或侧逆光里有极强的透光层次，人物${getDynamicPose(poseStyleId, 'low_angle')}`
    },
    { 
      role: '关系1', framing: '过肩/半身', 
      title: prop1 ? `道具·${extractPropCoreName(prop1.name)}` : '过肩半身',
      desc: '与主道具互动或背影过肩',
      line2: prop1 
        ? `${framingOverride}${buildRelationLine2(prop1)}` 
        : `${framingOverride}从人物侧后方过肩拍摄（Over-the-shoulder），${getOutfitAwareHandAction(look, boundary, isSnapshot)}，${getDynamicPose(poseStyleId, 'over_shoulder')}`
    },
    { 
      role: '特写', framing: '极近景', 
      title: '脸部特写',
      desc: '五官特征与光影对撞',
      line2: `${closeupOverride}85mm长焦镜头（85mm telephoto, strong bokeh），脸侧到肩颈，${hasWind ? '轻风吹过' : '在漫射光下'}刚转头停住，${light}明确落在脸庞形成明暗交界立体感，${getDynamicPose(poseStyleId, 'close_up')}`
    },
    { 
      role: '全身', framing: '全身人像', 
      title: '完整穿搭',
      desc: '展现Outfit与环境的立面关系',
      line2: `${framingOverride}标准全身人像构图（Full-body portrait），机位平视，展现完整身型比例，${look.feet ? `重点露出${look.feet}，` : ''}${garment}整体轮廓清晰，人物${getDynamicPose(poseStyleId, 'full_body')}`
    },
    { 
      role: '俯拍', framing: '极度偏置俯拍', 
      title: '极度留白视角',
      desc: '高角度往下拍，破坏性排版留白',
      line2: `${framingOverride}极度偏置的留白构图（Extreme negative space），摄影师从高处往下俯拍（High-angle shot），人物被挤压在下方${boundary}的角落，${getDynamicPose(poseStyleId, 'high_angle')}`
    },
    { 
      role: '窥视', framing: '前景极度虚化', 
      title: '深景深窥视',
      desc: '利用环境产生虚化遮挡',
      line2: `${framingOverride}135mm长焦镜头躲在暗处，利用${boundary}产生强烈的虚化前景遮挡（Foreground bokeh），透过缝隙看过去，人物${getDynamicPose(poseStyleId, 'peeping')}`
    },
    { 
      role: '关系2', framing: '中近景', 
      title: prop2 ? `道具·${extractPropCoreName(prop2.name)}` : '肢体语言',
      desc: '与副道具互动或细腻动作',
      line2: prop2 && props.length > 1 
        ? `${framingOverride}${buildRelationLine2(prop2, true)}` 
        : `${framingOverride}中近景，${getOutfitAwareHandAction(look, boundary, isSnapshot)}，${hasWind ? '微风吹起碎发，' : ''}手背轻触脸庞，眼神静静看向${bg}方向，${getDynamicPose(poseStyleId, 'close_up')}`
    },
    { 
      role: '结束', framing: '极近景定格', 
      title: '视觉终点',
      desc: '情绪收束，高光时刻',
      line2: getEndingLine(style, light, bg, scene)
    }
  ];

  // Map requested N to the 10-shot arc indices
  const indicesMap: Record<number, number[]> = {
    3: [0, 4, 9],
    4: [0, 1, 4, 9],
    5: [0, 1, 3, 4, 9],
    6: [0, 1, 2, 3, 4, 9],
    7: [0, 1, 2, 3, 4, 7, 9],
    8: [0, 1, 2, 3, 4, 6, 7, 9],
    9: [0, 1, 2, 3, 4, 5, 7, 8, 9],
    10: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  };

  const selectedIndices = indicesMap[Math.max(3, Math.min(10, N))];
  
  return selectedIndices.map(idx => {
    const shot = arc10[idx];
    return {
      title: shot.title,
      framing: shot.framing,
      line2: shot.line2,
      description: shot.desc
    };
  });
}
