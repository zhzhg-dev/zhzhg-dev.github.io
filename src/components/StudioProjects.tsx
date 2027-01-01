import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import type { Project } from "../data/profile";
import { localizeProjects } from "../data/projects.zh";
import { useLanguage } from "../i18n";
import { LanguageSwitch } from "./LanguageSwitch";
import { ProjectCover } from "./ProjectCover";
import { StudioToolkit } from "./StudioToolkit";
import { labSlugs, StudyInstrument } from "./StudyInstrument";
import "./studio-projects.css";

const topics = ["all", "apps", "simulation", "ml"] as const;
const engineeringSlugs = ["folio", "explainlab", "nz-electricity-forecasting"];
type Topic = typeof topics[number];

function topicOf(slug: string): Exclude<Topic, "all"> {
  if (["learn-to-race", "peakwindow", "nz-electricity-forecasting"].includes(slug)) return "ml";
  if (["explainlab", "rumour-propagation", "evovox"].includes(slug)) return "simulation";
  return "apps";
}

function projectFromHash(projects: Project[]) {
  if (typeof window === "undefined") return null;
  try {
    const slug = decodeURIComponent(window.location.hash.slice(1));
    return projects.some(project => project.slug === slug) ? slug : null;
  } catch { return null; }
}

type OwnedCaseEntry = { owner: string; slug: string; base: string };

function caseBase() {
  const query = new URLSearchParams(window.location.search);
  query.delete("lang");
  const search = query.toString();
  return `${window.location.pathname}${search ? `?${search}` : ""}`;
}

function caseAddress(slug: string | null, mode: "push" | "replace", ownedEntry?: OwnedCaseEntry) {
  const address = `${window.location.pathname}${window.location.search}${slug ? `#${encodeURIComponent(slug)}` : ""}`;
  const state = { ...window.history.state, studioProject: slug };
  if (ownedEntry) state.grantPortfolioCase = ownedEntry;
  else delete state.grantPortfolioCase;
  if (mode === "push") window.history.pushState(state, "", address);
  else window.history.replaceState(state, "", address);
}

function ProjectLinks({ project }: { project: Project }) {
  const { t } = useLanguage();
  return <div className="studio-project-links">
    {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={t(`Open ${project.title} live demo in a new tab`, `在新标签页打开 ${project.title} 在线演示`)}>{t("Live demo", "在线体验")}<span aria-hidden="true">↗</span></a>}
    {project.sourceUrl && <a href={project.sourceUrl} target="_blank" rel="noreferrer" aria-label={t(`View ${project.title} source code in a new tab`, `在新标签页查看 ${project.title} 源代码`)}>{t("Source", "源代码")}<span aria-hidden="true">↗</span></a>}
    {!project.liveUrl && !project.sourceUrl && <span className="studio-project-links__status">{project.status}</span>}
  </div>;
}

function ProjectClassification({ project }: { project: Project }) {
  return <p className="studio-project-classification"><span>{project.classification.type}</span>{" · "}{project.classification.focus}</p>;
}

export function StudioProjects({ projects }: { projects: Project[] }) {
  const { language, t } = useLanguage();
  const localizedProjects = useMemo(() => localizeProjects(projects, language), [projects, language]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() => projectFromHash(projects));
  const [topic, setTopic] = useState<Topic>("all");
  const [indexView, setIndexView] = useState(false);
  const labels = {
    all: t("All", "全部"),
    apps: t("Apps", "应用"),
    simulation: t("Simulations", "仿真"),
    ml: t("Machine learning", "机器学习"),
  };
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const historyOwnerRef = useRef<string | null>(null);
  const pendingBackRef = useRef(false);
  const pendingOpenRef = useRef<{ project: Project; trigger: HTMLElement } | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const dialogId = `${titleId}-case`;
  const selectedProject = localizedProjects.find(project => project.slug === selectedSlug);
  const filtered = localizedProjects.filter(project => topic === "all" || topicOf(project.slug) === topic);
  const labs = filtered.filter(project => labSlugs.includes(project.slug))
    .sort((a, b) => labSlugs.indexOf(a.slug) - labSlugs.indexOf(b.slug));
  const products = filtered.filter(project => engineeringSlugs.includes(project.slug));
  const archive = filtered.filter(project => !labs.includes(project) && !products.includes(project));
  const visible = [...labs, ...products, ...archive];
  const selectedIndex = visible.findIndex(project => project.slug === selectedSlug);

  useEffect(() => {
    const restore = () => {
      if (pendingBackRef.current) {
        pendingBackRef.current = false;
        const pending = pendingOpenRef.current;
        pendingOpenRef.current = null;
        if (pending) {
          returnFocusRef.current = pending.trigger;
          const base = caseBase();
          caseAddress(pending.project.slug, "push", { owner: historyOwnerRef.current!, slug: pending.project.slug, base });
          setSelectedSlug(pending.project.slug);
          return;
        }
      }
      const slug = projectFromHash(projects);
      if (slug) {
        // A forwarded link may refer to a case outside the current collection.
        setTopic(previous => previous === topicOf(slug) ? previous : "all");
        returnFocusRef.current = triggerRefs.current.get(slug) ?? null;
      }
      setSelectedSlug(slug);
    };
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
      pendingOpenRef.current = null;
    };
  }, [projects]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedSlug) {
      if (!returnFocusRef.current) returnFocusRef.current = triggerRefs.current.get(selectedSlug) ?? null;
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      document.body.classList.add("studio-case-open");
      closeRef.current?.focus({ preventScroll: true });
    } else {
      if (dialog.open) dialog.close();
      document.body.classList.remove("studio-case-open");
      const trigger = returnFocusRef.current;
      returnFocusRef.current = null;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    }
  }, [selectedSlug]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
      document.body.classList.remove("studio-case-open");
    };
  }, []);

  function openCase(project: Project, event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) {
    if (pendingBackRef.current) {
      pendingOpenRef.current = { project, trigger: event.currentTarget };
      return;
    }
    returnFocusRef.current = event.currentTarget;
    if (!historyOwnerRef.current) historyOwnerRef.current = `${Date.now()}-${Math.random()}`;
    const base = caseBase();
    const previous = window.history.state?.grantPortfolioCase;
    const ownsCurrent = previous?.owner === historyOwnerRef.current && previous?.base === base && previous?.slug === projectFromHash(projects);
    caseAddress(project.slug, ownsCurrent ? "replace" : "push", { owner: historyOwnerRef.current, slug: project.slug, base });
    setSelectedSlug(project.slug);
  }

  function closeCase() {
    if (!selectedSlug || pendingBackRef.current) return;
    const base = caseBase();
    const entry = window.history.state?.grantPortfolioCase;
    const ownsCurrent = historyOwnerRef.current !== null && entry?.owner === historyOwnerRef.current && entry?.base === base && entry?.slug === selectedSlug && projectFromHash(projects) === selectedSlug;
    if (ownsCurrent) {
      pendingBackRef.current = true;
      setSelectedSlug(null);
      window.history.back();
      return;
    }
    caseAddress(null, "replace");
    setSelectedSlug(null);
  }

  function turnPage(direction: 1 | -1) {
    const next = visible[(selectedIndex + direction + visible.length) % visible.length];
    const entry = window.history.state?.grantPortfolioCase;
    const owned = historyOwnerRef.current !== null && entry?.owner === historyOwnerRef.current &&
      entry?.slug === selectedSlug && entry?.base === caseBase();
    // One browser history entry per visit, even when leafing through the collection.
    caseAddress(next.slug, "replace", owned ? { ...entry, slug: next.slug } : undefined);
    returnFocusRef.current = triggerRefs.current.get(next.slug) ?? null;
    setSelectedSlug(next.slug);
  }

  function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeCase();
  }

  function keepFocusInside(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),a[href],summary");
    const first = controls[0], last = controls[controls.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
  }

  function renderCaseTrigger(project: Project, group: Project[], overlay?: ReactNode) {
    const stickerId = `${project.slug}-project-type`;
    const priority = project.slug === "evovox";
    const position = group.indexOf(project);
    const shelfSpan = (columns: number) => group !== labs && position % columns === 0 ? Math.min(columns, group.length - position) : 0;
    return <div className="studio-project-card__media" data-wide={shelfSpan(3)} data-medium={shelfSpan(2)}>
      <button className={`studio-project-card__cover${priority ? " studio-project-card__cover--spotlight" : ""}`} type="button"
        ref={element => { if (element) triggerRefs.current.set(project.slug, element); else triggerRefs.current.delete(project.slug); }}
        aria-label={t(`View details: ${project.title}`, `查看详情：${project.title}`)} aria-describedby={stickerId}
        aria-haspopup="dialog" aria-controls={dialogId} onClick={event => openCase(project, event)}>
        <span className="studio-project-card__visual">{priority
          ? <img src={project.cover} alt={project.coverAlt} width={project.coverWidth ?? 1280} height={project.coverHeight ?? 720} loading="eager" fetchPriority="high" decoding="async" />
          : <ProjectCover project={project} />}{overlay}</span>
        <span className="studio-project-card__explore" aria-hidden="true">{t("View details", "查看详情")}<span>→</span></span>
      </button>
      <span className="studio-project-card__type" id={stickerId} aria-hidden="true">{project.classification.type}</span>
    </div>;
  }

  function gallery(group: Project[], id: string, name: string) {
    return group.length > 0 && <section className="project-shelf" aria-labelledby={id}>
      <h2 id={id}>{name}</h2>
      <div className="studio-projects__grid">
        {group.map(project => <article className={`studio-project-card studio-project-card--${project.slug}`} id={project.slug} key={project.slug} aria-labelledby={`${project.slug}-title`}>
          {renderCaseTrigger(project, group)}
          <h3 id={`${project.slug}-title`} translate="no">{project.title}</h3>
          <p className="studio-project-card__subtitle">{project.cardSummary}</p>
          <ProjectLinks project={project} />
        </article>)}
      </div>
    </section>;
  }

  return <section className="studio-projects" id="top" aria-labelledby="studio-projects-title" data-view={indexView ? "index" : "shelf"}>
    <header className="studio-projects__heading">
      <div>
        <h1 id="studio-projects-title">{t("Projects", "项目与探索")}</h1>
        <p className="studio-projects__hint">{t("Choose the gramophone, car or mountain to explore a research project.", "点选留声机、小车或雪峰，打开对应的研究项目。")}</p>
      </div>
      <div className="study-landscape">
        <img src="/studio/window-projects-1680.webp"
          srcSet="/studio/window-projects-960.webp 960w, /studio/window-projects-1680.webp 1680w"
          sizes="(max-width: 760px) 196vw, 100vw" fetchPriority="high" alt="" width="1680" height="560" />
        {localizedProjects.filter(project => labSlugs.includes(project.slug)).map(project =>
          <a key={project.slug} data-study={project.slug} href={"#" + project.slug}
            aria-haspopup="dialog" aria-controls={dialogId}
            aria-label={t(`Explore ${project.title}`, `查看${project.title}`)}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
              event.preventDefault();
              if (!filtered.includes(project)) setTopic("all");
              openCase(project, event);
            }}>
            <span translate="no">{project.slug === "learn-to-race" ? "L2R" : project.title}</span>
          </a>)}
      </div>
    </header>
    <div className="collection-controls">
      <div className="collection-topics" role="group" aria-label={t("Filter by topic", "筛选方向")}>
        {topics.map(key => {
          const count = key === "all" ? projects.length : projects.filter(project => topicOf(project.slug) === key).length;
          return count > 0 && <button key={key} type="button" aria-pressed={topic === key} aria-controls="collection" onClick={() => setTopic(key)}>
            {labels[key]}<span>{count}</span>
          </button>;
        })}
      </div>
      <div className="collection-views" role="group" aria-label={t("Project layout", "项目视图")}>
        <button type="button" aria-pressed={!indexView} onClick={() => setIndexView(false)} aria-label={t("Shelf", "陈列")} title={t("Shelf", "陈列")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20h20M4 17V6h4v11zm6 0V3h4v14zm9 0L16 7l3-1 3 10z"/></svg>
          <span>{t("Shelf", "陈列")}</span>
        </button>
        <button type="button" aria-pressed={indexView} onClick={() => setIndexView(true)} aria-label={t("Index", "索引")} title={t("Index", "索引")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12"/></svg>
          <span>{t("Index", "索引")}</span>
        </button>
      </div>
      <p className="collection-announcement" role="status">{t(`${visible.length} projects: ${labels[topic]}`, `${labels[topic]}：${visible.length} 个项目`)}</p>
    </div>
    <div className="collection" id="collection">
      {labs.length > 0 && <div className="research-display">
        {labs.map(project => {
          const lead = project.slug === "evovox";
          const Heading = lead ? "h2" : "h3";
          return <article key={project.slug} className={`studio-project-card studio-project-card--${project.slug}${lead ? " studio-project-card--spotlight" : ""}`} id={project.slug} aria-labelledby={`${project.slug}-title`}>
            {indexView ? renderCaseTrigger(project, labs) : <StudyInstrument project={project} renderMedia={overlay => renderCaseTrigger(project, labs, overlay)}/>}
            <Heading id={`${project.slug}-title`} translate="no">{project.title}</Heading>
            <p className="studio-project-card__subtitle">{project.cardSummary}</p>
            {!indexView && <p className="study-finding">{lead ? t("I built a virtual vocal tract and tested it on 24 unseen words. Tuning brought 21 closer to the reference spectrum. Isolating each change showed that most of the gain came from the output filter.", "我搭建了虚拟声道，用 24 个未参与调参的词做测试。调谐后，21 个词的频谱更接近真人录音。拆开两项改动分别验证，主要收益来自出口滤波。")
              : project.slug === "learn-to-race" ? t("I completed 10 of our team’s 48 simulation runs. In Grid A, SAC’s mean lap progress on real-circuit maps rose from 0.11 to 0.68.", "团队共完成 48 次仿真训练，我负责其中 10 次。Grid A 中，SAC 在真实赛道地图上的平均单圈进度从 0.11 提升至 0.68。")
              : t("I kept the terrain fixed and shifted the JPEG grid. The trained matcher’s lead over the baseline vanished.", "我固定山体位置，只移动 JPEG 压缩网格。训练后的匹配模型相对基线的优势就消失了。")}</p>}
            <ProjectLinks project={project}/>
          </article>;
        })}
      </div>}
      {gallery(products, "project-gallery-title", t("Products & engineering", "产品与工程"))}
      {gallery(archive, "project-archive-title", t("Project archive", "项目归档"))}
    </div>
    <StudioToolkit projects={localizedProjects}/>
    <dialog className="studio-case" ref={dialogRef} id={dialogId} aria-labelledby={titleId} aria-describedby={selectedProject ? descriptionId : undefined} onCancel={event => { event.preventDefault(); closeCase(); }} onClose={() => { if (selectedSlug && !dialogRef.current?.open) closeCase(); }} onClick={closeOnBackdrop} onKeyDown={keepFocusInside}>
      <div className="studio-case__header">
        {selectedProject && visible.length > 1 && <div className="case-paging">
          <button type="button" aria-label={t("Previous project", "上一项")} onClick={() => turnPage(-1)}>←</button>
          <span aria-live="polite">{selectedIndex + 1} / {visible.length}</span>
          <button type="button" aria-label={t("Next project", "下一项")} onClick={() => turnPage(1)}>→</button>
        </div>}
        <div className="studio-dialog-actions"><LanguageSwitch /><button ref={closeRef} type="button" className="studio-case__close" aria-label={t("Close case study", "关闭项目详情")} onClick={closeCase}><span aria-hidden="true">×</span><span>{t("Close case study", "关闭项目详情")}</span></button></div>
      </div>
      {selectedProject ? <>
        <div className="studio-case__intro">
          <p className="studio-case__status">{selectedProject.status}</p>
          <h2 id={titleId} translate="no">{selectedProject.title}</h2>
          <ProjectClassification project={selectedProject} />
          <p className="studio-case__summary" id={descriptionId}>{selectedProject.shortDescription ?? selectedProject.description}</p>
          {(selectedProject.liveUrl || selectedProject.sourceUrl) && <ProjectLinks project={selectedProject} />}
        </div>
        {labSlugs.includes(selectedProject.slug) && <StudyInstrument project={selectedProject} key={selectedProject.slug}/>}
        {selectedProject.caseStudy && <div className="studio-case__context"><section><h3>{t("The problem", "想解决的问题")}</h3><p>{selectedProject.caseStudy.problem}</p></section><section><h3>{t("My work", "我做了什么")}</h3><p>{selectedProject.caseStudy.contribution}</p></section></div>}
        <figure className="studio-case__figure">{!(["peakwindow","evovox"].includes(selectedProject.slug)) && <img className="studio-case__image" src={selectedProject.cover} alt={selectedProject.coverAlt} width={selectedProject.coverWidth ?? 1280} height={selectedProject.coverHeight ?? 720} decoding="async" />}<figcaption>{selectedProject.coverCaption ?? (selectedProject.featured ? t("Actual interface. The gallery cover is an edited crop of this screenshot.", "真实界面截图。项目封面是在此截图基础上裁切编排而成。") : /abstract/i.test(selectedProject.coverAlt) ? t("Project illustration, not a screenshot of a deployed product.", "项目主题插画，不是已部署产品的界面截图。") : t("Actual interface screenshot.", "真实界面截图。"))}</figcaption></figure>
        <div className="studio-case__body">
          {selectedProject.caseStudy ? <>
            <section className="studio-case__section"><h3>{t("Key decisions", "关键选择")}</h3><div className="studio-case__decisions">{selectedProject.caseStudy.decisions.map(decision => <article key={decision.title}><h4>{decision.title}</h4><p>{decision.body}</p></article>)}</div></section>
            <section className="studio-case__section studio-case__evidence"><h3>{t("Evidence & limitations", "结果与局限")}</h3>{selectedProject.caseStudy.evidence.map(item => <article key={item.title}><h4>{item.title}</h4><p>{item.body}</p></article>)}</section>
            <section className="studio-case__section studio-case__next"><h3>{t("Next iteration", "下一步")}</h3><p>{selectedProject.caseStudy.next}</p></section>
            <details className="studio-case__overview"><summary>{t("Full project overview", "完整项目介绍")}</summary><p>{selectedProject.description}</p></details>
          </> : <>{selectedProject.shortDescription && <p>{selectedProject.description}</p>}{selectedProject.decision && <section className="studio-case__decision"><h3>{selectedProject.decisionTitle ?? t("A design decision", "一个设计选择")}</h3><p>{selectedProject.decision}</p></section>}</>}
          <ul className="studio-case__technologies" aria-label={t(`${selectedProject.title} technologies`, `${selectedProject.title} 技术栈`)}>{selectedProject.technologies.map(technology => <li key={technology} translate="no">{technology}</li>)}</ul>
        </div>
      </> : <h2 className="studio-case__empty" id={titleId}>{t("Project details", "项目详情")}</h2>}
    </dialog>
  </section>;
}
