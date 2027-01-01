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
      bullets: [tencent.summary, tencent.evaluation].filter(Boolean),
    },
    {
      ...teaching,
      employer: schools[0].institution,
      bullets: [t(
        "Taught two weekly COMPSCI 111 labs for about 30 students and coached independent debugging in Open Lab.",
        "每周指导两个 COMPSCI 111 实验班约 30 名学生，在 Open Lab 带学生从读懂报错到独立定位和解决问题。",
      )],
    },
    {
      ...newsroom,
      employer: t("Luoyang Radio & Television", "洛阳广播电视台"),
      bullets: [t(
        "Reported and edited for Luoyang TV’s local news bulletin. Credited on a video about Erlitou’s turquoise dragon that drew 155 shares on WeChat Channels.",
        "参与洛阳电视台《新闻联播》采编及新媒体专题制作，署名作品《二里头绿松石龙形器》在微信视频号获 155 次转发。",
      )],
    },
  ];
  const studies = [
    { slug: "learn-to-race", name: "L2R", description: t(
      "Ran 10 SAC experiments (~20 million simulation steps) in a five-person, 48-run study comparing PPO and SAC on unseen racetracks. Wrote the related work section.",
      "在五人团队的 48 组 PPO 与 SAC 赛车仿真实验中，独立执行 10 组 SAC 训练，累计约 2,000 万环境步，并撰写相关工作章节。",
    ) },
    { slug: "evovox", name: "EvoVox", description: t(
      "Built a Mandarin speech simulator modelling airflow and vocal tract geometry. Tuning improved 21 of 24 unseen words, reducing mean spectral distance by 4.8%.",
      "开发普通话机械发声模拟器，对气流与声道结构进行建模。组合调谐让 24 个未见词中的 21 个更接近参考频谱，平均频谱距离降低 4.8%。",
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
            "for maths outreach in Hongyuan (2022). Led communications for the School of Mathematics Student Union and wrote the university’s field report.",
            "· 2022 年随数学学院赴红原开展数学科普，作为学生会宣传部负责人撰写学院官网报道。",
          )}
        </p>
      </section>
      <section>
        <h2>{t("Skills", "专业技能")}</h2>
        <p>{t(
          "Agent design, prototyping, model evaluation, reinforcement learning, computer vision. Python, TypeScript, React, Node.js, C++, scikit-learn, Git, Docker.",
          "智能体设计、产品原型、模型评测、强化学习、计算机视觉。Python、TypeScript、React、Node.js、C++、scikit-learn、Git、Docker。",
        )}</p>
      </section>
    </article>
  </div>;
}
