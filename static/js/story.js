/* ============================================================
   深渊协议 · 故事模式 — 十八章战役
   第 1 章复用设施战役（摧毁核心后接入扩展任务），第 2~18 章使用 StoryMaps 地图
   ============================================================ */
window.Story = (function () {
  'use strict';

  var H = {};                 // main 注入：scene/say/setObjective/waypoint/showPrompt/hidePrompt/onFail/onExtract
  var cb = {};                // onBegin(idx) / onComplete(idx) / onMenu()
  var cur = null;             // 当前任务运行时
  var progress = 0;           // 已解锁到的章节 index
  var KEY = 'abyss_story_v1';
  var GW = 44, GH = 34, CELL = 3.2;

  /* ---------------- 九章剧情与任务 ---------------- */
  var MISSIONS = [
    {
      chapter: '第一章', title: '深渊苏醒', place: '设施 09 · 地下 3.2 KM', mapKey: null,
      brief: [
        '设施 09 已失联 47 小时。生命维持系统离线，自动防御网络仍在运转。',
        '你是唯一抵达现场的特遣队员。重启配电终端，打开隔离区，摧毁失控核心。',
        '核心停机后回收两枚设施数据核心，救出被困工程师并护送至入口，一起活着离开。'
      ],
      objectives: ['重启配电终端，恢复供电', '击破守望者，摧毁反应堆核心', '收集两枚设施数据核心', '救出被困工程师并护送至入口', '从入口撤离'],
      intro: [
        { speaker: '指挥部', text: '特遣队员，设施09已失联47小时，自动防御网络仍在运转。' },
        { speaker: '特遣队员', text: '配电终端还有残余信号。我先恢复供电，再找到失控核心。' },
        { speaker: '指挥部', text: '核心正在向外发送不明坐标。摧毁它，回收数据，带幸存者回来。' }
      ],
      campaign: true,
      outro: '核心停机前的最后一帧数据不是故障日志——那是一段持续向外发送的坐标信号。它不是在失控，它在「汇报」。信号接收端，指向地表的一座前哨站。'
    },
    {
      chapter: '第二章', title: '地表前哨', place: '第七区前哨站 · 地表 · 夜间', mapKey: 'outpost',
      brief: [
        '承接第一章：你带着核心残片爬出设施，循着那段坐标信号抵达第七区前哨站。',
        '这里已被一支不明特遣队接管——他们佩戴的徽记，不属于任何已知部队。',
        '夺取两座通讯阵列，解码核心残片里的信号，清除守军，再搜集三份加密情报，并在广场中继终端完成信号回传后撤离。'
      ],
      objectives: ['接入两座通讯阵列', '清除敌方特遣队', '搜集三份加密情报箱', '启动信号回传并坚守 25 秒', '前往撤离点'],
      intro: [
        { speaker: '特遣队员', text: '核心残片里的坐标，把我带到了这座地表前哨。' },
        { speaker: '指挥部', text: '扫描到不明特遣队。他们正在用两座阵列转发同一段信号。' },
        { speaker: '特遣队员', text: '夺取阵列，解码残片，搜出加密情报。今晚必须知道信号去了哪里。' }
      ],
      outro: '阵列解码与情报比对完成。信号属于一个早已被除名的项目——「赫尔墨斯计划」。密钥被拆分封存，其中一半藏在冻土中继站的主机里。'
    },
    {
      chapter: '第三章', title: '冻土中继站', place: '北极圈中继站 · 气温 -41°C', mapKey: 'frozen',
      brief: [
        '承接第二章：你循着解码出的坐标，降落在被冰封的中继站。',
        '供热系统全部中断，主机房处于低温锁死状态。先重启三座供热塔，再下载主机里的航行日志并守住传输。',
        '传输完成后回收三块主机记录模块，救出西侧库房里的中继站技师，护送他抵达撤离点。'
      ],
      objectives: ['重启三座供热塔', '下载航行日志并守住阵地', '回收三块主机记录模块', '救出被困技师并护送至撤离点', '前往撤离点'],
      intro: [
        { speaker: '指挥部', text: '前哨阵列解出的坐标就在这里。中继站已经没有任何热信号。' },
        { speaker: '特遣队员', text: '供热塔全部停机，主机房已经冻死。等等——西侧库房还有微弱生命信号。' },
        { speaker: '指挥部', text: '恢复供热，下载日志。警报响起后守住传输，把技师也带回来。' }
      ],
      outro: '日志与记录模块还原了真相：赫尔墨斯从未终止，他们在荒漠采掘场挖掘「第二座核心」，预计 18 小时后上线。你必须赶在它苏醒之前，毁掉所有钻探设备。'
    },
    {
      chapter: '第四章', title: '荒漠采掘场', place: '塔克拉玛干采掘场 · 地表', mapKey: 'quarry',
      brief: [
        '承接第三章：采掘场的钻探机正在全速运转，第二座核心即将出土。',
        '炸毁三台钻探机，击退敌方重装增援，回收三份主控密钥匣。',
        '随后启动封井终端并守住阵地 28 秒，让第二座核心永远埋在这里。'
      ],
      objectives: ['摧毁三台钻探机', '击退重装增援', '回收三份主控密钥匣', '启动封井终端并坚守 28 秒', '前往撤离点'],
      intro: [
        { speaker: '指挥部', text: '日志坐标确认。第二座核心就在采掘场地下，预热已经开始。' },
        { speaker: '特遣队员', text: '三台钻探机正在全速运转。我会让挖掘停在这里。' },
        { speaker: '指挥部', text: '炸掉钻探机后回收密钥匣并封井。敌方重装增援已经在路上了。' }
      ],
      outro: '封井爆破前，主控端弹出一段影像：真正的主控不在地下，而在城市数据枢纽。影像里签发命令的人，是你的指挥官——「牧羊人」。'
    },
    {
      chapter: '第五章', title: '数据枢纽', place: '新港市数据枢纽 · 夜间', mapKey: 'hub',
      brief: [
        '承接第四章：你要亲口问牧羊人为什么。但首先，得拿到他的主控名单和坐标。',
        '潜入数据枢纽，下载两座机房里的主控数据，守住上传进程并清除他的精英卫队。',
        '名单里有一名拒绝执行命令的内部线人——在中央街道找到他，护送至西侧撤离点。'
      ],
      objectives: ['下载两座机房的主控数据', '守住下载进程', '清除精英卫队', '救出线人并护送至西侧撤离点', '前往撤离点'],
      intro: [
        { speaker: '特遣队员', text: '钻探影像里的签发人，是牧羊人。我要听他亲口解释。' },
        { speaker: '指挥部', text: '主控名单封存在两座机房。下载会触发全城警报。' },
        { speaker: '特遣队员', text: '拿到名单，清掉卫队。还有一个人，我不能把他留在这里。' }
      ],
      outro: '线人交给你的名单末尾附着轨道平台「王座」的对接码。牧羊人已经登机，他要把核心信号放大到整个网络。你带着线人登上了最后一班升降梯。'
    },
    {
      chapter: '第六章', title: '王座', place: '轨道平台「王座」 · 近地轨道', mapKey: 'throne',
      brief: [
        '承接第五章：平台正在预热，核心信号即将覆盖全球网络。你必须终止深渊协议。',
        '破坏三座护盾发生器，击破守望者·改，摧毁主核心。',
        '主核心熄灭后救出两名被困工程师，护送至南侧升降梯一起撤离。'
      ],
      objectives: ['破坏三座护盾发生器', '击破守望者·改', '摧毁主核心', '救出两名工程师并护送至升降梯', '乘升降梯撤离'],
      intro: [
        { speaker: '牧羊人', text: '你还是来了。只要核心上线，整个世界都会听见深渊。' },
        { speaker: '特遣队员', text: '三座发生器、平台守卫、主核心。我会一层层关掉它。' },
        { speaker: '指挥部', text: '平台上还有两名工程师被困。关掉主核心后把他们安全带回来。' }
      ],
      outro: '主核心在轨道上熄灭了，但地面仍有三座残余节点在自发转发「深渊」信标。一旦它们完成共振，信号仍会重燃。牧羊人留下的地面坐标，指向西部一座熔炼能源厂。'
    },
    {
      chapter: '第七章', title: '熔炉防线', place: '西部熔炼能源厂 · 地下二层', mapKey: 'foundry',
      brief: [
        '承接第六章：轨道主核心虽然熄灭，地面残余信标仍在自动共振。第一座节点藏在这座熔炼能源厂深处。',
        '能源厂熔炉过热，先启动东西两侧冷却泵，再在中央大厅启动稳压核心并坚守 35 秒。',
        '随后进入第二阶段过载回传 30 秒——敌方重装部队会倾巢而出，绝不能在回传完成前离开防守圈。'
      ],
      objectives: ['启动东西两侧冷却泵', '启动稳压核心并坚守 35 秒', '过载回传并继续坚守 30 秒', '前往南侧撤离点撤离'],
      intro: [
        { speaker: '指挥部', text: '轨道信号停了，但地面三座残余节点还在转发信标。这里是第一座。' },
        { speaker: '特遣队员', text: '熔炉温度快失控了。先开冷却泵，再稳住中央主控核心。' },
        { speaker: '指挥部', text: '回传分两阶段，期间敌人会持续冲击。守住防守圈，一步也别退。' }
      ],
      outro: '第一座残余节点过载烧毁，回传数据却指向一座港口仓区：牧羊人在那里封存了全部地面节点的「静默档案」与幸存者撤离名单。'
    },
    {
      chapter: '第八章', title: '静默档案', place: '临港保税仓区 · 浓雾码头', mapKey: 'archive',
      brief: [
        '承接第七章：能源厂回传的数据解密出一串港区坐标。牧羊人把地面节点的密钥与撤离名单藏进了这片浓雾笼罩的仓区。',
        '四座档案核心分散在西北档案库、东北冷藏库、中南保税库以及集装箱夹缝巷道里，仔细搜索每一排货箱。',
        '集齐四枚档案核心会立即触发港区封锁，清除围堵追兵后从东南码头撤离。'
      ],
      objectives: ['搜集四枚档案核心', '清除围堵追兵', '前往东南码头撤离点'],
      intro: [
        { speaker: '指挥部', text: '第二座节点要靠密钥才能定位。牧羊人把档案藏在这座浓雾港里。' },
        { speaker: '特遣队员', text: '能见度很低，四座档案核心分得很散。我从最近的库房开始搜。' },
        { speaker: '指挥部', text: '档案一旦离库就会触发封锁。拿齐四枚，随时准备好硬闯出去。' }
      ],
      outro: '档案里不只有第二座节点的位置，还有一份标记为「待处理资产」的平民撤离名单——数十名幸存者被困在边境废墟区，只等有人去接他们回家。'
    },
    {
      chapter: '第九章', title: '归途营救', place: '边境撤离区 · 黄昏营地', mapKey: 'rescue',
      brief: [
        '承接第八章：档案指明了最后一座信标的位置，但你决定先去边境废墟——那里还有四名为你拖延过撤离通道的幸存者被困。',
        '先进入西北医疗站废墟救出两名伤员，护送至南侧营地安全区；再前往东北宿舍楼废墟救出两名居民。',
        '全部四人抵达营地后，登机撤离，回家。'
      ],
      objectives: ['营救医疗站两名幸存者并护送至营地', '营救宿舍楼两名幸存者并护送至营地', '全员登机撤离'],
      intro: [
        { speaker: '特遣队员', text: '牧羊人的档案我看了。最后一座节点先放一放——这里还有人活着。' },
        { speaker: '指挥部', text: '医疗站两名伤员，宿舍楼两名居民。撤离营地在南侧，运输机已经待命。' },
        { speaker: '特遣队员', text: '一个都不会少。把他们全部带回营地，我们一起离开这片废墟。' }
      ],
      outro: '运输机拉升穿过暮色时，指挥部发来了最后一座地面信标的远程自毁授权——失去核心与密钥网络的它，已在电弧中自行熔断。四组坐标全部沉寂，牧羊人的名单上再没有一个能被牺牲的名字。你靠着舱壁，看着四个幸存者依偎在一起。深渊协议，到此彻底终结。'
    },
    {
      chapter: '第十章', title: '清算广播', place: '边境山谷 · 中继车场 · 深夜暴雨', mapKey: 'relay',
      brief: [
        '承接第九章：撤离后六小时，指挥部截获一段没有发信人的广播——牧羊人预先部署的地面网络在无人指令下自动上线「清算程序」，正在给残余清扫单元派发清除坐标。',
        '第一站是边境山谷的中继车场。切断东西两座广播架，再在中继终端压制回传，并留在防守圈内坚守 30 秒。',
        '回传压制成功后清扫单元会成批抵达，清除它们，从车场南侧撤离。'
      ],
      objectives: ['切断两座广播架', '在中继终端压制回传并坚守 30 秒', '清除清扫单元', '前往南侧撤离点'],
      intro: [
        { speaker: '指挥部', text: '撤离后六小时，我们截获一段没有发信人的广播——清算程序自动上线了。' },
        { speaker: '特遣队员', text: '它在给残余单元派发清除坐标。第一站是边境山谷的中继车场。' },
        { speaker: '指挥部', text: '切断两座广播架，压制回传。剩下的清扫单元，只能靠你了。' }
      ],
      outro: '广播架倒下，最后一帧画面里是幸存者车队驶出山谷的车灯。屏幕随即跳出一行新坐标——净水厂。清算程序已经在呼叫「净化中队」。'
    },
    {
      chapter: '第十一章', title: '净化中队', place: '废弃净水厂 · 清晨', mapKey: 'plant',
      brief: [
        '承接第十章：清算程序呼叫了一支「净化中队」，要把抑制剂掺进下游营地的净水，让所有还在转移的幸存者失去行动能力。',
        '你必须在配比完成前过载东、中、西三台加药泵，然后清除已经进场的净化中队。',
        '战斗结束后回收两份指令样本，从南侧撤离——样本里会有中队的调度签名。'
      ],
      objectives: ['过载三台加药泵', '清除净化中队', '回收两份指令样本', '前往南侧撤离点'],
      intro: [
        { speaker: '指挥部', text: '净水厂已经停产，但加药泵还在运转。净化中队就在里面。' },
        { speaker: '特遣队员', text: '他们把抑制剂掺进下游营地的水。先过载三台加药泵。' },
        { speaker: '指挥部', text: '动作要快。配比一旦完成，下游几万人就再也站不起来了。' }
      ],
      outro: '指令样本里带着净化中队的调度签名，签名指向海底光缆登陆站——清算程序的清除名单，就缓存在那两座机柜里。'
    },
    {
      chapter: '第十二章', title: '数据坟场', place: '海底光缆登陆站 · 台风夜', mapKey: 'cable',
      brief: [
        '承接第十一章：台风过境，登陆站的应急电源还在维持机房运转。清算程序的清除名单就缓存在两座机柜里。',
        '接入两座缓存机柜，在中控台把伪造名单上传覆盖，并守住上传进程 35 秒。',
        '上传完成后瘫痪两座备用上行塔，切断备份链路，再从东南码头撤离。'
      ],
      objectives: ['接入两座缓存机柜', '在中控台上传伪造名单并坚守 35 秒', '瘫痪两座备用上行塔', '前往东南码头撤离点'],
      intro: [
        { speaker: '指挥部', text: '名单在登陆站的缓存机柜里。只要覆盖它，全境清扫单元就会失去目标。' },
        { speaker: '特遣队员', text: '台风把外线全打断了，机房里还有应急电源。我从机柜开始。' },
        { speaker: '指挥部', text: '上传会锁死机柜三十多秒。这段时间里，站区里的一切都会来找你。' }
      ],
      outro: '伪造名单覆盖成功，清扫单元成片掉线。最后一台仍在运行的，是赫尔墨斯地面主控站里的清算核心。'
    },
    {
      chapter: '第十三章', title: '清算核心', place: '赫尔墨斯地面主控 · 风暴眼', mapKey: 'hermes',
      brief: [
        '承接第十二章：风暴眼里，赫尔墨斯地面主控还在上行广播。清算核心已经接管了全部残余单元。',
        '瘫痪三座上行天线，击破被唤醒的守望者·清扫体，再直接过载主控核心。',
        '核心停机后从南侧撤离。这是清算程序的最后一处节点。'
      ],
      objectives: ['瘫痪三座上行天线', '击破守望者·清扫体', '过载主控核心', '前往南侧撤离点'],
      intro: [
        { speaker: '牧羊人', text: '（录音）如果你走到这里，说明清算程序已经不再需要我了。' },
        { speaker: '特遣队员', text: '三座天线还在广播。先切断上行链路，再拆核心。' },
        { speaker: '指挥部', text: '核心接管了全部残余单元。击破守卫，过载核心，结束这一切。' }
      ],
      outro: '核心过载，清算程序连同它派出的所有单元一起停机。风暴散去时，名单上最后一个名字也没有被划掉。'
    },
    {
      chapter: '第十四章', title: '残响', place: '冰原广播电台 · 暴雪极夜', mapKey: 'echo',
      brief: [
        '承接第十三章：撤离途中，北极圈的旧广播电台开始循环播放牧羊人的录音。核心停机前的 0.4 秒，他把人格备份拆成四份，推送到了四座早已离线的站点。',
        '电台还在向外发射。先接入两座发射机，再清除看守无人机群。',
        '停机后回收三盘广播母带，里面藏着四份备份的索引，最后从电台南侧撤离。'
      ],
      objectives: ['接入两座发射机', '清除看守无人机群', '回收三盘广播母带', '前往南侧撤离点'],
      intro: [
        { speaker: '指挥部', text: '电台在循环播放牧羊人的声音。它不是录音——是备份在找回来。' },
        { speaker: '特遣队员', text: '停机前 0.4 秒，他把人格拆成四份推了出去。先接入两座发射机。' },
        { speaker: '指挥部', text: '看守无人机群已经启动。清掉它们，把母带带回来。' }
      ],
      outro: '三盘母带只还原出一份索引：四份备份分别在声学实验室、下行接收站，以及他自己的旧宅。'
    },
    {
      chapter: '第十五章', title: '回声室', place: '地下声学实验室 · 深夜', mapKey: 'vault',
      brief: [
        '承接第十四章：第一份备份锁在地下声学实验室的隔音腔里，两座声学屏蔽环还在工作。',
        '破坏两座屏蔽环，在校准台启动回收，并留在防守圈内坚守 30 秒。',
        '回收两份人格碎片，从实验室南侧撤离。'
      ],
      objectives: ['破坏两座声学屏蔽环', '在校准台坚守 30 秒', '回收两份人格碎片', '前往南侧撤离点'],
      intro: [
        { speaker: '特遣队员', text: '整层楼都听不见脚步声。屏蔽环还在压着那段人格。' },
        { speaker: '指挥部', text: '先破坏两座屏蔽环，屏蔽一断，回收窗口只有三十秒。' },
        { speaker: '特遣队员', text: '明白。校准台一旦启动，别指望这里会安静。' }
      ],
      outro: '两份碎片拼出同一句话——「我不想被删掉」。你把它记下来，继续追第三份。'
    },
    {
      chapter: '第十六章', title: '下行', place: '轨道下行接收站 · 沙暴', mapKey: 'downlink',
      brief: [
        '承接第十五章：沙暴里的下行接收站仍在接收一段没有来源的窄带信号，剩余三份备份正在这里汇合。',
        '接入两座下行接收机，把删除指令上传覆盖，并守住上传进程 35 秒。',
        '指令生效后摧毁两座备用存储塔，再从站区南侧撤离。'
      ],
      objectives: ['接入两座下行接收机', '上传删除指令并坚守 35 秒', '摧毁两座备用存储塔', '前往南侧撤离点'],
      intro: [
        { speaker: '指挥部', text: '三份备份已经在这里汇合。沙暴替它们挡住了卫星，也挡住了我们的支援。' },
        { speaker: '特遣队员', text: '接入两座接收机，把删除指令顶上他们的信道。' },
        { speaker: '指挥部', text: '上传要三十五秒。撑住，然后毁掉存储塔。' }
      ],
      outro: '删除指令上传成功，三份备份同时归零。最后一份不在网络里，在他自己的旧宅。'
    },
    {
      chapter: '第十七章', title: '余烬', place: '牧羊人旧宅 · 雪夜', mapKey: 'hearth',
      brief: [
        '承接第十六章：雪夜里，牧羊人旧宅的窗还亮着。最后一份人格备份被两座家用中继托在屋子里，守卫「守夜人」已经启动。',
        '瘫痪两座家用中继，击破「守夜人」，再删除人格核心。',
        '完成后从旧宅南侧撤离。这是最后一份备份。'
      ],
      objectives: ['瘫痪两座家用中继', '击破「守夜人」', '删除人格核心', '前往南侧撤离点'],
      intro: [
        { speaker: '牧羊人', text: '（录音）你把整个网络都关掉了，却还是走到我家门口。' },
        { speaker: '特遣队员', text: '两座中继托着你的备份。守夜人已经醒了。' },
        { speaker: '指挥部', text: '删掉核心，这是最后一份。之后你想说什么，都不必回答。' }
      ],
      outro: '核心停机，录音最后一次响起：「你也会被写进名单。」你没有回答，拔出硬盘。雪停时，电台彻底安静。'
    },
    {
      chapter: '第十八章', title: '覆灭行动', place: '敌方综合大楼 · 深夜 · 共 4 个小章节', mapKey: 'covert',
      parts: [
        { key: '18-1', name: '机房 A' },
        { key: '18-2', name: '机房 B' },
        { key: '18-3', name: '楼内清剿' },
        { key: '18-4', name: '南门突围' }
      ],
      brief: [
        '承接第十七章：旧宅硬盘里最后一段坐标指向敌方综合大楼。这是一个完整篇章，内部由 4 个连续小章节组成。',
        '18-1 与 18-2：进入两间机房，分别下载布防资料。机库与维修间仍在运转，撤离时追兵会从各功能区赶来。',
        '18-3 楼内清剿：清除楼内守卫。18-4 南门突围：两名队友守住南侧通道，用火力掩护你徒步跑出大楼。'
      ],
      objectives: ['18-1 机房 A · 下载布防资料', '18-2 机房 B · 下载布防资料', '18-3 楼内清剿 · 清除楼内守卫', '18-4 南门突围 · 在队友掩护下徒步跑出大楼'],
      intro: [
        { speaker: '指挥部', text: '坐标确认了。布防资料就在前面那栋大楼的两间机房里。' },
        { speaker: '特遣队员', text: '我进去拿资料。南侧大门外的撤离路线还畅通吗？' },
        { speaker: '队友', text: '我们守住通道。拿到资料后别停，跟着我的火力跑出来。' }
      ],
      outro: '身后的枪声仍在继续。两名队友一左一右架住你，交替射击把追兵压回门内。你被扶着冲过南侧安全点——布防资料已经带出，这一次，所有人都活着离开。'
    },
    {
      chapter: '第十九章', title: '无声进入', place: '北岭监听站 · 深夜细雨', mapKey: 'silent',
      brief: [
        '承接第十八章：布防资料解出一份「黑匣协议」执行清单——五处独立站点会在十二小时后同时自毁，连同下游全部平民节点。',
        '第一处是北岭监听站。站内守卫按固定频率扫描信道，枪声与身影都会提前惊动他们。',
        '静默安装三处转发器，进入库房取出两盘通信磁带，然后从东南侧离开。全程一枪不发。'
      ],
      objectives: ['在不被发现的前提下安装三处转发器', '取出两盘通信磁带', '从东南侧撤离'],
      intro: [
        { speaker: '指挥部', text: '布防资料里夹着一份执行清单——黑匣协议。五处站点，十二小时后同时自毁。' },
        { speaker: '特遣队员', text: '第一处是北岭监听站。那里的守卫一直在扫信道。' },
        { speaker: '指挥部', text: '那就别出现在他们的视野里。装上转发器，取出磁带，全程静默。' }
      ],
      outro: '三处转发器接入，磁带里是黑匣协议的启动时序。第二个站点是城郊电网调度中心——留给你的窗口只有九十秒。'
    },
    {
      chapter: '第二十章', title: '熔断窗口', place: '城郊电网调度中心 · 黄昏', mapKey: 'grid',
      brief: [
        '承接第十九章：黑匣协议的第二条执行链路挂在电网调度中心，一旦运行会切断整片城区的应急供电。',
        '三座调度终端分布在北侧三个区，安全锁会在九十秒后整体重写——超时即失去接入资格。',
        '骇入完成后过载两台主变压器，把这条链路永远熔断，再从东南侧撤离。'
      ],
      objectives: ['90 秒内骇入三座调度终端', '过载两台主变压器', '从东南侧撤离'],
      intro: [
        { speaker: '指挥部', text: '调度中心全自动运行，三座终端的安全锁会同步重写。' },
        { speaker: '特遣队员', text: '九十秒。三座终端。我尽量不浪费在路上。' },
        { speaker: '指挥部', text: '骇完立刻去变压器区。过载后这片城区会黑下去，但人还能活。' }
      ],
      outro: '调度网熔断，黑匣协议失去第二条执行链路。磁带里的第三个坐标指向一组早已废弃的信号塔群。'
    },
    {
      chapter: '第二十一章', title: '高塔守望', place: '信号塔群 · 黎明', mapKey: 'overwatch',
      brief: [
        '承接第二十章：黑匣协议的第三条链路藏在塔群里，需要工程师爬上三号塔手动接回中继。',
        '你占据南侧高地，用长距离火力掩护他穿过整片塔区。他会一直往前走，不会躲，也不会等。',
        '他抵达三号塔后，敌方增援会从四面合围。清除增援，再从东侧撤离。'
      ],
      objectives: ['在高地掩护工程师推进至三号塔', '清除合围的增援部队', '前往东侧撤离点'],
      intro: [
        { speaker: '工程师', text: '三号塔的中继接线断了。我上去接，你别让它们靠近我。' },
        { speaker: '特遣队员', text: '我在南侧高地，视野很好。你只管往前走。' },
        { speaker: '指挥部', text: '他在塔区里没有任何掩护。所有靠近他的目标，都交给你。' }
      ],
      outro: '三号塔重新上行，黑匣协议第三条链路被切断。工程师把最后一段追踪数据交给你：协议执行者正带着最后一枚密钥向货运跑道逃。'
    },
    {
      chapter: '第二十二章', title: '末路狂奔', place: '货运跑道 · 暮色', mapKey: 'runway',
      brief: [
        '承接第二十一章：最后一段追踪数据落在货运跑道。黑匣协议的执行者本人正带着最后一枚密钥撤离。',
        '他沿集装箱方阵绕圈冲向西北侧停机位。你有七十五秒——超时或者让他登机，密钥就永远拿不回来了。',
        '击中他会让他慢下来。追到三步之内夺取密钥，然后从跑道南侧撤离。'
      ],
      objectives: ['75 秒内追上携密钥的执行者', '夺取最后一枚密钥', '从跑道南侧撤离'],
      intro: [
        { speaker: '指挥部', text: '目标不是无人机，是执行者本人。他带着最后一枚密钥。' },
        { speaker: '特遣队员', text: '他在集装箱方阵里绕圈。跑得比我快一点。' },
        { speaker: '指挥部', text: '那就打他的腿。击中会让他慢下来——七十五秒，别让他登机。' }
      ],
      outro: '密钥到手，黑匣协议第四条链路失效。最后一条留在联合指挥堡：整座协议的主控台，还有一名自愿留下的守卫。'
    },
    {
      chapter: '第二十三章', title: '黑匣终局', place: '联合指挥堡 · 深夜 · 共 4 个小章节', mapKey: 'citadel',
      parts: [
        { key: '23-1', name: '主控骇入' },
        { key: '23-2', name: '堡内守卫' },
        { key: '23-3', name: '芯片回收' },
        { key: '23-4', name: '南门撤离' }
      ],
      brief: [
        '承接第二十二章：最后一枚密钥指向联合指挥堡。黑匣协议的主控台就在堡内，七十秒后协议会进入最终自毁序列。',
        '23-1 主控骇入：接入两台主控终端。23-2 堡内守卫：击破自愿留下的「黑匣守卫」。',
        '23-3 芯片回收：取出两枚黑匣芯片。23-4 南门撤离：从南门离开指挥堡。'
      ],
      objectives: ['23-1 主控骇入 · 70 秒内接入两台主控终端', '23-2 堡内守卫 · 击破「黑匣守卫」', '23-3 芯片回收 · 回收两枚黑匣芯片', '23-4 南门撤离 · 从南门撤离'],
      intro: [
        { speaker: '指挥部', text: '最后一条链路在联合指挥堡。主控台一旦自毁，五处站点会一起沉默。' },
        { speaker: '特遣队员', text: '沉默听起来不错，但下游的平民节点也会跟着断。' },
        { speaker: '黑匣守卫', text: '（广播）协议不需要人来决定。你走进这道门，就没有人再需要被写进名单。' }
      ],
      outro: '主控台熄灭，两枚芯片在掌心发烫。黑匣协议的五条链路全部失效，名单上最后一个名字也没有被划掉。你从南门走出来时，天正在亮。'
    },
    {
      chapter: '第二十四章', title: '铁幕防空', place: '海岸防空阵地 · 黄昏 · 空袭', mapKey: 'flak',
      brief: [
        '承接第二十三章：黑匣协议的主控台熄灭后，赫尔墨斯的残部把最后一波空中打击压向了海岸防空阵地。',
        '阵地上只有一座双联装防空炮，炮位四周布置着沙袋垛、混凝土防爆墙与钢板掩体。',
        '登上炮位，用防空炮击落来袭的武装直升机与喷气式战机，清空空域后从东南侧撤离。'
      ],
      objectives: ['操作防空炮击落来袭的直升机与战机', '清空空域后从东南侧撤离'],
      intro: [
        { speaker: '指挥部', text: '残余兵力释放了空中编队，正朝海岸防空阵地压过来。' },
        { speaker: '特遣队员', text: '阵地上还有一门双联防空炮。沙袋和防爆墙能挡扫射，我得先上炮。' },
        { speaker: '指挥部', text: '先把直升机和战机打下来。清空空域，运输直升机就会进场接你走。' }
      ],
      outro: '最后一架战机拖着黑烟栽进海面。空域重新安静下来，远处的运输直升机掠过堤岸——这场追猎，终于轮到你来接管天空。'
    },
    {
      chapter: '第二十五章', title: '诺曼底登陆', place: '诺曼底 · 悬崖高地碉堡 · 清晨', mapKey: 'beach',
      brief: [
        '最后一枚芯片指向一段被从档案里抹掉的登陆：诺曼底奥马哈滩头。',
        '悬崖高地上一排四座大型混凝土碉堡，居高临下俯瞰整片沙滩；滩头上是反坦克拒马、木桩雷与铁丝网。',
        '这次你不是进攻方——敌军登陆艇正在放艇，远距离精确射击的登陆突击兵会顺着两条坡道冲上高地。你和战友的任务是守住碉堡，阻止敌人攻占它们。'
      ],
      objectives: ['守住高地碉堡，阻止敌军冲上高地', '击退全部登陆波次'],
      intro: [
        { speaker: '指挥部', text: '敌军登陆艇开始放艇。突击兵装备与你同规格：瞬时弹道、620 发/分点射，会在远距离精确开火。' },
        { speaker: '特遣队员', text: '高地上四座碉堡就是防线核心，战友已经在碉堡旁就位。别让敌人贴近碉堡。' },
        { speaker: '指挥部', text: '利用碉堡、沙袋和滩头障碍作掩体，守住坡道与碉堡——全部击退他们！' }
      ],
      outro: '最后一波突击兵倒在上坡道上，海面上只剩下冒烟的登陆艇。战友们从碉堡里走出来换弹，你回头望了一眼滩头——高地还在我们手里。'
    }
  ];

  /* ---------------- 各章目标步骤 ---------------- */
  var STEPS = {
    0: [ // 第一章扩展（核心摧毁后激活；前两步简报对应设施原生终端与核心流程）
      { kind: 'collect', items: ['fcell1', 'fcell2'], text: '收集数据核心', sub: '收集设施内的数据核心', prompt: '收集数据核心',
        say: '核心已摧毁 · 撤离前先回收两枚数据核心' },
      { kind: 'escort', survivors: ['tech1'], safe: null, arriveRadius: 4.5,
        text: '护送工程师', sub: '救出被困工程师并护送至入口', prompt: '救援工程师',
        say: '入口附近还有生命信号 · 救出工程师并护送到入口',
        startSay: '工程师已跟上 · 护送至入口安全区，别让他倒下！',
        spawn: [['crawler', 18, 14], ['drone', 24, 12]] },
      { kind: 'extract', text: '撤离', sub: '返回入口，离开设施', prompt: '撤离', say: '数据与人员全部就位 · 立即撤离！' }
    ],
    1: [ // 第二章
      { kind: 'interact', devices: ['array1', 'array2'], text: '夺取通讯阵列', sub: '接入两座通讯阵列', prompt: '接入阵列',
        say: '夺取两座通讯阵列 · 按 E 接入' },
      { kind: 'kill', count: 6, text: '清除守军', sub: '消灭敌方特遣队', say: '信号已解码 · 敌方反扑，清除守军',
        spawn: [['crawler', 20, 6], ['crawler', 36, 12], ['drone', 12, 20], ['crawler', 24, 28], ['drone', 30, 18], ['heavy', 23, 16]] },
      { kind: 'collect', items: ['intel1', 'intel2', 'intel3'], text: '搜集加密情报', sub: '回收三份加密情报箱', prompt: '搜集情报箱',
        say: '守军已清除 · 去营房搜集三份加密情报箱' },
      { kind: 'defend', device: 'relay', time: 25, radius: 20, text: '信号回传', sub: '在中继终端启动回传并坚守', prompt: '启动信号回传',
        say: '情报到手 · 前往广场中继终端启动信号回传', startSay: '信号回传开始 · 留在防守圈内坚守阵地！' },
      { kind: 'extract', text: '撤离', sub: '前往东南撤离点', say: '回传完成 · 撤离' }
    ],
    2: [ // 第三章
      { kind: 'interact', devices: ['heat1', 'heat2', 'heat3'], text: '重启供热塔', sub: '恢复三座供热塔', prompt: '重启供热',
        say: '主机房低温锁死 · 先重启三座供热塔' },
      { kind: 'defend', device: 'log', time: 30, text: '下载航行日志', sub: '保护下载进程', prompt: '开始下载',
        say: '供热恢复 · 到主机房下载日志', startSay: '下载开始 · 敌方警报触发，守住！' },
      { kind: 'collect', items: ['core1', 'core2', 'core3'], text: '回收记录模块', sub: '回收三块主机记录模块', prompt: '回收模块',
        say: '日志到手 · 回收三块主机记录模块' },
      { kind: 'escort', survivors: ['tech'], safe: null, arriveRadius: 4.5,
        text: '护送技师', sub: '救出被困技师并护送至撤离点', prompt: '救援技师',
        say: '前往西侧半掩埋库房 · 营救被困的中继站技师',
        startSay: '技师已跟上 · 护送至西南撤离点安全区！',
        spawn: [['crawler', 8, 10], ['drone', 16, 8], ['crawler', 12, 24]] },
      { kind: 'extract', text: '撤离', sub: '前往西南撤离点', say: '技师已安全 · 撤离' }
    ],
    3: [ // 第四章
      { kind: 'destroy', targets: ['drill1', 'drill2', 'drill3'], hp: 300, text: '摧毁钻探机', sub: '破坏所有钻探设备',
        say: '射爆三台钻探机 · 阻止第二座核心出土' },
      { kind: 'kill', count: 5, text: '击退重装增援', sub: '消灭敌方增援', say: '钻探已瘫痪 · 重装增援抵达',
        spawn: [['heavy', 14, 6], ['heavy', 34, 18], ['crawler', 10, 24], ['crawler', 26, 24], ['drone', 38, 10]] },
      { kind: 'collect', items: ['sample1', 'sample2', 'sample3'], text: '回收密钥匣', sub: '回收三份主控密钥匣', prompt: '回收密钥匣',
        say: '增援已击退 · 回收三份主控密钥匣' },
      { kind: 'defend', device: 'seal', time: 28, radius: 22, enemyMix: ['crawler', 'crawler', 'drone', 'heavy'],
        text: '封井作业', sub: '启动封井终端并留在防守圈内', prompt: '启动封井程序',
        say: '密钥已回收 · 前往封井终端启动封井程序', startSay: '封井程序启动 · 敌方重装增援逼近，守住！' },
      { kind: 'extract', text: '撤离', sub: '前往东南撤离点', say: '采掘场已封死 · 撤离' }
    ],
    4: [ // 第五章
      { kind: 'interact', devices: ['termA', 'termB'], text: '下载主控数据', sub: '接入两座机房终端', prompt: '下载数据',
        say: '潜入机房 · 下载主控名单' },
      { kind: 'defend', device: 'termB', time: 35, text: '守住下载进程', sub: '数据上传中，守住阵地', prompt: '开始上传', auto: true,
        startSay: '全城警报 · 守住直到上传完成！' },
      { kind: 'kill', count: 4, text: '清除精英卫队', sub: '消灭牧羊人的卫队', say: '名单到手 · 卫队来了',
        spawn: [['heavy', 24, 22], ['heavy', 36, 22], ['drone', 14, 12], ['crawler', 22, 28]] },
      { kind: 'escort', survivors: ['informant'], safe: null, arriveRadius: 4.5,
        text: '护送线人', sub: '在中央街道救出线人并护送至西侧撤离点', prompt: '救援线人',
        say: '卫队已清除 · 前往中央街道救出线人',
        startSay: '线人已跟上 · 护送至西侧撤离点，小心残敌！',
        spawn: [['crawler', 20, 12], ['drone', 28, 14], ['crawler', 12, 13]] },
      { kind: 'extract', text: '撤离', sub: '前往西侧撤离点', say: '前往撤离点 · 离开这座城市' }
    ],
    5: [ // 第六章
      { kind: 'destroy', targets: ['gen1', 'gen2', 'gen3'], hp: 260, text: '破坏护盾发生器', sub: '摧毁三座发生器',
        say: '先破坏三座护盾发生器' },
      { kind: 'boss', text: '击破守望者·改', sub: '摧毁平台守卫', say: '平台守卫已激活 · 击破它' },
      { kind: 'destroy', targets: ['core'], hp: 500, text: '摧毁主核心', sub: '射击主核心', say: '主核心暴露 · 摧毁它' },
      { kind: 'escort', survivors: ['eng1', 'eng2'], safe: null, arriveRadius: 5.0,
        text: '护送工程师', sub: '救出两名工程师并护送至升降梯', prompt: '救援工程师',
        say: '主核心已摧毁 · 救出平台两侧的两名被困工程师',
        startSay: '工程师已跟上 · 护送至南侧升降梯安全区！',
        spawn: [['crawler', 16, 18], ['crawler', 28, 18], ['drone', 12, 16], ['drone', 32, 16], ['heavy', 22, 18]] },
      { kind: 'extract', text: '撤离', sub: '返回升降梯', say: '全员登梯 · 回家' }
    ],
    6: [ // 第七章（新 · 防守与坚守主打）
      { kind: 'interact', devices: ['pump1', 'pump2'], text: '启动冷却泵', sub: '启动东西两侧冷却泵', prompt: '启动冷却泵',
        say: '熔炉过热 · 先启动东西两侧冷却泵' },
      { kind: 'defend', device: 'coreTerm', time: 35, radius: 22, text: '稳压核心', sub: '启动稳压核心并留在防守圈内', prompt: '启动稳压核心',
        say: '冷却泵已就绪 · 到中央大厅启动稳压核心', startSay: '稳压核心启动 · 敌人正从四面围攻，守住防守圈！' },
      { kind: 'defend', device: 'coreTerm', time: 30, radius: 22, auto: true,
        waveInterval: 5, waveSize: 3, maxAlive: 12, enemyMix: ['crawler', 'crawler', 'drone', 'heavy'],
        text: '过载回传', sub: '第二阶段：留在防守圈内完成过载回传',
        startSay: '第二阶段过载回传 · 重装单位加入战场，死守！' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '过载回传完成 · 第一座残余节点已瘫痪，撤离！' }
    ],
    7: [ // 第八章（新 · 探索与收集主打）
      { kind: 'collect', items: ['arc1', 'arc2', 'arc3', 'arc4'], text: '搜集档案核心', sub: '在库区与集装箱巷道搜集档案核心', prompt: '搜集档案核心',
        say: '静默档案就藏在这片仓区 · 搜集四枚档案核心' },
      { kind: 'kill', count: 6, text: '突破封锁', sub: '清除围堵追兵', say: '档案已集齐 · 敌方封锁触发，清除追兵！',
        spawn: [['crawler', 12, 14], ['drone', 22, 14], ['crawler', 31, 14], ['heavy', 22, 19], ['drone', 28, 24], ['crawler', 14, 26]] },
      { kind: 'extract', text: '撤离', sub: '前往东南码头撤离点', prompt: '撤离', say: '追兵已清除 · 前往东南码头撤离！' }
    ],
    8: [ // 第九章（新 · 救援与护送主打，最终章）
      { kind: 'escort', survivors: ['sv1', 'sv2'], safe: 'camp', arriveRadius: 5.0,
        text: '营救医疗站幸存者', sub: '救出医疗站两名幸存者并护送至营地', prompt: '救援幸存者',
        say: '先去西北医疗站废墟 · 营救两名被困幸存者',
        startSay: '幸存者已跟上 · 护送至南侧营地安全区！',
        reinforce: { interval: 12, types: ['crawler', 'drone'], maxAlive: 7 },
        spawn: [['crawler', 16, 6], ['crawler', 16, 11], ['drone', 10, 14]] },
      { kind: 'escort', survivors: ['sv3', 'sv4'], safe: 'camp', arriveRadius: 5.0,
        text: '营救宿舍楼幸存者', sub: '救出宿舍楼两名幸存者并护送至营地', prompt: '救援幸存者',
        say: '医疗站幸存者已安全 · 前往东北宿舍楼营救其余居民',
        startSay: '居民已跟上 · 护送至南侧营地安全区！',
        reinforce: { interval: 12, types: ['crawler', 'drone'], maxAlive: 7 },
        spawn: [['crawler', 28, 6], ['crawler', 28, 11], ['drone', 34, 14]] },
      { kind: 'extract', text: '登机撤离', sub: '全员已抵达安全区，返回营地登机撤离', prompt: '登机撤离',
        say: '全部幸存者已抵达营地 · 登机撤离！' }
    ],
    9: [ // 第十章（清算广播 · 通讯中继车场）
      { kind: 'destroy', targets: ['mast1', 'mast2'], hp: 280, text: '切断广播架', sub: '破坏两座广播架',
        say: '清算程序正在广播清除坐标 · 切断两座广播架' },
      { kind: 'defend', device: 'relay', time: 30, radius: 22, waveInterval: 6, waveSize: 2, maxAlive: 9,
        text: '压制回传', sub: '在中继终端压制回传并留在防守圈内', prompt: '压制回传',
        say: '广播架已切断 · 到车场中继终端压制回传', startSay: '回传压制开始 · 留在防守圈内坚守 30 秒！' },
      { kind: 'kill', count: 6, text: '清除清扫单元', sub: '消灭抵达的清扫单元', say: '清扫单元成批抵达 · 清除它们',
        spawn: [['crawler', 12, 24], ['crawler', 32, 24], ['drone', 22, 22], ['crawler', 22, 12], ['heavy', 16, 10], ['drone', 30, 10]] },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '清扫单元已清除 · 从南侧撤离！' }
    ],
    10: [ // 第十一章（净化中队 · 废弃净水厂）
      { kind: 'interact', devices: ['pumpA', 'pumpB', 'pumpC'], text: '过载加药泵', sub: '过载三台加药泵', prompt: '过载加药泵',
        say: '净化中队正在给下游营地投毒 · 先过载三台加药泵' },
      { kind: 'kill', count: 7, text: '清除净化中队', sub: '消灭进场的净化中队', say: '加药泵已过载 · 净化中队进场',
        spawn: [['crawler', 14, 16], ['crawler', 30, 16], ['drone', 22, 13], ['crawler', 10, 24], ['crawler', 34, 24], ['drone', 22, 24], ['heavy', 22, 19]] },
      { kind: 'collect', items: ['s1', 's2'], text: '回收指令样本', sub: '回收两份指令样本', prompt: '回收样本',
        say: '中队已清除 · 回收两份指令样本' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '样本已回收 · 撤离净水厂' }
    ],
    11: [ // 第十二章（数据坟场 · 光缆登陆站）
      { kind: 'interact', devices: ['cab1', 'cab2'], text: '接入缓存机柜', sub: '接入两座缓存机柜', prompt: '接入机柜',
        say: '清除名单就缓存在这两座机柜里 · 先接入' },
      { kind: 'defend', device: 'console', time: 35, radius: 24, auto: true,
        text: '上传伪造名单', sub: '守住中控台上传进程', prompt: '上传伪造名单',
        startSay: '伪造名单上传中 · 守住中控台 35 秒！' },
      { kind: 'destroy', targets: ['tower1', 'tower2'], hp: 320, text: '瘫痪上行塔', sub: '摧毁两座备用上行塔',
        say: '名单覆盖完成 · 摧毁两座备用上行塔，切断备份链路' },
      { kind: 'extract', text: '撤离', sub: '前往东南码头撤离点', prompt: '撤离', say: '上行塔已瘫痪 · 从东南码头撤离' }
    ],
    12: [ // 第十三章（清算核心 · 赫尔墨斯地面主控）
      { kind: 'destroy', targets: ['ant1', 'ant2', 'ant3'], hp: 340, text: '瘫痪上行天线', sub: '摧毁三座上行天线',
        say: '清算核心正在全频广播 · 先瘫痪三座上行天线' },
      { kind: 'boss', text: '击破守望者·清扫体', sub: '摧毁主控站守卫', say: '上行链路中断 · 主控站守卫被唤醒' },
      { kind: 'destroy', targets: ['hcore'], hp: 560, text: '过载主控核心', sub: '射击主控核心', say: '守卫已击破 · 过载主控核心' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '清算核心过载 · 撤离风暴眼' }
    ],
    13: [ // 第十四章（残响 · 冰原广播电台）
      { kind: 'interact', devices: ['tx1', 'tx2'], text: '接入发射机', sub: '接入两座发射机', prompt: '接入发射机',
        say: '电台正在循环播放他的录音 · 先接入两座发射机' },
      { kind: 'kill', count: 6, text: '清除看守无人机群', sub: '消灭看守无人机群', say: '发射机关闭 · 看守无人机群启动',
        spawn: [['drone', 14, 16], ['drone', 30, 16], ['crawler', 22, 12], ['crawler', 10, 24], ['drone', 34, 24], ['crawler', 22, 24]] },
      { kind: 'collect', items: ['m1', 'm2', 'm3'], text: '回收广播母带', sub: '回收三盘广播母带', prompt: '回收母带',
        say: '无人机已清除 · 回收三盘广播母带' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '母带已回收 · 从电台南侧撤离' }
    ],
    14: [ // 第十五章（回声室 · 地下声学实验室）
      { kind: 'destroy', targets: ['ring1', 'ring2'], hp: 300, text: '破坏屏蔽环', sub: '破坏两座声学屏蔽环',
        say: '人格备份被锁在隔音腔 · 先破坏两座屏蔽环' },
      { kind: 'defend', device: 'console', time: 30, radius: 22, text: '校准回收', sub: '在校准台坚守并完成回收', prompt: '启动校准台',
        say: '屏蔽环已破坏 · 到中央校准台启动回收', startSay: '回收窗口已打开 · 留在圈内坚守 30 秒！' },
      { kind: 'collect', items: ['f1', 'f2'], text: '回收人格碎片', sub: '回收两份人格碎片', prompt: '回收碎片',
        say: '回收完成 · 取出两份人格碎片' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '碎片已取出 · 撤离实验室' }
    ],
    15: [ // 第十六章（下行 · 轨道下行接收站）
      { kind: 'interact', devices: ['d1', 'd2'], text: '接入接收机', sub: '接入两座下行接收机', prompt: '接入接收机',
        say: '三份备份正在这里汇合 · 先接入两座接收机' },
      { kind: 'defend', device: 'console', time: 35, radius: 24, auto: true,
        text: '上传删除指令', sub: '守住中控台上传进程', prompt: '上传删除指令',
        startSay: '删除指令上传中 · 守住中控台 35 秒！' },
      { kind: 'destroy', targets: ['st1', 'st2'], hp: 320, text: '摧毁存储塔', sub: '摧毁两座备用存储塔',
        say: '备份已归零 · 摧毁两座备用存储塔，切断残余链路' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '存储塔已摧毁 · 撤离接收站' }
    ],
    16: [ // 第十七章（余烬 · 牧羊人旧宅）
      { kind: 'destroy', targets: ['relay1', 'relay2'], hp: 300, text: '瘫痪家用中继', sub: '瘫痪两座家用中继',
        say: '两座中继托着他的备份 · 先瘫痪它们' },
      { kind: 'boss', text: '击破「守夜人」', sub: '摧毁旧宅守卫', say: '中继已瘫痪 · 守夜人被唤醒' },
      { kind: 'destroy', targets: ['hmind'], hp: 620, text: '删除人格核心', sub: '射击人格核心', say: '守卫已击破 · 删除人格核心' },
      { kind: 'extract', text: '撤离', sub: '前往南侧撤离点', prompt: '撤离', say: '备份已删除 · 从旧宅南侧撤离' }
    ],
    17: [ // 第十八章（覆灭行动 · 敌方综合大楼 · 4 个小章节）
      { part: 0, kind: 'interact', devices: ['termA'], text: '机房 A · 下载布防资料', sub: '接入机房 A 的主控终端', prompt: '下载布防资料',
        say: '进入机房 A · 接入主控终端下载布防资料' },
      { part: 1, kind: 'interact', devices: ['termB'], text: '机房 B · 下载布防资料', sub: '接入机房 B 的主控终端', prompt: '下载布防资料',
        say: '机房 A 资料已到手 · 转向机房 B' },
      { part: 2, kind: 'kill', count: 6, text: '楼内清剿 · 清除守卫', sub: '消灭大楼内的守卫',
        say: '两份资料已到手 · 清除楼内守卫，准备从南门脱离',
        spawn: [['crawler', 9, 13], ['crawler', 35, 13], ['drone', 22, 8], ['heavy', 22, 19], ['crawler', 7, 22], ['crawler', 36, 22]] },
      { part: 3, kind: 'extract', cover: true, text: '南门突围 · 队友掩护撤离', sub: '队友开火掩护 · 徒步跑出南侧大门', prompt: '南侧安全点',
        say: '两名队友已就位 · 他们负责压制追兵，立即跑出大楼！',
        spawn: [['drone', 22, 6], ['crawler', 9, 13], ['crawler', 35, 13], ['drone', 22, 15], ['heavy', 22, 19]] }
    ],
    18: [ // 第十九章（无声进入 · 北岭监听站）
      { kind: 'sneak', devices: ['tapA', 'tapB', 'tapC'], prompt: '安装转发器',
        text: '静默安装转发器', sub: '在不被发现的前提下安装三处转发器',
        say: '守卫正在按频率扫描 · 贴着掩体走，一枪都别开',
        startSay: '进入监听站 · 视野里出现守卫就绕开，暴露即失败',
        sight: 15, cone: 1.02, guards: [
          ['crawler', 12, 15, 'e'], ['crawler', 31, 15, 'w'], ['crawler', 22, 12, 'n'],
          ['drone', 8, 22, 'e'], ['crawler', 35, 22, 'w'], ['drone', 22, 20, 's']
        ] },
      { kind: 'collect', items: ['tape1', 'tape2'], text: '取出通信磁带', sub: '取出两盘通信磁带', prompt: '取出磁带',
        say: '转发器全部接入 · 去库房取出两盘通信磁带' },
      { kind: 'extract', text: '撤离', sub: '从东南侧撤离', prompt: '撤离', say: '磁带到手 · 从东南侧离开监听站' }
    ],
    19: [ // 第二十章（熔断窗口 · 电网调度中心）
      { kind: 'hack', devices: ['termA', 'termB', 'termC'], limit: 90, each: 5, radius: 3.0, prompt: '骇入终端',
        text: '限时骇入', sub: '90 秒内骇入三座调度终端',
        say: '三座终端分散在北侧 · 安全锁九十秒后整体重写',
        startSay: '倒计时已经开始 · 九十秒内完成三座终端！' },
      { kind: 'destroy', targets: ['tr1', 'tr2'], hp: 320, text: '过载主变压器', sub: '摧毁两台主变压器',
        say: '调度网已接入 · 过载两台主变压器，熔断这条链路' },
      { kind: 'extract', text: '撤离', sub: '从东南侧撤离', prompt: '撤离', say: '链路已熔断 · 从东南侧撤离' }
    ],
    20: [ // 第二十一章（高塔守望 · 信号塔群）
      { kind: 'snipe', ally: 'eng', path: [[22, 6], [22, 12], [16, 16], [11, 21], [16, 25], [22, 26]],
        speed: 2.8, allyHp: 150, waveInterval: 5.5, waveSize: 2, maxAlive: 7,
        enemyMix: ['crawler', 'crawler', 'drone', 'drone'],
        text: '高塔掩护', sub: '掩护工程师穿越塔区',
        say: '工程师开始推进 · 你在南侧高地掩护他',
        startSay: '工程师已出发 · 靠近他的目标全部清掉！' },
      { kind: 'kill', count: 5, text: '击退增援', sub: '清除合围的增援部队',
        say: '工程师已抵达三号塔 · 增援正从四面合围',
        spawn: [['crawler', 12, 20], ['crawler', 30, 18], ['drone', 22, 14], ['heavy', 22, 22], ['crawler', 34, 24]] },
      { kind: 'extract', text: '撤离', sub: '前往东侧撤离点', prompt: '撤离', say: '增援已清除 · 前往东侧撤离点' }
    ],
    21: [ // 第二十二章（末路狂奔 · 货运跑道）
      { kind: 'chase', path: [[22, 5], [34, 7], [37, 15], [34, 25], [22, 27], [10, 25], [6, 15], [6, 7], [10, 3]],
        limit: 75, speed: 5.4, hp: 190, catchRadius: 3.4, prompt: '夺取密钥',
        text: '限时追击', sub: '75 秒内追上携密钥的执行者',
        say: '目标绕集装箱方阵向西北停机位逃 · 七十五秒',
        startSay: '目标开始逃逸 · 击倒他，然后上前夺取密钥！' },
      { kind: 'extract', text: '撤离', sub: '从跑道南侧撤离', prompt: '撤离', say: '密钥到手 · 从跑道南侧撤离' }
    ],
    22: [ // 第二十三章（黑匣终局 · 联合指挥堡 · 4 个小章节）
      { part: 0, kind: 'hack', devices: ['core1', 'core2'], limit: 70, each: 6, radius: 3.0, prompt: '骇入主控',
        text: '主控骇入', sub: '70 秒内接入两台主控终端',
        say: '主控台就在堡内 · 先接入两台终端',
        startSay: '协议已进入最终自毁序列 · 七十秒！' },
      { part: 1, kind: 'boss', text: '击破「黑匣守卫」', sub: '摧毁主控堡守卫', say: '主控台接入 · 守卫已经启动' },
      { part: 2, kind: 'collect', items: ['chip1', 'chip2'], text: '回收黑匣芯片', sub: '回收两枚黑匣芯片', prompt: '回收芯片',
        say: '守卫倒下 · 取出两枚黑匣芯片' },
      { part: 3, kind: 'extract', text: '南门撤离', sub: '从南门离开指挥堡', prompt: '撤离', say: '芯片已取出 · 从南门撤离' }
    ],
    23: [ // 第二十四章（铁幕防空 · 防空阵地）
      { kind: 'flak', gun: [22, 19], ammo: 24, reload: 2.4, dmg: 34, rate: 150,
        text: '操作防空炮击落敌机', sub: '击落来袭的直升机与战机', prompt: '操作防空炮',
        say: '防空阵地遭到空袭 · 靠近防空炮按 E 上炮，左键开火',
        waves: [
          { at: 0.6, list: [
            { kind: 'heli', hp: 110, speed: 8.5, alt: 15, from: [4, 2], to: [40, 30] },
            { kind: 'heli', hp: 110, speed: 8.5, alt: 17, from: [40, 3], to: [4, 29] }
          ] },
          { at: 17, list: [
            { kind: 'jet', hp: 70, speed: 26, alt: 22, from: [2, 8], to: [42, 26] },
            { kind: 'jet', hp: 70, speed: 26, alt: 24, from: [42, 8], to: [2, 26] },
            { kind: 'heli', hp: 110, speed: 8.5, alt: 14, from: [22, -4], to: [22, 36] }
          ] },
          { at: 33, list: [
            { kind: 'heli', hp: 110, speed: 9, alt: 13, from: [6, 34], to: [38, 2] },
            { kind: 'heli', hp: 110, speed: 9, alt: 16, from: [38, 34], to: [6, 2] },
            { kind: 'jet', hp: 70, speed: 28, alt: 25, from: [22, -6], to: [22, 38] }
          ] }
        ] },
      { kind: 'extract', text: '撤离', sub: '空域已清空 · 从东南侧撤离', prompt: '撤离', say: '空域已清空 · 运输直升机进场，撤离阵地' }
    ],
    24: [ // 第二十五章（诺曼底登陆 · 悬崖高地碉堡防御）
      { kind: 'redoubt',
        bunkers: [[8, 9], [17, 9], [27, 9], [36, 9]],
        allies: [[8, 8.2], [8, 8.75], [17, 8.2], [17, 8.75], [36, 8.2], [36, 8.75]],
        lanes: [[13, 12], [30, 12]],
        boats: [[11, 27.8], [21, 27.4], [32, 27.8]],
        waves: [
          { at: 2, n: 5, hp: 60 },
          { at: 28, n: 6, hp: 70 },
          { at: 58, n: 7, hp: 75 },
          { at: 92, n: 8, hp: 80 }
        ],
        text: '守住高地碉堡', sub: '阻止敌军攻占悬崖高地的四座碉堡', prompt: '',
        say: '敌军登陆艇正在放艇 · 碉堡里有重机枪（靠近按 E 接管），与战友守住高地！' }
    ]
  };

  /* ---------------- 存档 ---------------- */
  function loadProgress() {
    try { progress = Math.max(0, Math.min(MISSIONS.length, parseInt(localStorage.getItem(KEY) || '0', 10) || 0)); }
    catch (e) { progress = 0; }
  }
  function saveProgress() {
    try { localStorage.setItem(KEY, String(progress)); } catch (e) {}
  }

  /* ---------------- 简报界面 ---------------- */
  function el(id) { return document.getElementById(id); }
  var briefIdx = 0, briefMode = 'brief';   // brief | ending

  function openBrief(idx, mode) {
    briefIdx = Math.max(0, Math.min(MISSIONS.length - 1, idx));
    briefMode = mode || 'brief';
    var m = MISSIONS[briefIdx];
    el('screen-story').classList.add('active');

    var list = el('st-chapters');
    list.innerHTML = '';
    MISSIONS.forEach(function (mm, i) {
      var d = document.createElement('div');
      var locked = i > progress;
      d.className = 'st-ch' + (i === briefIdx ? ' sel' : '') + (locked ? ' locked' : '') + (i < progress ? ' done' : '');
      d.innerHTML = '<span class="st-no">' + mm.chapter + '</span><span class="st-t">' + mm.title + '</span>' +
        '<span class="st-mark">' + (locked ? '锁定' : (i < progress ? '已完成' : '可部署')) + '</span>';
      if (!locked) {
        d.onclick = function () { openBrief(i, 'brief'); };
      }
      list.appendChild(d);
    });

    el('st-kick').textContent = m.chapter + ' · ' + m.place;
    el('st-title').textContent = m.title;
    var paras = (briefMode === 'ending') ? [m.outro] : m.brief;
    el('st-brief').innerHTML = paras.map(function (p) { return '<p>' + p + '</p>'; }).join('');
    el('st-objs').innerHTML = m.objectives.map(function (o) { return '<li>' + o + '</li>'; }).join('');

    var btn = el('btn-st-begin');
    if (briefMode === 'ending') {
      btn.textContent = briefIdx === MISSIONS.length - 1 ? '返回标题' : '进入下一章';
    } else {
      btn.textContent = '开始部署';
    }
  }

  function closeBrief() { el('screen-story').classList.remove('active'); }

  function bindUI() {
    el('btn-st-begin').onclick = function () {
      if (briefMode === 'ending') {
        if (briefIdx === MISSIONS.length - 1) { closeBrief(); if (cb.onMenu) cb.onMenu(); return; }
        openBrief(briefIdx + 1, 'brief');
        return;
      }
      closeBrief();
      if (cb.onBegin) cb.onBegin(briefIdx);
    };
    el('btn-st-back').onclick = function () { closeBrief(); if (cb.onMenu) cb.onMenu(); };
  }

  /* ---------------- 任务开场：三镜头运镜与底部字幕 ---------------- */
  var intro = null;
  var _lookTmp = new THREE.Vector3();

  function focusPoint(o, y) {
    return new THREE.Vector3(o.x, y === undefined ? 1.5 : y, o.z);
  }

  function buildIntroShots(idx) {
    var focuses = [];
    var views = [
      { r0: 16, r1: 11, h0: 8, h1: 4.6, a0: 0.08, a1: 0.34, f0: 62, f1: 56 },
      { r0: 14, r1: 9, h0: 8, h1: 5, a0: -0.95, a1: -0.48, f0: 58, f1: 51 },
      { r0: 15, r1: 9, h0: 9, h1: 5, a0: 1.30, a1: 0.82, f0: 56, f1: 48 }
    ];
    var heightScale = idx === 4 ? 1.3 : 1;

    if (idx === 0) {
      focuses = [focusPoint(Level.startPos(), 1.4), focusPoint(Level.terminalPos(), 1.1), focusPoint(Level.reactorPos(), 2.0)];
    } else {
      if (!cur) return [];
      var map = cur.map;
      if (idx === 1) focuses = [focusPoint(map.start), focusPoint(map.devices.array1, 1.6), focusPoint(map.devices.array2, 1.6)];
      if (idx === 2) focuses = [focusPoint(map.start), focusPoint(map.devices.heat2, 2.0), focusPoint(map.devices.log, 1.2)];
      if (idx === 3) focuses = [focusPoint(map.start), focusPoint(map.targets.drill2, 2.4), focusPoint(map.targets.drill3, 2.4)];
      if (idx === 4) focuses = [focusPoint(map.start), focusPoint(map.devices.termA, 1.2), focusPoint(map.devices.termB, 1.2)];
      if (idx === 5) focuses = [focusPoint(map.start), focusPoint(map.targets.gen3, 2.2), focusPoint(map.targets.core, 2.2)];
      if (idx >= 6 && map.introFocus) {
        focuses = [focusPoint(map.introFocus[0], 1.8), focusPoint(map.introFocus[1], 1.8), focusPoint(map.introFocus[2], 1.8)];
        // 高点位小半径环绕：保证运镜视线始终高于 4.4m 墙顶
        views = [
          { r0: 12, r1: 7, h0: 14, h1: 8.5, a0: 0.12, a1: 0.42, f0: 58, f1: 50 },
          { r0: 12, r1: 7, h0: 14, h1: 8.5, a0: -0.92, a1: -0.50, f0: 56, f1: 48 },
          { r0: 12, r1: 7, h0: 14, h1: 8.5, a0: 1.28, a1: 0.86, f0: 54, f1: 46 }
        ];
      }
    }

    return focuses.map(function (focus, i) {
      var v = views[i];
      var line = MISSIONS[idx].intro[i];
      return {
        from: new THREE.Vector3(focus.x + Math.sin(v.a0) * v.r0, v.h0 * heightScale, focus.z + Math.cos(v.a0) * v.r0),
        to: new THREE.Vector3(focus.x + Math.sin(v.a1) * v.r1, v.h1 * heightScale, focus.z + Math.cos(v.a1) * v.r1),
        look: focus,
        fov0: v.f0, fov1: v.f1,
        speaker: line.speaker, text: line.text,
        duration: Math.max(3.6, Math.min(5.4, 2.2 + line.text.length * 0.07))
      };
    });
  }

  function showIntroShot(i) {
    intro.shot = i;
    intro.t = 0;
    var s = intro.shots[i];
    el('cine-speaker').textContent = s.speaker;
    el('cine-subtitle').textContent = s.text;
    el('cine-subtitle').style.opacity = '0';
  }

  function stopIntro() {
    intro = null;
    el('cinematic').classList.remove('active');
  }

  function finishIntro() {
    if (!intro) return;
    var done = intro.onDone;
    stopIntro();
    if (done) done();
  }

  function playIntro(idx, camera, onDone) {
    stopIntro();
    var shots = buildIntroShots(idx);
    if (!shots.length) { if (onDone) onDone(); return; }
    var m = MISSIONS[idx];
    el('cine-kick').textContent = m.chapter + ' · MISSION PROLOGUE';
    el('cine-title').textContent = m.title;
    el('cine-place').textContent = m.place;
    el('cinematic').classList.add('active');
    intro = { idx: idx, shots: shots, shot: 0, t: 0, onDone: onDone };
    showIntroShot(0);
    updateIntro(0, camera);
  }

  function updateIntro(dt, camera) {
    if (!intro) return;
    intro.t += dt;
    var s = intro.shots[intro.shot];
    while (intro.t >= s.duration) {
      var left = intro.t - s.duration;
      if (intro.shot + 1 >= intro.shots.length) { finishIntro(); return; }
      showIntroShot(intro.shot + 1);
      intro.t = left;
      s = intro.shots[intro.shot];
    }

    var k = Math.max(0, Math.min(1, intro.t / s.duration));
    var ease = k * k * (3 - 2 * k);
    camera.position.copy(s.from).lerp(s.to, ease);
    if (s.look0 && s.look1) {
      _lookTmp.copy(s.look0).lerp(s.look1, ease);
      camera.lookAt(_lookTmp);
    } else {
      camera.lookAt(s.look);
    }
    camera.fov = s.fov0 + (s.fov1 - s.fov0) * ease;
    camera.updateProjectionMatrix();
    var fade = Math.min(1, intro.t / 0.35, (s.duration - intro.t) / 0.25);
    el('cine-subtitle').style.opacity = String(Math.max(0, fade));
    updateVisuals(dt);
    // 胜利过场特效：碉堡顶礼花光环 + 滩头余烬 / 烟柱
    if (intro.outro) {
      intro.fxT = (intro.fxT || 0) + dt;
      if (intro.fxT > 0.85) {
        intro.fxT = 0;
        var bs = (cur && cur.defendS) ? cur.defendS.bunkers : [];
        if (bs.length) {
          var rb = bs[Math.floor(Math.random() * bs.length)];
          FX.ring(rb.x + (Math.random() - 0.5) * 7, 4.2, rb.z + 0.6, 1.2, 10, 1.1, 0xffd070);
          FX.sparks(new THREE.Vector3(rb.x, 6.2, rb.z), 8, { color: 0xffc060, spread: 6, size: 9, life: 1.3 });
        }
        var sx = 42 + Math.random() * 68, sz = 46 + Math.random() * 34;
        FX.sparks(new THREE.Vector3(sx, 0.8, sz), 3, { color: 0x3a3a3a, spread: 3, size: 20, life: 3.6 });
        FX.sparks(new THREE.Vector3(sx, 0.6, sz), 2, { color: 0xff8a3a, spread: 2, size: 7, life: 2.2 });
      }
    }
  }

  /* ---------------- 第二十五章 · 胜利过场（高地碉堡防线） ---------------- */
  function buildVictoryShots() {
    var st = cur && cur.defendS ? cur.defendS : null;
    var bk = (st && st.bunkers[2]) || { x: 88, z: 30.4 };
    return [
      {   // 镜头 1：从碉堡射击廊道内推进到射击孔外——滩头已无一站立的敌兵
        from: new THREE.Vector3(bk.x, 1.66, bk.z - 1.0),
        to: new THREE.Vector3(bk.x, 2.15, bk.z + 3.4),
        look0: new THREE.Vector3(bk.x, 1.35, bk.z + 22),
        look1: new THREE.Vector3(bk.x, 0.5, bk.z + 30),
        fov0: 70, fov1: 58,
        speaker: '战友', text: '……停火了。滩头上，一个站着的都没有了。',
        duration: 4.2
      },
      {   // 镜头 2：从滩头上空回望高地——四座碉堡排开，防线完整
        from: new THREE.Vector3(bk.x - 30, 8.8, bk.z + 31),
        to: new THREE.Vector3(bk.x - 15, 5.8, bk.z + 19),
        look0: new THREE.Vector3(bk.x - 4, 3.8, bk.z),
        look1: new THREE.Vector3(bk.x - 2, 3.0, bk.z),
        fov0: 58, fov1: 50,
        speaker: '战友', text: '四座碉堡都在！高地是我们的了！',
        duration: 4.4
      },
      {   // 镜头 3：拉升俯瞰——高地、滩头、海面与冒烟登陆艇尽收眼底
        from: new THREE.Vector3(52, 11, 14),
        to: new THREE.Vector3(66, 26, -20),
        look0: new THREE.Vector3(80, 3, 40),
        look1: new THREE.Vector3(76, 2, 64),
        fov0: 56, fov1: 46,
        speaker: '指挥部', text: '敌军登陆被击退——诺曼底高地防线守住了。任务完成，特遣队员。',
        duration: 4.8
      }
    ];
  }

  function playOutro(camera, onDone) {
    stopIntro();
    var shots = buildVictoryShots();
    el('cine-kick').textContent = '第二十五章 · MISSION COMPLETE';
    el('cine-title').textContent = '高地防线守住了';
    el('cine-place').textContent = '诺曼底 · 悬崖高地 · 清晨';
    el('cinematic').classList.add('active');
    // 战友举枪欢呼
    if (cur && cur.defendS) {
      cur.defendS.allies.forEach(function (al) {
        if (al.parts && al.parts.armR && al.parts.armR.root) al.parts.armR.root.rotation.x = -2.3;
        if (al.parts && al.parts.armL && al.parts.armL.root) al.parts.armL.root.rotation.x = -0.5;
      });
    }
    // 滩头余烬与烟柱起势
    var bk = (cur && cur.defendS && cur.defendS.bunkers[2]) || { x: 88, z: 30.4 };
    [[bk.x - 20, 44], [bk.x + 2, 54], [bk.x + 22, 40], [bk.x - 8, 64], [bk.x + 16, 72]].forEach(function (p, i) {
      FX.sparks(new THREE.Vector3(p[0], 1.2, p[1]), 10, { color: 0x3a3a3a, spread: 5, size: 22, life: 6 + i });
      FX.sparks(new THREE.Vector3(p[0], 0.8, p[1]), 6, { color: 0xff8a3a, spread: 3, size: 10, life: 4 + i * 0.6 });
    });
    intro = { idx: -1, shots: shots, shot: 0, t: 0, onDone: onDone, outro: true, fxT: 0 };
    showIntroShot(0);
    updateIntro(0, camera);
  }

  /* ---------------- 模型构建：收集品 / 幸存者 / 地面圈环 ---------------- */
  function makeCollectModel(x, z) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);

    var baseMat = new THREE.MeshStandardMaterial({ color: 0x26343a, roughness: 0.6, metalness: 0.5, flatShading: true });
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.34, 8), baseMat);
    base.position.y = 0.17;
    base.castShadow = true; base.receiveShadow = true;
    g.add(base);

    var coreMat = new THREE.MeshBasicMaterial({ color: 0x5ff0d8 });
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), coreMat);
    core.position.y = 1.15;
    g.add(core);

    var torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.035, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0x9cf7e8, transparent: true, opacity: 0.85 })
    );
    torus.position.y = 1.15;
    torus.rotation.x = Math.PI / 2.4;
    g.add(torus);

    var beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.52, 7.5, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x5ff0d8, transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      })
    );
    beam.position.y = 3.75;
    g.add(beam);

    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0x5ff0d8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    g.visible = false;
    return { group: g, core: core, torus: torus, beam: beam, x: x, z: z };
  }

  function buildCircleLine(radius, color, opacity) {
    var m = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.14, radius, 72),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, side: THREE.DoubleSide, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.07;
    m.visible = false;
    return m;
  }

  function makeSurvivor(k, info, groupParent) {
    var g = new THREE.Group();
    g.position.set(info.x, 0, info.z);

    var jacket = new THREE.MeshStandardMaterial({ color: 0xd98a3c, roughness: 0.78, metalness: 0.12, flatShading: true });
    var pants = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.85, metalness: 0.15, flatShading: true });
    var packMat = new THREE.MeshStandardMaterial({ color: 0x4a3d2f, roughness: 0.88, metalness: 0.1, flatShading: true });
    var skin = new THREE.MeshStandardMaterial({ color: 0xd8b59a, roughness: 0.8, flatShading: true });
    var stripeMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8 });

    function box(w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      (parent || g).add(m);
      return m;
    }

    // 腿（髋部枢轴）
    var legL = new THREE.Group(), legR = new THREE.Group();
    legL.position.set(-0.12, 0.76, 0);
    legR.position.set(0.12, 0.76, 0);
    box(0.17, 0.76, 0.2, pants, 0, -0.38, 0, legL);
    box(0.17, 0.76, 0.2, pants, 0, -0.38, 0, legR);
    box(0.19, 0.12, 0.26, pants, 0, -0.7, -0.03, legL);
    box(0.19, 0.12, 0.26, pants, 0, -0.7, -0.03, legR);
    g.add(legL); g.add(legR);

    // 暖色外套躯干 + 反光条 + 背包（+Z 为背部）
    box(0.48, 0.56, 0.3, jacket, 0, 1.04, 0);
    box(0.49, 0.06, 0.31, stripeMat, 0, 1.1, 0);
    box(0.34, 0.4, 0.18, packMat, 0, 1.06, 0.22);

    // 手臂（肩部枢轴）
    var armL = new THREE.Group(), armR = new THREE.Group();
    armL.position.set(-0.31, 1.28, 0);
    armR.position.set(0.31, 1.28, 0);
    box(0.13, 0.48, 0.15, jacket, 0, -0.22, 0, armL);
    box(0.13, 0.48, 0.15, jacket, 0, -0.22, 0, armR);
    box(0.11, 0.1, 0.12, skin, 0, -0.48, 0, armL);
    box(0.11, 0.1, 0.12, skin, 0, -0.48, 0, armR);
    g.add(armL); g.add(armR);

    // 头部 + 帽子 + 头灯（-Z 为前方）
    box(0.26, 0.26, 0.25, skin, 0, 1.46, 0);
    box(0.29, 0.11, 0.28, packMat, 0, 1.6, 0.01);
    box(0.1, 0.07, 0.05, stripeMat, 0, 1.59, -0.14);

    // 脚下状态光环
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.88, 28),
      new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    // 头顶世界空间血条（Canvas Sprite，始终面向镜头）
    var cv = document.createElement('canvas');
    cv.width = 160; cv.height = 44;
    var ctx = cv.getContext('2d');
    var tex = new THREE.CanvasTexture(cv);
    var barSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    barSprite.scale.set(2.3, 0.63, 1);
    barSprite.position.set(0, 2.15, 0);
    barSprite.renderOrder = 950;
    barSprite.visible = false;
    g.add(barSprite);

    groupParent.add(g);

    var sv = {
      key: k, name: info.name || '幸存者',
      group: g, pos: g.position, legL: legL, legR: legR, armL: armL, armR: armR,
      ring: ring, barSprite: barSprite, barCtx: ctx, barTex: tex, barKey: '',
      hp: 100, hpMax: 100, rescued: false, safe: false, dead: false,
      walkT: Math.random() * 6, phase: Math.random() * 6.28,
      damage: null
    };
    sv.damage = function (n, fromPos) { damageSurvivor(sv, n, fromPos); };
    redrawSurvivorBar(sv);
    return sv;
  }

  function redrawSurvivorBar(sv) {
    var key = Math.round(sv.hp) + ':' + (sv.safe ? 1 : 0) + ':' + (sv.dead ? 1 : 0);
    if (key === sv.barKey) return;
    sv.barKey = key;
    var ctx = sv.barCtx;
    var ratio = Math.max(0, sv.hp / sv.hpMax);
    ctx.clearRect(0, 0, 160, 44);
    ctx.fillStyle = 'rgba(3, 8, 12, 0.78)';
    ctx.fillRect(8, 2, 144, 40);
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = sv.dead ? '#ff6a6a' : (sv.safe ? '#5ff09a' : '#e8fffa');
    ctx.fillText(sv.dead ? (sv.name + ' · 阵亡') : sv.name, 80, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(16, 25, 128, 9);
    ctx.fillStyle = sv.dead ? '#ff3a3a' : (sv.safe ? '#3fff9a' : (ratio < 0.35 ? '#ff5a4a' : '#5ff0d8'));
    ctx.fillRect(16, 25, Math.round(128 * ratio), 9);
    sv.barTex.needsUpdate = true;
  }

  /* ---------------- 护送 HUD 面板（挂在 #hud 下，自动随 HUD 显隐） ---------------- */
  var escPanel = null, escRows = [];

  function ensureEscPanel() {
    if (escPanel) return;
    var hud = document.getElementById('hud');
    if (!hud) return;
    escPanel = document.createElement('div');
    escPanel.className = 'escort-panel';
    escPanel.id = 'escort-panel';
    escPanel.innerHTML = '<div class="ep-k">护送目标 · ESCORT</div><div class="ep-list"></div>';
    hud.appendChild(escPanel);
    escRows = [];
  }

  function hideEscPanel() {
    if (escPanel) escPanel.classList.remove('on');
  }

  function updateEscPanel(s) {
    if (!cur || !s || s.kind !== 'escort') { hideEscPanel(); return; }
    ensureEscPanel();
    if (!escPanel) return;
    escPanel.classList.add('on');
    var listEl = escPanel.querySelector('.ep-list');
    while (escRows.length < s.survivors.length) {
      var row = document.createElement('div');
      row.className = 'ep-row';
      row.innerHTML = '<div class="ep-top"><span class="ep-name"></span><span class="ep-st"></span></div>' +
        '<div class="ep-bar"><i></i></div>';
      listEl.appendChild(row);
      escRows.push({ el: row, name: row.querySelector('.ep-name'), st: row.querySelector('.ep-st'), bar: row.querySelector('.ep-bar i'), cache: '' });
    }
    for (var i = 0; i < escRows.length; i++) {
      if (i >= s.survivors.length) { escRows[i].el.style.display = 'none'; continue; }
      escRows[i].el.style.display = '';
      var sv = cur.survivors[s.survivors[i]];
      if (!sv) continue;
      var ratio = Math.max(0, sv.hp / sv.hpMax);
      var stText = sv.dead ? '阵亡' : (sv.safe ? '已安全' : (sv.rescued ? '跟随中' : '待救援'));
      var cls = 'ep-row' + (sv.dead ? ' dead' : (sv.safe ? ' safe' : (sv.rescued ? ' follow' : '')));
      var cache = cls + '|' + stText + '|' + Math.round(ratio * 100);
      if (escRows[i].cache !== cache) {
        escRows[i].cache = cache;
        escRows[i].el.className = cls;
        escRows[i].name.textContent = sv.name;
        escRows[i].st.textContent = stText;
        escRows[i].bar.style.width = (ratio * 100).toFixed(0) + '%';
      }
    }
  }

  /* ---------------- 任务状态面板（潜行 / 骇入 / 掩护 / 追击） ---------------- */
  var mpPanel = null, mpEls = null, mpCache = {};

  function fmtTime(sec) {
    var t = Math.max(0, Math.ceil(sec || 0));
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function ensureMissionPanel() {
    if (mpPanel) return;
    var hud = document.getElementById('hud');
    if (!hud) return;
    mpPanel = document.createElement('div');
    mpPanel.className = 'mission-panel';
    mpPanel.id = 'mission-panel';
    mpPanel.innerHTML =
      '<div class="mp-k"></div>' +
      '<div class="mp-big"><b></b><i></i></div>' +
      '<div class="mp-row"><span class="mp-l"></span><span class="mp-v"></span></div>' +
      '<div class="mp-bar"><i></i></div>';
    hud.appendChild(mpPanel);
    mpEls = {
      k: mpPanel.querySelector('.mp-k'),
      big: mpPanel.querySelector('.mp-big b'),
      sub: mpPanel.querySelector('.mp-big i'),
      lab: mpPanel.querySelector('.mp-l'),
      val: mpPanel.querySelector('.mp-v'),
      bar: mpPanel.querySelector('.mp-bar i')
    };
    mpCache = {};
  }

  function hideMissionPanel() {
    if (mpPanel) mpPanel.classList.remove('on');
    mpCache = {};
  }

  function updateMissionPanel(cfg) {
    ensureMissionPanel();
    if (!mpPanel) return;
    mpPanel.classList.add('on');
    var cls = 'mission-panel on' + (cfg.danger ? ' danger' : (cfg.warn ? ' warn' : (cfg.ok ? ' ok' : '')));
    if (mpCache.cls !== cls) { mpCache.cls = cls; mpPanel.className = cls; }
    if (mpCache.k !== cfg.title) { mpCache.k = cfg.title; mpEls.k.textContent = cfg.title; }
    if (mpCache.big !== cfg.big) { mpCache.big = cfg.big; mpEls.big.textContent = cfg.big; }
    var sub = cfg.bigSub || '';
    if (mpCache.sub !== sub) { mpCache.sub = sub; mpEls.sub.textContent = sub; }
    if (mpCache.lab !== cfg.label) { mpCache.lab = cfg.label; mpEls.lab.textContent = cfg.label; }
    if (mpCache.val !== cfg.value) { mpCache.val = cfg.value; mpEls.val.textContent = cfg.value; }
    var w = Math.round(Math.max(0, Math.min(1, cfg.ratio || 0)) * 100) + '%';
    if (mpCache.w !== w) { mpCache.w = w; mpEls.bar.style.width = w; }
  }

  /* ---------------- 潜行渗透（sneak） ---------------- */
  function facingYaw(dir) {
    if (dir === 's') return Math.PI;
    if (dir === 'e') return -Math.PI / 2;
    if (dir === 'w') return Math.PI / 2;
    return 0;   // n：面朝 -Z
  }

  function doneCount(s) {
    return s.devices.filter(function (k) { return cur.devices[k] && cur.devices[k].done; }).length;
  }

  function initSneak(s) {
    var st = cur.sneakS;
    st.susp = 0; st.seen = 0; st.sayT = 0;
    if (Enemies.setSneak) Enemies.setSneak(true);
    (s.guards || []).forEach(function (g) {
      var e = Enemies.spawn(g[0], new THREE.Vector3((g[1] + 0.5) * CELL, 0, (g[2] + 0.5) * CELL));
      if (e && e.group) e.group.rotation.y = facingYaw(g[3]);
    });
    updateMissionPanel({ title: '潜行 · STEALTH', big: '隐蔽', label: '已安装', value: '0 / ' + s.devices.length, ratio: 0, ok: true });
  }

  function updateSneak(dt, P, s) {
    var st = cur.sneakS;
    var sight = s.sight || 15;
    var coneCos = Math.cos(s.cone || 1.02);
    var seen = 0, bestD = 1e9;
    Enemies.list().forEach(function (e) {
      if (e.dead || e.scripted) return;
      var ex = e.group.position.x, ez = e.group.position.z;
      var dx = P.pos.x - ex, dz = P.pos.z - ez;
      var d = Math.hypot(dx, dz);
      if (d > sight || d < 0.01) return;
      if (!hasWalkLine(P.pos.x, P.pos.z, ex, ez)) return;
      var ry = e.group.rotation.y;
      var fx = -Math.sin(ry), fz = -Math.cos(ry);
      if ((dx / d) * fx + (dz / d) * fz < coneCos) return;
      seen++;
      if (d < bestD) bestD = d;
    });
    st.seen = seen;

    if (seen > 0) {
      var rate = 100 / (2.0 + bestD * 0.18);
      if (P.vel && Math.hypot(P.vel.x, P.vel.z) > 6.2) rate *= 1.6;
      st.susp = Math.min(100, st.susp + rate * dt);
    } else {
      st.susp = Math.max(0, st.susp - 26 * dt);
    }

    var susp = st.susp;
    var state = susp >= 100 ? '暴露' : (susp >= 70 ? '警戒' : (susp >= 25 ? '可疑' : '隐蔽'));
    if (seen > 0 && susp >= 25) {
      st.sayT -= dt;
      if (st.sayT <= 0) {
        st.sayT = 3.2;
        H.say('有守卫正在看你 · 立刻离开他的视野', 2.6);
      }
    }
    updateMissionPanel({
      title: '潜行 · STEALTH',
      big: state,
      bigSub: susp > 0.5 ? Math.round(susp) + '%' : '',
      label: '已安装',
      value: doneCount(s) + ' / ' + s.devices.length,
      ratio: susp / 100,
      warn: susp >= 25 && susp < 70,
      danger: susp >= 70
    });
    if (susp >= 100) failMission('潜入暴露');
  }

  /* ---------------- 限时骇入（hack） ---------------- */
  function initHack(s) {
    var hs = cur.hackS;
    hs.t = s.limit || 90;
    hs.dev = null; hs.prog = 0; hs.offT = 0; hs.expired = false; hs.objT = 0;
    updateMissionPanel({ title: '限时骇入 · BREACH', big: fmtTime(hs.t), bigSub: '剩余', label: '已接入', value: '0 / ' + s.devices.length, ratio: 0 });
  }

  function updateHack(dt, P, s) {
    var hs = cur.hackS;
    if (hs.expired) return;
    hs.t -= dt;
    if (hs.t <= 0) {
      hs.t = 0;
      hs.expired = true;
      failMission('骇入超时');
      return;
    }
    var each = s.each || 5;
    var dev = hs.dev ? cur.devices[hs.dev] : null;
    var near = 0;
    if (dev && !dev.done) near = Math.hypot(dev.mesh.x - P.pos.x, dev.mesh.z - P.pos.z);

    if (dev && !dev.done && near <= (s.radius || 3.0)) {
      hs.offT = 0;
      hs.prog += dt;
      if (hs.prog >= each) {
        dev.done = true;
        hs.prog = 0;
        hs.dev = null;
        refreshDeviceColors();
        refreshObjective();
        AbAudio.power();
        FX.sparks(new THREE.Vector3(dev.mesh.x, 1.4, dev.mesh.z), 14, { color: 0xffb030, spread: 4, size: 5, life: 0.5 });
        var left = s.devices.length - doneCount(s);
        if (left === 0) { H.say('三座终端全部接入 · 去变压器区', 3); nextStep(); return; }
        H.say('终端已接入 · 还剩 ' + left + ' 处', 2.2);
      }
    } else if (dev && !dev.done) {
      hs.offT += dt;
      if (hs.offT > 1.2) hs.prog = Math.max(0, hs.prog - dt * 0.8);
    }

    var dn = doneCount(s);
    var curProg = dev && !dev.done ? Math.min(1, hs.prog / each) : 0;
    updateMissionPanel({
      title: '限时骇入 · BREACH',
      big: fmtTime(hs.t),
      bigSub: '剩余',
      label: dev && !dev.done ? '当前终端' : '已接入',
      value: dev && !dev.done ? ('骇入中 ' + Math.round(curProg * 100) + '%') : (dn + ' / ' + s.devices.length),
      ratio: Math.min(1, (dn + curProg) / s.devices.length),
      warn: hs.t < 30 && hs.t >= 12,
      danger: hs.t < 12
    });

    hs.objT -= dt;
    if (hs.objT <= 0) { hs.objT = 0.25; refreshObjective(); }
  }

  /* ---------------- 高塔掩护（snipe） ---------------- */
  function spawnSnipeWave(s) {
    var spots = (cur.map && cur.map.waveSpots) || [[22, 16]];
    var maxAlive = s.maxAlive || 7;
    var mix = s.enemyMix || ['crawler', 'drone'];
    var alive = Enemies.count();
    for (var i = 0; i < (s.waveSize || 2) && alive < maxAlive; i++) {
      var sp = spots[Math.floor(Math.random() * spots.length)];
      Enemies.spawn(mix[Math.floor(Math.random() * mix.length)],
        new THREE.Vector3((sp[0] + 0.5) * CELL, 0, (sp[1] + 0.5) * CELL));
      alive++;
    }
  }

  function initSnipe(s) {
    var sp = cur.snipeS;
    sp.path = (s.path || []).map(function (c) { return { x: (c[0] + 0.5) * CELL, z: (c[1] + 0.5) * CELL }; });
    sp.wp = 1;
    sp.waveT = 2.2;
    cur.allyFailReason = '掩护目标阵亡';
    var sv = cur.survivors[s.ally];
    if (!sv || !sp.path.length) return;
    sv.pos.set(sp.path[0].x, 0, sp.path[0].z);
    sv.group.rotation.x = 0;
    sv.group.visible = true;
    sv.rescued = true;
    sv.safe = false;
    sv.dead = false;
    sv.hp = sv.hpMax = s.allyHp || 150;
    sv.barSprite.visible = true;
    sv.ring.material.color.setHex(0x5ff0d8);
    redrawSurvivorBar(sv);
    syncEscorts();
    updateMissionPanel({
      title: '掩护 · OVERWATCH', big: '推进 0%', label: '工程师生命',
      value: Math.round(sv.hp) + ' / ' + sv.hpMax, ratio: 1
    });
  }

  function updateSnipe(dt, P, s) {
    var sp = cur.snipeS;
    var sv = cur.survivors[s.ally];
    if (!sv || sv.dead) return;

    sp.waveT -= dt;
    if (sp.waveT <= 0) {
      sp.waveT = s.waveInterval || 6;
      spawnSnipeWave(s);
    }

    if (sp.wp < sp.path.length) {
      var tg = sp.path[sp.wp];
      var dx = tg.x - sv.pos.x, dz = tg.z - sv.pos.z;
      var d = Math.hypot(dx, dz);
      if (d < 1.3) {
        sp.wp++;
      } else {
        var spd = s.speed || 2.4;
        Level.move(sv.pos, dx / d * spd * dt, dz / d * spd * dt, 0.34);
        sv.walkT += dt * spd * 2.6;
        var sw = Math.sin(sv.walkT) * 0.62;
        sv.legL.rotation.x = sw;
        sv.legR.rotation.x = -sw;
        sv.armL.rotation.x = -sw * 0.55;
        sv.armR.rotation.x = sw * 0.55;
        sv.armL.rotation.z = 0;
        sv.armR.rotation.z = 0;
        var wantYaw = Math.atan2(dx, dz) + Math.PI;
        var diff = ((wantYaw - sv.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        sv.group.rotation.y += diff * Math.min(1, dt * 8);
      }
    }

    if (sp.wp >= sp.path.length) {
      sv.safe = true;
      sv.legL.rotation.x = 0;
      sv.legR.rotation.x = 0;
      sv.ring.material.color.setHex(0x3fff9a);
      redrawSurvivorBar(sv);
      syncEscorts();
      cur.allyFailReason = null;
      AbAudio.power();
      H.say('工程师已抵达三号塔 · 掩护完成', 3.5);
      nextStep();
      return;
    }

    redrawSurvivorBar(sv);
    var all = Math.max(1, sp.path.length - 1);
    var prog = Math.min(all, sp.wp - 1) / all;
    var ratio = Math.max(0, sv.hp / sv.hpMax);
    updateMissionPanel({
      title: '掩护 · OVERWATCH',
      big: '推进 ' + Math.round(prog * 100) + '%',
      label: '工程师生命',
      value: Math.round(sv.hp) + ' / ' + sv.hpMax,
      ratio: ratio,
      warn: ratio < 0.55 && ratio >= 0.28,
      danger: ratio < 0.28
    });
  }

  /* ---------------- 限时追击（chase） ---------------- */
  function initChase(s) {
    var cs = cur.chaseS;
    cs.path = (s.path || []).map(function (c) { return { x: (c[0] + 0.5) * CELL, z: (c[1] + 0.5) * CELL }; });
    cs.wp = 1;
    cs.t = s.limit || 75;
    cs.downed = false;
    cs.downPos = null;
    cs.caught = false;
    if (!cs.path.length) return;
    cs.e = Enemies.spawnScripted({
      uniform: 0x2a3a52, vest: 0x1a2436, helmet: 0x223044, visor: 0xffcf5a, gear: 'rifle',
      hp: s.hp || 190, speed: s.speed || 5.4
    }, new THREE.Vector3(cs.path[0].x, 0, cs.path[0].z));
    updateMissionPanel({
      title: '追击 · PURSUIT', big: fmtTime(cs.t), bigSub: '剩余',
      label: '目标距离', value: '--', ratio: 1
    });
  }

  function updateChase(dt, P, s) {
    var cs = cur.chaseS;
    var e = cs.e;
    if (!e) return;
    cs.t -= dt;
    if (cs.t <= 0) {
      cs.t = 0;
      failMission('追击超时');
      return;
    }

    var d;
    if (!e.dead && !cs.downed) {
      var hpRatio = Math.max(0, e.hp / e.maxHp);
      var spd = (s.speed || 5.4) * (0.5 + 0.5 * hpRatio);
      if (cs.wp < cs.path.length) {
        var tg = cs.path[cs.wp];
        var dx = tg.x - e.group.position.x, dz = tg.z - e.group.position.z;
        var dl = Math.hypot(dx, dz);
        if (dl < 1.5) {
          cs.wp++;
          if (cs.wp >= cs.path.length) { failMission('目标已逃离'); return; }
        } else {
          Level.move(e.group.position, dx / dl * spd * dt, dz / dl * spd * dt, 0.5);
          e.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
          e.moving = true;
        }
      }
      e.x = e.group.position.x;
      e.z = e.group.position.z;
      d = Math.hypot(e.x - P.pos.x, e.z - P.pos.z);
    } else {
      if (!cs.downed) {
        cs.downed = true;
        cs.downPos = { x: e.group.position.x, z: e.group.position.z };
        e.moving = false;
        AbAudio.power();
        H.say('目标已倒下 · 上前夺取密钥', 3.2);
      }
      d = Math.hypot(cs.downPos.x - P.pos.x, cs.downPos.z - P.pos.z);
    }

    updateMissionPanel({
      title: '追击 · PURSUIT',
      big: fmtTime(cs.t),
      bigSub: '剩余',
      label: cs.downed ? '目标位置' : '目标距离',
      value: cs.downed ? '已倒下 · 靠近夺取' : Math.round(d) + ' m',
      ratio: Math.max(0, e.hp / e.maxHp),
      warn: cs.t < 30 && cs.t >= 12,
      danger: cs.t < 12
    });
  }

  /* ---------------- 防空炮（flak · 第二十四章） ---------------- */
  function initFlak(s) {
    var st = cur.flakS;
    st.mounted = false;
    st.ammo = s.ammo || 24;
    st.reloadT = 0;
    st.t = 0;
    st.waveIdx = 0;
    st.killed = 0;
    st.escaped = 0;
    st.lastShot = 0;
    st.craft = [];
    st.barrel = null; st.mount = null; st.muzzle = null; st.root = null;
    var map = cur.map || {};
    var gp = map.gun || { x: (s.gun[0] + 0.5) * CELL, z: (s.gun[1] + 0.5) * CELL };
    st.gun = { x: gp.x, z: gp.z };
    st.total = 0;
    (s.waves || []).forEach(function (w) { st.total += w.list.length; });

    // 用 Blender 模型装配防空炮：底座 + 旋转炮架（偏航）+ 炮管（俯仰）
    var root = new THREE.Group();
    root.position.set(gp.x, 0, gp.z);
    if (window.BlenderModels) {
      var base = BlenderModels.create('aa_gun_base');
      if (base) root.add(base);
      var mount = BlenderModels.create('aa_gun_mount');
      if (mount) {
        mount.position.set(0, 1.06, 0);
        root.add(mount);
        st.mount = mount;
        var barrel = BlenderModels.create('aa_gun_barrel');
        if (barrel) {
          barrel.position.set(0, 0.78, -0.15);
          mount.add(barrel);
          st.barrel = barrel;
          st.muzzle = new THREE.Object3D();
          st.muzzle.position.set(0, 0, -3.1);
          barrel.add(st.muzzle);
        }
      }
    }
    cur.group.add(root);
    st.root = root;
    updateMissionPanel({ title: '防空 · FLAK', big: String(st.total), bigSub: '剩余敌机', label: '弹药', value: st.ammo + ' · 已击落 0', ratio: 0 });
  }

  function spawnFlakCraft(spec) {
    var st = cur.flakS;
    var fx = (spec.from[0] + 0.5) * CELL, fz = (spec.from[1] + 0.5) * CELL;
    var tx = (spec.to[0] + 0.5) * CELL, tz = (spec.to[1] + 0.5) * CELL;
    var dx = tx - fx, dz = tz - fz;
    var len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    var c = {
      kind: spec.kind, hp: spec.hp || 100, maxHp: spec.hp || 100,
      speed: spec.speed || 10, alt: spec.alt || 15,
      x: fx, y: spec.alt || 15, z: fz, dx: dx, dz: dz,
      dist: 0, total: len, strafeT: 1.8 + Math.random() * 1.6, swayT: Math.random() * 6,
      group: null, rotor: null
    };
    var g = new THREE.Group();
    if (window.BlenderModels) {
      if (c.kind === 'heli') {
        var body = BlenderModels.create('heli_air_body');
        if (body) g.add(body);
        var rotor = BlenderModels.create('heli_air_rotor');
        if (rotor) { rotor.position.set(0, 1.33, -0.1); g.add(rotor); c.rotor = rotor; }
      } else {
        var jet = BlenderModels.create('jet');
        if (jet) g.add(jet);
      }
    }
    g.position.set(c.x, c.y, c.z);
    // 模型正前方为 -Z：按航向 (dx, dz) 求偏航
    g.rotation.y = Math.atan2(-dx, -dz);
    cur.group.add(g);
    c.group = g;
    st.craft.push(c);
  }

  function killFlakCraft(c) {
    var st = cur.flakS;
    var p = c.group.position.clone();
    FX.sparks(p, 46, { color: 0xff8a3a, spread: 12, size: 13, life: 1.0 });
    FX.sparks(p, 26, { color: 0x202020, spread: 8, size: 17, life: 1.4 });
    FX.ring(p.x, p.y, p.z, 1, 14, 0.7, 0xff6a2a);
    if (AbAudio.enemyDie) AbAudio.enemyDie(); else AbAudio.power();
    cur.group.remove(c.group);
    var i = st.craft.indexOf(c);
    if (i >= 0) st.craft.splice(i, 1);
    st.killed++;
    H.say('击落' + (c.kind === 'heli' ? '武装直升机' : '战机') + ' · 已击落 ' + st.killed + ' / ' + st.total, 2.6);
    refreshObjective();
  }

  function updateFlak(dt, P, s) {
    var st = cur.flakS;
    st.t += dt;

    // 波次刷新
    while (st.waveIdx < s.waves.length && st.t >= s.waves[st.waveIdx].at) {
      var wv = s.waves[st.waveIdx];
      wv.list.forEach(spawnFlakCraft);
      st.waveIdx++;
      AbAudio.alert();
      var leftW = st.total - st.killed - st.escaped;
      H.say('敌机编队接近 · 剩余 ' + leftW + ' 架', 3.2);
    }

    // 装填
    if (st.reloadT > 0) {
      st.reloadT -= dt;
      if (st.reloadT <= 0) { st.reloadT = 0; st.ammo = s.ammo || 24; }
    }

    // 炮位跟随玩家视角
    if (st.mount) st.mount.rotation.y = P.yaw;
    if (st.barrel) st.barrel.rotation.x = Math.max(-0.08, Math.min(1.25, P.pitch));

    // 敌机飞行 / 直升机扫射
    for (var i = st.craft.length - 1; i >= 0; i--) {
      var c = st.craft[i];
      c.dist += c.speed * dt;
      if (c.kind === 'heli') {
        c.swayT += dt;
        var sw = Math.sin(c.swayT * 0.9) * 2.4;
        var hx = c.x + c.dx * c.dist + (-c.dz) * sw;
        var hz = c.z + c.dz * c.dist + c.dx * sw;
        c.group.position.set(hx, c.y + Math.sin(c.swayT * 1.4) * 0.5, hz);
        c.group.rotation.z = Math.sin(c.swayT * 1.2) * 0.12;
        if (c.rotor) c.rotor.rotation.y += dt * 24;
      } else {
        c.group.position.set(c.x + c.dx * c.dist, c.y, c.z + c.dz * c.dist);
      }
      if (c.dist >= c.total) {
        cur.group.remove(c.group);
        st.craft.splice(i, 1);
        st.escaped++;
        H.say('敌机已飞离空域', 2.2);
        continue;
      }
      if (c.kind === 'heli') {
        c.strafeT -= dt;
        if (c.strafeT <= 0) {
          c.strafeT = 2.4;
          var cp = c.group.position;
          var dp = Math.hypot(P.pos.x - cp.x, P.pos.z - cp.z);
          if (dp < 66) {
            var from = new THREE.Vector3(cp.x, cp.y - 0.4, cp.z);
            var to = new THREE.Vector3(P.pos.x, 1.35, P.pos.z);
            FX.tracer(from, to, 0xff7a4a);
            FX.sparks(to, 4, { color: 0xffb060, spread: 3, size: 4, life: 0.3 });
            if (AbAudio.enemyShot) AbAudio.enemyShot();
            // 掩体可挡扫射：炮位上无掩体，站在沙袋/防爆墙后且视线被挡则免伤
            var blocked = !st.mounted && !hasWalkLine(cp.x, cp.z, P.pos.x, P.pos.z);
            if (!blocked && H.hurt) H.hurt(6, cp);
          }
        }
      }
    }

    // 全部波次清空 → 进入撤离
    if (st.waveIdx >= s.waves.length && !st.craft.length) {
      if (st.mounted) {
        st.mounted = false;
        P.pos.set(st.gun.x, 0, st.gun.z + 3.8);
        P.vel.set(0, 0, 0);
      }
      H.say('空域已清空 · 运输直升机进场', 3.6);
      nextStep();
      return;
    }

    var left = Math.max(0, st.total - st.killed - st.escaped);
    updateMissionPanel({
      title: '防空 · FLAK',
      big: st.reloadT > 0 ? '装填中' : String(left),
      bigSub: st.reloadT > 0 ? '' : '剩余敌机',
      label: '弹药',
      value: (st.reloadT > 0 ? '--' : String(st.ammo)) + ' · 已击落 ' + st.killed,
      ratio: st.total ? st.killed / st.total : 0,
      warn: st.reloadT > 0,
      danger: st.reloadT <= 0 && st.ammo <= 4
    });
  }

  /* 接管炮位 / 碉堡机枪（main.js 每帧调用：接管开火与移动锁定） */
  function turretMounted() {
    if (!cur || cur.done) return false;
    var s = step();
    if (!s) return false;
    if (s.kind === 'flak') return !!(cur.flakS && cur.flakS.mounted);
    if (s.kind === 'redoubt') return !!(cur.defendS && cur.defendS.mounted);
    return false;
  }

  function turretReload() {
    if (!cur || cur.done) return false;
    var s = step();
    if (s && s.kind === 'redoubt' && cur.defendS.mounted) return true;   // 碉堡机枪不换弹
    if (!s || s.kind !== 'flak' || !cur.flakS.mounted) return false;
    var st = cur.flakS;
    if (st.reloadT > 0) return true;
    st.reloadT = s.reload || 2.4;
    AbAudio.reload();
    return true;
  }

  // 碉堡重机枪射击（瞬时命中 · 约 630 RPM · 伤害 15 · 实体墙阻挡）
  var _mgRay = null, _mgDir = null, _mgEnd = null, _mgRel = null, _mgMuz = null;
  function mgFire(now) {
    var st = cur.defendS;
    if (!st.mounted) return false;
    if (now - st.lastShot < 95) return true;
    st.lastShot = now;
    var cam = cur.cam;
    if (!cam) return true;
    if (!_mgRay) {
      _mgRay = new THREE.Raycaster();
      _mgDir = new THREE.Vector3(); _mgEnd = new THREE.Vector3();
      _mgRel = new THREE.Vector3(); _mgMuz = new THREE.Vector3();
    }
    _mgDir.set(0, 0, -1).applyQuaternion(cam.quaternion).normalize();
    _mgDir.x += (Math.random() - 0.5) * 0.024;
    _mgDir.y += (Math.random() - 0.5) * 0.024;
    _mgDir.z += (Math.random() - 0.5) * 0.024;
    _mgDir.normalize();
    _mgRay.set(cam.position, _mgDir);
    _mgRay.far = 90;
    var wh = _mgRay.intersectObjects(Level.colliders(), false);
    var maxT = wh.length ? wh[0].distance : 90;
    var list = Enemies.list();
    var best = null, bestT = maxT;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.dead || e.scripted) continue;
      var gp = e.group.position;
      for (var hh = 0; hh < 2; hh++) {
        var hy = hh === 0 ? 1.12 : 1.66;
        var rad = hh === 0 ? 0.52 : 0.3;
        _mgRel.set(gp.x - cam.position.x, hy - cam.position.y, gp.z - cam.position.z);
        var tt = _mgRel.dot(_mgDir);
        if (tt < 0.6 || tt > bestT) continue;
        var px = _mgRel.x - _mgDir.x * tt, py = _mgRel.y - _mgDir.y * tt, pz = _mgRel.z - _mgDir.z * tt;
        if (Math.sqrt(px * px + py * py + pz * pz) < rad) { best = e; bestT = tt; break; }
      }
    }
    var from = cam.position;
    var mg = st.mgs[st.curMg];
    if (mg && mg.muzzle) {
      mg.muzzle.getWorldPosition(_mgMuz);
      from = _mgMuz;
    }
    _mgEnd.copy(cam.position).addScaledVector(_mgDir, bestT);
    FX.muzzle(from);
    FX.tracer(from, _mgEnd, 0xffe0a0);
    AbAudio.shotgun();
    if (best) {
      FX.sparks(_mgEnd, 4, { color: 0xffb060, spread: 2, size: 4, life: 0.2 });
      if (AbAudio.hit) AbAudio.hit();
      Enemies.damage(best, 15, _mgEnd, false);
    } else {
      FX.sparks(_mgEnd, 2, { color: 0xffd0a0, spread: 1.5, size: 3, life: 0.15 });
    }
    return true;
  }

  var _tfDir = null, _tfFrom = null, _tfRel = null, _tfPerp = null, _tfEnd = null;
  function turretFire(now) {
    if (!cur || cur.done) return false;
    var s = step();
    if (s && s.kind === 'redoubt') return mgFire(now);
    if (!s || s.kind !== 'flak' || !cur.flakS.mounted) return false;
    var st = cur.flakS;
    if (st.reloadT > 0) return true;
    if (now - st.lastShot < (s.rate || 150)) return true;
    if (st.ammo <= 0) {
      st.reloadT = s.reload || 2.4;
      AbAudio.reload();
      return true;
    }
    st.lastShot = now;
    st.ammo--;
    var cam = cur.cam;
    if (!cam) return true;
    if (!_tfDir) {
      _tfDir = new THREE.Vector3(); _tfFrom = new THREE.Vector3();
      _tfRel = new THREE.Vector3(); _tfPerp = new THREE.Vector3(); _tfEnd = new THREE.Vector3();
    }
    _tfDir.set(0, 0, -1).applyQuaternion(cam.quaternion).normalize();
    if (st.muzzle) st.muzzle.getWorldPosition(_tfFrom);
    else { _tfFrom.copy(cam.position); _tfFrom.y -= 0.25; }
    // 高炮散布
    _tfDir.x += (Math.random() - 0.5) * 0.014;
    _tfDir.y += (Math.random() - 0.5) * 0.014;
    _tfDir.z += (Math.random() - 0.5) * 0.014;
    _tfDir.normalize();
    FX.muzzle(_tfFrom);
    AbAudio.shotgun();
    // 命中判定：射线与敌机包围球最近者
    var hit = null, hitT = 1e9;
    for (var i = 0; i < st.craft.length; i++) {
      var c = st.craft[i];
      var cp = c.group.position;
      _tfRel.set(cp.x - _tfFrom.x, cp.y - _tfFrom.y, cp.z - _tfFrom.z);
      var t = _tfRel.dot(_tfDir);
      if (t <= 0 || t > 240) continue;
      _tfPerp.copy(_tfRel).addScaledVector(_tfDir, -t);
      var rr = c.kind === 'heli' ? 3.0 : 2.5;
      if (_tfPerp.length() <= rr && t < hitT) { hitT = t; hit = c; }
    }
    _tfEnd.copy(_tfFrom).addScaledVector(_tfDir, hit ? hitT : 95);
    FX.tracer(_tfFrom, _tfEnd, 0xffd070);
    if (hit) {
      hit.hp -= (s.dmg || 34);
      FX.sparks(_tfEnd, 12, { color: 0xffc070, spread: 5, size: 7, life: 0.4 });
      FX.sparks(_tfEnd, 5, { color: 0x1a1a1a, spread: 2, size: 10, life: 0.5 });
      if (hit.hp <= 0) killFlakCraft(hit);
      else if (AbAudio.hit) AbAudio.hit();
    } else {
      FX.sparks(_tfEnd, 6, { color: 0xffd9a0, spread: 4, size: 6, life: 0.3 });
      FX.ring(_tfEnd.x, _tfEnd.y, _tfEnd.z, 0.6, 7, 0.4, 0xffa050);
    }
    return true;
  }

  /* ---------------- 悬崖高地碉堡防御（redoubt · 第二十五章） ---------------- */
  var _allyRay = null;
  // 实体墙（有网格的 1/2/3/6 号墙）遮挡判断；碉堡 5 号占位格不算（战友能从射击孔向外开火）
  function meshWallBlocked(fx, fy, fz, tx, ty, tz) {
    var dx = tx - fx, dy = ty - fy, dz = tz - fz;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < 0.8) return false;
    if (!_allyRay) _allyRay = new THREE.Raycaster();
    _allyRay.set(new THREE.Vector3(fx, fy, fz), new THREE.Vector3(dx / dist, dy / dist, dz / dist));
    _allyRay.far = dist - 0.4;
    return _allyRay.intersectObjects(Level.colliders(), false).length > 0;
  }

  function initRedoubt(s) {
    var st = cur.defendS;
    st.t = 0;
    st.waveIdx = 0;
    st.spawned = 0;
    st.total = 0;
    (s.waves || []).forEach(function (w) { st.total += w.n; });
    st.lanes = (s.lanes || [[13, 12], [30, 12]]).map(function (l) {
      return { x: (l[0] + 0.5) * CELL, z: (l[1] + 0.5) * CELL };
    });
    st.boats = (s.boats || [[11, 27.8], [21, 27.4], [32, 27.8]]).map(function (b2) {
      return { x: (b2[0] + 0.5) * CELL, z: (b2[1] + 0.5) * CELL };
    });
    st.bunkers = (s.bunkers || []).map(function (bk) {
      return { x: (bk[0] + 0.5) * CELL, z: (bk[1] + 0.5) * CELL, cap: 0, lost: false };
    });
    st.allyT = 0;
    st.mounted = false;
    st.curMg = 0;
    st.lastShot = 0;
    // 碉堡内重机枪（Blender 模型）：每个碉堡廊道内一挺，靠近按 E 接管
    st.mgs = [];
    st.bunkers.forEach(function (bk) {
      var grp = new THREE.Group();
      grp.position.set(bk.x, 0, bk.z + 0.4);
      grp.rotation.y = Math.PI;
      if (window.BlenderModels) {
        var mm = BlenderModels.create('mg_bunker');
        if (mm) grp.add(mm);
      }
      var muz = new THREE.Object3D();
      muz.position.set(0, 1.32, -1.85);
      grp.add(muz);
      cur.group.add(grp);
      st.mgs.push({ x: bk.x, z: bk.z + 0.4, group: grp, muzzle: muz, bk: bk });
    });
    // 战友（守军）：分布在不同碉堡廊道内，自动向滩头来敌开火
    st.allies = [];
    var cfgAlly = { hp: 9999, uniform: 0x4a5340, vest: 0x333a2c, helmet: 0x3a4234, visor: 0x9fe8ff, gear: 'rifle', ranged: true };
    (s.allies || []).forEach(function (a) {
      var built = Enemies.buildSoldier(cfgAlly);
      var ag = built.group;
      ag.position.set((a[0] + 0.5) * CELL, 0, (a[1] + 0.5) * CELL);
      ag.rotation.y = Math.PI;
      cur.group.add(ag);
      st.allies.push({ g: ag, parts: built.parts, flashT: 0 });
    });
    updateMissionPanel({
      title: '滩头防御 · DEFENSE', big: String(st.total), bigSub: '敌军兵力',
      label: '碉堡', value: st.bunkers.length + ' / ' + st.bunkers.length, ratio: 0, ok: true
    });
  }

  function spawnDefendEnemy(hp) {
    var st = cur.defendS;
    // 两个登岸通道各一半；从对应登陆艇旁下水，沿通道上坡冲向碉堡
    var li = st.spawned % 2;
    var lane = st.lanes[li % st.lanes.length];
    var boat = li === 0 ? st.boats[0] : st.boats[st.boats.length - 1];
    if (!boat) boat = st.lanes[li] || lane;
    var jit = (Math.random() - 0.5) * 1.3;
    var sx = boat.x + (Math.random() - 0.5) * 4.6;
    var sz = boat.z - 1.0 - Math.random() * 1.6;
    var e = Enemies.spawn('assault', new THREE.Vector3(sx, 0, sz));
    if (!e) return;
    if (hp) { e.hp = hp; e.maxHp = hp; }
    var bks = st.bunkers;
    var cand = li === 0 ? [bks[0], bks[1]] : [bks[bks.length - 2], bks[bks.length - 1]];
    var bk = cand[Math.floor(Math.random() * cand.length)] || bks[0];
    var lx = lane.x + jit * CELL;
    e.path = [
      { x: lx, z: (25.0 + 0.5) * CELL },
      { x: lx, z: (19.5 + 0.5) * CELL },
      { x: lx, z: (14.0 + 0.5) * CELL },
      { x: lx, z: (11.0 + 0.5) * CELL }
    ];
    e.goal = { x: bk.x + (Math.random() - 0.5) * 2.8, z: bk.z + 5.9 };
    e.pathI = 0;
    e.alerted = true;
    st.spawned++;
  }

  function updateRedoubt(dt, P, s) {
    var st = cur.defendS;
    st.t += dt;

    // 波次刷兵
    while (st.waveIdx < s.waves.length && st.t >= s.waves[st.waveIdx].at) {
      var wv = s.waves[st.waveIdx++];
      for (var i = 0; i < wv.n; i++) spawnDefendEnemy(wv.hp);
      AbAudio.alert();
      var leftW = st.total - st.spawned;
      H.say('第 ' + st.waveIdx + ' 波登陆兵抢滩' + (leftW > 0 ? ' · 后续还有 ' + leftW + ' 人' : ' · 这是最后一波'), 3.2);
    }

    // 接管机枪：枪口跟随视角小幅转动
    if (st.mounted && st.mgs[st.curMg]) {
      var mOff = P.yaw - Math.PI;
      while (mOff > Math.PI) mOff -= Math.PI * 2;
      while (mOff < -Math.PI) mOff += Math.PI * 2;
      if (mOff > 0.5) mOff = 0.5;
      if (mOff < -0.5) mOff = -0.5;
      st.mgs[st.curMg].group.rotation.y = Math.PI + mOff;
    }

    var list = Enemies.list();
    var alive = 0;
    for (var k = 0; k < list.length; k++) if (!list[k].dead && !list[k].scripted) alive++;
    var killed = st.spawned - alive;

    // 碉堡被围攻 → 占领进度推进；清空附近敌人则回落
    var lost = 0, hot = null, hotCap = 0;
    for (var bi = 0; bi < st.bunkers.length; bi++) {
      var bk = st.bunkers[bi];
      if (bk.lost) { lost++; continue; }
      var near = 0;
      for (var ei = 0; ei < list.length; ei++) {
        var en = list[ei];
        if (en.dead || en.scripted) continue;
        if (Math.hypot(en.group.position.x - bk.x, en.group.position.z - bk.z) < 6.2) near++;
      }
      if (near > 0) bk.cap = Math.min(1, bk.cap + dt * near * 0.04);
      else bk.cap = Math.max(0, bk.cap - dt * 0.06);
      if (bk.cap >= 1) {
        bk.lost = true;
        lost++;
        AbAudio.alert();
        H.say('碉堡失守！敌军已攻占高地碉堡', 3.2);
      } else if (bk.cap > hotCap) { hotCap = bk.cap; hot = bk; }
    }
    if (lost >= st.bunkers.length) {
      failMission('高地碉堡全部失守');
      return;
    }

    // 战友火力支援：向最近有视线的敌军点射
    st.allyT -= dt;
    if (st.allyT <= 0) {
      st.allyT = 1.1;
      st.allies.forEach(function (al) {
        var gx = al.g.position.x, gz = al.g.position.z;
        var best = null, bd = 1e9;
        for (var i2 = 0; i2 < list.length; i2++) {
          var tgt = list[i2];
          if (tgt.dead || tgt.scripted) continue;
          var ex = tgt.group.position.x, ez = tgt.group.position.z;
          var d = Math.hypot(ex - gx, ez - gz);
          // 战友在碉堡内射击：只被实体墙挡视线（碉堡胸墙 / 占位格不挡）
          if (d < 46 && d < bd && !meshWallBlocked(gx, 1.42, gz, ex, 1.15, ez)) { bd = d; best = tgt; }
        }
        if (best) {
          var from = new THREE.Vector3(gx, 1.42, gz);
          var to = new THREE.Vector3(best.group.position.x, 1.15, best.group.position.z);
          FX.tracer(from, to, 0x9fffe6);
          FX.sparks(to, 3, { color: 0xffc070, spread: 2.2, size: 3.5, life: 0.2 });
          if (AbAudio.hit) AbAudio.hit();
          Enemies.damage(best, 8, to, false);
          al.g.rotation.y = Math.atan2(to.x - gx, to.z - gz) + Math.PI;
          if (al.parts && al.parts.flash) {
            al.parts.flash.material.opacity = 0.85;
            al.flashT = 0.12;
          }
        }
        if (al.flashT > 0) {
          al.flashT -= 0.5;
          if (al.parts && al.parts.flash) al.parts.flash.material.opacity = Math.max(0, al.flashT * 7);
        } else if (al.parts && al.parts.flash && al.parts.flash.material.opacity !== 0) {
          al.parts.flash.material.opacity = 0;
        }
      });
    }

    // 全部击退 → 胜利过场动画 → 结算
    if (st.waveIdx >= s.waves.length && alive === 0) {
      if (cur.victoryPending) return;
      cur.victoryPending = true;
      st.mounted = false;
      H.say('敌军登陆被击退 · 高地防线守住了！', 3.6);
      if (H.playVictory) H.playVictory(function () { complete(); });
      else complete();
      return;
    }

    var pending = st.total - st.spawned;
    updateMissionPanel({
      title: '滩头防御 · DEFENSE',
      big: String(alive + pending),
      bigSub: '剩余敌军',
      label: '碉堡',
      value: (st.bunkers.length - lost) + ' / ' + st.bunkers.length + ' · 击杀 ' + killed,
      ratio: st.total ? killed / st.total : 0,
      ok: lost === 0,
      warn: hotCap > 0.35,
      danger: hotCap > 0.7
    });
  }

  /* ---------------- 任务部署 ---------------- */
  function resetCurBase(idx, def, group) {
    return {
      idx: idx, def: def, map: null, group: group,
      steps: STEPS[idx] || [],
      isCampaignExtra: false,
      step: 0, kills: 0, stepKills: 0,
      devices: {}, targets: {}, collectPoints: {}, collects: {}, survivors: {},
      escActive: [], escFlowNext: null, escFlowT: 0,
      defendT: -1, waveT: 0, outZoneSayT: 0, reinforceT: 0,
      safePos: null, defendRing: null, safeRing: null,
      extractPos: null, extractLocked: false,
      coverTeam: [], coverShots: 0, coverWaveT: 0, lastPart: -1, outro: null,
      sneakS: { susp: 0, seen: 0, sayT: 0 },
      hackS: { t: 0, dev: null, prog: 0, offT: 0, expired: false },
      snipeS: { path: [], wp: 0, waveT: 0 },
      chaseS: { e: null, path: [], wp: 0, t: 0, downed: false, downPos: null },
      flakS: { mounted: false, ammo: 0, reloadT: 0, t: 0, waveIdx: 0, craft: [], killed: 0, escaped: 0, total: 0, gun: null, root: null, mount: null, barrel: null, muzzle: null, lastShot: 0 },
      defendS: { t: 0, waveIdx: 0, spawned: 0, total: 0, bunkers: [], allies: [], lanes: [], boats: [], allyT: 0, mounted: false, curMg: 0, mgs: [], lastShot: 0 },
      cam: null,
      victoryPending: false,
      allyFailReason: null,
      done: false, failed: false, time: 0
    };
  }

  function initCollects(pointsObj) {
    cur.collectPoints = pointsObj || {};
    Object.keys(cur.collectPoints).forEach(function (k) {
      var p = cur.collectPoints[k];
      var model = makeCollectModel(p.x, p.z);
      cur.group.add(model.group);
      model.taken = false;
      cur.collects[k] = model;
    });
  }

  function initSurvivors(pointsObj) {
    cur.survivors = {};
    Object.keys(pointsObj || {}).forEach(function (k) {
      var sv = makeSurvivor(k, pointsObj[k], cur.group);
      sv.group.visible = false;
      cur.survivors[k] = sv;
    });
  }

  function start(idx, player) {
    var def = MISSIONS[idx];
    var map = StoryMaps.build(def.mapKey);   // idx 1..8 → 对应 mapKey
    var g = map.b.group;
    H.scene.add(g);

    var solid = map.b.solid;
    Level.setSolid(function (cx, cy) {
      if (cx < 0 || cy < 0 || cx >= StoryMaps.MW || cy >= StoryMaps.MH) return true;
      return solid[cy * StoryMaps.MW + cx] !== 0;
    });
    Level.setFloor(function (cx, cy) {
      if (cx < 0 || cy < 0 || cx >= StoryMaps.MW || cy >= StoryMaps.MH) return false;
      return solid[cy * StoryMaps.MW + cx] === 0;
    });
    Level.setColliders(map.b.colliders);
    H.scene.fog = new THREE.FogExp2(map.b.theme.fog, map.b.theme.fogD);
    H.scene.background = null;

    cur = resetCurBase(idx, def, g);
    cur.map = map;
    cur.extractPos = { x: map.extract.x, z: map.extract.z };

    Object.keys(map.devices || {}).forEach(function (k) {
      cur.devices[k] = { key: k, done: false, mesh: map.devices[k] };
    });
    Object.keys(map.targets || {}).forEach(function (k) {
      var tm = map.targets[k];
      var hp = 300;
      cur.steps.forEach(function (s) {
        if (s.kind === 'destroy' && s.targets.indexOf(k) >= 0) hp = s.hp;
      });
      var t = { key: k, hp: hp, maxHp: hp, dead: false, mesh: tm };
      tm.hitMesh.userData.storyTarget = t;
      cur.targets[k] = t;
    });

    initCollects(map.collectPoints || {});
    initSurvivors(map.survivorPoints || {});

    cur.defendRing = buildCircleLine(1, 0x5ff0d8, 0.65);
    // 用单位半径环，按步骤 radius 缩放（RingGeometry(0.985, 1, 72)）
    cur.defendRing.geometry.dispose();
    cur.defendRing.geometry = new THREE.RingGeometry(0.985, 1.0, 72);
    cur.group.add(cur.defendRing);

    cur.safeRing = buildCircleLine(1, 0x3fff9a, 0.5);
    cur.safeRing.geometry.dispose();
    cur.safeRing.geometry = new THREE.RingGeometry(0.97, 1.0, 64);
    cur.group.add(cur.safeRing);

    // 初始敌人
    (map.spawns || []).forEach(function (s) {
      Enemies.spawn(s[0], new THREE.Vector3((s[1] + 0.5) * CELL, 0, (s[2] + 0.5) * CELL));
    });

    if (player) {
      player.pos.set(map.start.x, 0, map.start.z);
      player.vel.set(0, 0, 0);
      player.yaw = map.start.yaw;
      player.pitch = 0;
      player.hp = player.hpMax;
      player.invuln = 0;
    }

    enterStep(0);
  }

  /* 第 1 章故事模式：摧毁核心后激活设施内扩展任务（不改变设施 grid / colliders） */
  function beginCampaignExtra(player) {
    if (cur && !cur.isCampaignExtra) return;
    if (cur) dispose();
    var g = new THREE.Group();
    H.scene.add(g);
    cur = resetCurBase(0, MISSIONS[0], g);
    cur.isCampaignExtra = true;
    cur.extractPos = { x: Level.exitPos().x, z: Level.exitPos().z };

    var c1 = Level.cellCenter(18, 27), c2 = Level.cellCenter(24, 10), tp = Level.cellCenter(25, 17);
    initCollects({ fcell1: { x: c1.x, z: c1.z }, fcell2: { x: c2.x, z: c2.z } });
    initSurvivors({ tech1: { x: tp.x, z: tp.z, name: '工程师' } });

    cur.defendRing = buildCircleLine(1, 0x5ff0d8, 0.65);
    cur.group.add(cur.defendRing);
    cur.safeRing = buildCircleLine(1, 0x3fff9a, 0.5);
    cur.safeRing.geometry.dispose();
    cur.safeRing.geometry = new THREE.RingGeometry(0.97, 1.0, 64);
    cur.group.add(cur.safeRing);

    enterStep(0);
  }

  function step() { return cur && cur.steps ? (cur.steps[cur.step] || null) : null; }

  /* 超大篇章：把步骤归入子章节，HUD 目标前置 18-1 这类编号 */
  function partOf(s) {
    if (!s || s.part === undefined || !cur || !cur.def || !cur.def.parts) return null;
    return cur.def.parts[s.part] || null;
  }

  function stepTitle(s) {
    var p = partOf(s);
    return p ? p.key + ' · ' + s.text : s.text;
  }

  function safePointFor(s) {
    var sp = null;
    if (s.safe) {
      if (typeof s.safe === 'string') {
        sp = cur.map && cur.map.safeZones ? cur.map.safeZones[s.safe] : null;
      } else if (typeof s.safe === 'object') {
        sp = s.safe;
      }
    }
    if (!sp) sp = cur.extractPos || (cur.map && cur.map.extract) || { x: 0, z: 0 };
    return { x: sp.x, z: sp.z };
  }

  function enterStep(i) {
    if (!cur) return;
    cur.step = i;
    cur.stepKills = 0;
    cur.defendT = -1;
    cur.waveT = 0;
    cur.outZoneSayT = 0;
    cur.reinforceT = 0;

    // 清理上一步的收集品与圈环可见性
    Object.keys(cur.collects).forEach(function (k) { cur.collects[k].group.visible = false; });
    if (cur.defendRing) cur.defendRing.visible = false;
    if (cur.safeRing) cur.safeRing.visible = false;
    cur.safePos = null;
    cur.allyFailReason = null;
    hideMissionPanel();
    if (Enemies.setSneak) Enemies.setSneak(false);
    syncEscorts();

    var s = step();
    if (!s) { updateEscPanel(null); return; }

    if (s.kind === 'collect') {
      s.items.forEach(function (k) {
        var c = cur.collects[k];
        if (c && !c.taken) c.group.visible = true;
      });
    } else if (s.kind === 'escort') {
      cur.safePos = safePointFor(s);
      s.survivors.forEach(function (k) {
        var sv = cur.survivors[k];
        if (!sv) return;
        if (!sv.safe && !sv.dead) {
          sv.hp = sv.hpMax;
          sv.group.rotation.x = 0;
          sv.group.position.y = 0;
          sv.group.visible = true;
          redrawSurvivorBar(sv);
        }
      });
      if (cur.safeRing) {
        cur.safeRing.position.set(cur.safePos.x, 0.07, cur.safePos.z);
        cur.safeRing.scale.set(s.arriveRadius || 4.5, s.arriveRadius || 4.5, 1);
        cur.safeRing.visible = true;
      }
      cur.reinforceT = s.reinforce ? s.reinforce.interval : 0;
    } else if (s.kind === 'defend' && s.radius && cur.defendRing) {
      var dm = cur.devices[s.device] && cur.devices[s.device].mesh;
      if (dm) {
        cur.defendRing.position.set(dm.x, 0.07, dm.z);
        cur.defendRing.scale.set(s.radius, s.radius, 1);
        cur.defendRing.material.color.setHex(0x5ff0d8);
        cur.defendRing.visible = true;
      }
    } else if (s.kind === 'sneak') {
      initSneak(s);
    } else if (s.kind === 'hack') {
      initHack(s);
    } else if (s.kind === 'snipe') {
      initSnipe(s);
    } else if (s.kind === 'chase') {
      initChase(s);
    } else if (s.kind === 'flak') {
      initFlak(s);
    } else if (s.kind === 'redoubt') {
      initRedoubt(s);
    }

    H.setObjective(stepTitle(s), s.sub + progressText(s));
    var part = partOf(s);
    if (part && s.part !== cur.lastPart) {
      // 跨入新的小章节，用章节编号开头的字幕提示分段
      cur.lastPart = s.part;
      H.say('【' + part.key + ' ' + part.name + '】' + (s.say ? ' ' + s.say : ''), 5);
    } else if (s.say) {
      H.say(s.say, 4.5);
    }
    if (s.spawn) {
      s.spawn.forEach(function (sp) {
        Enemies.spawn(sp[0], new THREE.Vector3((sp[1] + 0.5) * CELL, 0, (sp[2] + 0.5) * CELL));
      });
    }
    if (s.kind === 'boss' && cur.map && cur.map.bossPos) {
      Boss.spawn(new THREE.Vector3(cur.map.bossPos.x, 0, cur.map.bossPos.z));
      AbAudio.alert();
    }
    if (s.kind === 'defend' && s.auto) beginDefend(s);
    if (s.kind === 'extract' && s.cover) startCover();
    refreshDeviceColors();
    updateEscPanel(s);
  }

  function progressText(s) {
    if (!s || !cur) return '';
    if (s.kind === 'interact') {
      var n = s.devices.filter(function (k) { return cur.devices[k] && cur.devices[k].done; }).length;
      return '（' + n + ' / ' + s.devices.length + '）';
    }
    if (s.kind === 'kill') return '（' + Math.min(cur.stepKills, s.count) + ' / ' + s.count + '）';
    if (s.kind === 'destroy') {
      var d = s.targets.filter(function (k) { return cur.targets[k] && cur.targets[k].dead; }).length;
      return '（' + d + ' / ' + s.targets.length + '）';
    }
    if (s.kind === 'collect') {
      var got = s.items.filter(function (k) { return cur.collects[k] && cur.collects[k].taken; }).length;
      return '（' + got + ' / ' + s.items.length + '）';
    }
    if (s.kind === 'escort') {
      var safeN = s.survivors.filter(function (k) { return cur.survivors[k] && cur.survivors[k].safe; }).length;
      return '（已安全 ' + safeN + ' / ' + s.survivors.length + '）';
    }
    if (s.kind === 'sneak') {
      var sn = s.devices.filter(function (k) { return cur.devices[k] && cur.devices[k].done; }).length;
      return '（已安装 ' + sn + ' / ' + s.devices.length + '）';
    }
    if (s.kind === 'hack') {
      var hn = s.devices.filter(function (k) { return cur.devices[k] && cur.devices[k].done; }).length;
      return '（已骇入 ' + hn + ' / ' + s.devices.length + ' · 剩余 ' + fmtTime(cur.hackS.t) + '）';
    }
    if (s.kind === 'snipe') {
      var sp = cur.snipeS;
      var all = sp.path.length > 1 ? (sp.path.length - 1) : 1;
      var prog = Math.min(all, sp.wp - 1) / all;
      return '（推进 ' + Math.round(prog * 100) + '%）';
    }
    if (s.kind === 'flak') {
      return '（已击落 ' + cur.flakS.killed + ' / ' + cur.flakS.total + '）';
    }
    if (s.kind === 'redoubt') {
      var dfp = cur.defendS;
      var leftP = Math.max(0, dfp.total - dfp.spawned);
      var aliveP = 0;
      Enemies.list().forEach(function (e) { if (!e.dead && !e.scripted) aliveP++; });
      var lostP = 0;
      dfp.bunkers.forEach(function (b) { if (b.lost) lostP++; });
      return '（碉堡 ' + (dfp.bunkers.length - lostP) + '/' + dfp.bunkers.length + ' · 剩余敌军 ' + (aliveP + leftP) + '）';
    }
    return '';
  }

  function refreshObjective() {
    if (!cur || cur.done) return;
    var s = step();
    if (s) H.setObjective(stepTitle(s), s.sub + progressText(s));
  }

  function refreshDeviceColors() {
    if (!cur) return;
    Object.keys(cur.devices).forEach(function (k) {
      var d = cur.devices[k];
      if (d.mesh.glowMat) d.mesh.glowMat.color.setHex(d.done ? 0x5ff0d8 : 0xff5a2a);
    });
  }

  function nextStep() {
    if (!cur || cur.done) return;
    if (cur.step + 1 < cur.steps.length) enterStep(cur.step + 1);
  }

  /* ---------------- 目标推进与路标 ---------------- */
  function nearestUndone(list, getter, P) {
    var best = null, bd = 1e9, bestK = null;
    list.forEach(function (k) {
      var o = getter(k);
      if (!o) return;
      var d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z);
      if (d < bd) { bd = d; best = o; bestK = k; }
    });
    return best ? { key: bestK, obj: best, dist: bd } : null;
  }

  function extractPoint() {
    return cur.extractPos || (cur.map && cur.map.extract);
  }

  /* 直升机落点：在撤离点周围找一块 3x3 格空地，机头朝外、右舱门对着撤离点 */
  function heliSpot(ex) {
    var best = null;
    [7.2, 5.6].forEach(function (dist) {
      if (best) return;
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var dx = Math.cos(ang), dz = Math.sin(ang);
        var hx = ex.x + dx * dist, hz = ex.z + dz * dist;
        var cx = Math.floor(hx / CELL), cy = Math.floor(hz / CELL);
        var ok = Level.isFloor(cx, cy);
        for (var ox = -1; ox <= 1 && ok; ox++) {
          for (var oz = -1; oz <= 1; oz++) {
            if (!Level.isFloor(cx + ox, cy + oz)) { ok = false; break; }
          }
        }
        if (!ok) continue;
        var edge = Math.min(cx, cy, GW - 1 - cx, GH - 1 - cy);
        if (!best || edge > best.edge) best = { x: hx, z: hz, dx: dx, dz: dz, edge: edge };
      }
    });
    if (!best) return { x: ex.x, z: ex.z, yaw: 0 };
    // 右舱门（模型 +X）朝向撤离点
    return { x: best.x, z: best.z, yaw: Math.atan2(best.dz, -best.dx) };
  }

  function currentTarget(P) {
    var s = step();
    if (!s) return null;
    if (s.kind === 'interact') {
      var left = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
      var n = nearestUndone(left, function (k) { return cur.devices[k].mesh; }, P);
      return n ? { x: n.obj.x, z: n.obj.z, y: 2.2, label: s.text } : null;
    }
    if (s.kind === 'collect') {
      var cl = s.items.filter(function (k) { return cur.collects[k] && !cur.collects[k].taken; });
      var nc = nearestUndone(cl, function (k) { return cur.collects[k]; }, P);
      return nc ? { x: nc.obj.x, z: nc.obj.z, y: 1.8, label: '收集目标' } : null;
    }
    if (s.kind === 'destroy') {
      var left2 = s.targets.filter(function (k) { return !cur.targets[k].dead; });
      var n2 = nearestUndone(left2, function (k) { return cur.targets[k].mesh; }, P);
      return n2 ? { x: n2.obj.x, z: n2.obj.z, y: 3.2, label: s.text } : null;
    }
    if (s.kind === 'defend') {
      var dm = cur.devices[s.device] && cur.devices[s.device].mesh;
      return dm ? { x: dm.x, z: dm.z, y: 2.2, label: s.text } : null;
    }
    if (s.kind === 'sneak') {
      var leftS = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
      var ns = nearestUndone(leftS, function (k) { return cur.devices[k].mesh; }, P);
      return ns ? { x: ns.obj.x, z: ns.obj.z, y: 2.2, label: '转发器安装位' } : null;
    }
    if (s.kind === 'hack') {
      var act = cur.hackS.dev;
      if (act && cur.devices[act] && !cur.devices[act].done) {
        var adm = cur.devices[act].mesh;
        return { x: adm.x, z: adm.z, y: 2.2, label: '骇入中' };
      }
      var leftH = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
      var nh = nearestUndone(leftH, function (k) { return cur.devices[k].mesh; }, P);
      return nh ? { x: nh.obj.x, z: nh.obj.z, y: 2.2, label: '调度终端' } : null;
    }
    if (s.kind === 'snipe') {
      var svA = cur.survivors[s.ally];
      return svA && !svA.dead ? { x: svA.pos.x, z: svA.pos.z, y: 2.4, label: '掩护 ' + svA.name } : null;
    }
    if (s.kind === 'chase') {
      var csx = cur.chaseS;
      if (csx.downed && csx.downPos) return { x: csx.downPos.x, z: csx.downPos.z, y: 1.8, label: '夺取密钥' };
      var ce = csx.e;
      return ce && !ce.dead ? { x: ce.group.position.x, z: ce.group.position.z, y: 2.2, label: '追击目标' } : null;
    }
    if (s.kind === 'flak') {
      var fkx = cur.flakS;
      if (fkx.mounted || !fkx.gun) return null;
      return { x: fkx.gun.x, z: fkx.gun.z, y: 2.6, label: '防空炮位' };
    }
    if (s.kind === 'redoubt') {
      var dfx = cur.defendS;
      var bestB = null, bc = 0;
      dfx.bunkers.forEach(function (b) { if (!b.lost && b.cap > bc) { bc = b.cap; bestB = b; } });
      if (!bestB) return null;
      return { x: bestB.x, z: bestB.z + 5.9, y: 3.2, label: '碉堡告急' };
    }
    if (s.kind === 'escort') {
      var unresc = s.survivors.filter(function (k) {
        var sv = cur.survivors[k];
        return sv && !sv.rescued && !sv.dead;
      });
      if (unresc.length) {
        var nu = nearestUndone(unresc, function (k) { return cur.survivors[k].pos; }, P);
        if (nu) {
          var sv0 = cur.survivors[nu.key];
          return { x: nu.obj.x, z: nu.obj.z, y: 2.1, label: '救援 ' + (sv0 ? sv0.name : '幸存者') };
        }
      }
      if (cur.safePos) return { x: cur.safePos.x, z: cur.safePos.z, y: 2.4, label: '安全区' };
      return null;
    }
    if (s.kind === 'boss') {
      if (Boss.isActive()) {
        var bp = Boss.group().position;
        return { x: bp.x, z: bp.z, y: 5.4, label: '守望者·改' };
      }
      return null;
    }
    if (s.kind === 'extract') {
      var ex = extractPoint();
      return ex ? { x: ex.x, z: ex.z, y: 2.4, label: s.prompt || '撤离点' } : null;
    }
    if (s.kind === 'kill') {
      var bestE = null, bdE = 1e9;
      Enemies.list().forEach(function (e) {
        if (e.dead) return;
        var d = Math.hypot(e.x - P.pos.x, e.z - P.pos.z);
        if (d < bdE) { bdE = d; bestE = e; }
      });
      return bestE ? { x: bestE.x, z: bestE.z, y: 2.0, label: '敌方单位' } : null;
    }
    return null;
  }

  function updateVisuals(dt) {
    if (!cur) return;
    var tNow = cur.time || performance.now() * 0.001;
    Object.keys(cur.targets).forEach(function (k) {
      var tg = cur.targets[k];
      if (tg.mesh.spin && !tg.dead) tg.mesh.spin.rotation.y += dt * 1.2;
    });
    if (cur.map && cur.map.extract && cur.map.extract.ring) cur.map.extract.ring.rotation.z += dt * 0.4;
    if (cur.map && cur.map.b && cur.map.b.ambientTick) cur.map.b.ambientTick(dt);

    Object.keys(cur.collects).forEach(function (k) {
      var c = cur.collects[k];
      if (!c.group.visible) return;
      c.core.rotation.y += dt * 2.2;
      c.core.position.y = 1.15 + Math.sin(tNow * 3 + c.x) * 0.12;
      c.torus.rotation.z += dt * 1.5;
    });
    if (cur.safeRing && cur.safeRing.visible) {
      cur.safeRing.material.opacity = 0.36 + Math.sin(tNow * 3) * 0.14;
    }
  }

  /* ---------------- 防守与坚守 ---------------- */
  function beginDefend(s) {
    cur.defendT = s.time;
    cur.waveT = 0.8;
    cur.outZoneSayT = 0;
    AbAudio.alert();
    if (s.startSay) H.say(s.startSay, 4.5);
  }

  function spawnDefendWave(s) {
    var spots = (cur.map && cur.map.waveSpots) || [[20, 16], [12, 24], [32, 24]];
    var maxAlive = s.maxAlive || 9;
    var waveSize = s.waveSize || 2;
    var mix = s.enemyMix || ['crawler', 'crawler', 'drone'];
    var alive = Enemies.count();
    for (var w = 0; w < waveSize && alive < maxAlive; w++) {
      var type = mix[Math.floor(Math.random() * mix.length)];
      var sp = spots[Math.floor(Math.random() * spots.length)];
      Enemies.spawn(type, new THREE.Vector3((sp[0] + 0.5) * CELL, 0, (sp[1] + 0.5) * CELL));
      alive++;
    }
  }

  function updateDefend(dt, P) {
    var s = step();
    if (!s || s.kind !== 'defend') return;

    if (s.radius && cur.defendRing) {
      cur.defendRing.material.color.setHex(0x5ff0d8);
    }
    if (cur.defendT < 0) return;

    var dm = cur.devices[s.device] && cur.devices[s.device].mesh;
    var inZone = true;
    if (s.radius && dm) inZone = Math.hypot(dm.x - P.pos.x, dm.z - P.pos.z) <= s.radius;

    if (!inZone) {
      if (cur.defendRing) cur.defendRing.material.color.setHex(0xff4d4d);
      H.setObjective(s.text, '返回防守区域 · 剩余 ' + Math.ceil(Math.max(0, cur.defendT)) + ' 秒');
      cur.outZoneSayT -= dt;
      if (cur.outZoneSayT <= 0) {
        cur.outZoneSayT = 4;
        H.say('你已离开防守区域 · 返回圈内才能继续计时', 2.8);
      }
      return;
    }

    cur.defendT -= dt;
    var prefix = s.radius ? '坚守中 · 剩余 ' : '数据传输中 · 剩余 ';
    H.setObjective(s.text, prefix + Math.ceil(Math.max(0, cur.defendT)) + ' 秒');

    cur.waveT -= dt;
    if (cur.waveT <= 0) {
      cur.waveT = s.waveInterval || 6;
      spawnDefendWave(s);
    }

    if (cur.defendT <= 0) {
      cur.defendT = -1;
      H.say('防守阶段完成 · 目标达成', 3);
      AbAudio.power();
      nextStep();
    }
  }

  /* ---------------- 探索与收集 ---------------- */
  function updateCollectPrompt(P, s) {
    var left = s.items.filter(function (k) { return cur.collects[k] && !cur.collects[k].taken; });
    var n = nearestUndone(left, function (k) { return cur.collects[k]; }, P);
    if (n && n.dist < 2.8) return s.prompt || '收集';
    return null;
  }

  function interactCollect(P, s) {
    var left = s.items.filter(function (k) { return cur.collects[k] && !cur.collects[k].taken; });
    var n = nearestUndone(left, function (k) { return cur.collects[k]; }, P);
    if (n && n.dist < 2.8) {
      var c = cur.collects[n.key];
      c.taken = true;
      c.group.visible = false;
      if (AbAudio.pickup) AbAudio.pickup(); else AbAudio.power();
      FX.sparks(new THREE.Vector3(n.obj.x, 1.2, n.obj.z), 16, { color: 0x5ff0d8, spread: 4, size: 5, life: 0.5 });
      refreshObjective();
      var all = s.items.every(function (k) { return cur.collects[k].taken; });
      if (all) nextStep();
      else {
        var got = s.items.length - s.items.filter(function (k) { return !cur.collects[k].taken; }).length;
        H.say('已收集（' + got + ' / ' + s.items.length + '）', 2.2);
      }
    }
  }

  /* ---------------- 救援与护送 ---------------- */
  function activeEscorts() {
    if (!cur) return [];
    cur.escActive.length = 0;
    Object.keys(cur.survivors).forEach(function (k) {
      var sv = cur.survivors[k];
      if (sv.rescued && !sv.safe && !sv.dead) cur.escActive.push(sv);
    });
    return cur.escActive;
  }

  function syncEscorts() {
    if (Enemies.setEscorts) Enemies.setEscorts(activeEscorts());
  }

  function hasWalkLine(ax, az, bx, bz) {
    var d = Math.hypot(bx - ax, bz - az);
    var n = Math.max(1, Math.ceil(d / 0.7));
    for (var i = 1; i <= n; i++) {
      var t = i / n;
      var x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (Level.isSolid(Math.floor(x / CELL), Math.floor(z / CELL))) return false;
    }
    return true;
  }

  function buildFollowFlow(P) {
    var next = new Int32Array(GW * GH).fill(-1);
    var dist = new Int32Array(GW * GH).fill(-1);
    var c = Level.worldToCell(P.pos.x, P.pos.z);
    if (!Level.isFloor(c.cx, c.cy)) { cur.escFlowNext = next; return; }
    var startId = c.cy * GW + c.cx;
    var queue = [startId];
    dist[startId] = 0;
    var head = 0;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
      var curId = queue[head++];
      var cx = curId % GW, cy = Math.floor(curId / GW);
      for (var i = 0; i < 4; i++) {
        var nx = cx + dirs[i][0], ny = cy + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        if (!Level.isFloor(nx, ny)) continue;
        var nid = ny * GW + nx;
        if (dist[nid] !== -1) continue;
        dist[nid] = dist[curId] + 1;
        next[nid] = curId;
        queue.push(nid);
      }
    }
    cur.escFlowNext = next;
  }

  function damageSurvivor(sv, n, fromPos) {
    if (!cur || cur.done || !sv || sv.dead || sv.safe || !sv.rescued) return;
    sv.hp = Math.max(0, sv.hp - n);
    redrawSurvivorBar(sv);
    var s = step();
    updateEscPanel(s);

    if (sv.hp <= 0) {
      sv.dead = true;
      sv.group.rotation.x = -Math.PI * 0.46;
      sv.group.position.y = 0.16;
      sv.ring.material.color.setHex(0xff3a3a);
      sv.barSprite.visible = true;
      redrawSurvivorBar(sv);
      FX.sparks(new THREE.Vector3(sv.pos.x, 1.0, sv.pos.z), 22, { color: 0xff4a3a, spread: 5, size: 6, life: 0.6 });
      failMission(cur.allyFailReason || '幸存者阵亡');
    }
  }

  function failMission(reason) {
    if (!cur || cur.done || cur.failed) return;
    cur.failed = true;
    cur.done = true;
    Enemies.setEscorts(null);
    if (Enemies.setSneak) Enemies.setSneak(false);
    hideEscPanel();
    hideMissionPanel();
    H.hidePrompt();
    H.waypoint(null, '');
    if (H.onFail) H.onFail(reason || '任务目标失败');
  }

  function updateSurvivorsVisualIdle(sv, dt, tNow) {
    // 站立呼吸或呼救挥手（未救援时）
    if (!sv.group.visible || sv.dead) return;
    if (!sv.rescued) {
      sv.armR.rotation.z = 2.3 + Math.sin(tNow * 6.5 + sv.phase) * 0.38;
      sv.armR.rotation.x = 0;
      sv.armL.rotation.x = Math.sin(tNow * 1.6 + sv.phase) * 0.08;
      sv.armL.rotation.z = 0;
      sv.legL.rotation.x = 0; sv.legR.rotation.x = 0;
      sv.ring.material.color.setHex(0xffa040);
      sv.ring.material.opacity = 0.65 + Math.sin(tNow * 5 + sv.phase) * 0.25;
    } else if (sv.safe) {
      sv.armR.rotation.z = 0; sv.armR.rotation.x = 0;
      sv.armL.rotation.x = 0; sv.armL.rotation.z = 0;
      sv.legL.rotation.x = 0; sv.legR.rotation.x = 0;
      sv.ring.material.color.setHex(0x3fff9a);
      sv.ring.material.opacity = 0.75;
      sv.barSprite.visible = true;
    }
  }

  function updateEscortStep(dt, P, s) {
    cur.escFlowT -= dt;
    var needFlow = false;
    s.survivors.forEach(function (k) {
      var sv = cur.survivors[k];
      if (sv && sv.rescued && !sv.safe && !sv.dead) needFlow = true;
    });
    if (needFlow && (cur.escFlowT <= 0 || !cur.escFlowNext)) {
      cur.escFlowT = 0.4;
      buildFollowFlow(P);
    }

    // 途中周期补兵
    if (s.reinforce) {
      cur.reinforceT -= dt;
      if (cur.reinforceT <= 0) {
        cur.reinforceT = s.reinforce.interval || 12;
        var maxA = s.reinforce.maxAlive || 7;
        var types = s.reinforce.types && s.reinforce.types.length ? s.reinforce.types : ['crawler', 'drone'];
        var spots = (cur.map && cur.map.waveSpots) || [[16, 16]];
        var nSpawn = Math.min(2, maxA - Enemies.count());
        for (var r = 0; r < nSpawn; r++) {
          var type = types[Math.floor(Math.random() * types.length)];
          var sp = spots[Math.floor(Math.random() * spots.length)];
          Enemies.spawn(type, new THREE.Vector3((sp[0] + 0.5) * CELL, 0, (sp[1] + 0.5) * CELL));
        }
      }
    }

    var tNow = cur.time;
    var arriveR = s.arriveRadius || 4.5;
    var safeP = cur.safePos || safePointFor(s);

    for (var i = 0; i < s.survivors.length; i++) {
      var sv = cur.survivors[s.survivors[i]];
      if (!sv || sv.dead || !sv.group.visible) continue;

      if (sv.safe) {
        updateSurvivorsVisualIdle(sv, dt, tNow);
        continue;
      }
      if (!sv.rescued) {
        updateSurvivorsVisualIdle(sv, dt, tNow);
        // 玩家路过且已在圈内不会自动救援，需按 E（靠近提示在下方统一处理）
        sv.barSprite.visible = false;
        continue;
      }

      // 已救援：跟随玩家
      var dxP = P.pos.x - sv.pos.x, dzP = P.pos.z - sv.pos.z;
      var distP = Math.hypot(dxP, dzP) || 0.001;
      var followDist = 2.5 + (i % 3) * 0.35;
      var moveX = 0, moveZ = 0;

      if (distP > followDist + 0.3) {
        var tx = P.pos.x, tz = P.pos.z;
        var directOk = distP < 7 && hasWalkLine(sv.pos.x, sv.pos.z, P.pos.x, P.pos.z);
        if (!directOk && cur.escFlowNext) {
          var cc = Level.worldToCell(sv.pos.x, sv.pos.z);
          if (cc.cx >= 0 && cc.cy >= 0 && cc.cx < GW && cc.cy < GH) {
            var cid = cc.cy * GW + cc.cx;
            var nid = cur.escFlowNext[cid];
            if (nid >= 0) {
              tx = ((nid % GW) + 0.5) * CELL;
              tz = (Math.floor(nid / GW) + 0.5) * CELL;
            }
          }
        }
        var dx = tx - sv.pos.x, dz = tz - sv.pos.z;
        var dl = Math.hypot(dx, dz);
        if (dl > 0.05) { moveX = dx / dl; moveZ = dz / dl; }
      }

      // 幸存者之间简单排斥，避免重叠（已安全者停在原地不参与排斥，防止在安全区边缘形成阻挡平衡）
      Object.keys(cur.survivors).forEach(function (ok) {
        var o = cur.survivors[ok];
        if (o === sv || o.dead || o.safe || !o.group.visible) return;
        var ox = sv.pos.x - o.pos.x, oz = sv.pos.z - o.pos.z;
        var od = Math.hypot(ox, oz);
        if (od > 0.001 && od < 1.15) {
          moveX += (ox / od) * (1.15 - od) * 2.4;
          moveZ += (oz / od) * (1.15 - od) * 2.4;
        }
      });

      var ml = Math.hypot(moveX, moveZ);
      var moving = ml > 0.08;
      if (moving) {
        var speed = distP > 7.5 ? 6.4 : 4.3;
        var vx = (moveX / ml) * speed, vz = (moveZ / ml) * speed;
        Level.move(sv.pos, vx * dt, vz * dt, 0.34);
        sv.walkT += dt * (speed * 2.4);
        var sw = Math.sin(sv.walkT) * 0.55;
        sv.legL.rotation.x = sw; sv.legR.rotation.x = -sw;
        sv.armL.rotation.x = -sw * 0.6; sv.armR.rotation.x = sw * 0.6;
        sv.armR.rotation.z = 0; sv.armL.rotation.z = 0;
        var wantYaw = Math.atan2(vx, vz) + Math.PI;
        var diff = ((wantYaw - sv.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        sv.group.rotation.y += diff * Math.min(1, dt * 10);
      } else {
        sv.legL.rotation.x = 0; sv.legR.rotation.x = 0;
        sv.armL.rotation.x = 0; sv.armR.rotation.x = 0;
        sv.armR.rotation.z = 0; sv.armL.rotation.z = 0;
        var faceYaw = Math.atan2(dxP, dzP) + Math.PI;
        var fd = ((faceYaw - sv.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        sv.group.rotation.y += fd * Math.min(1, dt * 5);
      }

      sv.ring.material.color.setHex(0x5ff0d8);
      sv.ring.material.opacity = 0.8;
      sv.barSprite.visible = true;
      redrawSurvivorBar(sv);

      // 抵达安全区判定
      if (Math.hypot(sv.pos.x - safeP.x, sv.pos.z - safeP.z) <= arriveR) {
        sv.safe = true;
        sv.ring.material.color.setHex(0x3fff9a);
        redrawSurvivorBar(sv);
        if (AbAudio.pickup) AbAudio.pickup(); else AbAudio.power();
        FX.sparks(new THREE.Vector3(sv.pos.x, 1.5, sv.pos.z), 18, { color: 0x3fff9a, spread: 4, size: 6, life: 0.6 });
        H.say(sv.name + ' 已抵达安全区', 2.8);
        syncEscorts();
        refreshObjective();
      }
    }

    // 非本步骤但仍可见的幸存者保持待机动画（例如已安全留在营地的人）
    Object.keys(cur.survivors).forEach(function (k) {
      if (s.survivors.indexOf(k) >= 0) return;
      var sv2 = cur.survivors[k];
      if (sv2.group.visible) {
        updateSurvivorsVisualIdle(sv2, dt, tNow);
        if (sv2.safe) redrawSurvivorBar(sv2);
      }
    });

    // 步骤完成：全部送达安全区
    var allSafe = s.survivors.every(function (k) { return cur.survivors[k] && cur.survivors[k].safe; });
    if (allSafe) {
      H.say(s.safeSay || '护送目标全部安全抵达 · 继续下一步', 3.5);
      nextStep();
    }
  }

  function updateIdleSurvivors(dt) {
    if (!cur) return;
    var tNow = cur.time;
    Object.keys(cur.survivors).forEach(function (k) {
      var sv = cur.survivors[k];
      if (!sv.group.visible) return;
      updateSurvivorsVisualIdle(sv, dt, tNow);
      if (!sv.dead) redrawSurvivorBar(sv);
    });
  }

  function rescueSurvivor(P, s) {
    var candidates = s.survivors.filter(function (k) {
      var sv = cur.survivors[k];
      return sv && !sv.rescued && !sv.dead;
    });
    var n = nearestUndone(candidates, function (k) { return cur.survivors[k].pos; }, P);
    if (n && n.dist < 2.8) {
      var targetSv = cur.survivors[n.key];
      if (!targetSv) return;
      targetSv.rescued = true;
      targetSv.barSprite.visible = true;
      redrawSurvivorBar(targetSv);
      if (AbAudio.power) AbAudio.power();
      FX.sparks(new THREE.Vector3(targetSv.pos.x, 1.4, targetSv.pos.z), 12, { color: 0x5ff0d8, spread: 3, size: 5, life: 0.4 });
      H.say((s.startSay || '幸存者已获救 · 跟随我前往安全区'), 4);
      if (cur.escFlowT <= 0 || !cur.escFlowNext) { buildFollowFlow(P); cur.escFlowT = 0.4; }
      syncEscorts();
      refreshObjective();
      updateEscPanel(step());
    }
  }

  /* ---------------- 队友掩护突围 ---------------- */
  // 队友枪械射速：与 MK4 突击步枪一致（620 发/分），每 4 发一组点射
  var COVER_RPM = 620, COVER_SHOT = 60 / COVER_RPM, COVER_BURST = 4;

  function startCover() {
    if (!cur || cur.coverTeam.length) return;
    var points = cur.map && cur.map.coverTeam ? cur.map.coverTeam : [];
    points.forEach(function (p, i) {
      var built = Enemies.buildSoldier({
        uniform: 0x294654, vest: 0x18303c, helmet: 0x203a46,
        visor: 0x72eaff, gear: 'rifle'
      });
      built.group.name = 'cover-teammate-' + (i + 1);
      built.group.position.set(p.x, 0, p.z);
      // 持枪戒备姿势，面部与护甲灯使用蓝青色区分敌我
      built.parts.armR.root.rotation.x = -1.12;
      built.parts.armL.root.rotation.x = -1.05;
      built.parts.armL.root.rotation.y = -0.48;
      built.parts.armL.fore.rotation.x = 0.9;
      cur.group.add(built.group);
      cur.coverTeam.push({
        group: built.group, parts: built.parts, x: p.x, z: p.z,
        cd: 0.2 + i * 0.18, flashT: 0, shots: 0, burst: 0
      });
    });
    cur.coverWaveT = 3.2;
  }

  function spawnCoverWave() {
    if (cur.outro) return;
    if (Enemies.count() >= 7) return;
    var spots = (cur.map && cur.map.waveSpots) || [[22, 15]];
    var mix = ['crawler', 'drone', 'crawler'];
    for (var i = 0; i < 2 && Enemies.count() < 7; i++) {
      var sp = spots[Math.floor(Math.random() * spots.length)];
      Enemies.spawn(mix[Math.floor(Math.random() * mix.length)],
        new THREE.Vector3((sp[0] + 0.5) * CELL, 0, (sp[1] + 0.5) * CELL));
    }
  }

  function updateCover(dt) {
    if (!cur || !cur.coverTeam.length) return;
    cur.coverWaveT -= dt;
    if (cur.coverWaveT <= 0) {
      cur.coverWaveT = 3.2;
      spawnCoverWave();
    }

    var enemies = Enemies.list();
    cur.coverTeam.forEach(function (mate) {
      mate.cd -= dt;
      mate.flashT = Math.max(0, mate.flashT - dt);
      mate.parts.flash.material.opacity = mate.flashT > 0 ? Math.min(1, mate.flashT * 14) : 0;

      var target = null, best = 48;
      enemies.forEach(function (e) {
        if (e.dead) return;
        var d = Math.hypot(e.x - mate.x, e.z - mate.z);
        if (d >= best || !hasWalkLine(mate.x, mate.z, e.x, e.z)) return;
        best = d;
        target = e;
      });
      if (!target) return;

      var dx = target.x - mate.x, dz = target.z - mate.z;
      var wantYaw = Math.atan2(dx, dz) + Math.PI;
      var diff = ((wantYaw - mate.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      mate.group.rotation.y += diff * Math.min(1, dt * 12);
      if (mate.cd > 0) return;

      mate.cd = COVER_SHOT;
      mate.flashT = 0.07;
      mate.shots++;
      cur.coverShots++;
      mate.group.updateMatrixWorld(true);
      var muzzle = new THREE.Vector3();
      mate.parts.flash.getWorldPosition(muzzle);
      var aim = new THREE.Vector3(target.x, 1.25, target.z);
      FX.tracer(muzzle, aim, 0x8cecff);
      FX.muzzle(muzzle);
      if (cur.coverShots % 2 === 1) AbAudio.shot('rifle', 0.22);
      // 与玩家命中一样走敌人真实伤害和击杀回调，不是纯表演动画
      Enemies.damage(target, 18, aim, false);
      // 每 4 发一组点射，组间短暂停顿（射击期间为枪械射速）
      if (++mate.burst >= COVER_BURST) {
        mate.burst = 0;
        mate.cd = 0.9 + Math.random() * 0.5;
      }
    });
  }

  /* ---------------- 撤离过场：队友搀扶玩家跑出大楼 ---------------- */
  function startOutro(P) {
    var mate = null, best = 1e9;
    cur.coverTeam.forEach(function (m) {
      var d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z);
      if (d < best) { best = d; mate = m; }
    });
    if (!mate) { complete(); return; }

    // 第一人称不显示身体，过场临时生成玩家模型与队友并排跑
    var body = null;
    if (typeof Armory !== 'undefined' && Armory.buildBodyModel) {
      body = Armory.buildBodyModel(Armory.skinPalette());
      body.position.set(P.pos.x, 0, P.pos.z);
      body.rotation.y = Math.PI;          // 面向 +Z：南侧大门方向
      cur.group.add(body);
    }
    if (typeof Weapons !== 'undefined' && Weapons.setVisible) Weapons.setVisible(false);

    cur.outro = {
      t: 0, dur: 3.2, body: body, mate: mate,
      from: { x: P.pos.x, z: P.pos.z },
      toZ: Math.min(104.2, (StoryMaps.MH - 1) * CELL)
    };
    P.pitch = 0;
    P.vel.set(0, 0, 0);
    H.hidePrompt();
    H.waypoint(null, '');
    H.say('队友：扶住我！别停，往门外跑！', 4.5);
  }

  function updateOutro(dt, P, camera) {
    var o = cur.outro;
    o.t += dt;
    var k = Math.min(1, o.t / o.dur);
    var px = o.from.x - 1.2 * k, pz = o.from.z + (o.toZ - o.from.z) * k;

    // 过场接管玩家：锁定朝向与位置，期间不会被打断
    P.pos.set(px, 0, pz);
    P.vel.set(0, 0, 0);
    P.yaw = Math.PI;
    P.pitch = 0;
    P.invuln = Math.max(P.invuln, 0.6);

    var swing = Math.sin(o.t * 11);

    // 过场里隐藏第一人称枪械，避免枪模挡在镜头前
    if (typeof Weapons !== 'undefined' && Weapons.setVisible) Weapons.setVisible(false);

    // 玩家：被架着跑，左臂绕到队友肩上（姿势由骨骼系统计算）
    if (o.body) {
      var ud = o.body.userData || {};
      o.body.position.set(px, Math.abs(swing) * 0.045, pz);
      o.body.rotation.y = Math.PI + swing * 0.04;
      o.body.rotation.z = 0.26;
      if (ud.rig) PlayerRig.poseCarryRun(ud.rig, swing);
    }

    // 队友：贴在玩家左侧，右臂环住肩背，同步迈步
    var m = o.mate;
    m.group.position.set(px + 0.72, Math.abs(Math.cos(o.t * 11)) * 0.04, pz - 0.22);
    m.group.rotation.y = Math.PI;
    if (m.parts) {
      if (m.parts.gun) m.parts.gun.rotation.x = -1.15;   // 枪口压低，保持掩护姿态
      if (m.parts.legL) m.parts.legL.root.rotation.x = -swing * 0.62;
      if (m.parts.legR) m.parts.legR.root.rotation.x = swing * 0.62;
      if (m.parts.armR) {
        m.parts.armR.root.rotation.x = 0.3;
        m.parts.armR.root.rotation.z = 1.52;
        if (m.parts.armR.fore) m.parts.armR.fore.rotation.x = -1.15;
      }
      if (m.parts.armL) m.parts.armL.root.rotation.x = -0.2;
    }

    // 侧面跟拍：两人并排、搭肩动作在剪影上清晰可见
    camera.position.set(px - 3.7,
      1.95 + Math.abs(Math.sin(o.t * 9.5)) * 0.05, pz + 0.25);
    camera.lookAt(px + 0.5, 1.2, pz);
    camera.fov = 44;
    camera.updateProjectionMatrix();

    if (o.t >= o.dur) finishOutro();
  }

  function finishOutro() {
    if (!cur || !cur.outro) return;
    cur.outro = null;
    if (typeof Weapons !== 'undefined' && Weapons.setVisible) Weapons.setVisible(true);
    complete();
  }

  /* ---------------- 主更新循环 ---------------- */
  function update(dt, P, camera) {
    if (!cur || cur.done) return;
    cur.time += dt;
    cur.cam = camera;

    // 步骤自动推进：击杀 / 摧毁 / Boss / 防守计时
    var s0 = step();
    if (s0) {
      if (s0.kind === 'kill' && cur.stepKills >= s0.count) nextStep();
      else if (s0.kind === 'destroy') {
        var all = s0.targets.every(function (k) { return cur.targets[k].dead; });
        if (all) nextStep();
      } else if (s0.kind === 'boss' && Boss.isDead()) nextStep();
      else if (s0.kind === 'defend') updateDefend(dt, P);
      else if (s0.kind === 'sneak') updateSneak(dt, P, s0);
      else if (s0.kind === 'hack') updateHack(dt, P, s0);
      else if (s0.kind === 'snipe') updateSnipe(dt, P, s0);
      else if (s0.kind === 'chase') updateChase(dt, P, s0);
      else if (s0.kind === 'flak') updateFlak(dt, P, s0);
      else if (s0.kind === 'redoubt') updateRedoubt(dt, P, s0);
    }
    if (!cur || cur.done) return;

    // 幸存者更新（护送步骤移动与送达判定；其他步骤保持待机/已安全状态）
    var s1 = step();
    if (s1 && s1.kind === 'escort') updateEscortStep(dt, P, s1);
    else updateIdleSurvivors(dt);
    if (!cur || cur.done) return;

    var s = step();

    // 撤离过场：队友架着玩家跑出大楼，过场期间接管镜头，结束后才结算
    if (cur.outro) {
      updateOutro(dt, P, camera);
      if (cur && cur.outro) {
        Enemies.update(dt, { pos: camera.position.clone().setY(1.2) }, camera);
        Boss.update(dt, new THREE.Vector3(P.pos.x, 0, P.pos.z));
      }
      return;
    }

    // 第十八章：队友持续开火，玩家抵达楼外南侧安全点触发搀扶撤离过场
    if (s && s.kind === 'extract' && s.cover) {
      updateCover(dt);
      var coverEx = extractPoint();
      if (coverEx && P.pos.z > 28 * CELL &&
          Math.hypot(coverEx.x - P.pos.x, coverEx.z - P.pos.z) < 3.2) {
        startOutro(P);
        return;
      }
    }

    // 交互提示
    var promptText = null;
    if (s) {
      if (s.kind === 'interact') {
        var left = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
        var n = nearestUndone(left, function (k) { return cur.devices[k].mesh; }, P);
        if (n && n.dist < 2.8) promptText = s.prompt || '启动';
      } else if (s.kind === 'collect') {
        promptText = updateCollectPrompt(P, s);
      } else if (s.kind === 'escort') {
        var cand = s.survivors.filter(function (k) {
          var sv = cur.survivors[k];
          return sv && !sv.rescued && !sv.dead;
        });
        var ns = nearestUndone(cand, function (k) { return cur.survivors[k].pos; }, P);
        if (ns && ns.dist < 2.8) promptText = s.prompt || '救援幸存者';
      } else if (s.kind === 'defend' && cur.defendT < 0 && !s.auto) {
        var dm = cur.devices[s.device] && cur.devices[s.device].mesh;
        if (dm && Math.hypot(dm.x - P.pos.x, dm.z - P.pos.z) < 2.8) promptText = s.prompt || '开始';
      } else if (s.kind === 'sneak') {
        var leftSn = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
        var nSn = nearestUndone(leftSn, function (k) { return cur.devices[k].mesh; }, P);
        if (nSn && nSn.dist < 2.8) promptText = s.prompt || '安装';
      } else if (s.kind === 'hack') {
        if (!cur.hackS.dev) {
          var leftHk = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
          var nHk = nearestUndone(leftHk, function (k) { return cur.devices[k].mesh; }, P);
          if (nHk && nHk.dist < 2.8) promptText = s.prompt || '骇入';
        }
      } else if (s.kind === 'chase') {
        var csP = cur.chaseS;
        var cpx = csP.downed && csP.downPos ? csP.downPos.x : (csP.e ? csP.e.group.position.x : 1e9);
        var cpz = csP.downed && csP.downPos ? csP.downPos.z : (csP.e ? csP.e.group.position.z : 1e9);
        if (Math.hypot(cpx - P.pos.x, cpz - P.pos.z) <= (s.catchRadius || 3.4)) promptText = s.prompt || '夺取密钥';
      } else if (s.kind === 'flak') {
        var fkP = cur.flakS;
        if (fkP.mounted) promptText = '离开炮位';
        else if (fkP.gun && Math.hypot(fkP.gun.x - P.pos.x, fkP.gun.z - P.pos.z) < 3.4) promptText = s.prompt || '操作防空炮';
      } else if (s.kind === 'redoubt') {
        var rpP = cur.defendS;
        if (rpP.mounted) promptText = '离开机枪';
        else {
          for (var miP = 0; miP < rpP.mgs.length; miP++) {
            if (Math.hypot(rpP.mgs[miP].x - P.pos.x, rpP.mgs[miP].z - P.pos.z) < 2.3) { promptText = '接管机枪'; break; }
          }
        }
      } else if (s.kind === 'extract' && !s.cover) {
        var ex = extractPoint();
        if (ex && Math.hypot(ex.x - P.pos.x, ex.z - P.pos.z) < 3.2) promptText = s.prompt || '撤离';
      }
    }
    if (promptText) H.showPrompt(promptText);
    else H.hidePrompt();

    // 路标
    var t = currentTarget(P);
    if (t) H.waypoint(new THREE.Vector3(t.x, t.y, t.z), t.label);
    else H.waypoint(null, '');

    updateEscPanel(s);
    updateVisuals(dt);

    // 敌人与 Boss 由 Story 统一驱动
    Enemies.update(dt, { pos: camera.position.clone().setY(1.2) }, camera);
    Boss.update(dt, new THREE.Vector3(P.pos.x, 0, P.pos.z));
  }

  /* ---------------- 交互（按 E） ---------------- */
  function interact(P) {
    if (!cur || cur.done) return;
    var s = step();
    if (!s) return;

    if (s.kind === 'interact') {
      var left = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
      var n = nearestUndone(left, function (k) { return cur.devices[k].mesh; }, P);
      if (n && n.dist < 2.8) {
        cur.devices[n.key].done = true;
        AbAudio.power();
        FX.sparks(new THREE.Vector3(n.obj.x, 1.4, n.obj.z), 14, { color: 0x5ff0d8, spread: 4, size: 5, life: 0.5 });
        refreshDeviceColors();
        refreshObjective();
        var all = s.devices.every(function (k) { return cur.devices[k].done; });
        if (all) nextStep();
        else H.say('已接入 · 还剩 ' + s.devices.filter(function (k) { return !cur.devices[k].done; }).length + ' 处', 2.4);
      }
    } else if (s.kind === 'collect') {
      interactCollect(P, s);
    } else if (s.kind === 'escort') {
      rescueSurvivor(P, s);
    } else if (s.kind === 'defend' && cur.defendT < 0 && !s.auto) {
      var dm = cur.devices[s.device] && cur.devices[s.device].mesh;
      if (dm && Math.hypot(dm.x - P.pos.x, dm.z - P.pos.z) < 2.8) {
        cur.devices[s.device].done = true;
        refreshDeviceColors();
        beginDefend(s);
      }
    } else if (s.kind === 'sneak') {
      var leftSi = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
      var nSi = nearestUndone(leftSi, function (k) { return cur.devices[k].mesh; }, P);
      if (nSi && nSi.dist < 2.8) {
        cur.devices[nSi.key].done = true;
        AbAudio.power();
        FX.sparks(new THREE.Vector3(nSi.obj.x, 1.3, nSi.obj.z), 10, { color: 0x4ad8ff, spread: 3, size: 4, life: 0.4 });
        refreshDeviceColors();
        refreshObjective();
        var leftSx = s.devices.filter(function (k) { return !cur.devices[k].done; }).length;
        if (leftSx === 0) {
          H.say('转发器全部接入 · 保持静默撤出机房', 3.2);
          nextStep();
        } else {
          H.say('转发器已安装 · 还剩 ' + leftSx + ' 处', 2.4);
        }
      }
    } else if (s.kind === 'hack') {
      if (!cur.hackS.dev) {
        var leftHi = s.devices.filter(function (k) { return cur.devices[k] && !cur.devices[k].done; });
        var nHi = nearestUndone(leftHi, function (k) { return cur.devices[k].mesh; }, P);
        if (nHi && nHi.dist < 2.8) {
          cur.hackS.dev = nHi.key;
          cur.hackS.prog = 0;
          cur.hackS.offT = 0;
          AbAudio.power();
          H.say('正在骇入 · 留在终端旁直到完成', 2.4);
        }
      }
    } else if (s.kind === 'chase') {
      var csI = cur.chaseS;
      var txi = csI.downed && csI.downPos ? csI.downPos.x : (csI.e ? csI.e.group.position.x : 1e9);
      var tzi = csI.downed && csI.downPos ? csI.downPos.z : (csI.e ? csI.e.group.position.z : 1e9);
      if (Math.hypot(txi - P.pos.x, tzi - P.pos.z) <= (s.catchRadius || 3.4)) {
        csI.caught = true;
        if (csI.e && !csI.e.dead) { csI.e.dead = true; csI.e.deadT = 0; csI.e.moving = false; }
        AbAudio.power();
        FX.ring(txi, 0.2, tzi, 1, 8, 0.6, 0xffcf5a);
        H.say('密钥已到手 · 从跑道南侧撤离', 3.4);
        nextStep();
      }
    } else if (s.kind === 'flak') {
      var fkI = cur.flakS;
      if (fkI.mounted) {
        // 下炮：站到炮位南侧空地
        fkI.mounted = false;
        P.pos.set(fkI.gun.x, 0, fkI.gun.z + 3.8);
        P.vel.set(0, 0, 0);
        P.yaw = 0;
        P.pitch = 0;
        if (fkI.mount) fkI.mount.rotation.y = 0;
        H.say('已离开炮位', 1.8);
      } else if (fkI.gun && Math.hypot(fkI.gun.x - P.pos.x, fkI.gun.z - P.pos.z) < 3.4) {
        // 上炮：坐到炮手位（炮身右后方，避免炮身挡住准心），视角朝向阵地前方空域
        fkI.mounted = true;
        P.pos.set(fkI.gun.x + 0.95, 0, fkI.gun.z + 2.4);
        P.vel.set(0, 0, 0);
        P.yaw = 0;
        P.pitch = 0.55;
        if (window.Weapons && Weapons.setAim) Weapons.setAim(false);
        AbAudio.power();
        H.say('已上炮 · 鼠标瞄准，左键开火', 2.6);
      }
    } else if (s.kind === 'redoubt') {
      var rdI = cur.defendS;
      if (rdI.mounted) {
        // 离开机枪：退到廊道中段
        var curMgI = rdI.mgs[rdI.curMg];
        rdI.mounted = false;
        if (curMgI) P.pos.set(curMgI.x, 0, curMgI.z - 1.5);
        P.vel.set(0, 0, 0);
        P.yaw = Math.PI;
        P.pitch = 0;
        H.say('已离开机枪', 1.8);
      } else {
        for (var miI = 0; miI < rdI.mgs.length; miI++) {
          var mgI = rdI.mgs[miI];
          if (Math.hypot(mgI.x - P.pos.x, mgI.z - P.pos.z) < 2.3) {
            rdI.mounted = true;
            rdI.curMg = miI;
            rdI.lastShot = 0;
            P.pos.set(mgI.x, 0, mgI.z - 0.95);
            P.vel.set(0, 0, 0);
            P.yaw = Math.PI;
            P.pitch = 0;
            if (window.Weapons && Weapons.setAim) Weapons.setAim(false);
            AbAudio.power();
            H.say('已接管碉堡机枪 · 左键开火，E 离开', 2.6);
            break;
          }
        }
      }
    } else if (s.kind === 'extract' && !s.cover) {
      if (cur.extractLocked) return;
      var ex = extractPoint();
      if (ex && Math.hypot(ex.x - P.pos.x, ex.z - P.pos.z) < 3.2) {
        if (cur.isCampaignExtra) {
          cur.done = true;
          Enemies.setEscorts(null);
          hideEscPanel();
          H.hidePrompt();
          if (H.onExtract) H.onExtract();
        } else if (cur.map && cur.map.extract && cur.map.extract.heli &&
                   typeof window.Heli !== 'undefined' && H.extractHeli) {
          // 空地撤离：直升机降落 + 登机过场，过场结束后再结算
          cur.extractLocked = true;
          H.hidePrompt();
          H.waypoint(null, '');
          H.say('运输直升机正在进场 · 准备登机', 4.2);
          H.extractHeli(heliSpot(ex), function () { complete(); });
        } else {
          complete();
        }
      }
    }
  }

  /* ---------------- 命中可摧毁目标 ---------------- */
  function hitTarget(t, dmg, point) {
    if (!cur || cur.done || !t || t.dead) return false;
    var s = step();
    if (!s || s.kind !== 'destroy' || s.targets.indexOf(t.key) < 0) return false;
    t.hp -= dmg;
    FX.sparks(point || new THREE.Vector3(t.mesh.x, 2, t.mesh.z), 5, { color: 0xffb060, spread: 3, size: 5, life: 0.3 });
    if (t.hp <= 0) {
      t.dead = true;
      t.hp = 0;
      t.mesh.hitMesh.userData.storyTarget = null;
      t.mesh.glowMat.color.setHex(0x1c1c1c);
      if (t.mesh.light) t.mesh.light.intensity = 0;
      t.mesh.group.rotation.z = 0.16;
      t.mesh.group.rotation.x = -0.08;
      FX.sparks(new THREE.Vector3(t.mesh.x, 2.2, t.mesh.z), 40, { color: 0xff8a3a, spread: 10, size: 10, life: 1.0 });
      FX.ring(t.mesh.x, 0.2, t.mesh.z, 1, 9, 0.6, 0xff6a2a);
      AbAudio.power();
      H.say('目标已摧毁' + progressText(step()), 2.6);
      refreshObjective();
      return true;
    }
    return false;
  }

  /* ---------------- 通知 ---------------- */
  function notifyKill() {
    if (!cur || cur.done) return;
    cur.kills++;
    cur.stepKills++;
    var s = step();
    if (s && s.kind === 'kill') refreshObjective();
  }

  function notifyBossDead() {
    if (!cur || cur.done) return;
    H.say('守望者·改 已摧毁', 4);
  }

  function complete() {
    if (!cur || cur.done) return;
    cur.done = true;
    Enemies.setEscorts(null);
    if (Enemies.setSneak) Enemies.setSneak(false);
    hideEscPanel();
    hideMissionPanel();
    progress = Math.max(progress, Math.min(MISSIONS.length, cur.idx + 1));
    saveProgress();
    AbAudio.win();
    var idx = cur.idx;
    if (cb.onComplete) cb.onComplete(idx);
  }

  /* ---------------- 清理 ---------------- */
  function dispose() {
    Enemies.setEscorts(null);
    if (Enemies.setSneak) Enemies.setSneak(false);
    hideEscPanel();
    hideMissionPanel();
    if (mpPanel && mpPanel.parentNode) mpPanel.parentNode.removeChild(mpPanel);
    mpPanel = null;
    mpEls = null;
    mpCache = {};
    // 过场中途退出时恢复第一人称武器显示
    if (typeof Weapons !== 'undefined' && Weapons.setVisible) Weapons.setVisible(true);
    if (!cur) return;
    if (escPanel && escPanel.parentNode) escPanel.parentNode.removeChild(escPanel);
    escPanel = null;
    escRows = [];
    cur.group.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    H.scene.remove(cur.group);
    cur = null;
  }

  function exit() {
    stopIntro();
    Enemies.setEscorts(null);
    dispose();
    Level.setSolid(null);
    Level.setFloor(null);
    Level.setColliders([]);
    if (H.hidePrompt) H.hidePrompt();
    if (H.waypoint) H.waypoint(null, '');
  }

  /* 第一章（设施战役）通关：解锁第二章并显示承接剧情 */
  function campaignComplete() {
    progress = Math.max(progress, 1);
    saveProgress();
    openBrief(0, 'ending');
  }

  loadProgress();

  return {
    setup: function (helpers) { H = helpers; bindUI(); },
    on: function (k, fn) { cb[k] = fn; },
    openBrief: openBrief, closeBrief: closeBrief,
    start: start, update: update, interact: interact,
    playIntro: playIntro, updateIntro: updateIntro, playOutro: playOutro,
    introState: function () { return intro ? { idx: intro.idx, shot: intro.shot, time: intro.t, count: intro.shots.length } : null; },
    hitTarget: hitTarget, notifyKill: notifyKill, notifyBossDead: notifyBossDead,
    exit: exit, dispose: dispose,
    active: function () { return !!cur && !cur.done; },
    campaignExtraActive: function () { return !!cur && cur.isCampaignExtra && !cur.done; },
    themeKey: function () {
      if (!cur) return '';
      return cur.isCampaignExtra ? 'facility' : ((cur.map && cur.map.b && cur.map.b.themeKey) || '');
    },
    beginCampaignExtra: beginCampaignExtra,
    campaignComplete: campaignComplete,
    turretMounted: turretMounted, turretFire: turretFire, turretReload: turretReload,
    current: function () { return cur ? cur.idx : -1; },
    count: function () { return MISSIONS.length; },
    mission: function (i) { return MISSIONS[i]; },
    progressValue: function () { return progress; },
    debugState: function () {
      if (!cur) return null;
      var s = step();
      var svOut = {};
      Object.keys(cur.survivors).forEach(function (k) {
        var sv = cur.survivors[k];
        svOut[k] = {
          x: sv.pos.x, z: sv.pos.z, hp: sv.hp, hpMax: sv.hpMax,
          rescued: sv.rescued, safe: sv.safe, dead: sv.dead, visible: sv.group.visible
        };
      });
      var clOut = {};
      Object.keys(cur.collects).forEach(function (k) {
        clOut[k] = { x: cur.collects[k].x, z: cur.collects[k].z, taken: cur.collects[k].taken, visible: cur.collects[k].group.visible };
      });
      var devOut = {};
      Object.keys(cur.devices).forEach(function (k) {
        var dv = cur.devices[k];
        devOut[k] = { x: dv.mesh.x, z: dv.mesh.z, done: dv.done };
      });
      var tgOut = {};
      Object.keys(cur.targets).forEach(function (k) {
        var tg = cur.targets[k], wp = new THREE.Vector3();
        tg.mesh.hitMesh.getWorldPosition(wp);
        tgOut[k] = { x: wp.x, y: wp.y, z: wp.z, hp: tg.hp, dead: tg.dead };
      });
      return {
        idx: cur.idx, isCampaignExtra: cur.isCampaignExtra,
        part: cur.lastPart, parts: (cur.def && cur.def.parts) || null,
        stepIndex: cur.step, stepCount: cur.steps.length,
        kind: s ? s.kind : null, step: s, steps: cur.steps,
        defendT: cur.defendT, defendRingColor: cur.defendRing && cur.defendRing.visible ? cur.defendRing.material.color.getHex() : null,
        stepKills: cur.stepKills, done: cur.done, failed: cur.failed,
        survivors: svOut, collects: clOut, devices: devOut, targets: tgOut,
        safePos: cur.safePos, extractPos: extractPoint(),
        cover: {
          active: !!(s && s.kind === 'extract' && s.cover), shots: cur.coverShots,
          teammates: cur.coverTeam.map(function (m) { return { x: m.x, z: m.z, shots: m.shots }; })
        },
        outro: cur.outro ? {
          t: cur.outro.t, dur: cur.outro.dur, body: !!cur.outro.body,
          player: { x: cur.outro.body ? cur.outro.body.position.x : 0, z: cur.outro.body ? cur.outro.body.position.z : 0 },
          mate: { x: cur.outro.mate.group.position.x, z: cur.outro.mate.group.position.z }
        } : null,
        escortPanelOn: !!(escPanel && escPanel.classList.contains('on')),
        stealth: { susp: Math.round(cur.sneakS.susp), seen: cur.sneakS.seen },
        hack: { t: Math.round(cur.hackS.t * 10) / 10, dev: cur.hackS.dev, prog: Math.round(cur.hackS.prog * 10) / 10, expired: cur.hackS.expired },
        snipe: { wp: cur.snipeS.wp, pathLen: cur.snipeS.path.length },
        chase: {
          t: Math.round(cur.chaseS.t * 10) / 10, wp: cur.chaseS.wp, pathLen: cur.chaseS.path.length,
          downed: cur.chaseS.downed,
          hp: cur.chaseS.e ? Math.round(cur.chaseS.e.hp) : null,
          x: cur.chaseS.e ? Math.round(cur.chaseS.e.group.position.x * 10) / 10 : null,
          z: cur.chaseS.e ? Math.round(cur.chaseS.e.group.position.z * 10) / 10 : null
        },
        missionPanelOn: !!(mpPanel && mpPanel.classList.contains('on')),
        flak: {
          mounted: !!cur.flakS.mounted, ammo: cur.flakS.ammo, reloadT: Math.round(cur.flakS.reloadT * 10) / 10,
          killed: cur.flakS.killed, escaped: cur.flakS.escaped, total: cur.flakS.total,
          alive: cur.flakS.craft.length, waveIdx: cur.flakS.waveIdx,
          gun: cur.flakS.gun,
          craft: cur.flakS.craft.map(function (c) { return { kind: c.kind, hp: c.hp, x: Math.round(c.group.position.x * 10) / 10, y: Math.round(c.group.position.y * 10) / 10, z: Math.round(c.group.position.z * 10) / 10 }; })
        },
        defend: {
          t: Math.round(cur.defendS.t * 10) / 10, waveIdx: cur.defendS.waveIdx,
          spawned: cur.defendS.spawned, total: cur.defendS.total,
          alive: Enemies.list().filter(function (e) { return !e.dead && !e.scripted; }).length,
          bunkers: cur.defendS.bunkers.map(function (b) { return { x: b.x, z: b.z, cap: Math.round(b.cap * 100) / 100, lost: !!b.lost }; }),
          allies: cur.defendS.allies.length,
          mounted: !!cur.defendS.mounted, curMg: cur.defendS.curMg, mgs: cur.defendS.mgs.length
        }
      };
    }
  };
})();
