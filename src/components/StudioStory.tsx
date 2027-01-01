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
        <h2 id="agent-heading">{t("Game Design Agent", "游戏策划智能体")}</h2>
        <p>{t("At Tencent’s LIGHTSPEED STUDIOS, I helped build an AI agent that brings a studio’s collective knowledge into the creative process. Game designers can explore how other games solve a problem, revisit their own team’s design decisions and turn a new idea into an illustrated pitch.", "在腾讯光子，我参与研发了游戏策划智能体。它将团队积累的项目知识、竞品研究与多模态创作融入同一套策划流程。策划可以从一个玩法构想出发，追溯设计初衷、拆解同类游戏的机制，再把新想法变成团队可以共同推敲的图文提案。")}</p>
        <a className="read-case" href={href("/experience/#tencent")}>{t("Explore the game design workflow", "了解智能体如何辅助游戏设计")}</a>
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
