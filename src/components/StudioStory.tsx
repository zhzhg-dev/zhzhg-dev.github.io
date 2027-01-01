import { useLanguage } from "../i18n";
import { DesignPlayground } from "./Career";

export function StudioStory() {
  const { href, t } = useLanguage();
  const shelf = [
    { name: "EvoVox", slug: "evovox", art: "evovox.svg", subject: t("Mechanical speech", "仿生机械发声"),
      question: t("What does a voice sound like when you build it from air and moving parts?", "从气流和机械结构出发，能模拟出怎样的人声？") },
    { name: "L2R", slug: "learn-to-race", art: "autonomous-racing.webp", subject: t("Reinforcement learning", "强化学习"),
      question: t("Can a racing agent handle a corner it has never seen before?", "赛车智能体能跑过从未见过的弯道吗？") },
    { name: "PeakWindow", slug: "peakwindow", art: "peakwindow.svg", subject: t("Computer vision", "计算机视觉"),
      question: t("Did the model learn the mountain, or the way the camera compresses it?", "模型认出的是雪山，还是相机留下的压缩痕迹？") },
  ];
  return <>
    <section id="studio-about" className="agent-feature" aria-labelledby="agent-heading">
      <div className="agent-lead">
        <p className="studio-byline"><img src="/studio/portrait.webp" alt="" loading="lazy" width="52" height="52" />Tencent<br/>LIGHTSPEED STUDIOS</p>
        <h2 id="agent-heading">{t("What should a designer ask first?", "策划的第一个问题。")}</h2>
        <p>{t("Before a designer types a word, what should an agent offer? At Tencent, I designed the first three questions, defined how the agent responds and created the onboarding cards. The team adopted all three designs.", "策划还没打出第一个字，智能体该先展示什么？在腾讯光子，我独立设计了三个开场问题、智能体的角色与回答方式，以及新手引导卡片。三项方案都被团队采纳。")}</p>
        <a className="read-case" href={href("/experience/#contributions")}>{t("Read my Tencent case study", "查看腾讯工作案例")}</a>
      </div>
      <div id="playground"><DesignPlayground /></div>
    </section>
    <section id="questions" className="research-shelf" aria-labelledby="research-heading">
      <div className="research-row"><h2 id="research-heading">{t("After hours.", "工作之外的实验。")}</h2>
        <a className="read-case" href={href("/projects/")}>{t("All projects", "全部项目")}</a>
      </div>
      <div className="research-strip">{shelf.map(item=><a key={item.slug} href={href("/projects/#"+item.slug)}>
        <div className="research-sleeve">
          <img src={"/projects/"+item.art} loading="lazy" alt="" width="640" height="360" />
          <span>{item.subject}</span>
        </div>
        <h3 translate="no">{item.name}</h3><p>{item.question}</p>
      </a>)}</div>
    </section>
  </>;
}
