import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useLanguage } from "../i18n";
import { defaults, type Rules } from "../lib/lastCorner";
import type { Lighting } from "../lib/studio3d";
import type { mountRace, RaceView } from "../lib/raceEngine";
import "./last-corner.css";

type Props={origin:DOMRect;paint:string;light:Lighting;onExit:()=>void};
export const prepareRace=()=>import("../lib/raceEngine");
export function LastCorner({origin,paint,light,onExit}:Props){
  const {t}=useLanguage();
  const canvas=useRef<HTMLCanvasElement>(null);
  const modal=useRef<HTMLDialogElement>(null);
  const engine=useRef<ReturnType<typeof mountRace>|null>(null);
  const drag=useRef({x:0,y:0});
  const [state,setState]=useState<RaceView>();
  const [failed,setFailed]=useState(false);
  const [draft,setDraft]=useState<Rules>(defaults);
  const title=t("The Last Corner","决胜弯");

  useEffect(()=>{
    const dialog=modal.current!,screen=canvas.current!;
    let cancelled=false;
    dialog.showModal();
    function lost(){
      engine.current?.dispose();
      engine.current=null;
      setFailed(true);
    }
    screen.addEventListener("webglcontextlost",lost);
    prepareRace().then(({mountRace})=>{
      if(cancelled)return;
      engine.current=mountRace(screen,paint,light,setState,origin,matchMedia("(prefers-reduced-motion: reduce)").matches);
    }).catch(()=>{if(!cancelled)lost()});
    return ()=>{
      cancelled=true;
      screen.removeEventListener("webglcontextlost",lost);
      engine.current?.dispose();
      engine.current=null;
      dialog.close();
    };
  },[origin,paint,light]);
  const s=failed?undefined:state;
  const intro=s?.phase==="intro";
  const racing=s?.phase==="start"||s?.phase==="race";
  const delta=s?.previous?s.finish-s.previous:0;
  const ready=s&&s.charge>=1&&!s.cooling;
  const launch=(copy:boolean)=>engine.current?.start(draft,copy);
  const control=(k:"drift"|"boost")=>{
    const release=()=>engine.current?.hold(k,false);
    return {
      onPointerDown:(e:PointerEvent<HTMLButtonElement>)=>{
        e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);engine.current?.hold(k,true);
      },
      onPointerUp:release,onLostPointerCapture:release,onPointerCancel:release,
      onContextMenu:(e:PointerEvent<HTMLButtonElement>)=>e.preventDefault(),
    };
  };
  const ranges = [
    ["cooldown",t("Boost cooldown","氮气冷却"),2,8],
    ["drift",t("Drift charge","漂移充能"),0,100],
    ["catchup",t("Catch-up assist","追赶辅助"),0,100],
    ["bends",t("Corner sharpness","弯道急缓"),0,100],
  ] as const;
  return <dialog ref={modal} className="lc" aria-label={title} data-mode={s?.phase||"load"}
    onCancel={e=>{e.preventDefault();onExit()}}>
    <canvas ref={canvas} className="lc-view" data-orbit={s?.paused} aria-label={t("A 3D race from Grant’s desk to the alpine circuit","从 Grant 的书桌驶向山间赛道的三维赛车")}
      onPointerDown={e=>{
        if(!s?.paused)return;
        e.currentTarget.setPointerCapture(e.pointerId); drag.current={x:e.clientX,y:e.clientY};
      }}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
        engine.current?.orbit(e.clientX-drag.current.x,e.clientY-drag.current.y);
        drag.current={x:e.clientX,y:e.clientY};
      }}
    />
    <div className="lc-tools">
      {racing&&!s.paused&&<button onClick={()=>engine.current?.switchView()}>{s.overview?t("Chase","跟车"):t("Overhead","俯视")}</button>}
      {(intro||racing)&&<button className="lc-pause" onClick={()=>engine.current?.pause()}>
        {s.paused?t("Resume","继续"):intro?t("Inspect 3D","暂停看 3D"):t("Pause","暂停")}</button>}
      <button className="lc-close" aria-label={t("Leave the race","退出比赛")} onClick={onExit}>×</button>
    </div>
    {!s&&<div className="lc-message" role="status">{failed?
      t("3D unavailable. Enable WebGL 2 or try another browser.","三维场景加载失败，请启用 WebGL 2 或换一个浏览器。"):
      t("Building the alpine circuit…","正在搭建山间赛道…")}</div>}
    {s?.paused&&<div className="lc-hint">{t("Drag to orbit","拖动画面，环绕看车")}</div>}
    {intro&&<div className="lc-film">
      {s.paused?<><button onClick={()=>engine.current?.seek(2.68)}>{t("Portal","穿屏")}</button>
        <input type="range" min="0" max={s.duration} step=".01" aria-label={t("Shot time","镜头时间")}
          value={s.tick} onChange={e=>engine.current?.seek(+e.target.value)}/>
        <button onClick={()=>engine.current?.seek(6.58)}>{t("Jump","腾空")}</button></>:
        <b>{title}</b>}
      <button className="lc-skip" onClick={()=>engine.current?.show(false)}>{t("Skip","跳过")} →</button>
    </div>}
    {s?.phase==="ready"&&<>
      <div className="lc-heading"><small>GRANT’S ALPINE CIRCUIT &nbsp; / &nbsp; 167 M</small><h2>{title}</h2></div>
      <div className="lc-grid">
        <p>{t("Auto-drive. Hold drift in turns, release and boost when full.","自动行驶。弯道按住漂移，能量满后松手加速。")}</p>
        <div><button className="lc-intro" onClick={()=>engine.current?.show(true)}>{t("Watch intro","观看穿屏")}</button>
          <button className="lc-go" onClick={()=>launch(false)}>{t("Start race","开始比赛")} →</button></div>
      </div>
    </>}
    {racing&&!s.paused&&<>
      <div className="lc-speed"><strong>{s.speed}</strong> KM/H <span>{s.time.toFixed(2)} s</span></div>
      <div className="lc-position"><i style={{left:s.progress*100+"%"}}/><i style={{left:s.opponent*100+"%"}}/></div>
      {s.phase==="start"&&<b className="lc-count">{Math.ceil(s.tick/.75)}</b>}
      {s.replay||s.finish?<div className="lc-message">{s.finish?t("Across the line!","冲线！"):t("Replaying your inputs","正在复现上局操作")}</div>:
        <div className="lc-controls">
          <button className="lc-drift" data-lit={s.turning} aria-pressed={s.drift} {...control("drift")}>
            {t("Drift","漂移")}<kbd>Space</kbd>
          </button>
          <div className="lc-meter">
            <b>{s.thrust?t("Boosting","加速中"):s.turning?t("Hold drift","按住漂移"):ready?t("Boost now","现在加速"):s.cooling?s.cooling.toFixed(1)+" s":Math.floor(s.charge*100)+"%"}</b>
            <span><i style={{width:s.charge*100+"%"}}/></span>
          </div>
          <button className="lc-boost" data-lit={ready} {...control("boost")}>{t("Boost","氮气")}<kbd>Shift</kbd></button>
        </div>}
    </>}
    {s?.phase==="finish"&&<section className="lc-results">
      <small>{title} &nbsp; / &nbsp; {s.replay?t("Input replay","操作回放"):t("Race result","比赛结果")}</small>
      <h2>{s.finish<s.rival?t("You win!","你赢了！"):s.finish===s.rival?t("Dead heat","平局"):t("Second place","第二名")}</h2>
      <div className="lc-times"><b>{t("You","你")} {s.finish.toFixed(3)} s</b><span>{t("Rival","对手")} {s.rival.toFixed(3)} s</span></div>
      {s.previous&&<p>{t("Previous","上一局")} {s.previous.toFixed(3)} s · {delta>0?"+":""}{delta.toFixed(3)} s</p>}
      <fieldset><legend>{t("Tune the next race","调整下一局")}</legend>
        {ranges.map(([k,label,min,max])=><label key={k}>{label}
          <input type="range" min={min} max={max} step={k==="cooldown"?1:5} value={draft[k]}
            onChange={e=>setDraft({...draft,[k]:+e.target.value})}/>
          <output>{draft[k]}{k==="cooldown"?" s":"%"}</output>
        </label>)}
        <label>{t("Rival style","对手风格")}
          <select value={draft.rival} onChange={e=>setDraft({...draft,rival:e.target.value as Rules["rival"]})}>
            <option value="smart">{t("Tactical","策略型")}</option>
            <option value="calm">{t("Cautious","保守型")}</option>
            <option value="bold">{t("Aggressive","激进型")}</option>
          </select>
        </label>
      </fieldset>
      <p>{t("Cyan ghost = last run’s distance. Replay uses the same inputs under your new rules.","青色幽灵车按上局里程行驶。复现操作会用新规则重跑上一局的按键。")}</p>
      <div className="lc-actions"><button onClick={()=>launch(true)}>{t("Replay inputs","复现操作")}</button>
        <button className="lc-go" onClick={()=>launch(false)}>{t("Race again","再跑一局")} →</button></div>
      <div className="lc-actions lc-reset"><button onClick={()=>setDraft(defaults)}>{t("Default rules","恢复默认规则")}</button>
        <button onClick={()=>engine.current?.show(true)}>{t("Watch intro","重看穿屏")}</button></div>
    </section>}
  </dialog>;
}
