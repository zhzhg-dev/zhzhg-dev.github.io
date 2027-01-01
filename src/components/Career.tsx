import { useEffect, useId, useState } from "react";
import { backgroundZh } from "../data/background.zh";
import { experience } from "../data/profile";
import { useLanguage } from "../i18n";
import { HandbookArt } from "./HandbookArt";
import "./career.css";

type Brief = "racing" | "combat" | "companion";
type Translate = ReturnType<typeof useLanguage>["t"];

// These are original, deterministic examples. No prompts or data leave the browser.
function designBriefs(t: Translate) {
  return {
    racing: {
      name: t("Racing", "赛车"),
      prompt: t("When should the boost recharge?", "什么时候恢复加速？"),
      control: t("Cooldown", "冷却时间"), unit: t("s", "秒"), min: 2, max: 12, step: 1,
      advice: (value: number) => {
        const distance = value * 20;
        const target = value < 5
          ? t("It’s ready before the turn. Try limiting charges to one so players have a reason to wait.", "入弯前就能恢复。试试限制为一格能量，让玩家考虑留到出弯再用。")
          : value <= 7
            ? t("That’s near the exit. Reward a clean turn by letting players boost onto the straight.", "正好接近出弯点。让玩家在直道上加速，奖励精准过弯。")
            : t("That’s past the exit. Add a pickup at the turn if slower drivers need a way back.", "已经错过出弯点。可以在弯道放置补给，让落后的车手有机会追回差距。");
        return t(`At 20 m/s, boost returns after ${distance} m. `, `车速为 20 米/秒时，行驶 ${distance} 米后恢复加速。`) + target;
      },
    },
    combat: {
      name: t("Combat", "战斗"),
      prompt: t("How forgiving should a parry be?", "格挡的容错空间该有多大？"),
      control: t("Parry window", "格挡窗口"), unit: t("ms", "毫秒"), min: 50, max: 350, step: 50,
      advice: (value: number) => {
        const frames = value * 60 / 1000;
        const target = value < 150
          ? t("Keep this for a perfect counter. Give an earlier block a smaller reward.", "把这个窗口留给完美反击，提前防御的玩家也能获得较小收益。")
          : value <= 200
            ? t("Pair the wind-up with an audio cue. Test whether a new player can time the second strike.", "在起手时加入音效提示，测试新玩家能否在第二击时掌握格挡时机。")
            : t("Use this for practice. Try a narrower window for the bonus counterattack.", "这个窗口适合练习模式。触发额外反击时可以收紧判定。");
        return t(`That’s ${frames} frames at 60 fps. `, `在每秒 60 帧下，相当于 ${frames} 帧。`) + target;
      },
    },
    companion: {
      name: t("Companion", "伙伴"),
      prompt: t("How close should the drone stay?", "无人机应该跟多近？"),
      control: t("Follow distance", "跟随距离"), unit: t("m", "米"), min: 1, max: 8, step: 1,
      advice: (value: number) => {
        const target = value <= 2
          ? t("Offset it to the side so it doesn’t block the player’s view.", "让它稍微偏向一侧，避免挡住玩家视野。")
          : value <= 5
            ? t("Hold this gap on open paths. Move closer when the player turns a corner.", "在开阔路段保持这个间距，玩家拐弯时再主动靠近。")
            : t("Let it sprint if it loses sight of the player. Test a tight corridor with two turns.", "失去玩家视野时让它加速追赶。用连续转弯的狭窄走廊测试。");
        return t(`At 5 m/s, the drone trails by ${(value / 5).toFixed(1)} s. `, `以 5 米/秒跟随时，无人机落后 ${(value / 5).toFixed(1)} 秒。`) + target;
      },
    },
  };
}

function GameSketch({ task, value }: { task: Brief; value: number }) {
  const race = task === "racing";
  const fight = task === "combat";
  const sky = useId();
  const [high, low, far, near] = race ? ["#80becf", "#fff0c4", "#91aeb3", "#527f76"]
    : fight ? ["#a392bf", "#ffcb9a", "#957993", "#5a506b"] : ["#5a91be", "#ffefc1", "#709fad", "#326e6e"];
  return <svg className="design-unit__scene" viewBox="0 0 440 138" aria-hidden="true">
    <defs>
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor={high}/><stop offset=".83" stopColor={low}/>
      </linearGradient>
    </defs>
    <path fill={`url(#${sky})`} d="M0 0h440v138H0z"/>
    <circle cx={fight ? 130 : 331} cy="42" r="26" fill="#fff0bd"/>
    <path fill="#fff9e5" opacity=".83" d="M-15 40q7-10 27-9Q28 5 46 23q8-6 19 5l19 1 12 8Zm235 5 13-4 11-1q9-20 26-8 14-4 19 8l23 2 8 4Zm150-27 20-5q8-14 30-1l45 4Z"/>
    <path fill={far} d="m0 61 49-26 48 29 48-46 30 27 9-4 45 30 26-8 42 15 84-48 59 35v58H0Z"/>
    <path fill="#fff4d9" d="m117 45 28-27 30 27 9-4 18 13-20-6-5 7-28-20-2 13-10-10-19 11ZM361 42l20-12 32 19-26-8-6 5-5-6Z"/>
    <path fill={near} d="M0 44q24 28 84 21c32-3 81 28 121 25 68-4 67-40 142-24q43 12 93-22v64H0Z"/>
    {[14, 34, 69, 290, 304, 394, 424].map((x,i) => <g key={x} transform={`translate(${x} 95) scale(${[1.25,.73,.42,.5,.67,.91,1.4][i]})`}>
      <path fill="#273f47" d="M-2 2v-12h-12l7-12h-4l7-12h-4l8-17 9 17H5l8 12H8l7 12H2V2Z"/>
      <path fill={near} d="M0-49v37h-11l7-11h-4l7-12h-4z"/>
    </g>)}
    <path fill={race ? "#526270" : "#486252"} d="M0 94h440v44H0z"/>
    <path stroke="#efd491" strokeWidth="4" d="M0 94h440M0 132h440"/>
    {race ? <>
      <path d="M0 116h440" stroke="#fff5cb" strokeWidth="2" strokeDasharray="16 10"/>
      <path fill="#ffbc56" stroke="#3d4954" strokeWidth="2" d="M205 94V63h37l8 9-8 9h-37"/>
      <path d="m214 67 5 5-5 5m11-10 5 5-5 5" stroke="#334657" strokeWidth="3" fill="none"/>
      <g transform={`translate(${24 + value * 31} 111)`}>
        <ellipse rx="37" ry="6" fill="#192f40" opacity=".55"/>
        <path d="M-28-12h-13m9 5h-24m18-14h-14" stroke="#fff5d5" strokeWidth="2.5" strokeLinecap="round"/>
        <g stroke="#263648" strokeWidth="2" strokeLinejoin="round">
          <path fill="#ef7651" d="M-31-7v-10l9-1 8-11h21l13 12 10 3 3 9h-62Z"/>
          <path fill="#ace4e5" d="m-16-18 5-8H5l10 9Z"/>
          <path d="M0-27v9"/>
          <path fill="#fff0ba" d="M24-13h7l1 4h-8Z"/>
          {[-18,19].map(x => <g key={x}><circle cx={x} cy="-5" r="7" fill="#202e3d"/><circle cx={x} cy="-5" r="3" fill="#e3e9d1" stroke="none"/></g>)}
        </g>
        <path d="M-7-12h17" stroke="#fff2c4" strokeWidth="3"/>
      </g>
    </> : <>
      <path d="m0 101 31 17 7-7 8 7m332-12 20 9 42-8" stroke={near} strokeWidth="6" fill="none"/>
      <g transform={`translate(${fight ? 177 : 318} 106)`} stroke="#182f43" strokeWidth="2.2" strokeLinejoin="round">
        <ellipse rx="31" ry="6" fill="#173241" opacity=".5"/>
        <path fill="#546a87" d="M-12 0v-18h22V0H3v-10h-8V0Z"/>
        <path fill="#feaa39" d="m-13-11 2-18H8l6 18Z"/>
        <path fill="#fb8051" d="m3-23-23-8-14 4-7 8 16-1 8-4Z"/>
        <rect x="-15" y="-51" width="34" height="27" rx="11" fill="#ffeabe"/>
        <rect x="-4" y="-45" width="23" height="14" rx="6" fill="#213849"/>
        <path d="M4-40v4m8-4v4" stroke="#9becf0" strokeWidth="3"/>
      </g>
      {fight ? <>
        <path d="M221 46q36 27 0 62" fill="none" stroke="#d1fdff" strokeWidth="6" strokeLinecap="round"/>
        <path d="M221 46q36 27 0 62" fill="none" stroke="#60d7f7" strokeWidth="17" opacity=".42"/>
        <path d="M349 77h-50" stroke="#fdd1a5" strokeWidth="2" strokeDasharray="5 5"/>
        <path d="m260 77 13-6h31l9 6-9 6h-31Z" fill="#ffc160" stroke="#542e47" strokeWidth="2"/>
        <path d="M220 120h-70m70 0h70" stroke="#302f49" strokeWidth="7" strokeLinecap="round"/>
        <path d={`M${220 - value / 5} 120h${value * .4}`} stroke="#83e7ec" strokeWidth="7" strokeLinecap="round"/>
        <path d="M220 114v12" stroke="#fff9e8" strokeWidth="3"/>
      </> : <g transform={`translate(${318 - value * 32} 46)`}>
        <path d={`M0 13v57h${value * 32}v-6`} stroke="#fff6bd" strokeWidth="2" strokeDasharray="4 3" fill="none"/>
        <g stroke="#233647" strokeWidth="2.5">
          <path d="M-24 2h48m-42 0v-8m36 0v-8m-44 0h16m20 0h16"/>
          <rect x="-13" y="-7" width="26" height="17" rx="8" fill="#fff1d2"/>
          <circle cx="4" cy="1" r="5" fill="#50a5cc"/>
        </g>
      </g>}
    </>}
  </svg>;
}

export function DesignPlayground() {
  const { t } = useLanguage();
  const [task, setTask] = useState<Brief>("racing");
  const [settings, setSettings] = useState({ racing: 6, combat: 150, companion: 3 });
  const choices = designBriefs(t);
  const brief = choices[task];
  const value = settings[task];
  const unit = value + " " + brief.unit;
  const title = t("Game mechanics lab", "玩法实验台");
  return <div className="design-unit" role="group" aria-label={title}>
    <div className="design-unit__head">
      <strong>{title}</strong>
      <span aria-hidden="true" />
    </div>
    <div className="design-unit__case">
      <div className="design-unit__modes" role="group" aria-label={t("Choose a design task", "选择策划任务")}>
        {(["racing", "combat", "companion"] as const).map(id =>
          <button type="button" key={id} onClick={() => setTask(id)} aria-pressed={id === task}>{choices[id].name}</button>
        )}
      </div>
      <GameSketch task={task} value={value} />
      <div className="design-unit__controls">
        <p>{brief.prompt}</p>
        <label>
          <span>{brief.control}</span>
          <input type="range" min={brief.min} max={brief.max} step={brief.step} value={value}
            aria-valuetext={unit} onChange={event => {
              const next = event.currentTarget.valueAsNumber;
              setSettings(current => ({ ...current, [task]: next }));
            }} />
          <b aria-hidden="true">{unit}</b>
        </label>
        <div className="design-unit__reply" aria-live="polite" aria-atomic="true">
          <svg width="33" height="33" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#203951" strokeWidth="2">
            <path d="M16 5v5M3 15v6m26-6v6" strokeLinecap="round"/>
            <circle cx="16" cy="4" r="2.5" fill="#f5b450"/>
            <rect x="5" y="9" width="22" height="18" rx="7" fill="#ffe0a0"/>
            <rect x="8" y="13" width="16" height="10" rx="5" fill="#203951"/>
            <path stroke="#fcfbef" d="M13 16v4m6-4v4"/>
          </svg>
          <p>{brief.advice(value)}</p>
        </div>
      </div>
    </div>
    <p className="design-unit__note">{t("Independent interactive example using preset rules.", "独立制作的互动示例，基于预设规则运行。")}</p>
  </div>;
}

function DesignScenario() {
  const { t } = useLanguage();
  return <div className="career-story" id="contributions">
    <div className="career-example">
      <p className="scenario-label">{t("Design exercise · A fictional racing game", "假想策划案例 · 赛车游戏")}</p>
      <h2>{t("What makes a comeback feel earned?", "怎样让逆转靠实力？")}</h2>
      <p>{t("A last-lap comeback is thrilling. A hidden speed bonus can make the leader feel cheated. How could a design agent help resolve that tension?", "最后一圈反超很刺激，可如果靠的是系统暗中提速，领先者还会觉得公平吗？试着和策划智能体一起拆解这个问题。")}</p>
      <div className="career-story__list">
        <div>
          <h3>{t("Start with the game’s design principles", "回到项目的设计初衷")}</h3>
          <p>{t("Ask the agent to trace an earlier decision through the design documents. If the game rewards clean cornering, that skill should also drive the comeback.", "让智能体从设计文档中找到团队当初为什么强调过弯技巧。如果精准操控是比赛的核心，反超机制也应该奖励这种能力。")}</p>
        </div>
        <div>
          <h3>{t("Compare the choices other games make", "拆解同类游戏的追赶机制")}</h3>
          <p>{t("Compare a hidden speed bonus with a boost earned on corner exit. Both close the gap. Only one gives the driver a move to master.", "对比两种思路：给落后者隐性提速，或让车手在精准出弯时获得加速。两者都能缩小差距，后者却给了玩家一个值得练习的动作。")}</p>
        </div>
        <div>
          <h3>{t("Make the idea visible", "把想法变成可评审的提案")}</h3>
          <p>{t("Sketch the racing line and the boost cue with the agent. Put the rule and the visual concept side by side so the team can decide what to prototype.", "借助智能体生成弯道路线与加速提示的概念图，配上触发规则。策划、美术和程序可以对着同一份提案，讨论下一步要验证的玩法。")}</p>
        </div>
      </div>
    </div>
    <div id="playground" tabIndex={-1}><DesignPlayground /></div>
  </div>;
}

function NewsroomPrint() {
  return <svg viewBox="0 0 200 158" stroke="#233d51" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden="true">
    <g transform="rotate(6 100 86)">
      <path d="M65 136v10H44v-10m91 0v10h21v-10" fill="#986b4b"/>
      <path d="M53 15l39 30 38-36"/>
      <circle cx="53" cy="15" r="4" fill="#e8ab43"/><circle cx="130" cy="9" r="4" fill="#e8ab43"/>
      <rect x="24" y="43" width="156" height="96" rx="14" fill="#aa6e46"/>
      <rect x="20" y="39" width="156" height="96" rx="14" fill="#fac569"/>
      <rect x="31" y="50" width="102" height="74" rx="16" fill="#547d8e"/>
      <rect x="36" y="55" width="92" height="64" rx="13" fill="#9acac4"/>
      <path d="M43 73q-1-10 9-10h12" stroke="#fbffe9"/>
      <path d="M70 96c-14-14 16-32 34-17 19 16-6 29-19 18-11-10 12-13 10-5" stroke="#335263" strokeWidth="8"/>
      <path d="M68 94c-14-14 16-32 34-17 19 16-6 29-19 18-11-10 12-13 10-5" stroke="#ecfff0" strokeWidth="4" strokeDasharray="1 6"/>
      <circle cx="154" cy="67" r="10" fill="#efe4c9"/><circle cx="154" cy="94" r="10" fill="#fb9168"/>
      <path d="m150 71 8-8m-8 27 8 8m-12 15h16m-16 7h16"/>
    </g>
  </svg>;
}

export function Career() {
  const { t, language } = useLanguage();
  const [current, teaching, newsroom] = language === "zh" ? backgroundZh.experience : experience;
  useEffect(() => {
    // The browser may try to resolve a deep link before React mounts its target.
    const id = window.location.hash.slice(1);
    if (!["game-design-agent", "model-evaluation", "playground"].includes(id)) return;
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  return <section className="career" id="top" aria-labelledby="work-title">
    <article id="tencent" className="career-now">
      <div className="career-intro">
        <div className="career-heading">
          <p className="career-company">{current.organisation}</p>
          <h1 id="work-title">{t("Game AI at Tencent", "游戏 AI 产品与评测")}</h1>
          <p className="career-role">{current.role}</p>
          <p className="career-date">{current.period}</p>
        </div>
        <a className="career-pad" href="#playground"
          onPointerMove={event => {
            if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const link = event.currentTarget;
            const box = link.getBoundingClientRect();
            link.style.setProperty("--tilt-y", ((event.clientX - box.left) / box.width - .5) * 20 + "deg");
            link.style.setProperty("--tilt-x", (.5 - (event.clientY - box.top) / box.height) * 16 + "deg");
          }}
          onPointerLeave={event => {
            event.currentTarget.style.removeProperty("--tilt-x");
            event.currentTarget.style.removeProperty("--tilt-y");
          }}>
          <img src="/studio/design-pad.svg" alt="" width="420" height="260" draggable="false" />
          <span>{t("Try the mechanics lab", "试试玩法实验台")} <span aria-hidden="true">↓</span></span>
        </a>
        <div className="career-product">
          <p className="career-thesis">{t("Where can AI change how a game is made?", "AI 能改变游戏研发的哪一步？")}</p>
          <p className="career-description">{t(
            "At LIGHTSPEED STUDIOS, I help build an agent that gives game designers access to years of studio knowledge. I also evaluate frontier models to identify where AI is ready for use in game development.",
            "在腾讯光子工作室群，我参与研发游戏策划智能体，把团队多年积累的设计经验带进新玩法的构思过程。我也评测前沿模型，为研发团队判断何时引入 AI、如何选择模型提供依据。"
          )}</p>
        </div>
      </div>
      <div className="career-focus">
        <section id="game-design-agent" tabIndex={-1} aria-labelledby="agent-title">
          <h2 id="agent-title">{t("Game Design Agent", "游戏策划智能体")}</h2>
          <p className="career-description">{t(
            "Why was this mechanic redesigned? The agent uses the studio’s knowledge engine to trace decisions across design documents and draws on competitive research to show how other games solve the same problem.",
            "一项玩法几经迭代，当初为什么这样设计？智能体依托光子自研的知识引擎，从历版策划案中追溯设计取舍，再结合竞品研究，对比不同游戏如何解决同一个难题。"
          )}</p>
          <p className="career-description">{t(
            "In the same workspace, designers can develop a new mechanic within the rules of their game, pair it with concept art and bring an illustrated proposal to a design review.",
            "策划可以在同一工作空间里，结合项目的世界观和玩法规则推演新机制，生成配套概念图，让策划、美术和程序围绕同一份图文提案讨论原型。"
          )}</p>
        </section>
        <section id="model-evaluation" tabIndex={-1} aria-labelledby="evaluation-title">
          <h2 id="evaluation-title">{t("Frontier Model Evaluation", "前沿模型评测")}</h2>
          <p className="career-description">{t(
            "A model can describe a combat clip. Can it tell which hit interrupted an attack? It can generate C++ in isolation. Will that code respect the interfaces of an existing Unreal Engine project?",
            "模型能描述一段战斗录像，能否判断是哪次命中打断了技能？能写出一段 C++，放进已有的虚幻引擎项目，还能遵守原有的接口约束吗？"
          )}</p>
          <p className="career-description">{t(
            "I compare benchmark scores with performance on game development tasks, examining where models fail in multimodal reasoning and code generation. That evidence helps the team weigh reliability against inference cost, choose a model to trial and decide where human review matters most.",
            "我将基准成绩与模型在游戏研发任务中的表现对照，分析多模态推理和代码生成的失败案例。结合推理成本，团队可以判断哪款模型适合先在哪个环节试用，哪里仍需人工把关。"
          )}</p>
        </section>
      </div>
      <DesignScenario />
    </article>
    <div className="career-earlier">
      <h2>{t("Before Tencent", "此前的职业经历")}</h2>
      {[teaching, newsroom].map((job, index) => {
        const story = job.story;
        return <article id={index === 0 ? "teaching" : "newsroom"} key={job.role}>
          <div className="career-print" aria-hidden="true">
            {index === 0 ? <HandbookArt subject="books" /> : <NewsroomPrint />}
          </div>
          <div>
            <p className="career-date">{job.period}</p>
            <h3>{job.role}</h3>
            <p className="career-employer">{job.organisation}</p>
          </div>
          <div className="career-summary">
            <p>{job.summary}</p>
            {story && <details>
              <summary>{index === 0 ? t("How I taught debugging", "我的调试教学方法") : t("Behind the story", "从采访到成片")}</summary>
              <p>{story.action}</p>
            </details>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
