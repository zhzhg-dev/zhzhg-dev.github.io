import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { community, education, experience } from "../data/profile";
import { backgroundZh } from "../data/background.zh";
import { useLanguage } from "../i18n";
import { HandbookArt } from "./HandbookArt";
import "./studio-background.css";

const chapters = ["work", "education", "community"] as const;
type Chapter = typeof chapters[number];

function linkedChapter() {
  if (typeof window !== "undefined") return chapters.find(id => window.location.hash === "#" + id + "-title");
}

export function StudioBackground({ compact = false }: { compact?: boolean }) {
  const { language, t, href } = useLanguage();
  const background = language === "zh" ? backgroundZh : { community, education, experience };
  const backgroundRoot = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState<Chapter>(() => linkedChapter() ?? "work");
  const labels = { work: t("Work", "工作"), education: t("Education", "教育"), community: t("Volunteering", "志愿活动") };
  const panel = (id: Chapter) => compact ? {
    role: "tabpanel", id: "volume-" + id, tabIndex: 0, hidden: chapter !== id,
  } : {};

  function choose(id: Chapter) {
    setChapter(id);
    // Preserve language and unrelated parameters without filling browser history.
    window.history.replaceState(window.history.state, "", "#" + id + "-title");
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target = {
      Home: 0, End: chapters.length - 1,
      ArrowLeft: (index + chapters.length - 1) % chapters.length,
      ArrowRight: (index + 1) % chapters.length,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    choose(chapters[target]);
    event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
  }

  useEffect(() => {
    // A direct link may point into a closed chapter. Keep the book's tabs in view.
    function reveal() {
      const target = linkedChapter();
      if (!target) return;
      if (compact) setChapter(target);
      const root = backgroundRoot.current;
      const section = compact ? root : root?.querySelector(`[aria-labelledby="${target}-title"]`);
      section?.scrollIntoView({ behavior: "instant", block: "start" });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [compact]);
  return <div ref={backgroundRoot} id="handbook" className={"studio-background" + (compact ? " studio-background--compact" : "")}>
    {compact && <div role="tablist" className="handbook-tabs" aria-label={t("My background", "我的经历")}>
      {chapters.map((id, index) => <button type="button" key={id} role="tab" aria-controls={"volume-" + id}
        aria-selected={chapter === id} tabIndex={chapter === id ? 0 : -1} onKeyDown={event => navigate(event, index)}
        onClick={() => choose(id)}>{labels[id]}</button>)}
    </div>}
    <section className="handbook-spread background-work" aria-labelledby="work-title" {...panel("work")}>
      <header className="background-heading">
        <HandbookArt subject="controller" />
        <h2 id="work-title" tabIndex={-1}>{t("Work & teaching", "工作与教学")}</h2>
        {compact && <a className="handbook-more" href={href("/experience/#work-title")}>{t("Full background", "查看完整经历")}<span aria-hidden="true">↗</span></a>}
      </header>
      <ol className="background-work__list">
        {background.experience.map((role, index) => {
          const current = role.status === "current";
          const story = role.story;
          return <li className={"background-work__entry" + (current ? " background-work__entry--current" : "")} key={index}>
            <p className="background-work__period">{role.period}</p>
            <article className="background-role"><p className="background-role__organisation">{role.organisation}</p><h3>{role.role}</h3><p className="background-role__summary">{role.summary}</p>
              {!compact && role.scope && <p className="background-role__scope">{role.scope}</p>}
              {!compact && story && <details className="background-role__details" open>
                <summary>{t("Details & outcomes", "工作与成果")}<span aria-hidden="true">+</span></summary>
                <dl className="background-role__story">
                  <div><dt>{t("Context", "背景")}</dt><dd>{story.situation}</dd></div>
                  <div><dt>{t("Task", "任务")}</dt><dd>{story.task}</dd></div>
                  <div><dt>{t("What I did", "我的行动")}</dt><dd>{story.action}</dd></div>
                  <div className="background-role__result"><dt>{t("Outcome", "成果")}</dt><dd>{story.result}{story.evidenceNote && <small>{story.evidenceNote}</small>}</dd></div>
                </dl>
              </details>}
            </article>
          </li>;
        })}
      </ol>
    </section>

    <section className="handbook-spread background-education" aria-labelledby="education-title" {...panel("education")}>
      <header className="background-heading">
        <HandbookArt subject="books" />
        <h2 id="education-title" tabIndex={-1}>{t("Education", "教育背景")}</h2>
        {compact && <a className="handbook-more" href={href("/experience/#education-title")}>{t("Courses & honours", "查看课程与荣誉")}<span aria-hidden="true">↗</span></a>}
      </header>
      <div className="background-education__list">{background.education.map((item, index) => <article key={index}>
        <p className="background-education__period">{item.period}</p>
        <h3>{item.degree}</h3>
        <p className="background-education__institution">{item.institution}</p>
        {item.detail && <p className="background-education__detail">{item.detail}</p>}
        <details open={!compact} className="handbook-syllabus">
          <summary>{item.honours ? t("Courses & honours", "课程与荣誉") : t("Coursework", "专业课程")}<span aria-hidden="true">+</span></summary>
          {item.courseGroups.map(group => <div className="background-education__group" key={group.label}>
            <h4>{group.label}</h4>
            <ul>{group.courses.map(course => <li key={course}>{course}</li>)}</ul>
          </div>)}
          {item.honours && <div className="background-education__group">
            <h4>{t("Honours", "荣誉")}</h4>
            <ul>{item.honours.map(honour => <li key={honour}>{honour}</li>)}</ul>
          </div>}
        </details>
      </article>)}</div>
    </section>

    <aside className="handbook-spread background-community" aria-labelledby="community-title" {...panel("community")}>
      <div className="background-community__intro">
        {(!compact || chapter === "community") && <div className="handbook-postcard">
          <img src="/studio/highland.webp" loading="lazy" decoding="async" width="540" height="360" alt="" />
        </div>}
        <p className="background-community__label">{t("Volunteering", "志愿活动")}</p>
        <h2 id="community-title" tabIndex={-1}>{background.community.distinction}</h2>
        <p className="background-community__recognition">{background.community.recognition}</p>
        <p className="background-community__overview">{background.community.overview}</p>
      </div>
      <div className="background-community__entries">
        {background.community.entries.map(entry => <article className="background-community__entry" key={entry.id} aria-labelledby={`volunteering-${entry.id}`}>
          <p className="background-community__period">{entry.period}</p>
          <h3 id={`volunteering-${entry.id}`}>{entry.title}</h3>
          <p className="background-community__organisation">{entry.organisation}</p>
          <p className="background-community__copy">{entry.description}</p>
          {entry.contribution && <p className="background-community__copy">{entry.contribution}</p>}
          <a className="background-community__source" href={entry.reportUrl} target="_blank" rel="noreferrer" aria-label={`${t("School report (Chinese)", "阅读学院报道")}：${entry.title}`}>{t("School report (Chinese)", "阅读学院报道")}<span aria-hidden="true">↗</span></a>
        </article>)}
      </div>
    </aside>
  </div>;
}
