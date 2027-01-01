import { useEffect } from "react";
import { community, education, type Education } from "../data/profile";
import { backgroundZh } from "../data/background.zh";
import { useLanguage } from "../i18n";
import "./campus.css";

function DegreePage({ school }: { school: Education }) {
  const { t, href, language } = useLanguage();
  return <article className="campus-leaf">
    <p className="campus-date">{school.period}</p>
    <h3>{school.institution}</h3>
    <p className="campus-degree">{school.degree}</p>
    {school.detail && <p className="campus-thesis">
      {t("Ranked second in my cohort by comprehensive assessment.", "本科综合测评专业第 2 名。")}{" "}
      <a href={href("/projects/#rumour-propagation")}>
        {t("Thesis: modelling rumour spread with heterogeneous cellular automata", "毕业论文：基于异质元胞自动机的谣言传播模型")}
      </a>
    </p>}
    <details>
      <summary>{t("Coursework", "所学课程")} <span aria-hidden="true" /></summary>
      <dl>{school.courseGroups.map(group => <div key={group.label}>
        <dt>{group.label}</dt>
        <dd>{group.courses.join(language === "zh" ? "、" : ", ")}</dd>
      </div>)}</dl>
    </details>
  </article>;
}

// Three enamel pins, each drawn around a different academic distinction.
function Pin({ index }: { index: number }) {
  return <span className="campus-pin" aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="currentColor">
      {index === 0 && <>
        <path d="M3 19 24 9l21 10-21 10L3 19Zm9 7 12 6 12-6v7c-8 7-16 7-24 0Z"/>
        <path d="M41 19v13" stroke="currentColor" strokeWidth="2.4"/><circle cx="41" cy="33" r="2.2"/>
      </>}
      {index === 1 && <path d="m24 5 5.4 12.7 13.8 1.2-10.4 9.2 3.1 13.5L24 34.4l-11.9 7.2 3.1-13.5-10.4-9.2 13.8-1.2Z"/>}
      {index === 2 && <path d="M11 37 21 11h6l10 26h-6.4l-1.9-5.6h-9.5L17.4 37H11Zm9.9-10.6H27L24 17Z" fillRule="evenodd"/>}
    </svg>
  </span>;
}

export function Campus() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!["education-title", "honours", "community-title", "leadership"].includes(id)) return;
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  const { t, language } = useLanguage();
  const schools: Education[] = language === "zh" ? backgroundZh.education : education;
  const field = language === "zh" ? backgroundZh.community : community;
  return <div className="campus-album" id="top">
    <section className="campus-cover" aria-labelledby="campus-heading">
      <div>
        <h1 id="campus-heading">{t("Campus & honours", "校园与荣誉")}</h1>
        <p>{t(
          "I ranked second in my major in the undergraduate comprehensive assessment and earned Outstanding Graduate honours. I also spent two summers volunteering in western Sichuan, where our maths outreach team won national recognition.",
          "本科综合测评专业第 2 名，获优秀毕业生称号。连续两个暑假，我随数学学院赴川西开展志愿服务，所在的红原科普团队获国家级优秀团队表彰。",
        )}</p>
        <nav aria-label={t("On this page", "本页导航")}>
          <a href="#education-title">{t("Education", "教育背景")}</a>
          <a href="#honours">{t("Honours", "荣誉")}</a>
          <a href="#community-title">{t("Volunteering", "志愿活动")}</a>
          <a href="#leadership">{t("Leadership", "学生工作")}</a>
        </nav>
      </div>
      <a href="#community-title" className="campus-postcard">
        <img src="/studio/highland.webp" width="1050" height="700" alt="" />
        <span>{t("Two summers in Sichuan", "在川西的两个夏天")} <span aria-hidden="true">↓</span></span>
        <svg viewBox="0 0 150 82" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M1 28q10 6 23 0t23 0t23 0M1 39q10 6 23 0t23 0t23 0M1 50q10 6 23 0t23 0t23 0"/>
          <circle cx="106" cy="41" r="37"/><circle cx="106" cy="41" r="32" strokeDasharray="3 2"/>
          <path d="m79 49 16-20 14 19m-7-10 11-13 18 24m-43-10 7-2 5 2m6-5 6 1 4-4 5 3M83 51h45m-38 6h32"/>
          <circle cx="101" cy="23" r="4"/>
        </svg>
      </a>
    </section>

    <section className="campus-study" aria-labelledby="education-title">
      <h2 id="education-title" tabIndex={-1}>{t("Education", "教育背景")}</h2>
      <div className="campus-spread">
        {schools.map(school => <DegreePage key={school.degree} school={school} />)}
      </div>
    </section>

    <section className="campus-honours" id="honours" tabIndex={-1} aria-labelledby="campus-awards">
      <div>
        <h2 id="campus-awards">{t("Undergraduate honours", "本科荣誉")}</h2>
        <ul>{schools[1].honours?.map((award, index) => <li key={award}>
          <Pin index={index} />{award}
        </li>)}</ul>
      </div>
      <img src="/studio/study-notebook-v1.webp" width="760" height="512" loading="lazy" alt=""/>
    </section>

    <section className="campus-field" aria-labelledby="community-title">
      <div className="campus-field-intro">
        <p>{t("Volunteering", "志愿活动")}</p>
        <h2 id="community-title" tabIndex={-1}>{field.distinction}</h2>
        <p>{t(
          "Our Gesanghua outreach team from Southwest Minzu University received a national award for the 2022 summer programme in Hongyuan.",
          "2022 年，西南民族大学数学学院「格桑花」宣讲团凭借在红原县开展的科普活动，获全国大中专学生志愿者暑期社会实践优秀团队称号。",
        )}</p>
        <p>{field.overview}</p>
      </div>
      <div className="campus-reports">
        {field.entries.map(entry => <article key={entry.id} id={entry.id}>
          <p className="campus-date">{entry.period}</p>
          <h3>{entry.title}</h3>
          <p>{entry.description}</p>
          <a href={entry.reportUrl} target="_blank" rel="noopener noreferrer">
            {entry.id === "hongyuan" ? t("Read my Hongyuan report", "阅读我撰写的红原报道") : t("Read the Xiangcheng report", "阅读学院乡城报道")}
            <span aria-hidden="true"> ↗</span>
          </a>
        </article>)}
      </div>
    </section>

    <section className="campus-leadership" id="leadership" tabIndex={-1} aria-labelledby="campus-editor">
      <svg viewBox="0 0 64 64" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" aria-hidden="true">
        <path d="M12 14h35v31a6 6 0 0 0 6 6H19a7 7 0 0 1-7-7V14ZM47 24h10v21a6 6 0 0 1-6 6M20 23h18M20 32h5m7 0h6M20 40h5m7 0h6"/>
      </svg>
      <div>
        <h2 id="campus-editor">{t("Head of Communications, Student Union", "学生会宣传部负责人")}</h2>
        <p>{t(
          "I led communications for the School of Mathematics Student Union at Southwest Minzu University. After taking part in every activity in Hongyuan, I wrote the school’s feature on bringing mathematics to pastoral communities.",
          "我负责西南民族大学数学学院学生会的活动宣传与新闻报道。2022 年，我全程参与红原科普实践，撰写了学院官网关于数学科普走进高原牧区的专题报道。",
        )}</p>
      </div>
    </section>
  </div>;
}
