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
  home: { title: ["Grant | Game AI Product Management", "Grant｜游戏 AI 产品管理"], description: ["I build AI agents and tools for game designers at Tencent’s LIGHTSPEED STUDIOS. Explore my Game AI work, simulations and research.", "我是 Grant，在腾讯光子工作室群参与开发游戏策划智能体。了解我的游戏 AI 产品经历、仿真与研究。"], url: profile.canonicalUrl },
  experience: { title: ["Experience | Grant", "职业经历｜Grant"], description: ["Building a Game AI agent for designers at Tencent’s LIGHTSPEED STUDIOS, teaching computing at the University of Auckland and reporting for Luoyang TV.", "我的职业经历：在腾讯光子开发游戏策划智能体、在奥克兰大学教授计算机实验课，以及在洛阳广播电视台参与新闻采编。"], url: `${profile.canonicalUrl}experience/` },
  projects: { title: ["Projects | Grant", "项目｜Grant"], description: ["Explore EvoVox, L2R and PeakWindow: interactive studies of mechanical speech, reinforcement learning and mountain visibility, plus six more projects.", "探索 EvoVox 机械发声、L2R 强化学习赛车与 PeakWindow 雪山观测等九个项目。"], url: `${profile.canonicalUrl}projects/` },
  campus: { title: ["Campus | Grant", "校园经历｜Grant"], description: ["My studies in mathematics and computing, undergraduate honours and volunteer teaching in western Sichuan.", "我的数学与计算机学习经历、本科荣誉和川西暑期志愿实践。"], url: `${profile.canonicalUrl}campus/` },
  resume: { title: ["Résumé | Grant", "简历｜Grant"], description: ["Grant’s printable résumé: Game AI product work at Tencent, technical projects, education and honours.", "Grant 的可打印简历：腾讯游戏 AI 产品经历、技术项目、教育与荣誉。"], url: `${profile.canonicalUrl}resume/` },
  contact: { title: ["Contact | Grant", "联系｜Grant"], description: ["Connect with Grant about Game AI product roles, technical projects and collaboration on LinkedIn or GitHub.", "在 LinkedIn 或 GitHub 联系 Grant，交流游戏 AI 产品岗位、技术项目与合作。"], url: `${profile.canonicalUrl}contact/` },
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
      <p>{t("Building AI tools for game teams? I’d love to hear what your designers need.","你在为游戏团队做 AI 工具吗？我很想听听你们的策划需要什么。")}</p>
      <a href={href("/contact/")}>{t("Say hello", "打个招呼")}<span aria-hidden="true"> ↗</span></a>
    </div>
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
