import { backgroundZh } from "../data/background.zh";
import { skills, type Project } from "../data/profile";
import { useState } from "react";
import { useLanguage } from "../i18n";
import "./studio-toolkit.css";

// Small, language-independent marks stamped into the tool board.
const marks = [
  "M5 5h14v16H5z M9 3h6v4H9z M8 13l3 3 5-6",
  "M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 3l-4 18",
  "M2 4h20v16H2z M2 9h20 M5 6.5h.1 M8 6.5h.1 M9 9v11",
  "M3 20V4 M3 20h18 M6 15l4-6 4 3 6-8 M16 4h4v4",
  "M14 7l3 3 5-5a7 7 0 0 1-9 9l-7 7a2.8 2.8 0 0 1-4-4l7-7a7 7 0 0 1 9-8z",
];

const focus: Record<string, string[]> = {
  "Research workflows": ["folio"],
  "Evidence review": ["folio"],
  "Model evaluation": ["peakwindow", "learn-to-race", "nz-electricity-forecasting"],
  "Machine learning": ["peakwindow", "learn-to-race", "nz-electricity-forecasting"],
  "Reinforcement learning": ["learn-to-race"],
  "On-device AI": ["folio"],
  "Data analysis": ["learn-to-race", "nz-electricity-forecasting"],
  "Mathematical modelling": ["evovox"],
  Svelte: ["svelte-study-planner"],
};

export function StudioToolkit({ projects }: { projects: Project[] }) {
  const { language, t } = useLanguage();
  const groups = language === "zh" ? backgroundZh.skills : skills;
  const [current, setCurrent] = useState("");
  const matches = (skill: string) => projects.filter(project =>
    focus[skill]?.includes(project.slug) || project.technologies.some(technology => technology.split(" / ").includes(skill)));

  return <section className="studio-toolkit" aria-labelledby="toolkit-title">
    <header className="studio-toolkit__heading">
      <h2 id="toolkit-title">{t("My toolkit", "我的工具箱")}</h2>
      <p>{t("Select an underlined skill to see where I used it.", "点选带下划线的技能，查看对应项目。")}</p>
    </header>
    <div className="studio-toolkit__groups">
      {groups.map((group, index) => <div className="studio-toolkit__group" key={group.category}>
        <h3><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d={marks[index]}/></svg>{group.category}</h3>
        <div>
          <ul>{group.items.map((item, itemIndex) => {
            const skill = skills[index].items[itemIndex];
            return <li key={item}>{matches(skill).length
              ? <button type="button" aria-expanded={skill === current} onClick={() => setCurrent(skill === current ? "" : skill)}>{item}</button>
              : item}</li>;
          })}</ul>
          {skills[index].items.includes(current) && <div className="toolkit-matches">
            {matches(current).map(project => <a key={project.slug} href={`#${project.slug}`} translate="no">{project.title}</a>)}
          </div>}
        </div>
      </div>)}
    </div>
  </section>;
}
