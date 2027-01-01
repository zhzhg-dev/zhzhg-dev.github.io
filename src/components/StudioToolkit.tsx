import { backgroundZh } from "../data/background.zh";
import { skills } from "../data/profile";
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

export function StudioToolkit() {
  const { language, t } = useLanguage();
  const groups = language === "zh" ? backgroundZh.skills : skills;

  return <section className="studio-toolkit" aria-labelledby="toolkit-title">
    <header className="studio-toolkit__heading">
      <h2 id="toolkit-title">{t("My toolkit", "我的工具箱")}</h2>
      <p>{t("For turning a question into something you can try.", "把一个问题，变成可以动手试的东西。")}</p>
    </header>
    <div className="studio-toolkit__groups">
      {groups.map((group, index) => <div className="studio-toolkit__group" key={group.category}>
        <h3><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d={marks[index]}/></svg>{group.category}</h3>
        <ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul>
      </div>)}
    </div>
  </section>;
}
