import { useState } from "react";
import { useLanguage } from "../i18n";
import "./studio-about.css";

// The two points below are reported team measurements, not the garage simulation.
function TrackSample(){
  const {t}=useLanguage();
  const [many,setMany]=useState(true);
  const result=many?.75:.16;
  const line="M62 43 C25 42 13 80 38 100 C71 127 122 66 153 74 S202 133 241 111 S265 27 219 26 C182 26 167 52 138 51 S90 44 62 43 Z";
  return <div className="track-sample">
    <div role="group" aria-label={t("Training pool size","训练赛道数")}>
      <button aria-pressed={!many} onClick={()=>setMany(false)}>{t("1 track","1 条赛道")}</button>
      <button aria-pressed={many} onClick={()=>setMany(true)}>{t("100 tracks","100 条赛道")}</button>
    </div>
    <svg viewBox="0 0 300 152" aria-hidden="true">
      <path d={line} fill="none" stroke="#a8ba8a" strokeWidth="22" opacity=".33"/>
      <path d={line} fill="none" stroke="#ffb555" strokeWidth="22" pathLength="1" strokeDasharray="1" strokeDashoffset={1-result}/>
      <path d={line} fill="none" stroke="#fffcdd" strokeWidth="1.8" strokeDasharray="5 5"/>
      <path d="M62 56V15h18l-4 6 4 6H62" stroke="#fff9df" strokeWidth="2.5" fill="#ffeea1"/>
    </svg>
    <output>{result.toFixed(2)} <span>{t("of a lap","圈")}</span></output>
    <p>{t("Mean lap progress on unseen synthetic tracks in simulation. Team results, Grid A · SAC.","仿真中在未见过的合成赛道上平均行驶的圈数。团队结果，Grid A · SAC。")}</p>
  </div>;
}

function Passage(){
  const {t}=useLanguage();
  const [open,setOpen]=useState(false);
  return <div className="passage">
    <div className="passage-card">
      <span>{t("Example note","笔记示例")}</span>
      <p>{t("With more training tracks, the agent got further.","训练赛道增加后，智能体跑得更远了。")}</p>
      <button aria-expanded={open} onClick={()=>setOpen(!open)}>
        {open?t("Close source","收起出处"):t("Trace this claim","追溯这句话")} {open?"−":"↘"}
      </button>
    </div>
    <div className="passage-result" aria-live="polite">
      {open&&<><b>L2R · Grid A · SAC</b><p>{t("On unseen synthetic tracks, mean progress rose from 0.16 to 0.75 laps as the training pool grew from 1 to 100 tracks.","训练集从 1 条增至 100 条赛道后，在未见合成赛道上，平均进度从 0.16 圈升至 0.75 圈。")}</p></>}
    </div>
  </div>;
}

export function StudioAbout(){
  const {t,href}=useLanguage();
  const [topic,select]=useState(0);
  return <div className="studio-about-display">
    <section className="studio-about" id="studio-about" aria-labelledby="studio-about-title">
      <figure className="grant-portrait">
        <img src="/studio/portrait.webp" width="740" height="740" loading="lazy" decoding="async"
          alt={t("An illustration of Grant with headphones and an orange gamepad.","插画中的 Grant 戴着耳机，举着橙色手柄。")}/>
        <figcaption translate="no">Grant<span>.</span></figcaption>
        <svg viewBox="0 0 132 68" fill="none" stroke="#566642" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true">
          <path d="M5 48q20 9 46-1t41-4q-32 10-67 14m55-36q20-3 21-17-1 16 22 17-22 1-23 16 0-15-20-16Z"/>
        </svg>
      </figure>
      <div className="grant-bio">
        <h2 id="studio-about-title">{t("A little about me.","关于我。")}</h2>
        <p>{t("I came to computing through mathematics. Now I work on game AI and study for a Master of Information Technology at the University of Auckland.","我从数学走进计算机领域。现在，我一边做游戏 AI，一边在奥克兰大学攻读信息技术硕士。")}</p>
        <p>{t("In COMPSCI 111 labs, I’d sit beside a student and change one line of code with them. What happens now? I still ask that question when I’m testing a game agent.","做 COMPSCI 111 助教时，我常坐到学生身边，和他们一起改一行代码，然后问：“这次发生了什么？”现在测试游戏智能体时，我还是爱问这个问题。")}</p>
        <a href={href("/experience/")}>{t("Open my work history","翻开我的经历手册")} <span aria-hidden="true">↗</span></a>
      </div>
    </section>

    <section className="studio-now" id="questions" aria-labelledby="studio-now-title">
      <div className="notes-head">
        <h2 id="studio-now-title">{t("What I’m exploring.","最近在探索。")}</h2>
        <div role="group" aria-label={t("Choose a question","选择一个问题")}>
          <button aria-pressed={topic===0} onClick={()=>select(0)}>{t("Racing AI","赛车 AI")}</button>
          <button aria-pressed={topic===1} onClick={()=>select(1)}>{t("Research tools","研究工具")}</button>
        </div>
      </div>
      <div className="notes-desk">
        <article hidden={topic!==0}>
          <div className="note-copy">
            <p>{t("L2R / University research","L2R / 课程研究")}</p>
            <h3>{t("How far can it drive on a new track?","换条赛道，还能开多远？")}</h3>
            <p>{t("We trained racing agents and tested them on unfamiliar tracks in simulation. I ran 10 SAC training runs, about 20 million environment steps in total.","我们训练赛车智能体，再到陌生的仿真赛道上测试。我负责了 10 次 SAC 训练，合计约 2,000 万个环境步。")}</p>
            <a href={href("/projects/#learn-to-race")}>{t("Read the L2R study","看 L2R 实验")} ↗</a>
          </div>
          <TrackSample/>
        </article>
        <article hidden={topic!==1}>
          <div className="note-copy">
            <p>{t("Folio / Personal project","Folio / 个人项目")}</p>
            <h3>{t("Can I trace this claim?","这句话的依据在哪？")}</h3>
            <p>{t("In Folio, a citation takes me back to the passage and version I read. ExplainLab lets me check an idea another way: change one input and watch the result.","在 Folio 里，即使资料更新，引用仍能带我回到当时读的那段原文。ExplainLab 则让人亲手改一个输入，观察结果怎么变。")}</p>
            <a href={href("/projects/#folio")}>{t("Inside Folio","看看 Folio")} ↗</a>
            <a href={href("/projects/#explainlab")}>{t("Explore ExplainLab","看看 ExplainLab")} ↗</a>
          </div>
          <Passage/>
        </article>
      </div>
    </section>
  </div>;
}
