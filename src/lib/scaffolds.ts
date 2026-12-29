import type { Anniversary, BlockData, BlockDraft, BlockStyle, BlockType, DocumentDraft, PageDraft, PageKind, PageStyle, ProjectKind } from "./types";
import { toDateInputValue } from "./dates";

export interface ScaffoldContext {
  kind: ProjectKind;
  variant?: string;
  title: string;
  themeId?: string;
  year?: number;
  now?: Date;
}

const DEFAULT_FIRST_YEAR = 365;

function b(
  type: BlockType,
  title: string,
  data: BlockData = {},
  style: BlockStyle = {},
  visible = true,
): BlockDraft {
  return { type, title, data, style, visible };
}

function page(
  title: string,
  kind: PageKind,
  blocks: BlockDraft[],
  style: PageStyle = {},
  isCover = false,
): PageDraft {
  return { title, kind, isCover, style, blocks };
}

function dateShift(now: Date, days: number): string {
  const shifted = new Date(now.getTime() + days * 86_400_000);
  return toDateInputValue(new Date(Date.UTC(shifted.getFullYear(), shifted.getMonth(), shifted.getDate())));
}

function yearDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const introProfileItems = [
  { id: "p1", label: "我的昵称", value: "你的昵称" },
  { id: "p2", label: "我的梦角", value: "TA 的名字" },
  { id: "p3", label: "作品名称", value: "来自哪部作品" },
  { id: "p4", label: "关系定义", value: "恋人 / 搭档 / 羁绊 / 自定义" },
  { id: "p5", label: "喜好", value: "写下几件让你开心的小事" },
  { id: "p6", label: "避雷说明", value: "让对方更了解你的边界" },
];

const relationQAQuestions = [
  "谁先心动？",
  "谁先主动？",
  "谁更黏人？",
  "谁更容易吃醋？",
  "谁更喜欢拥抱？",
  "最喜欢对方什么？",
  "最难忘的瞬间是什么？",
  "如果我们的关系是一种天气？",
  "如果我们的关系是一首歌？",
  "最想和对方一起做什么？",
];

function dateScaffold(now: Date) {
  const firstMeet = dateShift(now, -DEFAULT_FIRST_YEAR);
  return {
    firstMeet,
    firstLove: dateShift(now, -DEFAULT_FIRST_YEAR + 40),
    confirmed: dateShift(now, -DEFAULT_FIRST_YEAR + 100),
    anniversary: dateShift(now, -DEFAULT_FIRST_YEAR + 200),
  };
}

function coverBlocks(kicker: string, title: string, subtitle: string, year: number): BlockDraft[] {
  return [
    b("subheading", "封面眉题", { text: `MY LITTLE UNIVERSE · ${kicker}` }, { align: "center", uppercase: true, fontSize: 11 }),
    b("heading", "作品标题", { text: title }, { align: "center", fontSize: 58 }),
    b("subheading", "副标题", { text: subtitle }, { align: "center", fontSize: 18 }),
    b(
      "single-image",
      "封面主视觉",
      { caption: "替换成你们的封面图 / 梦图 / 角色图" },
      { aspect: "4 / 5", width: "64%", borderRadius: 12, align: "center" },
    ),
    b("stars", "星屑装饰", { text: "✦ · ✧", label: "cover-stars" }, { align: "center" }),
    b("date", "年份", { date: `${year}-01-01`, text: `${year}` }, { align: "center", fontSize: 13 }),
  ];
}

function simpleProfile(now: Date): DocumentDraft {
  return {
    pages: [
      page("SIMPLE PROFILE", "content", [
        b("tag", "标签", { text: "DREAM PROFILE" }, { align: "center" }),
        b("heading", "主标题", { text: "My Little\nUniverse" }, { align: "center", fontSize: 50 }),
        b("single-image", "头像", { caption: "我的头像 · 点击替换" }, { aspect: "1 / 1", width: "40%", borderRadius: 999, align: "center" }),
        b("subheading", "一句话介绍", { text: "把你的名字，写进这个小小的宇宙。" }, { align: "center" }),
        b("profile-card", "基本资料", { items: introProfileItems }),
        b("paragraph", "简短介绍", {
          text: "在这里写下你的自我介绍：你是一个怎样的人，喜欢什么，又为什么会被 TA 吸引。\n不需要写得完美，只要写得像你。",
        }, { align: "center" }),
        b("quote", "宇宙宣言", {
          text: "Your story, your world, your own little universe.",
        }, { align: "center" }),
        b("date", "记录日期", { date: toDateInputValue(new Date(now.getTime())) }, { align: "center" }),
      ]),
    ],
  };
}

function completeProfile(now: Date): DocumentDraft {
  const year = now.getFullYear();
  return {
    pages: [
      page("COVER", "cover", coverBlocks("COMPLETE PROFILE", "My Little\nUniverse", "梦向档案 · 关于我与 TA 的一切", year), {}, true),
      page("ABOUT ME", "content", [
        b("subheading", "章节", { text: "01 / ABOUT ME" }, { uppercase: true }),
        b("heading", "标题", { text: "关于我" }),
        b("single-image", "我的头像", { caption: "我的头像 · 可拖入图片" }, { aspect: "1 / 1", width: "44%", borderRadius: 20, rotate: -2 }),
        b("paragraph", "自我介绍", { text: "在这里写下你的自我介绍。你可以聊聊自己的性格、日常、喜欢的事物，以及那些让你成为你的小细节。" }),
        b("profile-card", "我的资料", {
          items: [
            { id: "me1", label: "昵称", value: "你的昵称" },
            { id: "me2", label: "生日", value: "你的生日" },
            { id: "me3", label: "喜好", value: "咖啡、雨天、旧电影……" },
            { id: "me4", label: "其他信息", value: "任何你想让对方知道的事" },
          ],
        }),
        b("tag-list", "我的关键词", { tags: ["慢热", "浪漫主义", "夜猫子", "收集星星的人"] }),
      ]),
      page("ABOUT CHARACTER", "content", [
        b("subheading", "章节", { text: "02 / ABOUT CHARACTER" }, { uppercase: true }),
        b("heading", "标题", { text: "关于 TA" }),
        b("single-image", "角色图片", { caption: "角色图片" }, { aspect: "3 / 4", width: "56%", borderRadius: 16, rotate: 1.5 }),
        b("profile-card", "角色资料", {
          items: [
            { id: "ch1", label: "角色姓名", value: "TA 的名字" },
            { id: "ch2", label: "作品名称", value: "来自哪部作品" },
            { id: "ch3", label: "生日", value: "TA 的生日" },
            { id: "ch4", label: "年龄", value: "—" },
            { id: "ch5", label: "身高", value: "—" },
            { id: "ch6", label: "外貌", value: "发色、瞳色、总穿的衣服……" },
            { id: "ch7", label: "性格", value: "用几个词形容 TA" },
            { id: "ch8", label: "喜好", value: "TA 喜欢的事物" },
            { id: "ch9", label: "厌恶", value: "TA 讨厌的事物" },
            { id: "ch10", label: "个人评价", value: "你眼中的 TA" },
          ],
        }),
        b("quote", "一句话", { text: "“在遇见你之前，世界只是一个词。”" }),
      ]),
      page("MY DREAM SELF", "content", [
        b("subheading", "章节", { text: "03 / MY DREAM SELF" }, { uppercase: true }),
        b("heading", "标题", { text: "我的梦设" }),
        b("single-image", "梦设图片", { caption: "梦设立绘 / 参考图" }, { aspect: "3 / 4", width: "52%", borderRadius: 14, rotate: -1.5 }),
        b("profile-card", "梦设资料", {
          items: [
            { id: "ds1", label: "梦设姓名", value: "你的梦设名字" },
            { id: "ds2", label: "外貌", value: "发色、瞳色、身高、特征" },
            { id: "ds3", label: "性格", value: "用几个词形容" },
            { id: "ds4", label: "身份", value: "在故事中的身份" },
            { id: "ds5", label: "背景", value: "从哪里来，经历过什么" },
            { id: "ds6", label: "特殊设定", value: "只属于你们的秘密设定" },
          ],
        }),
        b("handwriting", "手写备注", { text: "“也许在另一个世界，我们早就认识了。”" }, { align: "center" }),
      ]),
      page("OUR RELATIONSHIP", "content", [
        b("subheading", "章节", { text: "04 / OUR RELATIONSHIP" }, { uppercase: true }),
        b("heading", "标题", { text: "我们的关系" }),
        b("profile-card", "关系资料", {
          items: [
            { id: "rel1", label: "关系名称", value: "给这段关系起个名字" },
            { id: "rel2", label: "关系类型", value: "恋人 / 搭档 / 羁绊 / 自定义" },
            { id: "rel3", label: "相识日期", value: "YYYY-MM-DD" },
            { id: "rel4", label: "关系状态", value: "现在，我们是什么关系？" },
            { id: "rel5", label: "相处模式", value: "谁更主动？谁更黏人？" },
            { id: "rel6", label: "特殊约定", value: "只属于你们的约定" },
          ],
        }),
        b("qa", "双人问答", {
          dual: true,
          items: [
            { id: "rq1", question: "我们第一次相遇时，你在想什么？", answerA: "", answerB: "" },
            { id: "rq2", question: "最喜欢对方哪一点？", answerA: "", answerB: "" },
            { id: "rq3", question: "如果我们的关系是一种天气？", answerA: "", answerB: "" },
          ],
        }),
        b("heart", "爱心", { text: "♡" }, { align: "center" }),
      ]),
      page("WORLD SETTING", "content", [
        b("subheading", "章节", { text: "05 / WORLD SETTING" }, { uppercase: true }),
        b("heading", "标题", { text: "世界观设定" }),
        b("paragraph", "原作世界观", { text: "写下原作的世界背景，以及你们相遇的那个世界。" }),
        b("profile-card", "世界资料", {
          items: [
            { id: "w1", label: "原作世界观", value: "故事发生在怎样的世界" },
            { id: "w2", label: "AU 设定", value: "如果平行世界存在，你们会在哪里相遇？" },
            { id: "w3", label: "世界背景", value: "时代、规则、氛围" },
            { id: "w4", label: "时间与地点", value: "具体的时间与场景" },
            { id: "w5", label: "其他补充", value: "任何想补充的设定" },
          ],
        }),
        b("sticker", "贴纸", { text: "A LITTLE WORLD OF OUR OWN" }, { align: "center" }),
      ]),
      page("PREFERENCES", "content", [
        b("subheading", "章节", { text: "06 / PREFERENCES" }, { uppercase: true }),
        b("heading", "标题", { text: "喜欢与不喜欢" }),
        b("tag-list", "我喜欢的事", { tags: ["清晨的第一杯咖啡", "一起散步", "雨天的旧电影", "被你叫名字"] }),
        b("tag-list", "我不喜欢的事", { tags: ["突然的失联", "被误解", "太吵的场合", "香菜"] }),
        b("tag-list", "TA 喜欢的事", { tags: ["你的笑容", "夜晚", "安静地待着", "甜食"] }),
        b("tag-list", "我的避雷", { tags: ["请先读过我的档案", "不要替我定义我们的关系", "尊重我的梦设"] }),
        b("divider", "分割线", {}, {}),
        b("paragraph", "补充", { text: "在这里补充更多关于喜好、边界和相处的小细节。" }),
      ]),
      page("GALLERY", "gallery", [
        b("subheading", "章节", { text: "07 / GALLERY" }, { uppercase: true }),
        b("heading", "标题", { text: "我们的相册" }),
        b("image-grid", "照片墙", { caption: "把喜欢的梦图、约稿和照片放在这里", items: [] }),
        b("polaroid", "Polaroid", { caption: "“那天的风很轻。”" }, { rotate: 2 }),
        b("handwriting", "手写备注", { text: "“想把每一个瞬间都留下来。”" }, { align: "right" }),
      ]),
      page("EXTRA", "content", [
        b("subheading", "章节", { text: "08 / EXTRA" }, { uppercase: true }),
        b("heading", "标题", { text: "还有一些话" }),
        b("paragraph", "写在最后", { text: "这里留给任何你想写的东西：一段没头没尾的碎碎念、一个没机会说出口的愿望，或者一封很短的信。" }),
        b("quote", "悄悄话", { text: "“故事还没有结束，下一页也由你来写。”" }),
        b("custom", "自由创作", {
          text: "这是一个完全自定义的模块。你可以写任何内容，也可以再复制一个。",
          secondary: "",
        }),
        b("stars", "星星", { text: "✧ ✦ ✧" }, { align: "center" }),
      ]),
    ],
  };
}

function relationshipProfile(): DocumentDraft {
  return {
    pages: [
      page("RELATIONSHIP PROFILE", "cover", [
        b("subheading", "封面眉题", { text: "MY LITTLE UNIVERSE · RELATIONSHIP PROFILE" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "Who We Are\nTo Each Other" }, { align: "center", fontSize: 52 }),
        b("single-image", "主视觉", { caption: "你们的合照 / 双人图" }, { aspect: "4 / 3", width: "68%", borderRadius: 12, align: "center" }),
        b("subheading", "副标题", { text: "我 · TA · 我们" }, { align: "center" }),
      ], {}, true),
      page("重要回忆", "content", [
        b("heading", "标题", { text: "关系档案" }),
        b("profile-card", "我们是谁", {
          items: [
            { id: "rp1", label: "我是谁", value: "写下你的名字与身份" },
            { id: "rp2", label: "TA 是谁", value: "写下 TA 的名字与身份" },
            { id: "rp3", label: "我们是什么关系", value: "恋人 / 搭档 / 羁绊 / 自定义" },
            { id: "rp4", label: "相识日期", value: "YYYY-MM-DD" },
            { id: "rp5", label: "彼此称呼", value: "你叫 TA 什么？TA 叫你什么？" },
          ],
        }),
        b("qa", "关系问答", {
          items: [
            { id: "rqp1", question: "关系发展", answer: "从第一次相遇，到现在，你们经历了什么？" },
            { id: "rqp2", question: "相处方式", answer: "你们如何度过普通的一天？" },
            { id: "rqp3", question: "重要事件", answer: "哪件事让你们的关系发生了变化？" },
            { id: "rqp4", question: "最喜欢的回忆", answer: "闭上眼睛就能想起的瞬间。" },
          ],
        }),
        b("tag-list", "关系关键词", { tags: ["相遇", "偏爱", "陪伴", "约定", "只属于我们"] }),
      ]),
    ],
  };
}

function dreamSelfProfile(): DocumentDraft {
  return {
    pages: [
      page("梦设封面", "cover", [
        b("subheading", "封面眉题", { text: "MY LITTLE UNIVERSE · DREAM SELF" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "Me, In Another\nUniverse" }, { align: "center", fontSize: 52 }),
        b("single-image", "梦设立绘", { caption: "你的梦设立绘 / 参考图" }, { aspect: "3 / 4", width: "52%", borderRadius: 18, align: "center" }),
        b("subheading", "副标题", { text: "另一个我，另一个故事" }, { align: "center" }),
      ], {}, true),
      page("梦设档案", "content", [
        b("heading", "标题", { text: "梦设档案" }),
        b("profile-card", "基本资料", {
          items: [
            { id: "d1", label: "姓名", value: "你的梦设名字" },
            { id: "d2", label: "年龄 / 身高", value: "—" },
            { id: "d3", label: "外貌", value: "发色、瞳色、面部特征" },
            { id: "d4", label: "身材", value: "体型与气质" },
            { id: "d5", label: "性格", value: "用几个词形容自己" },
            { id: "d6", label: "服装", value: "常穿的服装与配色" },
            { id: "d7", label: "世界观身份", value: "在故事里的身份" },
            { id: "d8", label: "能力", value: "特别的能力或技能" },
          ],
        }),
        b("paragraph", "背景故事", { text: "写下梦设的来历：她/他来自哪里，经历过什么，又为什么会遇见 TA。" }),
        b("qa", "与 TA 的关系", {
          items: [
            { id: "dsq1", question: "与原作人物的关系", answer: "在故事里，你们如何相遇？" },
            { id: "dsq2", question: "只属于你们的小设定", answer: "一个特别的习惯、称谓或共同秘密。" },
          ],
        }),
      ]),
      page("梦设相册", "gallery", [
        b("heading", "标题", { text: "关于我的十件事" }),
        b("image-grid", "梦设图片", { caption: "收集不同的服装、表情与瞬间", items: [] }),
        b("tag-list", "关于我的关键词", { tags: ["梦里很勇敢", "喜欢看星星", "会记住你说过的每句话"] }),
        b("handwriting", "手写备注", { text: "“我也是故事的一部分。”" }, { align: "center" }),
      ]),
    ],
  };
}

function commissionProfile(): DocumentDraft {
  return {
    pages: [
      page("约稿封面", "cover", [
        b("subheading", "封面眉题", { text: "COMMISSION PROFILE · FOR ARTISTS" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "Commission\nReference Sheet" }, { align: "center", fontSize: 48 }),
        b("single-image", "参考封面", { caption: "选一张最能代表你们的图作为封面" }, { aspect: "4 / 3", width: "66%", borderRadius: 10, align: "center" }),
        b("subheading", "副标题", { text: "约稿用 · 梦主与角色资料" }, { align: "center" }),
      ], {}, true),
      page("约稿资料", "content", [
        b("heading", "标题", { text: "约稿资料" }),
        b("profile-card", "角色信息", {
          items: [
            { id: "c1", label: "梦主外貌", value: "发型 / 发色 / 瞳色 / 肤色 / 体型" },
            { id: "c2", label: "角色外貌", value: "发型 / 发色 / 瞳色 / 肤色 / 体型" },
            { id: "c3", label: "身高差", value: "例如 18cm" },
            { id: "c4", label: "体型差", value: "纤细 / 修长 / 少年感……" },
            { id: "c5", label: "梦主发色 / 瞳色", value: "—" },
            { id: "c6", label: "角色发色 / 瞳色", value: "—" },
            { id: "c7", label: "服装参考", value: "常服 / 制服 / 礼服" },
            { id: "c8", label: "特征细节", value: "耳饰、痣、纹身、发夹……" },
          ],
        }),
        b("profile-card", "约稿偏好", {
          items: [
            { id: "c9", label: "互动偏好", value: "想看到的互动、氛围与构图" },
            { id: "c10", label: "不希望出现的内容", value: "请务必写清你的雷点" },
          ],
        }),
      ]),
      page("参考图册", "gallery", [
        b("heading", "标题", { text: "参考图片" }),
        b("paragraph", "说明", { text: "每一张参考图都可以在右侧编辑面板里添加说明。请尽量上传清晰、能看清服装与特征的图片。" }),
        b("image-album", "参考图集", { caption: "上传多张参考图，并为每张图添加说明", items: [] }),
        b("stamp", "备注", { text: "PLEASE CREDIT / DO NOT REPOST" }, {}),
      ]),
    ],
  };
}

function relationshipArchive(now: Date): DocumentDraft {
  const year = now.getFullYear();
  return {
    pages: [
      page("COVER", "cover", [
        b("subheading", "封面眉题", { text: "MY LITTLE UNIVERSE · RELATIONSHIP ARCHIVE" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "The Story\nOf Us" }, { align: "center", fontSize: 58 }),
        b("single-image", "主视觉", { caption: "你们的第一张图 / 最喜欢的合照" }, { aspect: "4 / 5", width: "60%", borderRadius: 14, align: "center" }),
        b("subheading", "副标题", { text: "关于我们如何相遇、靠近，并选择彼此" }, { align: "center" }),
        b("date", "年份", { date: `${year}-01-01`, text: `${year}` }, { align: "center" }),
      ], {}, true),
      page("OUR STORY", "content", [
        b("subheading", "章节", { text: "01 / OUR STORY" }, { uppercase: true }),
        b("heading", "标题", { text: "我们的故事" }),
        b("profile-card", "故事起点", {
          items: [
            { id: "s1", label: "我们的关系名称", value: "给这段关系一个名字" },
            { id: "s2", label: "我们认识多久了", value: "—— 天 / 个月 / 年" },
            { id: "s3", label: "第一次相遇的日期", value: "YYYY-MM-DD" },
            { id: "s4", label: "现在的我们", value: "此刻的关系状态" },
          ],
        }),
        b("qa", "故事问答", {
          items: [
            { id: "s5", question: "我对 TA 的第一印象", answer: "第一次见到 TA 时，你在想什么？" },
            { id: "s6", question: "TA 对我的第一印象", answer: "TA 眼里的你，是什么样子？" },
            { id: "s7", question: "我们的关系发展", answer: "从陌生到熟悉，哪个瞬间让你觉得「是 TA 了」？" },
          ],
        }),
        b("heart", "爱心", { text: "♡" }, { align: "center" }),
      ]),
      page("HOW WE LOVE", "content", [
        b("subheading", "章节", { text: "02 / HOW WE LOVE" }, { uppercase: true }),
        b("heading", "标题", { text: "我们如何相爱" }),
        b("qa", "相处细节", {
          items: [
            { id: "h1", question: "我们如何相处", answer: "平凡的一天，你们会做些什么？" },
            { id: "h2", question: "谁更主动", answer: "" },
            { id: "h3", question: "谁更黏人", answer: "" },
            { id: "h4", question: "谁更容易害羞", answer: "" },
            { id: "h5", question: "谁更容易吃醋", answer: "" },
          ],
        }),
        b("profile-card", "只有我们知道", {
          items: [
            { id: "h6", label: "我们的特殊习惯", value: "睡前的晚安、固定的约会日……" },
            { id: "h7", label: "我们的专属称呼", value: "你叫 TA 什么？TA 叫你什么？" },
            { id: "h8", label: "我们之间的约定", value: "无论发生什么，都要……" },
          ],
        }),
        b("handwriting", "手写备注", { text: "“喜欢你，是一件很日常的事。”" }, { align: "center" }),
      ]),
      page("IN MY EYES", "content", [
        b("subheading", "章节", { text: "03 / IN MY EYES" }, { uppercase: true }),
        b("heading", "标题", { text: "我眼中的 TA" }),
        b("single-image", "TA 的照片", { caption: "放一张你最喜欢的 TA" }, { aspect: "4 / 5", width: "52%", borderRadius: 16, rotate: -1.5 }),
        b("paragraph", "我眼中的你", { text: "在我眼里，你是……\n\n写下那些别人也许不会注意到，但只有你知道的细节。" }),
        b("tag-list", "TA 的关键词", { tags: ["温柔", "可靠", "偶尔孩子气", "只对我撒娇"] }),
        b("quote", "想对 TA 说", { text: "“你不需要完美，你只需要是你。”" }),
      ]),
      page("IN THEIR EYES", "content", [
        b("subheading", "章节", { text: "04 / IN THEIR EYES" }, { uppercase: true }),
        b("heading", "标题", { text: "TA 眼中的我" }),
        b("single-image", "我的照片", { caption: "放一张 TA 眼中的你" }, { aspect: "4 / 5", width: "52%", borderRadius: 16, rotate: 1.5 }),
        b("paragraph", "TA 眼中的我", { text: "如果 TA 来描述你，TA 会说……\n\n试着从 TA 的视角，写下你被爱着的证据。" }),
        b("tag-list", "TA 眼中的关键词", { tags: ["可爱", "倔强", "很会爱人", "值得被珍惜"] }),
        b("quote", "想对 TA 说", { text: "“谢谢你看见我。”" }),
      ]),
      page("OUR FAVORITES", "content", [
        b("heading", "标题", { text: "我们的最喜欢" }),
        b("leaderboard", "最喜欢清单", {
          items: [
            { id: "f1", label: "最喜欢的共同活动", value: "一起做的事" },
            { id: "f2", label: "最喜欢的约会", value: "最想再去一次的地方" },
            { id: "f3", label: "最喜欢的对话", value: "反复想起的一段话" },
            { id: "f4", label: "最喜欢的回忆", value: "一个不会褪色的瞬间" },
            { id: "f5", label: "最喜欢的照片", value: "翻到就会微笑的那张" },
            { id: "f6", label: "最喜欢的歌曲", value: "属于你们的歌" },
          ],
        }),
        b("stars", "星星", { text: "✧ ✦ ✧" }, { align: "center" }),
      ]),
      page("RELATIONSHIP Q&A", "content", [
        b("heading", "标题", { text: "双人问答" }),
        b("paragraph", "说明", { text: "这些问题没有标准答案。你可以只回答一边，也可以开启双人回答，用两种颜色写下你们各自的回答。" }),
        b("qa", "关系问答", {
          dual: true,
          items: relationQAQuestions.map((question, index) => ({
            id: `qa${index + 1}`,
            question,
            answerA: "",
            answerB: "",
          })),
        }),
      ]),
    ],
  };
}

function timelineScaffold(now: Date): DocumentDraft {
  const dates = dateScaffold(now);
  const year = now.getFullYear();
  const anniversaries: Anniversary[] = [
    { id: "ann1", label: "相识日", date: dates.firstMeet, icon: "✦" },
    { id: "ann2", label: "初次心动日", date: dates.firstLove, icon: "♡" },
    { id: "ann3", label: "关系确认日", date: dates.confirmed, icon: "∞" },
    { id: "ann4", label: "TA 的生日", date: yearDate(year, 6, 18), icon: "☼" },
    { id: "ann5", label: "我的生日", date: yearDate(year, 11, 9), icon: "☾" },
  ];
  return {
    meta: { anniversaries, year },
    pages: [
      page("COVER", "cover", [
        b("subheading", "封面眉题", { text: "MY LITTLE UNIVERSE · TIMELINE" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "The Time\nWe Share" }, { align: "center", fontSize: 54 }),
        b("single-image", "主视觉", { caption: "从一张图，开始倒数你们的时间" }, { aspect: "16 / 10", width: "74%", borderRadius: 10, align: "center" }),
        b("subheading", "副标题", { text: "现实与故事，两条时间线一起向前" }, { align: "center" }),
        b("stars", "星屑", { text: "✦ · ✦" }, { align: "center" }),
      ], {}, true),
      page("OUR TIMELINE", "timeline", [
        b("subheading", "章节", { text: "REAL WORLD & STORY WORLD" }, { uppercase: true }),
        b("heading", "标题", { text: "我们的事件" }),
        b("paragraph", "引言", { text: "每一个事件都可以同时记录现实世界与故事世界的日期。在编辑器左侧的「时间线」工具里，可以切换展示形式。" }),
        b("timeline-event", "First Meeting", {
          date: dates.firstMeet,
          storyDate: "故事开始的那一天",
          category: "FIRST MEETING",
          importance: 5,
          tags: ["初遇", "起点"],
          description: "写下你们的第一次相遇：那时你在哪里，TA 又是什么样子。",
          note: "现实与故事的时间，都可以在这里交叉记录。",
        }),
        b("timeline-event", "First Love", {
          date: dates.firstLove,
          storyDate: "心动的那个瞬间",
          category: "FIRST LOVE",
          importance: 5,
          tags: ["心动"],
          description: "哪一个瞬间，让你意识到「好像喜欢上 TA 了」？",
        }),
        b("timeline-event", "Our Anniversary", {
          date: dates.confirmed,
          storyDate: "约定之日",
          category: "ANNIVERSARY",
          importance: 4,
          tags: ["纪念日"],
          description: "把关系确认、告白或某个重要约定的那一天，放进时间线。",
        }),
        b("timeline-event", "A Quiet Day", {
          date: dates.anniversary,
          storyDate: "某个普通的午后",
          category: "DAILY LIFE",
          importance: 3,
          tags: ["日常"],
          description: "不是每一天都需要惊天动地。写一个你们一起度过的普通日子。",
        }),
      ], { timelineMode: "vertical" }),
      page("MILESTONES", "content", [
        b("subheading", "章节", { text: "OUR ANNIVERSARIES" }, { uppercase: true }),
        b("heading", "标题", { text: "纪念日" }),
        b("paragraph", "说明", { text: "在「时间线」工具中设置每个纪念日的日期，下面的天数会自动计算。纪念日不会被写死，它们会和你一起继续生长。" }),
        b("anniversary", "纪念日列表", { showAll: true }),
        b("quote", "写给你的话", { text: "“时间会带走很多事，但它带不走我们。”" }),
      ]),
    ],
  };
}

function yearRecap(now: Date): DocumentDraft {
  const year = now.getFullYear();
  const anniversaries: Anniversary[] = [
    { id: "ra1", label: "相识纪念日", date: yearDate(year, 3, 14), icon: "✦" },
    { id: "ra2", label: "我们确认关系的那天", date: yearDate(year, 8, 1), icon: "♡" },
    { id: "ra3", label: "TA 的生日", date: yearDate(year, 6, 18), icon: "☼" },
    { id: "ra4", label: "我的生日", date: yearDate(year, 11, 9), icon: "☾" },
  ];
  return {
    meta: { year, reportTitle: "OUR YEAR", subtitle: "一切心动都有迹可循", anniversaries },
    pages: [
      page("COVER", "cover", [
        b("subheading", "封面眉题", { text: "YEAR RECAP · MY LITTLE UNIVERSE" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "年份", { text: `${year}` }, { align: "center", fontSize: 112 }),
        b("heading", "报告标题", { text: "Our Year" }, { align: "center", fontSize: 46 }),
        b("subheading", "副标题", { text: "一切心动都有迹可循" }, { align: "center", fontSize: 17 }),
        b("single-image", "主视觉", { caption: "选一张图，代表你们的这一年" }, { aspect: "4 / 5", width: "58%", borderRadius: 16, rotate: -1 }),
        b("tag", "标签", { text: "A YEAR TO KEEP" }, { align: "center" }),
      ], {}, true),
      page("OUR YEAR IN NUMBERS", "content", [
        b("subheading", "章节", { text: "01 / OUR YEAR IN NUMBERS" }, { uppercase: true }),
        b("heading", "标题", { text: "这一年的数字" }),
        b("paragraph", "引言", { text: "数字不会替我们记住故事，但它能提醒我们：原来这一年，我们一起走了这么远。点击数字，在右侧改成属于你们的真实数据。" }),
        b("stats", "年度统计", {
          items: [
            { id: "n1", label: "相伴天数", value: "365" },
            { id: "n2", label: "今年记录的事件", value: "12" },
            { id: "n3", label: "今年制作的梦图", value: "24" },
            { id: "n4", label: "今年收藏的图片", value: "36" },
            { id: "n5", label: "今年写下的文字", value: "8,000" },
            { id: "n6", label: "今年的纪念日", value: "5" },
            { id: "n7", label: "自定义统计", value: "—" },
          ],
        }),
        b("handwriting", "手写备注", { text: "“每一个数字，都是一次认真地生活。”" }, { align: "center" }),
      ]),
      page("OUR MEMORIES", "content", [
        b("subheading", "章节", { text: "02 / OUR MEMORIES" }, { uppercase: true }),
        b("heading", "标题", { text: "年度回忆" }),
        b("subheading", "小标题", { text: "年度最喜欢的图片" }),
        b("single-image", "年度最喜欢的图片", { caption: "最喜欢的图片" }, { aspect: "4 / 3", borderRadius: 14 }),
        b("subheading", "小标题", { text: "年度最喜欢的梦图" }),
        b("polaroid", "年度最喜欢的梦图", { caption: "“这一年最喜欢的一张梦图。”" }, { align: "center", rotate: -1.5 }),
        b("qa", "年度最爱", {
          items: [
            { id: "m1", question: "年度最喜欢的梦文", answer: "哪一段文字，让你反复读了很多遍？" },
            { id: "m2", question: "年度最难忘的瞬间", answer: "如果只能留下一个瞬间，你会选哪一个？" },
            { id: "m3", question: "年度最心动的事", answer: "哪件小事，让你忽然心跳加速？" },
          ],
        }),
      ]),
      page("OUR TIMELINE", "timeline", [
        b("subheading", "章节", { text: "03 / OUR TIMELINE" }, { uppercase: true }),
        b("heading", "标题", { text: "这一年，我们一起走过" }),
        b("paragraph", "说明", { text: "你可以在「时间线」工具里，一键从其他时间线项目导入这一年的高光时刻。" }),
        b("timeline-event", "A Year Of Us", {
          date: yearDate(year, 2, 14),
          storyDate: "冬末的约定",
          category: "SPECIAL MOMENT",
          importance: 5,
          tags: ["年度回忆"],
          description: "换上你们这一年的真实事件，或直接导入时间线项目中的记录。",
        }),
        b("timeline-event", "A Day To Remember", {
          date: yearDate(year, 6, 18),
          storyDate: "夏日",
          category: "ANNIVERSARY",
          importance: 4,
          tags: ["纪念日"],
          description: "写下今年最有纪念意义的那一天。",
        }),
        b("timeline-event", "A Little Memory", {
          date: yearDate(year, 10, 9),
          storyDate: "秋天",
          category: "MEMORY",
          importance: 3,
          tags: ["回忆"],
          description: "那些微小却珍贵的日常。",
        }),
      ], { timelineMode: "vertical" }),
      page("MY FAVORITES", "content", [
        b("subheading", "章节", { text: "04 / MY FAVORITES" }, { uppercase: true }),
        b("heading", "标题", { text: "年度颁奖典礼" }),
        b("paragraph", "引言", { text: "把这一年的偏爱，颁给那些值得被记住的人、事和瞬间。" }),
        b("leaderboard", "年度奖项", {
          items: [
            { id: "a1", label: "年度最喜欢的 TA", value: "今年最喜欢的 TA 的样子" },
            { id: "a2", label: "年度最心动瞬间", value: "" },
            { id: "a3", label: "年度最佳纪念日", value: "" },
            { id: "a4", label: "年度最佳梦图", value: "" },
            { id: "a5", label: "年度最喜欢的一句话", value: "" },
            { id: "a6", label: "年度最想重温的一天", value: "" },
            { id: "a7", label: "自定义奖项", value: "这一年的特别奖，颁给……" },
          ],
        }),
        b("stars", "星星", { text: "✧ ✦ ✧" }, { align: "center" }),
      ]),
      page("OUR RELATIONSHIP", "content", [
        b("subheading", "章节", { text: "05 / OUR RELATIONSHIP" }, { uppercase: true }),
        b("heading", "标题", { text: "关系这一年" }),
        b("qa", "关系的变与不变", {
          items: [
            { id: "rel1", question: "年初关系状态", answer: "一年前的我们，是什么样子？" },
            { id: "rel2", question: "年末关系状态", answer: "现在的我们，又是什么样子？" },
            { id: "rel3", question: "今年对 TA 的新认识", answer: "原来 TA 还有这样一面。" },
            { id: "rel4", question: "今年对自己的新认识", answer: "在这一段关系里，你看见了怎样的自己？" },
            { id: "rel5", question: "关系变化", answer: "这一年，我们变得更……" },
            { id: "rel6", question: "今年最重要的约定", answer: "把它写下来，明年再一起打开。" },
          ],
        }),
        b("heart", "爱心", { text: "♡" }, { align: "center" }),
      ]),
      page("A LETTER", "letter", [
        b("subheading", "章节", { text: "06 / A LETTER" }, { uppercase: true }),
        b("heading", "标题", { text: "给 TA 的一封信" }),
        b("letter", "信", {
          salutation: "亲爱的你：",
          text: "见字如面。\n\n这一年，谢谢你在。\n\n在这里写下那些平时不常说出口的话：感谢、想念、歉意、期待，或者只是一件很小但你一直记得的事。\n\n愿新的一年，我们仍然是我们。",
          signature: "—— 爱你的我",
          date: yearDate(year, 12, 31),
        }),
      ], { stationery: "lined" }),
      page("NEXT YEAR", "closing", [
        b("subheading", "章节", { text: "07 / NEXT YEAR" }, { uppercase: true }),
        b("heading", "标题", { text: "下一年，请多指教" }),
        b("qa", "写给下一年", {
          items: [
            { id: "ny1", question: "下一年的愿望", answer: "" },
            { id: "ny2", question: "下一年的计划", answer: "" },
            { id: "ny3", question: "想和 TA 一起完成的事", answer: "" },
            { id: "ny4", question: "给未来自己的话", answer: "" },
          ],
        }),
        b("stars", "星星", { text: "✦ ✧ ✦" }, { align: "center" }),
      ]),
    ],
  };
}

function myYear(now: Date): DocumentDraft {
  const year = now.getFullYear();
  return {
    meta: { year, reportTitle: "MY YEAR" },
    pages: [
      page("COVER", "cover", [
        b("subheading", "封面眉题", { text: "MY YEAR · MY LITTLE UNIVERSE" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "年份", { text: `${year}` }, { align: "center", fontSize: 112 }),
        b("heading", "报告标题", { text: "My Year" }, { align: "center", fontSize: 52 }),
        b("subheading", "副标题", { text: "这一年，我认真生活过" }, { align: "center" }),
        b("single-image", "主视觉", { caption: "选一张代表这一年的照片" }, { aspect: "4 / 5", width: "56%", borderRadius: 16, align: "center" }),
      ], {}, true),
      page("MY YEAR IN NUMBERS", "content", [
        b("subheading", "章节", { text: "01 / MY YEAR IN NUMBERS" }, { uppercase: true }),
        b("heading", "标题", { text: "我的年度数字" }),
        b("stats", "年度统计", {
          items: [
            { id: "myn1", label: "今年读过的书 / 看过的作品", value: "—" },
            { id: "myn2", label: "去过的地方", value: "—" },
            { id: "myn3", label: "新认识的人", value: "—" },
            { id: "myn4", label: "拍下的照片", value: "—" },
            { id: "myn5", label: "写下的文字", value: "—" },
            { id: "myn6", label: "完成的目标", value: "—" },
            { id: "myn7", label: "自定义统计", value: "—" },
          ],
        }),
        b("paragraph", "一句话总结", { text: "如果用一句话总结这一年，你会怎么说？" }),
      ]),
      page("MY FAVORITES", "content", [
        b("subheading", "章节", { text: "02 / MY FAVORITES" }, { uppercase: true }),
        b("heading", "标题", { text: "今年的喜欢" }),
        b("qa", "我的年度最爱", {
          items: [
            { id: "myf1", question: "今年最喜欢的作品", answer: "" },
            { id: "myf2", question: "今年最喜欢的歌", answer: "" },
            { id: "myf3", question: "今年最喜欢的电影 / 剧集", answer: "" },
            { id: "myf4", question: "今年最喜欢的地方", answer: "" },
            { id: "myf5", question: "今年最喜欢的一个瞬间", answer: "" },
            { id: "myf6", question: "今年最喜欢的自己", answer: "" },
          ],
        }),
      ]),
      page("MY DAILY LIFE", "gallery", [
        b("subheading", "章节", { text: "03 / MY DAILY LIFE" }, { uppercase: true }),
        b("heading", "标题", { text: "我的日常" }),
        b("single-image", "日常照片", { caption: "一张普通却舍不得删的照片" }, { aspect: "4 / 3", borderRadius: 14 }),
        b("paragraph", "日常记录", { text: "记录那些不在朋友圈里、却很真实的日子：早上喝的那杯咖啡，下班路上的晚霞，一个人也好好吃饭的夜晚。" }),
        b("image-grid", "日常碎片", { caption: "收集这一年的日常碎片", items: [] }),
        b("audio", "年度之歌", { label: "为这一页加一首歌" }),
      ]),
      page("MY GROWTH", "content", [
        b("subheading", "章节", { text: "04 / MY GROWTH" }, { uppercase: true }),
        b("heading", "标题", { text: "我的成长" }),
        b("profile-card", "这一年的变化", {
          items: [
            { id: "g1", label: "今年的改变", value: "你发现自己哪里不一样了？" },
            { id: "g2", label: "学会的事", value: "一项技能、一个道理、一种勇气" },
            { id: "g3", label: "新的习惯", value: "今年坚持下来的小事" },
            { id: "g4", label: "更了解自己的地方", value: "原来我喜欢 / 不喜欢……" },
          ],
        }),
        b("quote", "记住这句话", { text: "“慢一点也没关系，你正在成为你自己。”" }),
      ]),
      page("MY BEST MOMENTS", "content", [
        b("subheading", "章节", { text: "05 / MY BEST MOMENTS" }, { uppercase: true }),
        b("heading", "标题", { text: "今年最好的时刻" }),
        b("timeline-event", "A Moment To Keep", {
          date: yearDate(year, 4, 12),
          storyDate: "",
          category: "SPECIAL MOMENT",
          importance: 5,
          tags: ["高光时刻"],
          description: "写下今年最想反复重温的一刻。",
        }),
        b("timeline-event", "A Small Win", {
          date: yearDate(year, 7, 8),
          storyDate: "",
          category: "MEMORY",
          importance: 4,
          tags: ["小成就"],
          description: "一次小小的胜利，也值得被认真庆祝。",
        }),
        b("image-grid", "高光相册", { caption: "", items: [] }),
      ], { timelineMode: "masonry" }),
      page("MY REGRETS", "content", [
        b("subheading", "章节", { text: "06 / MY REGRETS" }, { uppercase: true }),
        b("heading", "标题", { text: "我的遗憾" }),
        b("paragraph", "写给遗憾", { text: "遗憾不是失败，它只是提醒我们：有些事，我们真的很在意。" }),
        b("qa", "如果重来一次", {
          items: [
            { id: "reg1", question: "今年最遗憾的一件事", answer: "" },
            { id: "reg2", question: "如果重来一次，我会……", answer: "" },
            { id: "reg3", question: "想对那时的自己说什么", answer: "" },
          ],
        }),
        b("handwriting", "手写备注", { text: "“没关系，下一次我会更勇敢。”" }, { align: "right" }),
      ]),
      page("MY NEW BEGINNINGS", "content", [
        b("subheading", "章节", { text: "07 / MY NEW BEGINNINGS" }, { uppercase: true }),
        b("heading", "标题", { text: "新的开始" }),
        b("paragraph", "开头", { text: "这一年，你也曾重新出发。写下那些刚开始的事：新的爱好、新的关系、新的城市、新的自己。" }),
        b("image-text", "一个新的开始", { caption: "一张关于「开始」的照片" }),
        b("tag-list", "正在开始的事", { tags: ["一个新的爱好", "一段新的关系", "一个搬去的城市", "一种新的生活方式"] }),
        b("quote", "新的开始", { text: "“现在，就是最好的开始。”" }),
      ]),
      page("MY NEXT YEAR", "closing", [
        b("subheading", "章节", { text: "08 / MY NEXT YEAR" }, { uppercase: true }),
        b("heading", "标题", { text: "致下一年" }),
        b("qa", "我的下一年", {
          items: [
            { id: "mynx1", question: "下一年的目标", answer: "" },
            { id: "mynx2", question: "想尝试的新事物", answer: "" },
            { id: "mynx3", question: "想改掉的一个习惯", answer: "" },
            { id: "mynx4", question: "给未来自己的话", answer: "" },
          ],
        }),
        b("stars", "星星", { text: "✧ ✦ ✧" }, { align: "center" }),
      ]),
    ],
  };
}

function lettersMemories(now: Date): DocumentDraft {
  const year = now.getFullYear();
  const anniversaries: Anniversary[] = [
    { id: "la1", label: "我们的纪念日", date: dateScaffold(now).confirmed, icon: "♡" },
  ];
  return {
    meta: { year, anniversaries },
    pages: [
      page("COVER", "cover", [
        b("subheading", "封面眉题", { text: "MY LITTLE UNIVERSE · LETTERS & MEMORIES" }, { align: "center", uppercase: true, fontSize: 11 }),
        b("heading", "主标题", { text: "Letters\n& Memories" }, { align: "center", fontSize: 56 }),
        b("single-image", "主视觉", { caption: "一张旧照片，或者你们最喜欢的画面" }, { aspect: "4 / 5", width: "58%", borderRadius: 8, align: "center", rotate: 1 }),
        b("subheading", "副标题", { text: "把想说的话，写进不会被弄丢的信里" }, { align: "center" }),
        b("stamp", "邮票", { text: "WITH LOVE" }, { align: "center" }),
      ], {}, true),
      page("CONTENTS", "index", [
        b("heading", "标题", { text: "目录" }),
        b("subheading", "副标题", { text: "Contents" }, { align: "center" }),
        b("index-list", "目录列表", {}),
        b("handwriting", "手写备注", { text: "“慢慢翻，不着急。”" }, { align: "center" }),
      ]),
      page("A LETTER", "letter", [
        b("heading", "标题", { text: "写给你的信" }),
        b("letter", "信", {
          salutation: "亲爱的你：",
          text: "见字如面。\n\n提笔的时候，忽然不知道从哪里开始，脑子里全是关于我们的碎片。\n\n所以我决定，从「谢谢」开始。谢谢你出现在我的生命里，谢谢你把平凡的日子变得值得记住。\n\n在这里，写下那些一直想说却没找到机会说的话。",
          signature: "—— 永远爱你的我",
          date: yearDate(year, 12, 31),
        }),
      ], { stationery: "vintage" }),
      page("PHOTOGRAPHS", "gallery", [
        b("heading", "标题", { text: "照片集" }),
        b("paragraph", "说明", { text: "照片会替我们记住，那些已经过去却舍不得忘记的时刻。" }),
        b("image-grid", "照片墙", { caption: "", items: [] }),
        b("polaroid", "Polaroid", { caption: "“我会记得这一天。”" }, { rotate: -2 }),
      ]),
      page("ANNIVERSARY", "content", [
        b("heading", "标题", { text: "纪念日" }),
        b("paragraph", "说明", { text: "在编辑器里的「时间线 / 纪念日」工具中，可以管理纪念日。这里的卡片会自动计算已经相伴的天数和下一个纪念日。" }),
        b("anniversary", "纪念日列表", { showAll: true }),
        b("heart", "爱心", { text: "♡" }, { align: "center" }),
      ]),
      page("SPECIAL MEMORY", "content", [
        b("heading", "标题", { text: "特别回忆" }),
        b("image-text", "那一瞬间", { caption: "一张照片，一个不愿忘记的瞬间" }),
        b("paragraph", "回忆", { text: "写下那个瞬间：天气、光线、TA 说了什么，你又是怎样把它偷偷记在心里的。" }),
        b("quote", "一句话", { text: "“后来我才知道，那就是幸福。”" }),
        b("tape", "胶带", { text: "KEEP THIS MOMENT" }, { align: "center" }),
      ]),
      page("TO BE CONTINUED", "closing", [
        b("heading", "标题", { text: "故事未完待续" }),
        b("letter", "结尾的信", {
          salutation: "致未来的我们：",
          text: "这本纪念册暂时翻到了最后一页，但我们的故事还没有结束。\n\n愿下一次打开它时，我们仍然牵着彼此的手，仍然有说不完的话。\n\n下一页，也请一起写下去吧。",
          signature: "—— 爱你的我",
          date: yearDate(year, 12, 31),
        }),
        b("stars", "星星", { text: "✦ ✧ ✦" }, { align: "center" }),
        b("heart", "爱心", { text: "♡" }, { align: "center" }),
      ], { stationery: "handwritten" }),
    ],
  };
}

export function createScaffold(ctx: ScaffoldContext): DocumentDraft {
  const now = ctx.now ?? new Date();
  switch (ctx.kind) {
    case "dream-profile":
      switch (ctx.variant) {
        case "complete":
          return completeProfile(now);
        case "relationship":
          return relationshipProfile();
        case "dream-self":
          return dreamSelfProfile();
        case "commission":
          return commissionProfile();
        case "simple":
        default:
          return simpleProfile(now);
      }
    case "relationship-archive":
      return relationshipArchive(now);
    case "timeline":
      return timelineScaffold(now);
    case "year-recap":
      return yearRecap(now);
    case "my-year":
      return myYear(now);
    case "letters-memories":
      return lettersMemories(now);
    default:
      return simpleProfile(now);
  }
}

/** Additional page templates offered from the editor's add-page menu. */
export function createPageTemplate(
  kind: ProjectKind,
  pageType: PageKind,
  now = new Date(),
): PageDraft {
  const year = now.getFullYear();
  if (pageType === "letter") {
    return page("A LETTER", "letter", [
      b("heading", "标题", { text: "写给 你 的信" }),
      b("letter", "信", {
        salutation: "亲爱的你：",
        text: "见字如面。\n\n在这里写下你想说的话。",
        signature: "—— 爱你的我",
        date: yearDate(year, 12, 31),
      }),
    ], { stationery: "lined" });
  }
  if (pageType === "timeline") {
    return page("OUR TIMELINE", "timeline", [
      b("heading", "标题", { text: "新的时间线" }),
      b("timeline-event", "New Event", {
        date: toDateInputValue(now),
        storyDate: "",
        category: "MEMORY",
        importance: 3,
        tags: [],
        description: "写下这个事件。",
      }),
    ], { timelineMode: "vertical" });
  }
  if (pageType === "gallery") {
    return page("GALLERY", "gallery", [
      b("heading", "标题", { text: "相册" }),
      b("image-grid", "照片墙", { items: [] }),
    ], {});
  }
  if (pageType === "cover") {
    return page("COVER", "cover", [
      b("heading", "主标题", { text: "A New Chapter" }, { align: "center", fontSize: 52 }),
      b("subheading", "副标题", { text: "写下这一章的副标题" }, { align: "center" }),
      b("single-image", "主视觉", { caption: "添加一张封面图片" }, { aspect: "4 / 5", width: "62%", borderRadius: 14, align: "center" }),
    ], {}, true);
  }
  if (pageType === "index") {
    return page("CONTENTS", "index", [
      b("heading", "标题", { text: "目录" }),
      b("index-list", "目录列表", {}),
    ], {});
  }
  if (pageType === "closing") {
    return page("TO BE CONTINUED", "closing", [
      b("heading", "标题", { text: "未完待续" }),
      b("paragraph", "结尾", { text: "在这里写下结尾的话。" }),
      b("stars", "星星", { text: "✦ ✧ ✦" }, { align: "center" }),
    ], {});
  }
  return page("NEW PAGE", "content", [
    b("heading", "标题", { text: "新的页面" }),
    b("paragraph", "正文", { text: "在这里开始书写。" }),
  ], {});
}

export function pageStyleDefaults(): PageStyle {
  return {
    background: "",
    fontFamily: "theme",
    titleColor: "",
    textColor: "",
    accentColor: "",
    pageWidth: 760,
    padding: 64,
    radius: 6,
    shadow: true,
    border: "",
    gap: 22,
    align: "left",
  };
}
