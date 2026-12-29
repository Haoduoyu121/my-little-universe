import type { PageKind, ProjectKind, ThemeId } from "./types";

export interface VariantDefinition {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  pages: string[];
}

export interface KindDefinition {
  id: ProjectKind;
  index: string;
  name: string;
  nameEn: string;
  short: string;
  description: string;
  longDescription: string;
  icon: string;
  defaultTitle: string;
  defaultTheme: ThemeId;
  previewCaption: string;
  variants: VariantDefinition[];
}

export const PROJECT_KINDS: KindDefinition[] = [
  {
    id: "dream-profile",
    index: "01",
    name: "梦向介绍",
    nameEn: "Dream Profile",
    short: "把「我」与「TA」写成一页档案。",
    description:
      "从一张可以分享的介绍卡，到完整的九页梦向档案，五种内容结构都可以自由增删改写。",
    longDescription:
      "梦向介绍是所有故事的起点。你可以做一页式介绍卡、完整梦向档案、关系档案、梦设档案，或给画师看的约稿资料。",
    icon: "sparkles",
    defaultTitle: "我的梦向档案",
    defaultTheme: "scrapbook",
    previewCaption: "Profile 01",
    variants: [
      {
        id: "simple",
        name: "SIMPLE PROFILE",
        nameEn: "一页式简洁介绍",
        description: "一张可以分享的梦向介绍卡，轻巧但完整。",
        pages: ["简单介绍"],
      },
      {
        id: "complete",
        name: "COMPLETE PROFILE",
        nameEn: "完整梦向档案",
        description: "从封面到 EXTRA 的完整九页梦向档案。",
        pages: [
          "COVER",
          "ABOUT ME",
          "ABOUT CHARACTER",
          "MY DREAM SELF",
          "OUR RELATIONSHIP",
          "WORLD SETTING",
          "PREFERENCES",
          "GALLERY",
          "EXTRA",
        ],
      },
      {
        id: "relationship",
        name: "RELATIONSHIP PROFILE",
        nameEn: "关系档案",
        description: "重点是「我们」：如何相遇、如何相处、如何称呼彼此。",
        pages: ["关系档案", "重要回忆"],
      },
      {
        id: "dream-self",
        name: "DREAM SELF PROFILE",
        nameEn: "梦设档案",
        description: "为你的梦设做一份有外貌、性格、背景与能力的详细档案。",
        pages: ["梦设封面", "梦设档案", "梦设相册"],
      },
      {
        id: "commission",
        name: "COMMISSION PROFILE",
        nameEn: "约稿专用资料",
        description: "外貌、身高差、服装、发色瞳色、互动偏好，一页说清。",
        pages: ["约稿封面", "约稿资料", "参考图册"],
      },
    ],
  },
  {
    id: "relationship-archive",
    index: "02",
    name: "关系档案",
    nameEn: "Relationship Archive",
    short: "把你们的相处方式，认真收进档案。",
    description:
      "OUR STORY、HOW WE LOVE、彼此眼中的对方、共同喜好和双人问答，记录一段关系的全部细节。",
    longDescription:
      "关系不只有一种定义。它可以是恋爱，也可以是陪伴、羁绊或只有你们懂的特别关系。所有答案都可以双人作答。",
    icon: "heartHandshake",
    defaultTitle: "我们的关系档案",
    defaultTheme: "romantic",
    previewCaption: "Archive 02",
    variants: [
      {
        id: "complete",
        name: "RELATIONSHIP ARCHIVE",
        nameEn: "完整关系档案",
        description: "从 OUR STORY 到双人问答，收录关系里的每个侧面。",
        pages: [
          "COVER",
          "OUR STORY",
          "HOW WE LOVE",
          "IN MY EYES",
          "IN THEIR EYES",
          "OUR FAVORITES",
          "RELATIONSHIP Q&A",
        ],
      },
    ],
  },
  {
    id: "timeline",
    index: "03",
    name: "时间线",
    nameEn: "Timeline",
    short: "现实与故事的时间，一起向前走。",
    description:
      "双时间系统记录每个事件，在垂直、横向、日历与图片瀑布流之间自由切换，并自动计算纪念日。",
    longDescription:
      "现实世界与故事世界可以拥有两套日期。设置相识日、心动日、确认日和生日，让相伴的天数自动生长。",
    icon: "gitCommitVertical",
    defaultTitle: "我们的时间线",
    defaultTheme: "editorial",
    previewCaption: "Timeline 03",
    variants: [
      {
        id: "complete",
        name: "DUAL TIMELINE",
        nameEn: "双时间线",
        description: "现实时间与故事时间并行，附纪念日里程碑。",
        pages: ["COVER", "OUR TIMELINE", "MILESTONES"],
      },
    ],
  },
  {
    id: "year-recap",
    index: "04",
    name: "年度报告",
    nameEn: "Year Recap",
    short: "把这一年，做成一本可以收藏的年度特刊。",
    description:
      "年度数字、年度回忆、时间线事件、年度奖项、关系变化与一封信，八页官方年度特刊模板。",
    longDescription:
      "选择一个年份，把这一年的心动、纪念日、梦图、写下的文字和关系里的变化，排成一本完整的年度回顾作品。",
    icon: "calendarHeart",
    defaultTitle: "年度报告",
    defaultTheme: "kawaii",
    previewCaption: "Year Recap 04",
    variants: [
      {
        id: "complete",
        name: "YEAR RECAP",
        nameEn: "八页年度特刊",
        description: "官方重点模板，八页内容可自由增删排序。",
        pages: [
          "COVER",
          "OUR YEAR IN NUMBERS",
          "OUR MEMORIES",
          "OUR TIMELINE",
          "MY FAVORITES",
          "OUR RELATIONSHIP",
          "A LETTER",
          "NEXT YEAR",
        ],
      },
    ],
  },
  {
    id: "my-year",
    index: "05",
    name: "年终总结",
    nameEn: "My Year",
    short: "这一年，关于我自己的故事。",
    description:
      "以你自己为中心，不强制涉及梦向内容。记录生活、变化、喜欢的事、遗憾和下一年的目标。",
    longDescription:
      "不是关系报告，而是你的个人年鉴。照片、文字、音乐与时间线，都可以放进这本只关于你的书。",
    icon: "sunMedium",
    defaultTitle: "我的年度总结",
    defaultTheme: "editorial",
    previewCaption: "My Year 05",
    variants: [
      {
        id: "complete",
        name: "MY YEAR",
        nameEn: "个人年终总结",
        description: "八个篇章，认真回望属于你的这一年。",
        pages: [
          "COVER",
          "MY YEAR IN NUMBERS",
          "MY FAVORITES",
          "MY DAILY LIFE",
          "MY GROWTH",
          "MY BEST MOMENTS",
          "MY REGRETS",
          "MY NEW BEGINNINGS",
          "MY NEXT YEAR",
        ],
      },
    ],
  },
  {
    id: "letters-memories",
    index: "06",
    name: "信件与纪念册",
    nameEn: "Letters & Memories",
    short: "把想说的话，写进不会被弄丢的信里。",
    description:
      "多封信件、照片、纪念日与特别回忆，搭配六种信纸样式，制作一本私人电子纪念册。",
    longDescription:
      "一封信、一组照片、一个不愿忘记的瞬间，都可以成为一本纪念册。支持多封长信与自定义落款。",
    icon: "mail",
    defaultTitle: "写给我们的信",
    defaultTheme: "romantic",
    previewCaption: "Letters 06",
    variants: [
      {
        id: "complete",
        name: "LETTERS & MEMORIES",
        nameEn: "私人纪念册",
        description: "封面、目录、信件、照片、纪念日、特别回忆与结尾。",
        pages: ["COVER", "CONTENTS", "A LETTER", "PHOTOGRAPHS", "ANNIVERSARY", "SPECIAL MEMORY", "TO BE CONTINUED"],
      },
    ],
  },
];

export const KIND_MAP: Record<ProjectKind, KindDefinition> = PROJECT_KINDS.reduce(
  (acc, kind) => {
    acc[kind.id] = kind;
    return acc;
  },
  {} as Record<ProjectKind, KindDefinition>,
);

export function getKind(kind: ProjectKind): KindDefinition {
  return KIND_MAP[kind] ?? KIND_MAP["dream-profile"];
}

export function kindLabel(kind: string): string {
  return KIND_MAP[kind as ProjectKind]?.name ?? kind;
}

export const PAGE_KIND_LABELS: Record<PageKind, string> = {
  content: "内容页",
  cover: "封面",
  timeline: "时间线",
  letter: "信件",
  index: "目录",
  gallery: "相册",
  closing: "结尾",
};

export const CATEGORY_OPTIONS = [
  "Dream Profile",
  "Relationship",
  "Timeline",
  "Year Recap",
  "My Year",
  "Letters",
  "Original",
  "Commission",
  "Other",
];
