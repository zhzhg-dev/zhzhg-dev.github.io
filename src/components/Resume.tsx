import { profile, experience, education } from "../data/profile";
import { backgroundZh } from "../data/background.zh";
import { useLanguage } from "../i18n";
import "./resume.css";

export function Resume() {
  const { language, t, href } = useLanguage();
  const [tencent, teaching, newsroom] = language === "zh" ? backgroundZh.experience : experience;
  const schools = language === "zh" ? backgroundZh.education : education;
  const work = [
    {
      ...tencent,
      employer: t("Tencent LIGHTSPEED STUDIOS", "腾讯光子工作室群"),
      bullets: [
        t(
          "Helped develop an AI agent for game designers. Designed its persona, three starter questions and onboarding cards, all adopted by the team.",
          "参与开发面向游戏策划的 AI 智能体，独立设计角色提示词、三个起始问题及新手引导卡片，三项方案均获团队采纳。",
        ),
        t(
          "Tested knowledge retrieval, source citations and multimodal tools across web and desktop, documenting defects and retesting fixes with product, engineering and QA.",
          "在网页与桌面客户端验证知识检索、引用溯源与多模态工具，复现并记录缺陷，协同产品、研发及测试团队开展回归验证。",
        ),
        t(
          "Prepared two model evaluation briefings comparing multimodal reasoning and coding capabilities for game development.",
          "结合游戏研发案例，对比前沿大模型的多模态理解与代码生成能力，完成两期模型评测汇报材料及讲稿。",
        ),
      ],
    },
    {
      ...teaching,
      employer: schools[0].institution,
      bullets: [t(
        "Guided about 30 students across two weekly COMPSCI 111 labs. Helped students debug code and configure development tools in drop-in Open Lab sessions.",
        "每周为两个 COMPSCI 111 实验班约 30 名学生提供计算机基础教学，在 Open Lab 指导学生配置开发工具、调试代码并定位报错。",
      )],
    },
    {
      ...newsroom,
      employer: t("Luoyang Radio & Television", "洛阳广播电视台"),
      bullets: [t(
        "Worked on the local news bulletin and digital features, from interviews and scripts to voice-over and editing. Credited on a short film about Erlitou’s turquoise dragon.",
        "参与洛阳电视台《新闻联播》及新媒体专题的采访、撰稿、配音与剪辑，在洛阳融媒《二里头绿松石龙形器》短视频中获得实习生署名。",
      )],
    },
  ];
  const studies = [
    { slug: "learn-to-race", name: "L2R", description: t(
      "Ran 10 SAC experiments (~20 million simulation steps) in a five-person, 48-run study comparing PPO and SAC on unseen racetracks. Wrote the related work section.",
      "在五人团队的 48 组 PPO 与 SAC 赛车仿真实验中，独立执行 10 组 SAC 训练，累计约 2,000 万环境步，并撰写相关工作章节。",
    ) },
    { slug: "evovox", name: "EvoVox", description: t(
      "Built a Mandarin speech simulator modelling airflow and vocal tract geometry. Combined tuning reduced mean spectral distance by 4.8% on 24 unseen words.",
      "开发普通话机械发声模拟器，对气流与声道结构进行建模。在 24 个未见词上，组合调谐使平均频谱距离较基线降低 4.8%。",
    ) },
    { slug: "peakwindow", name: "PeakWindow", description: t(
      "Tested whether a vision model matched mountains or JPEG artefacts. Shifting the compression grid changed its gain over the baseline from +1.68 to −0.17 percentage points.",
      "研究跨日期雪山图像匹配。仅移动 JPEG 压缩网格，模型匹配率相对基线的增益便从 +1.68 变为 −0.17 个百分点，揭示潜在的编码依赖。",
    ) },
    { slug: "folio", name: "Folio", description: t(
      "Built a bilingual research workspace linking findings to source passages and document versions, with optional on-device AI and human review.",
      "构建双语研究工作台，将研究发现关联到原文与文档版本，支持端侧 AI 辅助和人工审核。",
    ) },
  ];

  return <div className="resume-view" id="top">
    <div className="resume-tools">
      <a href={href("/contact/")}>{t("Contact Grant", "联系 Grant")}</a>
      <button type="button" onClick={() => window.print()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6ZM16 11h2"/>
        </svg>
        {t("Print or save PDF", "打印或另存为 PDF")}
      </button>
    </div>
    <article className="resume-sheet" aria-label={t("Résumé", "求职简历")}>
      <div className="resume-intro">
        <div>
          <h1 translate="no">{profile.name}</h1>
          <p>{t("Game AI Product Management", "游戏 AI 产品管理")}</p>
        </div>
        <div className="resume-links">
          <a href={href("/")}>{new URL(profile.canonicalUrl).hostname}</a>
          {[profile.linkedin, profile.github].map(url => <a key={url} href={url}>
            {url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
          </a>)}
        </div>
      </div>
      <section>
        <h2><a href={href("/experience/")}>{t("Experience", "职业经历")}</a></h2>
        {work.map(job => <div className="resume-job" key={job.employer}>
          <div className="resume-line">
            <h3>{job.employer}<span>{job.role}</span></h3>
            <p>{job.period}</p>
          </div>
          <ul>{job.bullets.map(line => <li key={line}>{line}</li>)}</ul>
        </div>)}
      </section>
      <section>
        <h2><a href={href("/projects/")}>{t("Selected projects", "代表项目")}</a></h2>
        <dl className="resume-projects">{studies.map(study => <div key={study.slug}>
          <dt><a href={href("/projects/#" + study.slug)} translate="no">{study.name}</a></dt>
          <dd>{study.description}</dd>
        </div>)}</dl>
      </section>
      <section>
        <h2><a href={href("/campus/")}>{t("Education & honours", "教育背景与荣誉")}</a></h2>
        {schools.map(school => <div className="resume-line" key={school.institution}>
          <h3>{school.institution}<span>{school.degree}</span></h3>
          <p>{school.period}</p>
        </div>)}
        <p>{t(
          "Outstanding Graduate and Outstanding Student. Ranked second in my undergraduate cohort by comprehensive assessment.",
          "本科综合测评专业第 2 名，获优秀毕业生、优秀学生及四川省大学生综合素质 A 级证书。",
        )}</p>
        <p><a href={href("/campus/#community-title")}>{t("National Outstanding Team", "国家级优秀团队")}</a>{" "}
          {t(
            "for maths outreach in Hongyuan (2022). Led publicity for the School of Mathematics Student Union and wrote the university’s field report.",
            "· 2022 年随数学学院赴红原开展数学科普，作为学生会宣传部负责人撰写学院官网报道。",
          )}
        </p>
      </section>
      <section>
        <h2>{t("Skills", "专业技能")}</h2>
        <p>{t(
          "Agent design, prototyping, model evaluation, reinforcement learning, computer vision. Python, TypeScript, React, Node.js, C++, scikit-learn, Git, Docker.",
          "智能体设计、产品原型、模型评估、强化学习、计算机视觉。Python、TypeScript、React、Node.js、C++、scikit-learn、Git、Docker。",
        )}</p>
      </section>
    </article>
  </div>;
}
