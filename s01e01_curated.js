// S01E01 精选剧情对话题 + 精选语气雷达卡 + 全季角色与头衔配置
window.TBBT_CURATED = {
  characters: {
    leonard: { name: "Leonard", emoji: "🤓", bg: "#DBEAFE", role: "热心室友" },
    sheldon: { name: "Sheldon", emoji: "🧪", bg: "#CCFBF1", role: "理论物理学家" },
    penny: { name: "Penny", emoji: "🌸", bg: "#FCE7F3", role: "4B 新邻居" },
    howard: { name: "Howard", emoji: "🛸", bg: "#FEF3C7", role: "航天工程师" },
    raj: { name: "Raj", emoji: "🔭", bg: "#EDE9FE", role: "天体物理学家" },
    receptionist: { name: "前台", emoji: "📋", bg: "#F1F5F9", role: "帕萨迪纳" },
    kurt: { name: "路人 / 前任", emoji: "🚪", bg: "#FEE2E2", role: "剧集角色" }
  },

  ranks: [
    { minXp: 0, title: "4A 门外新邻居", icon: "📦" },
    { minXp: 150, title: "室友协议签署者", icon: "📜" },
    { minXp: 400, title: "中餐外卖常客", icon: "🥡" },
    { minXp: 800, title: "加州理工研究员", icon: "🧪" },
    { minXp: 1500, title: "弦理论口语达人", icon: "⚛️" },
    { minXp: 2600, title: "Bazinga 全季大师", icon: "🏆" },
    { minXp: 4000, title: "诺贝尔口语得主", icon: "🥇" }
  ],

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
        { text: "Be in your own league", correct: false, why: "out of my league 是配不上/超出能力。" }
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
        { text: "To what end", correct: false, why: "To what end? 是极正式地追问目的。" }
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
        { text: "Here we go.", correct: false, why: "Here we go. 是叹气说“又来了”。" },
        { text: "It’s out of my league.", correct: false, why: "out of my league 是配不上/超出能力。" }
      ]
    },
    {
      key: "story:S01E01:17", epCode: "S01E01", scene: 3, itemUid: "S01E01-17", speaker: "leonard",
      setting: "4A 客厅 · 12:26",
      context: "Sheldon 说新路线更糟，Leonard 好奇地追问原因“怎么说？”：",
      promptLine: "“The new route is worse.” — “______”",
      options: [
        { text: "How so?", correct: true },
        { text: "To what end?", correct: false, why: "日常请对方展开解释原因用 How so?，语调放轻更像好奇。" },
        { text: "Get lost!", correct: false, why: "Get lost! 是粗鲁命令“滚开”。" },
        { text: "Take your time.", correct: false, why: "Take your time. 是“慢慢来”。" }
      ]
    },
    {
      key: "story:S01E01:18", epCode: "S01E01", scene: 3, itemUid: "S01E01-18", speaker: "sheldon",
      setting: "4A 客厅 · 12:38",
      context: "对方举出反例，Sheldon 承认“这点有道理，我认”：",
      promptLine: "______. Let’s check the numbers again.",
      options: [
        { text: "Point taken", correct: true },
        { text: "What’s your point", correct: false, why: "What’s your point? 是追问结论，承认有道理是 Point taken!" },
        { text: "Lesson pinned", correct: false, why: "正确应答是 Point taken。" },
        { text: "Smooth", correct: false, why: "Smooth 常作反话挖苦。" }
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
        { text: "pick it out", correct: false, why: "pick out 是挑选。" }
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
      setting: "Kurt 楼下 · 17:59",
      context: "取电视进不了楼门，Leonard 说“我们碰到点小麻烦”：",
      promptLine: "We hit ______ with the front door.",
      options: [
        { text: "a little hitch", correct: true },
        { text: "a little muscle", correct: false, why: "小障碍/小麻烦是 a little hitch（反义 without a hitch）。" },
        { text: "a little jerk", correct: false, why: "jerk 是骂人混蛋。" },
        { text: "a little scene", correct: false, why: "have a scene 是闹得难堪。" }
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
        { text: "Here we go.", correct: false, why: "叹气说 Here we go 是“又来了”。" }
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
        { text: "hit on you", correct: false, why: "hit on someone 是调情搭讪。" },
        { text: "pinned you on this", correct: false, why: "正确搭配是 drag someone through this。" }
      ]
    },
    {
      key: "story:S01E01:41", epCode: "S01E01", scene: 7, itemUid: "S01E01-41", speaker: "leonard",
      setting: "楼梯间 · 19:56",
      context: "自嘲“那场国际象棋比赛远超我的实力”，用本集习语：",
      promptLine: "That chess tournament is way ______.",
      options: [
        { text: "out of my league", correct: true },
        { text: "off by my league", correct: false, why: "固定习语是 be out of one's league。" },
        { text: "done with my league", correct: false, why: "be done with 是受够了/完成了。" },
        { text: "on my league", correct: false, why: "正确介词是 out of。" }
      ]
    },
    {
      key: "story:S01E01:46", epCode: "S01E01", scene: 8, itemUid: "S01E01-46", speaker: "sheldon",
      setting: "楼道 · 18:47",
      context: "瘦弱的 Sheldon 认真说“你负责谈，我负责当打手撑场”：",
      promptLine: "You do the talking. I’ll ______.",
      options: [
        { text: "be the muscle", correct: true },
        { text: "be the hitch", correct: false, why: "hitch 是小麻烦，当打手/出力撑场是 be the muscle。" },
        { text: "be the jerk", correct: false, why: "jerk 是混蛋。" },
        { text: "be the guts", correct: false, why: "正确俚语是 be the muscle。" }
      ]
    },
    {
      key: "story:S01E01:48", epCode: "S01E01", scene: 8, itemUid: "S01E01-48", speaker: "raj",
      setting: "4A 客厅 · 20:40",
      context: "朋友把约会对象名字叫错了，你拖长音挖苦“你可真行啊”：",
      promptLine: "“I called my date by the wrong name.” — “______”",
      options: [
        { text: "Smooth.", correct: true },
        { text: "Holy smokes!", correct: false, why: "出糗时拖长音反话挖苦用 Smooth." },
        { text: "Hang on.", correct: false, why: "Hang on. 是等一下。" },
        { text: "I’d love to.", correct: false, why: "这是欣然答应邀请。" }
      ]
    }
  ],

  e01Radar: [
    {
      key: "radar:S01E01:13", epCode: "S01E01", itemUid: "S01E01-13",
      situation: "开会时同事讲了 5 分钟数据，你直接打断问：\"What’s your point?\"",
      verdict: "caution", verdictLabel: "⚠️ 留意语气/对象",
      explanation: "直问 What’s your point? 像在质疑对方。开会更稳妥的问法：How does that affect our plan?"
    },
    {
      key: "radar:S01E01:15", epCode: "S01E01", itemUid: "S01E01-15",
      situation: "朋友拉你闲聊八卦，你一脸严肃回一句：\"To what end?\"",
      verdict: "caution", verdictLabel: "⚠️ 过于正式（自带 Sheldon 笑点）",
      explanation: "To what end? 措辞非常郑重，日常讨论目标可以说 What are we trying to achieve?"
    },
    {
      key: "radar:S01E01:04", epCode: "S01E01", itemUid: "S01E01-04",
      situation: "朋友第一次来家做客，你笑着说：\"Make yourself at home. I’ll put the kettle on.\"",
      verdict: "safe", verdictLabel: "🌟 日常高频 · 放心用",
      explanation: "非常暖心自然的待客用语！多位客人时把 yourself 换成 yourselves。"
    },
    {
      key: "radar:S01E01:07", epCode: "S01E01", itemUid: "S01E01-07",
      situation: "朋友问 \"Do you mind if I open the window?\"，你不介意，直接热情回：\"Yes!\"",
      verdict: "caution", verdictLabel: "⚠️ 踩坑！容易让人以为你介意",
      explanation: "Do you mind...? 问“你介意吗？”，单答 Yes 容易让人以为你介意！应答 No, go ahead."
    },
    {
      key: "radar:S01E01:35", epCode: "S01E01", itemUid: "S01E01-35",
      situation: "同事刚犯错，你拍拍他问：\"Have you learned your lesson?\"",
      verdict: "caution", verdictLabel: "⚠️ 像在居高临下训人",
      explanation: "说自己 I’ve learned my lesson. 是反省（高频安全），反问别人就容易像训话！"
    },
    {
      key: "radar:S01E01:45", epCode: "S01E01", itemUid: "S01E01-45",
      situation: "赶工需要安静，你对旁边的同事说：\"Get lost!\"",
      verdict: "caution", verdictLabel: "⚠️ 粗鲁命令 · 极易伤人",
      explanation: "Get lost! 是“滚开！”。请人暂时别打扰应改说 I need a little space."
    },
    {
      key: "radar:S01E01:12", epCode: "S01E01", itemUid: "S01E01-12",
      situation: "请邻居周末帮忙喂猫，补一句：\"It’s okay if you say no.\"",
      verdict: "safe", verdictLabel: "🌟 日常高频 · 情商拉满",
      explanation: "提出费时间的请求时提前说明可以拒绝，配合 Can I ask you a favor? 效果极佳！"
    },
    {
      key: "radar:S01E01:38", epCode: "S01E01", itemUid: "S01E01-38",
      situation: "想问“他刚才是在跟我普通聊天吗”，却用了 \"Was he hitting on me?\"",
      verdict: "caution", verdictLabel: "⚠️ 含调情追求意味",
      explanation: "hit on someone 带示爱或性吸引意味，普通友好搭话用 start a conversation。"
    },
    {
      key: "radar:S01E01:42", epCode: "S01E01", itemUid: "S01E01-42",
      situation: "吵架时对人说 \"I’m done with you.\" 跟下班说 \"I’m done with work.\" 语气一样轻吗？",
      verdict: "caution", verdictLabel: "⚠️ 对人说语气极重！",
      explanation: "对事只是忙完了/下班了，对人则是“受够了，不想再来往”！"
    },
    {
      key: "radar:S01E01:29", epCode: "S01E01", itemUid: "S01E01-29",
      situation: "好朋友感叹夕阳绝美，你兴奋地接一句：\"I know, right?\"",
      verdict: "safe", verdictLabel: "🌟 日常高频 · 超地道",
      explanation: "比干巴巴的 I agree 热情自然得多，非常适合附和朋友！"
    },
    {
      key: "radar:S01E01:44", epCode: "S01E01", itemUid: "S01E01-44",
      situation: "只是不太喜欢某位新同学，就脱口而出 \"I hate his guts.\"",
      verdict: "caution", verdictLabel: "⚠️ 程度过猛 · 慎用",
      explanation: "hate someone’s guts 是“恨透了/恨之入骨”，比 don’t like 强烈得多。"
    },
    {
      key: "radar:S01E01:09", epCode: "S01E01", itemUid: "S01E01-09",
      situation: "正在忙突然接到电话，你说：\"This isn’t a good time. Can I call you back at six?\"",
      verdict: "safe", verdictLabel: "🌟 日常高频 · 教科书婉拒",
      explanation: "婉拒的同时给出替代时间，体面又周到！"
    }
  ]
};
