/**
 * 站点数据源
 * ------------------------------------------------------------------
 * 想增删网址，只改这个文件即可，无需改动页面逻辑。
 * 字段说明：
 *   name   : 显示名称
 *   url    : 跳转地址
 *   cat    : 所属分类 id（见下方 categories）
 *   desc   : 一句话简介（同时参与搜索）
 *   tags   : 额外搜索关键词（拼音 / 英文名等）
 *   campus : true 表示需要在校园网环境（或 VPN）下访问
 *   verify : true 表示地址由人工补充、请自行核对
 * ------------------------------------------------------------------
 */
window.SITE_DATA = {
  categories: [
    { id: 'campus', name: '校园系统', short: '校内', desc: '教务 / 学工 / 图书馆等校内平台，部分需校园网或 VPN' },
    { id: 'study',  name: '学习资源', short: '学习', desc: '网课、论文数据库、编程与知识社区' },
    { id: 'exam',   name: '考试升学', short: '考试', desc: '四六级、考研、考证报名与成绩查询' },
    { id: 'tool',   name: '效率工具', short: '工具', desc: '文档协作、网盘、翻译、设计等常用工具' },
    { id: 'job',    name: '竞赛就业', short: '就业', desc: '竞赛平台、实习校招与就业服务' }
  ],

  sites: [
    // ============ 校园系统 ============
    { name: '教务系统', url: 'https://jwxt.sztu.edu.cn', cat: 'campus', campus: true,
      desc: '选课、查课表、查成绩、考试报名', tags: ['jiaowu', 'jwxt', 'xuanke', 'chengji'] },
    { name: '学工系统', url: 'https://stu.sztu.edu.cn', cat: 'campus', campus: true,
      desc: '学生事务、请假、综合测评', tags: ['xuegong', 'stu'] },
    { name: '体育馆预约', url: 'https://gym.sztu.edu.cn/?type=login', cat: 'campus', campus: true,
      desc: '场馆与运动场地在线预约', tags: ['tiyuguan', 'gym', 'yuding'] },
    { name: '图书馆', url: 'https://lib.sztu.edu.cn', cat: 'campus', campus: true,
      desc: '馆藏检索、借阅信息、电子资源', tags: ['tushuguan', 'lib', 'library'] },
    { name: '图书馆打印', url: 'http://10.11.220.6/client/new/cprintMobile/login.html', cat: 'campus', campus: true,
      desc: '自助打印 / 复印扫码登录（限校园网）', tags: ['dayin', 'print', 'cprint'] },
    { name: '教材网', url: 'https://jc.sztu.edu.cn', cat: 'campus', campus: true, verify: true,
      desc: '教材征订与教材信息查询', tags: ['jiaocai', 'jc'] },
    { name: '实验室安全考试系统', url: 'http://10.1.20.14/index.php', cat: 'campus', campus: true,
      desc: '实验室安全准入考试（限校园网）', tags: ['shiyanshi', 'anquan', 'kaoshi', 'lab'] },
    { name: '社团管理', url: 'http://10.11.104.34/', cat: 'campus', campus: true,
      desc: '学生社团申请与活动管理（限校园网）', tags: ['shetuan', 'club'] },
    { name: '学生邮箱', url: 'https://mail.stumail.sztu.edu.cn', cat: 'campus',
      desc: '深圳技术大学学生邮箱（学号@mail.stumail.sztu.edu.cn）', tags: ['youxiang', 'mail', 'email'] },
    { name: '学校官网', url: 'https://www.sztu.edu.cn', cat: 'campus',
      desc: '深圳技术大学官方网站与通知公告', tags: ['guanwang', 'sztu', 'home'] },

    // ============ 学习资源 ============
    { name: '中国大学MOOC', url: 'https://www.icourse163.org', cat: 'study',
      desc: '国内高校优质在线课程平台', tags: ['mooc', 'wangke'] },
    { name: '学习通', url: 'https://www.chaoxing.com', cat: 'study',
      desc: '超星泛雅课程与课堂互动', tags: ['xuexitong', 'chaoxing'] },
    { name: '智慧树', url: 'https://www.zhihuishu.com', cat: 'study',
      desc: '学分课程与见面课平台', tags: ['zhihuishu'] },
    { name: '中国知网', url: 'https://www.cnki.net', cat: 'study',
      desc: '期刊、学位论文、会议文献检索', tags: ['zhiwang', 'cnki', 'lunwen'] },
    { name: '万方数据', url: 'https://www.wanfangdata.com.cn', cat: 'study',
      desc: '论文与专利文献数据库', tags: ['wanfang'] },
    { name: '维普资讯', url: 'https://www.cqvip.com', cat: 'study',
      desc: '中文期刊文献检索', tags: ['weipu', 'cqvip'] },
    { name: '百度学术', url: 'https://xueshu.baidu.com', cat: 'study',
      desc: '中英文文献聚合搜索', tags: ['xueshu', 'baidu'] },
    { name: '国家智慧教育平台', url: 'https://www.smartedu.cn', cat: 'study',
      desc: '教育部官方免费学习资源', tags: ['zhihui', 'smartedu'] },
    { name: '哔哩哔哩', url: 'https://www.bilibili.com', cat: 'study',
      desc: '学习视频、公开课与软件教程', tags: ['bili', 'bilibili', 'bzhan'] },
    { name: '知乎', url: 'https://www.zhihu.com', cat: 'study',
      desc: '知识问答与经验分享社区', tags: ['zhihu'] },
    { name: 'CSDN', url: 'https://www.csdn.net', cat: 'study',
      desc: '中文技术博客与问答社区', tags: ['csdn', 'blog'] },
    { name: 'GitHub', url: 'https://github.com', cat: 'study',
      desc: '全球最大代码托管与开源社区', tags: ['github', 'git', 'code'] },
    { name: '菜鸟教程', url: 'https://www.runoob.com', cat: 'study',
      desc: '编程语言基础教程与在线运行', tags: ['cainiao', 'runoob', 'jiaocheng'] },
    { name: 'LeetCode 力扣', url: 'https://leetcode.cn', cat: 'study',
      desc: '算法刷题与面试题库', tags: ['leetcode', 'likou', 'suanfa'] },

    // ============ 考试升学 ============
    { name: '四六级报名', url: 'http://cet-bm.neea.edu.cn', cat: 'exam',
      desc: '全国大学英语四、六级考试报名', tags: ['siliuji', 'cet', 'english'] },
    { name: '中国教育考试网', url: 'https://www.neea.edu.cn', cat: 'exam',
      desc: '各类国家级考试报名与成绩查询', tags: ['neea', 'kaoshi'] },
    { name: '学信网', url: 'https://www.chsi.com.cn', cat: 'exam',
      desc: '学籍学历查询与认证', tags: ['xuexin', 'chsi', 'xueli'] },
    { name: '中国研究生招生信息网', url: 'https://yz.chsi.com.cn', cat: 'exam',
      desc: '考研报名、调剂与院校库', tags: ['yanzhao', 'kaoyan', 'yanjiusheng'] },
    { name: '计算机等级考试', url: 'https://ncre.neea.edu.cn', cat: 'exam',
      desc: '全国计算机等级考试（NCRE）', tags: ['ncre', 'jisuanji', 'dengji'] },
    { name: '普通话水平测试', url: 'https://www.cltt.org', cat: 'exam',
      desc: '普通话报名与成绩查询', tags: ['putonghua', 'cltt'] },
    { name: '教师资格证考试', url: 'https://ntce.neea.edu.cn', cat: 'exam',
      desc: '中小学教师资格考试报名', tags: ['jiaoshi', 'jiaozi', 'ntce'] },
    { name: '国家公务员局', url: 'http://www.scs.gov.cn', cat: 'exam',
      desc: '公务员招考公告与报名入口', tags: ['gongwuyuan', 'guokao'] },

    // ============ 效率工具 ============
    { name: '腾讯文档', url: 'https://docs.qq.com', cat: 'tool',
      desc: '在线文档与多人协作', tags: ['wendang', 'docs', 'xiezuo'] },
    { name: '腾讯会议', url: 'https://meeting.tencent.com', cat: 'tool',
      desc: '在线会议与屏幕共享', tags: ['huiyi', 'meeting'] },
    { name: '百度网盘', url: 'https://pan.baidu.com', cat: 'tool',
      desc: '资料存储与分享', tags: ['wangpan', 'pan', 'baidu'] },
    { name: '阿里云盘', url: 'https://www.alipan.com', cat: 'tool',
      desc: '高速云存储与备份', tags: ['aliyun', 'wangpan'] },
    { name: 'ProcessOn', url: 'https://www.processon.com', cat: 'tool',
      desc: '在线流程图、思维导图绘制', tags: ['liuchengtu', 'naotu', 'flow'] },
    { name: 'DeepL 翻译', url: 'https://www.deepl.com', cat: 'tool',
      desc: '高质量中英互译', tags: ['fanyi', 'deepl', 'translate'] },
    { name: '百度翻译', url: 'https://fanyi.baidu.com', cat: 'tool',
      desc: '多语种文本与文档翻译', tags: ['fanyi', 'baidu'] },
    { name: 'iLovePDF', url: 'https://www.ilovepdf.com', cat: 'tool',
      desc: 'PDF 转换、合并、压缩', tags: ['pdf', 'zhuanhuan'] },
    { name: 'Microsoft 365', url: 'https://www.office.com', cat: 'tool',
      desc: '在线 Word / Excel / PPT', tags: ['office', 'weiruan'] },
    { name: 'Canva 可画', url: 'https://www.canva.cn', cat: 'tool',
      desc: '在线海报、PPT 与图片设计', tags: ['canva', 'sheji', 'haibao'] },
    { name: '稿定设计', url: 'https://www.gaoding.com', cat: 'tool',
      desc: '模板化图片与视频设计', tags: ['gaoding', 'sheji'] },

    // ============ 竞赛就业 ============
    { name: '牛客网', url: 'https://www.nowcoder.com', cat: 'job',
      desc: '校招笔面经、题库与内推', tags: ['niuke', 'nowcoder', 'xiaozhao'] },
    { name: '实习僧', url: 'https://www.shixiseng.com', cat: 'job',
      desc: '大学生实习岗位搜索', tags: ['shixi', 'intern'] },
    { name: 'BOSS 直聘', url: 'https://www.zhipin.com', cat: 'job',
      desc: '直接与 HR 沟通的求职平台', tags: ['zhaopin', 'boss', 'qiuzhi'] },
    { name: '智联招聘', url: 'https://www.zhaopin.com', cat: 'job',
      desc: '综合招聘与校园招聘', tags: ['zhilian', 'zhaopin'] },
    { name: '前程无忧 51job', url: 'https://www.51job.com', cat: 'job',
      desc: '职位搜索与简历投递', tags: ['51job', 'qiancheng'] },
    { name: '全国大学生就业服务平台', url: 'https://www.ncss.cn', cat: 'job',
      desc: '官方就业服务与岗位信息', tags: ['ncss', 'jiuye'] },
    { name: '大学生创业服务网', url: 'https://cy.ncss.cn', cat: 'job',
      desc: '互联网+ 等创新创业大赛报名', tags: ['chuangye', 'cy', 'bisai'] },
    { name: '中国大学生在线', url: 'https://www.univs.cn', cat: 'job',
      desc: '思政、活动与校园资讯平台', tags: ['univs', 'daxuesheng'] }
  ]
};
