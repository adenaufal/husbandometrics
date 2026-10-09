import type { SupportedLanguage } from '../../lib/i18n';
import { MetricSourceId, SourceType, TimePeriod, Trend } from '../../types';

/**
 * Copy that only the Select design uses. Anything the shared dictionary already
 * says (t('notMeasured'), t('retry'), ...) is read from there instead, so the
 * two never drift apart.
 */

interface TileLabelParts {
  rank: number;
  name: string;
  franchise: string;
  score: string;
  measured: number;
  total: number;
  trend: Trend;
}

export interface SelectCopy {
  roster: string;
  rosterHelp: string;
  stage: string;
  intro: (count: number) => string;
  shown: (count: number, total: number) => string;
  showResults: (count: number) => string;
  bandTop: (size: number) => string;
  bandRange: (from: number, to: number) => string;
  types: Record<SourceType, string>;
  typeGroup: string;
  periods: Record<TimePeriod, { short: string; long: string }>;
  filters: string;
  searchShort: string;
  searchHint: string;
  clearSearch: string;
  scoreFrom: string;
  scoreTo: string;
  no: string;
  ofBoard: (size: number) => string;
  selected: string;
  preview: string;
  sources: (measured: number, total: number) => string;
  measuredBy: (names: string, measured: number, total: number) => string;
  units: Record<MetricSourceId, string>;
  /** The unit for a reading of exactly one, where the language inflects it. */
  unitOne: Record<MetricSourceId, string>;
  source: string;
  reading: string;
  weight: string;
  score: string;
  weightHint: string;
  readingOf: (date: string) => string;
  periodAverage: (period: string, readings: number) => string;
  weightedMean: (measured: number) => string;
  publishedTotal: string;
  notCatalogued: string;
  notCataloguedShort: string;
  excludedShort: string;
  sharedScale: string;
  peak: (count: string, holder: string | null) => string;
  lastWeek: (rank: number) => string;
  returning: string;
  isNew: string;
  sinceReading: (date: string) => string;
  readings: string;
  readingsSummary: (from: string, to: string, low: string, high: string) => string;
  scale: (low: number, high: number) => string;
  malMarker: string;
  malNote: (date: string) => string;
  low: string;
  high: string;
  keysHelp: string;
  keysMove: string;
  keysSelect: string;
  previous: string;
  next: string;
  noMatchTitle: string;
  noMatchBody: string;
  stageEmptyTitle: string;
  stageEmptyBody: string;
  tileLabel: (parts: TileLabelParts) => string;
  noPortrait: string;
  methodologySources: string;
  methodologyScoring: string;
  methodologyRoster: string;
  methodologyMovement: string;
  methodologyPeaks: string;
  formula: string;
  peakHeldBy: (holder: string | null) => string;
}

const en: SelectCopy = {
  roster: 'Roster',
  rosterHelp: 'Arrow keys move through the roster. Enter selects.',
  stage: 'Selected character',
  intro: (count) => `${count} male characters, ranked by measured fandom activity.`,
  shown: (count, total) => `${count} of ${total} shown`,
  showResults: (count) => `Show ${count} character${count === 1 ? '' : 's'}`,
  bandTop: (size) => `Top ${size}`,
  bandRange: (from, to) => `${from} — ${to}`,
  types: {
    [SourceType.ALL]: 'All',
    [SourceType.ANIME]: 'Anime',
    [SourceType.MANGA]: 'Manga',
    [SourceType.GAME]: 'Game',
  },
  typeGroup: 'Type',
  periods: {
    [TimePeriod.WEEK]: { short: 'W', long: 'Latest reading' },
    [TimePeriod.MONTH]: { short: 'M', long: 'Month average' },
    [TimePeriod.YEAR]: { short: 'Y', long: 'Year average' },
  },
  filters: 'Filters',
  searchShort: 'Search',
  searchHint: 'Name or franchise',
  clearSearch: 'Clear search',
  scoreFrom: 'Minimum score',
  scoreTo: 'Maximum score',
  no: 'No.',
  ofBoard: (size) => `of ${size}`,
  selected: 'Selected',
  preview: 'Preview',
  sources: (measured, total) => `${measured}/${total} sources`,
  measuredBy: (names, measured, total) => `Measured by ${names}: ${measured} of ${total} sources`,
  units: { anilist: 'favourites', mal: 'favorites', ao3: 'works', danbooru: 'posts' },
  unitOne: { anilist: 'favourite', mal: 'favorite', ao3: 'work', danbooru: 'post' },
  source: 'Source',
  reading: 'Reading',
  weight: 'Weight',
  score: 'Score',
  weightHint: 'Weights renormalise across the sources that returned a reading.',
  readingOf: (date) => `Reading of ${date}`,
  periodAverage: (period, readings) =>
    `${period} average of ${readings} reading${readings === 1 ? '' : 's'}`,
  weightedMean: (measured) => `weighted mean of ${measured} measured`,
  publishedTotal: 'Published total',
  notCatalogued: 'AniList and MyAnimeList catalogue anime and manga only, so they cannot measure a game character.',
  notCataloguedShort: 'anime and manga only',
  excludedShort: 'excluded, not zero',
  sharedScale: 'Shared scale',
  peak: (count, holder) =>
    holder ? `Scored against the peak of ${count}, held by ${holder}` : `Scored against the peak of ${count}`,
  lastWeek: (rank) => `Last week No. ${rank}`,
  returning: 'Back on the board',
  isNew: 'New this week',
  sinceReading: (date) => `since ${date}`,
  readings: 'Readings',
  readingsSummary: (from, to, low, high) => `Readings from ${from} to ${to}. Low ${low}, high ${high}.`,
  scale: (low, high) => `Shared scale ${low}–${high}`,
  malMarker: 'MAL',
  malNote: (date) => `MyAnimeList first read on ${date}; totals before it average three sources.`,
  low: 'low',
  high: 'high',
  keysHelp: 'Arrow keys move, Enter selects.',
  keysMove: 'move',
  keysSelect: 'select',
  previous: 'Previous',
  next: 'Next',
  noMatchTitle: 'No one matches',
  noMatchBody: 'Nothing on the board fits this search and these filters.',
  stageEmptyTitle: 'No one to show',
  stageEmptyBody: 'Clear the search or filters to bring the roster back.',
  tileLabel: ({ rank, name, franchise, score, measured, total, trend }) =>
    `No. ${rank} ${name}, ${franchise}, score ${score}, measured by ${measured} of ${total} sources${
      trend === Trend.RISING ? ', rising' : trend === Trend.FALLING ? ', falling' : ''
    }`,
  noPortrait: 'No portrait on AniList',
  methodologySources: 'Sources',
  methodologyScoring: 'Scoring',
  methodologyRoster: 'Who is on the board',
  methodologyMovement: 'Movement',
  methodologyPeaks: 'Current peaks',
  formula: 'score = 100 × log(1 + reading) ÷ log(1 + peak)',
  peakHeldBy: (holder) => (holder ? holder : 'a character not on the board'),
};

const jp: SelectCopy = {
  roster: 'キャラクター一覧',
  rosterHelp: '矢印キーで移動、Enter で決定。',
  stage: '選択中のキャラクター',
  intro: (count) => `実測したファン活動量による男性キャラクター${count}人の順位。`,
  shown: (count, total) => `${total}人中 ${count}人を表示`,
  showResults: (count) => `${count}人を表示`,
  bandTop: (size) => `トップ${size}`,
  bandRange: (from, to) => `${from}位 — ${to}位`,
  types: {
    [SourceType.ALL]: 'すべて',
    [SourceType.ANIME]: 'アニメ',
    [SourceType.MANGA]: 'マンガ',
    [SourceType.GAME]: 'ゲーム',
  },
  typeGroup: '種類',
  periods: {
    [TimePeriod.WEEK]: { short: '週', long: '最新の計測' },
    [TimePeriod.MONTH]: { short: '月', long: '月平均' },
    [TimePeriod.YEAR]: { short: '年', long: '年平均' },
  },
  filters: '絞り込み',
  searchShort: '検索',
  searchHint: '名前・作品名',
  clearSearch: '検索をクリア',
  scoreFrom: 'スコア下限',
  scoreTo: 'スコア上限',
  no: 'No.',
  ofBoard: (size) => `／${size}`,
  selected: '選択中',
  preview: 'プレビュー',
  sources: (measured, total) => `${measured}/${total} 情報源`,
  measuredBy: (names, measured, total) => `計測元 ${names}（${total}つ中${measured}つ）`,
  units: { anilist: 'お気に入り', mal: 'お気に入り', ao3: '作品', danbooru: '投稿' },
  unitOne: { anilist: 'お気に入り', mal: 'お気に入り', ao3: '作品', danbooru: '投稿' },
  source: '情報源',
  reading: '実数',
  weight: '重み',
  score: 'スコア',
  weightHint: '重みは計測できた情報源だけで按分し直しています。',
  readingOf: (date) => `${date} の計測値`,
  periodAverage: (period, readings) => `${period} の平均（${readings}回の計測）`,
  weightedMean: (measured) => `計測できた${measured}つの加重平均`,
  publishedTotal: '公表スコア',
  notCatalogued: 'AniList と MyAnimeList はアニメとマンガのみを扱うため、ゲームのキャラクターは計測できません。',
  notCataloguedShort: 'アニメ・マンガのみ対象',
  excludedShort: '0点扱いせず除外',
  sharedScale: '共通目盛り',
  peak: (count, holder) =>
    holder ? `最高値 ${count}（${holder}）を基準に算出` : `最高値 ${count} を基準に算出`,
  lastWeek: (rank) => `先週 ${rank}位`,
  returning: 'ランキングに復帰',
  isNew: '今週初登場',
  sinceReading: (date) => `${date} 比`,
  readings: '計測推移',
  readingsSummary: (from, to, low, high) => `${from}〜${to} の計測値。最低 ${low}、最高 ${high}。`,
  scale: (low, high) => `共通目盛り ${low}–${high}`,
  malMarker: 'MAL',
  malNote: (date) => `MyAnimeList は ${date} から計測。それ以前の合計は3つの情報源の平均です。`,
  low: '最低',
  high: '最高',
  keysHelp: '矢印キーで移動、Enter で決定。',
  keysMove: '移動',
  keysSelect: '決定',
  previous: '前へ',
  next: '次へ',
  noMatchTitle: '該当するキャラクターがいません',
  noMatchBody: 'この検索と絞り込み条件に一致するキャラクターはいません。',
  stageEmptyTitle: '表示できるキャラクターがいません',
  stageEmptyBody: '検索や絞り込みを解除すると一覧に戻ります。',
  tileLabel: ({ rank, name, franchise, score, measured, total, trend }) =>
    `${rank}位 ${name}、${franchise}、スコア ${score}、${total}つ中${measured}つの情報源で計測${
      trend === Trend.RISING ? '、上昇' : trend === Trend.FALLING ? '、下降' : ''
    }`,
  noPortrait: 'AniList に画像なし',
  methodologySources: '情報源',
  methodologyScoring: 'スコアの算出',
  methodologyRoster: '対象キャラクター',
  methodologyMovement: '順位の変動',
  methodologyPeaks: '現在の最高値',
  formula: 'スコア = 100 × log(1 + 実数) ÷ log(1 + 最高値)',
  peakHeldBy: (holder) => (holder ? holder : 'ランキング外のキャラクター'),
};

const kr: SelectCopy = {
  roster: '캐릭터 목록',
  rosterHelp: '방향키로 이동하고 Enter로 선택합니다.',
  stage: '선택한 캐릭터',
  intro: (count) => `측정된 팬덤 활동량으로 순위를 매긴 남성 캐릭터 ${count}명.`,
  shown: (count, total) => `${total}명 중 ${count}명 표시`,
  showResults: (count) => `${count}명 보기`,
  bandTop: (size) => `상위 ${size}`,
  bandRange: (from, to) => `${from}위 — ${to}위`,
  types: {
    [SourceType.ALL]: '전체',
    [SourceType.ANIME]: '애니',
    [SourceType.MANGA]: '만화',
    [SourceType.GAME]: '게임',
  },
  typeGroup: '유형',
  periods: {
    [TimePeriod.WEEK]: { short: '주', long: '최신 측정' },
    [TimePeriod.MONTH]: { short: '월', long: '월 평균' },
    [TimePeriod.YEAR]: { short: '년', long: '연 평균' },
  },
  filters: '필터',
  searchShort: '검색',
  searchHint: '이름 또는 작품',
  clearSearch: '검색어 지우기',
  scoreFrom: '최소 점수',
  scoreTo: '최대 점수',
  no: 'No.',
  ofBoard: (size) => `/ ${size}`,
  selected: '선택됨',
  preview: '미리보기',
  sources: (measured, total) => `${measured}/${total} 출처`,
  measuredBy: (names, measured, total) => `측정 출처 ${names} (${total}곳 중 ${measured}곳)`,
  units: { anilist: '즐겨찾기', mal: '즐겨찾기', ao3: '작품', danbooru: '게시물' },
  unitOne: { anilist: '즐겨찾기', mal: '즐겨찾기', ao3: '작품', danbooru: '게시물' },
  source: '출처',
  reading: '실측값',
  weight: '가중치',
  score: '점수',
  weightHint: '가중치는 측정된 출처만으로 다시 나눕니다.',
  readingOf: (date) => `${date} 측정값`,
  periodAverage: (period, readings) => `${period} 평균 (측정 ${readings}회)`,
  weightedMean: (measured) => `측정된 ${measured}곳의 가중 평균`,
  publishedTotal: '공표 점수',
  notCatalogued: 'AniList와 MyAnimeList는 애니메이션과 만화만 다루므로 게임 캐릭터는 측정할 수 없습니다.',
  notCataloguedShort: '애니·만화만 수록',
  excludedShort: '0점 처리 없이 제외',
  sharedScale: '공통 눈금',
  peak: (count, holder) => (holder ? `최고값 ${count}(${holder}) 기준` : `최고값 ${count} 기준`),
  lastWeek: (rank) => `지난주 ${rank}위`,
  returning: '순위 복귀',
  isNew: '이번 주 신규',
  sinceReading: (date) => `${date} 대비`,
  readings: '측정 추이',
  readingsSummary: (from, to, low, high) => `${from}부터 ${to}까지의 측정값. 최저 ${low}, 최고 ${high}.`,
  scale: (low, high) => `공통 눈금 ${low}–${high}`,
  malMarker: 'MAL',
  malNote: (date) => `MyAnimeList는 ${date}부터 측정했습니다. 그 이전 총점은 세 출처의 평균입니다.`,
  low: '최저',
  high: '최고',
  keysHelp: '방향키로 이동하고 Enter로 선택합니다.',
  keysMove: '이동',
  keysSelect: '선택',
  previous: '이전',
  next: '다음',
  noMatchTitle: '일치하는 캐릭터가 없습니다',
  noMatchBody: '이 검색어와 필터에 맞는 캐릭터가 없습니다.',
  stageEmptyTitle: '표시할 캐릭터가 없습니다',
  stageEmptyBody: '검색어나 필터를 해제하면 목록이 돌아옵니다.',
  tileLabel: ({ rank, name, franchise, score, measured, total, trend }) =>
    `${rank}위 ${name}, ${franchise}, 점수 ${score}, 출처 ${total}곳 중 ${measured}곳에서 측정${
      trend === Trend.RISING ? ', 상승' : trend === Trend.FALLING ? ', 하락' : ''
    }`,
  noPortrait: 'AniList 이미지 없음',
  methodologySources: '출처',
  methodologyScoring: '점수 산출',
  methodologyRoster: '순위 대상',
  methodologyMovement: '순위 변동',
  methodologyPeaks: '현재 최고값',
  formula: '점수 = 100 × log(1 + 실측값) ÷ log(1 + 최고값)',
  peakHeldBy: (holder) => (holder ? holder : '순위표 밖의 캐릭터'),
};

const cn: SelectCopy = {
  roster: '角色列表',
  rosterHelp: '方向键移动，Enter 选择。',
  stage: '当前角色',
  intro: (count) => `${count} 位男性角色，按实测的粉丝活跃度排名。`,
  shown: (count, total) => `显示 ${count} / ${total} 位`,
  showResults: (count) => `显示 ${count} 位角色`,
  bandTop: (size) => `前 ${size}`,
  bandRange: (from, to) => `${from} — ${to} 名`,
  types: {
    [SourceType.ALL]: '全部',
    [SourceType.ANIME]: '动画',
    [SourceType.MANGA]: '漫画',
    [SourceType.GAME]: '游戏',
  },
  typeGroup: '类型',
  periods: {
    [TimePeriod.WEEK]: { short: '周', long: '最新读数' },
    [TimePeriod.MONTH]: { short: '月', long: '月平均' },
    [TimePeriod.YEAR]: { short: '年', long: '年平均' },
  },
  filters: '筛选',
  searchShort: '搜索',
  searchHint: '名字或作品',
  clearSearch: '清除搜索',
  scoreFrom: '最低分',
  scoreTo: '最高分',
  no: 'No.',
  ofBoard: (size) => `/ ${size}`,
  selected: '已选择',
  preview: '预览',
  sources: (measured, total) => `${measured}/${total} 数据源`,
  measuredBy: (names, measured, total) => `测量来源 ${names}（${total} 个中 ${measured} 个）`,
  units: { anilist: '收藏', mal: '收藏', ao3: '作品', danbooru: '帖子' },
  unitOne: { anilist: '收藏', mal: '收藏', ao3: '作品', danbooru: '帖子' },
  source: '数据源',
  reading: '实测值',
  weight: '权重',
  score: '分数',
  weightHint: '权重只在有读数的数据源之间重新分配。',
  readingOf: (date) => `${date} 的读数`,
  periodAverage: (period, readings) => `${period} 平均（${readings} 次读数）`,
  weightedMean: (measured) => `${measured} 个有读数来源的加权平均`,
  publishedTotal: '公布分数',
  notCatalogued: 'AniList 与 MyAnimeList 只收录动画和漫画，因此无法测量游戏角色。',
  notCataloguedShort: '仅收录动画与漫画',
  excludedShort: '不计为零，已排除',
  sharedScale: '统一刻度',
  peak: (count, holder) => (holder ? `以最高值 ${count}（${holder}）为基准` : `以最高值 ${count} 为基准`),
  lastWeek: (rank) => `上周第 ${rank} 名`,
  returning: '重回榜单',
  isNew: '本周新上榜',
  sinceReading: (date) => `较 ${date}`,
  readings: '读数走势',
  readingsSummary: (from, to, low, high) => `${from} 至 ${to} 的读数。最低 ${low}，最高 ${high}。`,
  scale: (low, high) => `统一刻度 ${low}–${high}`,
  malMarker: 'MAL',
  malNote: (date) => `MyAnimeList 自 ${date} 起读取；此前的总分为三个数据源的平均。`,
  low: '最低',
  high: '最高',
  keysHelp: '方向键移动，Enter 选择。',
  keysMove: '移动',
  keysSelect: '选择',
  previous: '上一位',
  next: '下一位',
  noMatchTitle: '没有符合条件的角色',
  noMatchBody: '没有角色符合当前搜索和筛选条件。',
  stageEmptyTitle: '没有可显示的角色',
  stageEmptyBody: '清除搜索或筛选即可恢复列表。',
  tileLabel: ({ rank, name, franchise, score, measured, total, trend }) =>
    `第 ${rank} 名 ${name}，${franchise}，分数 ${score}，${total} 个数据源中 ${measured} 个有读数${
      trend === Trend.RISING ? '，上升' : trend === Trend.FALLING ? '，下降' : ''
    }`,
  noPortrait: 'AniList 无头像',
  methodologySources: '数据源',
  methodologyScoring: '计分',
  methodologyRoster: '收录范围',
  methodologyMovement: '排名变化',
  methodologyPeaks: '当前最高值',
  formula: '分数 = 100 × log(1 + 实测值) ÷ log(1 + 最高值)',
  peakHeldBy: (holder) => (holder ? holder : '未上榜的角色'),
};

export const SELECT_COPY: Record<SupportedLanguage, SelectCopy> = { en, jp, kr, cn };
