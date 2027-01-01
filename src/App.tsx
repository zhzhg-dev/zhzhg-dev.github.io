import { useEffect } from "react";
import { StudioHome } from "./components/StudioHome";
import { PostOffice } from "./components/PostOffice";
import { StudioProjects } from "./components/StudioProjects";
import { Career } from "./components/Career";
import { Campus } from "./components/Campus";
import { Resume } from "./components/Resume";
import { navigation, profile, projects } from "./data/profile";
import { useLanguage } from "./i18n";
import { LanguageSwitch } from "./components/LanguageSwitch";
import "./components/cozy-studio.css";
import "./components/bilingual.css";
import "./components/workshop.css";

import "./components/atelier.css";

export type PageName = typeof navigation[number]["page"] | "resume";

const pageMeta = {
  home: { title: ["Grant | Game AI Product Management", "Grant｜游戏 AI 产品管理"], description: ["I build AI agents for game designers and evaluate frontier models at Tencent’s LIGHTSPEED STUDIOS. Explore my Game AI products and research.", "我是 Grant，在腾讯光子工作室群参与研发游戏策划智能体，评测前沿模型在游戏研发中的表现。了解我的游戏 AI 产品经历与技术研究。"], url: profile.canonicalUrl },
  experience: { title: ["Experience | Grant", "职业经历｜Grant"], description: ["Game AI at Tencent’s LIGHTSPEED STUDIOS: developing an AI agent for game designers and evaluating frontier models for game development.", "在腾讯光子工作室群参与研发游戏策划智能体，评测多模态推理与代码生成能力，为游戏研发团队选择模型提供依据。"], url: `${profile.canonicalUrl}experience/` },
  projects: { title: ["Projects | Grant", "项目｜Grant"], description: ["Explore nine projects, including L2R autonomous racing, EvoVox mechanical speech and PeakWindow computer vision, with interactive demos and results.", "九个项目的研究方法、交互演示与实验结果，涵盖 L2R 强化学习赛车、EvoVox 机械发声与 PeakWindow 计算机视觉。"], url: `${profile.canonicalUrl}projects/` },
  campus: { title: ["Campus | Grant", "校园经历｜Grant"], description: ["From mathematics to computer science: Grant’s education, Outstanding Graduate honours and nationally recognised maths outreach in western Sichuan.", "从数学到计算机，了解我的学习经历、本科专业综合测评第 2 名及优秀毕业生荣誉，以及获国家级表彰的川西数学科普实践。"], url: `${profile.canonicalUrl}campus/` },
  resume: { title: ["Résumé | Grant", "简历｜Grant"], description: ["Grant’s printable résumé: Game AI at Tencent, game design agents, frontier model evaluation, applied research, education and honours.", "Grant 的可打印简历：腾讯游戏策划智能体与前沿模型评测经历、代表性研究项目、教育背景和荣誉。"], url: `${profile.canonicalUrl}resume/` },
  contact: { title: ["Contact | Grant", "联系｜Grant"], description: ["Contact Grant about Game AI product roles, creative agents, model evaluation and technical collaborations via LinkedIn or GitHub.", "通过 LinkedIn 或 GitHub 联系 Grant，交流游戏 AI 产品岗位、游戏创作智能体、模型评测与技术合作。"], url: `${profile.canonicalUrl}contact/` },
};

function Header({ page }: { page: PageName }) {
  const { t, href } = useLanguage();
  const labels = { home: "首页", experience: "职业经历", projects: "项目", campus: "校园", contact: "联系" };
  return <header className="site-header" data-page={page}>
    <a className="brand" href={href("/")} aria-label={t("Grant, Home", "Grant，首页")}><span translate="no">Grant</span></a>
    <nav className="site-nav" id="site-navigation" aria-label={t("Primary navigation", "主导航")}>
      {navigation.map(item => <a key={item.page} href={href(item.href)} aria-current={page === item.page ? "page" : undefined}><span>{t(item.label, labels[item.page])}</span></a>)}
    </nav>
    <div className="studio-header-actions">
      <LanguageSwitch />
      <a className="studio-contact-link" href={href("/resume/")} aria-current={page === "resume" ? "page" : undefined}>
        <svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M2 1h8l4 4v12H2zM10 1v5h4M5 9h6m-6 4h4"/></svg>
        {t("Résumé", "简历")}</a>
    </div>
  </header>;
}

function ContactPanel() {
  const { t, href } = useLanguage();
  return <section className="studio-signoff" aria-labelledby="contact-title">
    <div><h2 id="contact-title">{t("Let’s talk games.","聊聊游戏吧。")}</h2>
      <p>{t("Hiring for a Game AI product role? I’d love to hear what your team is building.","正在组建游戏 AI 产品团队？欢迎聊聊你们想做的工具，以及想帮研发团队解决的问题。")}</p>
      <a href={href("/contact/")}>{t("Say hello", "打个招呼")}<span aria-hidden="true"> ↗</span></a>
    </div>
    <svg className="signoff-road" viewBox="0 0 620 360" fill="none" preserveAspectRatio="none" aria-hidden="true">
      <path d="M655 64C531 5 473 104 512 217C554 338 384 363 290 308C201 256 291 139 173 156C42 175 181 359 31 394" stroke="currentColor" strokeWidth="42"/>
      <path d="M655 64C531 5 473 104 512 217C554 338 384 363 290 308C201 256 291 139 173 156C42 175 181 359 31 394" stroke="#a6b9be" strokeOpacity=".63" strokeWidth="2" strokeDasharray="11 10"/>
    </svg>
    <div aria-hidden="true" className="signoff-art"/>
  </section>;
}

function Footer() {
  const { t } = useLanguage();
  return <footer className="site-footer section-shell"><p>© {new Date().getFullYear()} <span translate="no">Grant</span></p><p>{t("Game AI product management", "游戏 AI 产品管理")}</p><a href="#top">{t("Back to top", "回到顶部")}<span aria-hidden="true">↑</span></a></footer>;
}

function App({ page }: { page: PageName }) {
  const { language, t } = useLanguage();
  useEffect(() => {
    const meta = pageMeta[page];
    // Preserve old bookmarks when the handbook moved to its own pages.
    const hash = window.location.hash;
    const campus = ["#education-title", "#community-title"].includes(hash);
    if ((page === "experience" && campus) || (page === "home" && (campus || hash === "#work-title" || hash === "#handbook"))) {
      window.location.replace((campus ? "/campus/" : "/experience/") + window.location.search + (hash === "#handbook" ? "" : hash));
      return;
    }
    const title = t(meta.title[0], meta.title[1]);
    const description = t(meta.description[0], meta.description[1]);
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) document.querySelector(selector)?.setAttribute("content", title);
    for (const selector of ['meta[property="og:description"]', 'meta[name="twitter:description"]']) document.querySelector(selector)?.setAttribute("content", description);
    const imageDescription = t("Grant. Game AI Product Management. Grant at his desk with a miniature racetrack in a sunlit studio.", "封面写着 Grant 和 Game AI Product Management（游戏 AI 产品管理），阳光洒进工作室，Grant 坐在书桌前，脚边是一条微型赛道。");
    for (const selector of ['meta[property="og:image:alt"]', 'meta[name="twitter:image:alt"]']) document.querySelector(selector)?.setAttribute("content", imageDescription);
    document.querySelector('meta[property="og:locale"]')?.setAttribute("content", language === "zh" ? "zh_CN" : "en_NZ");
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", meta.url);
  }, [page, language, t]);
  return <div className="portfolio-shell studio-site" data-language={language}>
    <a className="skip-link" href="#main-content">{t("Skip to content", "跳至正文")}</a>
    <Header page={page} />
    <main id="main-content" tabIndex={-1} className={`page-${page}`}>
      {page === "home" && <StudioHome />}
      {page === "experience" && <Career />}
      {page === "projects" && <StudioProjects projects={projects} />}
      {page === "campus" && <Campus />}
      {page === "resume" && <Resume />}
      {page === "contact" && <PostOffice />}
      {page !== "contact" && page !== "resume" && <ContactPanel />}
    </main>
    <Footer />
  </div>;
}

export default App;
