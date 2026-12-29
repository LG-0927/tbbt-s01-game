// S01E01 精选黄色高频剧情对话题 + 全季角色与头衔配置
window.TBBT_CURATED = {
  characters: {
    leonard: { name: "Leonard", emoji: "🤓", bg: "#DBEAFE", role: "热心室友" },
    sheldon: { name: "Sheldon", emoji: "🧪", bg: "#CCFBF1", role: "理论物理学家" },
    penny: { name: "Penny", emoji: "🌸", bg: "#FCE7F3", role: "4B 新邻居" },
    howard: { name: "Howard", emoji: "🛸", bg: "#FEF3C7", role: "航天工程师" },
    raj: { name: "Raj", emoji: "🔭", bg: "#EDE9FE", role: "天体物理学家" },
    receptionist: { name: "前台", emoji: "📋", bg: "#F1F5F9", role: "帕萨迪纳" }
  },

  ranks: [
    { minXp: 0, title: "4A 门外新邻居", icon: "📦" },
    { minXp: 150, title: "室友协议签署者", icon: "📜" },
    { minXp: 400, title: "中餐外卖常客", icon: "🥡" },
    { minXp: 800, title: "加州理工研究员", icon: "🧪" },
    { minXp: 1400, title: "弦理论口语达人", icon: "⚛️" },
    { minXp: 2300, title: "Bazinga 全季大师", icon: "🏆" },
    { minXp: 3500, title: "诺贝尔口语得主", icon: "🥇" }
  ],

  // 全部为 S01E01 黄色高亮高频词条
  e01Story: [
    {
      key: "story:S01E01:01", epCode: "S01E01", scene: 1, itemUid: "S01E01-01", speaker: "leonard",
      setting: "走廊外 · 04:26",
      context: "新邻居 Penny 刚搬到对门，Leonard 想请她来 4A 吃中餐，用代词 her 怎么说？",
      promptLine: "Should we ______ for lunch?",
      options: [
        { text: "invite her over", correct: true },
        { text: "invite over her", correct: false, why: "invite someone over 的代词必须夹在中间，不能说 invite over her！" },
        { text: "pick her over", correct: false, why: "接人是 pick someone up，请来家里是 invite someone over。" },
        { text: "hang her over", correct: false, why: "请人来家里要用 invite someone over！" }
      ]
    },
    {
      key: "story:S01E01:03", epCode: "S01E01", scene: 1, itemUid: "S01E01-03", speaker: "penny",
      setting: "4A 公寓 · 05:52",
      context: "Penny 想打听大家平时在这附近都玩什么消遣（不是问职业）：",
      promptLine: "So, ______ around here?",
      options: [
        { text: "what do you do for fun", correct: true },
        { text: "what do you do", correct: false, why: "单问 What do you do? 通常问职业，问消遣要加 for fun！" },
        { text: "how do you do for fun", correct: false, why: "固定句型是 What do you do for fun?。" },
        { text: "what is your trick", correct: false, why: "trick 指操作窍门，问爱好用 What do you do for fun?" }
      ]
    },
    {
      key: "story:S01E01:04", epCode: "S01E01", scene: 1, itemUid: "S01E01-04", speaker: "leonard",
      setting: "4A 公寓门口 · 06:26",
      context: "Penny 刚进门有点拘束，Leonard 请她放轻松“别拘束，就当在自己家”：",
      promptLine: "Come on in! ______.",
      options: [
        { text: "Make yourself at home", correct: true },
        { text: "Make you at home", correct: false, why: "待客用语固定用反身代词 yourself（多位客人用 yourselves）。" },
        { text: "Take your home", correct: false, why: "正确表达是 Make yourself at home。" },
        { text: "Take your time", correct: false, why: "Take your time 是“慢慢来，不着急”。" }
      ]
    },
    {
      key: "story:S01E01:06", epCode: "S01E01", scene: 1, itemUid: "S01E01-06", speaker: "penny",
      setting: "4A 客厅 · 21:13",
      context: "为答谢两人帮忙，Penny 主动提出“晚饭我请”：",
      promptLine: "You guys are the best. ______.",
      options: [
        { text: "Dinner is on me", correct: true },
        { text: "Dinner is in me", correct: false, why: "“我请客”固定用介词 on：Dinner is on me。" },
        { text: "Dinner is up to me", correct: false, why: "up to me 是“由我决定”，请客是 on me！" },
        { text: "Dinner is off by me", correct: false, why: "be off by 是“相差/误差为”。" }
      ]
    },
    {
      key: "story:S01E01:07", epCode: "S01E01", scene: 2, itemUid: "S01E01-07", speaker: "penny",
      setting: "4A 餐桌 · 07:29",
      context: "Penny 问 “Do you mind if I open the window?”，你**不介意**，最地道不误会的回答是：",
      promptLine: "“Do you mind if I open the window?” — “______”",
      options: [
        { text: "No, go ahead.", correct: true },
        { text: "Yes, please!", correct: false, why: "单说 Yes 容易让人以为“是的，我介意”！不介意要答 No, go ahead." },
        { text: "Yes, I mind.", correct: false, why: "这表示“是的，我很介意”！" },
        { text: "Point taken.", correct: false, why: "Point taken 是承认对方论点有道理。" }
      ]
    },
    {
      key: "story:S01E01:08", epCode: "S01E01", scene: 2, itemUid: "S01E01-08", speaker: "penny",
      setting: "4A 公寓 · 12:03",
      context: "Penny 借用刚认识的邻居家的浴室，先委婉试探“会不会有点怪”：",
      promptLine: "______ if I used your shower?",
      options: [
        { text: "Would it be weird", correct: true },
        { text: "Will it be weird", correct: false, why: "试探冒昧请求用 Would it be weird if I + 过去式缓和语气。" },
        { text: "Is it a little hitch", correct: false, why: "a little hitch 指办事遇到小障碍。" },
        { text: "How so", correct: false, why: "How so? 是追问“怎么说？”。" }
      ]
    },
    {
      key: "story:S01E01:10", epCode: "S01E01", scene: 2, itemUid: "S01E01-10", speaker: "penny",
      setting: "4A 浴室 · 14:29",
      context: "Penny 不会切换淋浴模式，问“有什么窍门吗？”，注意 to 后动词形式：",
      promptLine: "Is there a trick to ______ this shower?",
      options: [
        { text: "switching", correct: true },
        { text: "switch", correct: false, why: "陷阱！这里的 to 是介词，后面必须接名词或动词 -ing！" },
        { text: "switched", correct: false, why: "介词 to 后面接动名词 switching。" },
        { text: "be switch", correct: false, why: "介词 to 后直接接 switching。" }
      ]
    },
    {
      key: "story:S01E01:11", epCode: "S01E01", scene: 2, itemUid: "S01E01-11", speaker: "penny",
      setting: "4A 客厅 · 15:29",
      context: "Penny 请 Leonard 帮个忙，同时给对方留余地：",
      promptLine: "______? It’s okay if you say no.",
      options: [
        { text: "Can I ask you a favor", correct: true },
        { text: "Can I do you a favor", correct: false, why: "反啦！ask someone a favor 是请人帮忙，do someone a favor 是帮别人忙！" },
        { text: "Can I make you a favor", correct: false, why: "英文不搭配 make a favor。" },
        { text: "Can I drag you a favor", correct: false, why: "正确搭配是 ask you a favor。" }
      ]
    },
    {
      key: "story:S01E01:14", epCode: "S01E01", scene: 3, itemUid: "S01E01-14", speaker: "sheldon",
      setting: "4A 公寓 · 04:46",
      context: "别人觉得没见过网友是缺点，Sheldon 却得意地说“妙就妙在这儿！”：",
      promptLine: "______ You don’t even have to leave the couch!",
      options: [
        { text: "That’s the beauty of it.", correct: true },
        { text: "That’s the hitch of it.", correct: false, why: "hitch 是小麻烦，表示最巧妙吸引人的地方用 That’s the beauty of it." },
        { text: "Hang on.", correct: false, why: "Hang on. 是“等一下”。" },
        { text: "Point taken.", correct: false, why: "Point taken. 是“有道理，这点我认”。" }
      ]
    },
    {
      key: "story:S01E01:17", epCode: "S01E01", scene: 3, itemUid: "S01E01-17", speaker: "leonard",
      setting: "4A 客厅 · 12:26",
      context: "Sheldon 说新路线更糟，Leonard 好奇地追问原因“怎么说？”：",
      promptLine: "“The new route is worse.” — “______”",
      options: [
        { text: "How so?", correct: true },
        { text: "Take your time.", correct: false, why: "Take your time. 是“慢慢来，不着急”。" },
        { text: "I’d love to.", correct: false, why: "I’d love to. 是欣然接受邀请。" },
        { text: "I know, right?", correct: false, why: "I know, right? 是热情附和“可不是嘛”。" }
      ]
    },
    {
      key: "story:S01E01:18", epCode: "S01E01", scene: 3, itemUid: "S01E01-18", speaker: "sheldon",
      setting: "4A 客厅 · 12:38",
      context: "对方举出反例，Sheldon 承认“这点有道理，我认”：",
      promptLine: "______. Let’s check the numbers again.",
      options: [
        { text: "Point taken", correct: true },
        { text: "Lesson pinned", correct: false, why: "正确应答是 Point taken。" },
        { text: "Hang on", correct: false, why: "Hang on 是“等一下”。" },
        { text: "Kick back", correct: false, why: "kick back 是歇一歇、放松一下。" }
      ]
    },
    {
      key: "story:S01E01:19", epCode: "S01E01", scene: 4, itemUid: "S01E01-19", speaker: "receptionist",
      setting: "精子库前台 · 01:07",
      context: "用代词 it 表示“在火车上把这张表填好”，正确语序是：",
      promptLine: "I’ll ______ on the train.",
      options: [
        { text: "fill it out", correct: true },
        { text: "fill out it", correct: false, why: "fill out 接代词 it / these 时，代词只能放中间 → fill it out!" },
        { text: "spell it up", correct: false, why: "填表是 fill out，讲清细节是 spell out。" },
        { text: "pick it out", correct: false, why: "pick out 是挑选，去取是 pick it up。" }
      ]
    },
    {
      key: "story:S01E01:20", epCode: "S01E01", scene: 4, itemUid: "S01E01-20", speaker: "sheldon",
      setting: "楼梯间 · 02:48",
      context: "Sheldon 说台阶高度只要误差 2 毫米就可能绊人：",
      promptLine: "If the height of a single step is ______ as little as 2 millimeters...",
      options: [
        { text: "off by", correct: true },
        { text: "out of", correct: false, why: "表示数量相差、误差为多少，固定用 be off by + 差值！" },
        { text: "up with", correct: false, why: "wind up with 是到头来得到。" },
        { text: "over by", correct: false, why: "正确表达是 be off by。" }
      ]
    },
    {
      key: "story:S01E01:22", epCode: "S01E01", scene: 4, itemUid: "S01E01-22", speaker: "leonard",
      setting: "楼下门口 · 17:59",
      context: "取电视进不了楼门，Leonard 说“我们碰到点小麻烦”：",
      promptLine: "We hit ______ with the front door.",
      options: [
        { text: "a little hitch", correct: true },
        { text: "a little favor", correct: false, why: "favor 是帮忙，小障碍/小麻烦是 a little hitch（反义 without a hitch）。" },
        { text: "a little trick", correct: false, why: "trick 是操作诀窍，小麻烦是 a little hitch。" },
        { text: "a little lesson", correct: false, why: "lesson 是教训，办事小障碍用 a little hitch。" }
      ]
    },
    {
      key: "story:S01E01:28", epCode: "S01E01", scene: 5, itemUid: "S01E01-28", speaker: "leonard",
      setting: "4A 客厅 · 08:43",
      context: "Leonard 说家里不常来客人，注意 company 前面能不能加 a：",
      promptLine: "We don’t usually ______.",
      options: [
        { text: "have company over", correct: true },
        { text: "have a company over", correct: false, why: "陷阱！这里的 company 指来访的客人，一般不加 a！" },
        { text: "invite a company", correct: false, why: "a company 像“一家公司”，来客人是 have company over。" },
        { text: "make company at home", correct: false, why: "固定搭配是 have company over。" }
      ]
    },
    {
      key: "story:S01E01:29", epCode: "S01E01", scene: 5, itemUid: "S01E01-29", speaker: "penny",
      setting: "4A 客厅 · 10:28",
      context: "朋友夸 “That view is incredible!”，你想热情附和“可不是嘛！”：",
      promptLine: "“That view is incredible.” — “______”",
      options: [
        { text: "I know, right?", correct: true },
        { text: "Point taken.", correct: false, why: "热情附和朋友的感叹用 I know, right? 比 I agree 更兴奋自然。" },
        { text: "This isn’t a good time.", correct: false, why: "这是婉拒“现在不太方便”。" },
        { text: "Take your time.", correct: false, why: "这是“慢慢来，不着急”。" }
      ]
    },
    {
      key: "story:S01E01:32", epCode: "S01E01", scene: 6, itemUid: "S01E01-32", speaker: "sheldon",
      setting: "精子库 · 01:57",
      context: "表达“结果又看了三集”，wind up 的过去式是：",
      promptLine: "I ______ watching three more episodes.",
      options: [
        { text: "wound up", correct: true },
        { text: "winded up", correct: false, why: "不规则变化！wind (/waɪnd/) 的过去式是 wound (/waʊnd/)！" },
        { text: "pinned up", correct: false, why: "pin your hopes on 是寄托希望。" },
        { text: "kicked up", correct: false, why: "放松是 kick back，结果做了某事是 wind up doing。" }
      ]
    },
    {
      key: "story:S01E01:33", epCode: "S01E01", scene: 6, itemUid: "S01E01-33", speaker: "penny",
      setting: "4A 客厅 · 11:56",
      context: "烦心事已经够多了，偏偏钥匙又丢了（放句首表示雪上加霜）：",
      promptLine: "______, I lost my keys.",
      options: [
        { text: "On top of everything else", correct: true },
        { text: "One less thing to worry about", correct: false, why: "那是少操一份心，雪上加霜是 On top of everything else!" },
        { text: "That’s the beauty of it", correct: false, why: "这是“妙就妙在这儿”。" },
        { text: "Make yourself at home", correct: false, why: "这是待客用语。" }
      ]
    },
    {
      key: "story:S01E01:34", epCode: "S01E01", scene: 6, itemUid: "S01E01-34", speaker: "leonard",
      setting: "楼梯间 · 19:34",
      context: "取电视惨败后，Leonard 愧疚道歉“对不起，连累你跟着受罪”：",
      promptLine: "I’m sorry I ______.",
      options: [
        { text: "dragged you through this", correct: true },
        { text: "broke up with you", correct: false, why: "那是分手！连累人跟着受罪是 drag someone through this。" },
        { text: "picked you up", correct: false, why: "pick you up 是去接你。" },
        { text: "pinned you on this", correct: false, why: "正确搭配是 drag someone through this。" }
      ]
    }
  ]
};
