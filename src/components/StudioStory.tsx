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
        <p className="studio-byline"><img src="/studio/alpine-portrait.webp" alt="" loading="lazy" width="52" height="52" />Tencent<br/>LIGHTSPEED STUDIOS</p>
        <h2 id="agent-heading">{t("Game AI in practice", "游戏 AI 产品与评测")}</h2>
        <h3><a className="read-case" href={href("/experience/#game-design-agent")}>{t("Game Design Agent", "游戏策划智能体")} <span aria-hidden="true">↗</span></a></h3>
        <p>{t("I helped build an agent that lets designers trace why a mechanic changed, study alternatives in other games and turn a new idea into an illustrated pitch.", "我参与研发的智能体能帮策划追溯历版方案的设计初衷，拆解同类游戏的机制，再把新玩法整理成可供团队评审的图文提案。")}</p>
        <h3><a className="read-case" href={href("/experience/#model-evaluation")}>{t("Frontier Model Evaluation", "前沿模型评测")} <span aria-hidden="true">↗</span></a></h3>
        <p>{t("Can a model read a fight scene or write code that fits an existing game? I compare results on development tasks with benchmark scores and inference costs to guide model selection.", "读懂战斗画面、为已有项目编写代码，哪些模型真正胜任？我结合游戏研发任务中的表现、基准成绩和推理成本，为团队选型提供依据。")}</p>
      </div>
      <div id="playground"><DesignPlayground /></div>
    </section>
    <section id="questions" className="research-shelf" aria-labelledby="research-heading">
      <div className="research-row"><h2 id="research-heading">{t("Selected research", "精选研究项目")}</h2>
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
