import { Circuit, Dashboard } from "./StudioCircuit";
import { LastCorner, prepareRace } from "./LastCorner";
import { Garage } from "./Garage";
import { TrackBoard } from "./TrackBoard";
import { progressAt, simulateTurn } from "../lib/track";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { AucklandClock } from "./AucklandClock";
import { WhiteboardExperiment } from "./WhiteboardExperiment";
import { StudioStory } from "./StudioStory";
import { useLanguage } from "../i18n";
import "./studio-home.css";

type StudioSpot = "build" | "think" | "home";

export function StudioHome() {
  const { t, href } = useLanguage();
  const spots: { id: StudioSpot; label: string; title: string; description: string; href: string; link: string }[] = [
    { id: "build", label: t("Game design agent", "游戏策划智能体"), title: t("Inside a design brief", "打开策划案"), description: t("How do you give a trailing driver a way back without taking the lead away from someone else? Explore the design trade-off.", "如何给落后的车手创造反超机会，又不抹掉领先者的优势？看看游戏策划智能体能怎样帮助策划思考这个问题。"), href: "#playground", link: t("Try the mechanics lab", "试试玩法实验台") },
    { id: "think", label: t("On the board", "白板上的想法"), title: t("One rule, many outcomes", "一条规则，千种演化"), description: t("How does a rumour spread when different people react to it differently? For my maths thesis, I modelled those local decisions with a cellular automaton.", "同一条消息，有人转发，有人存疑。这样的个体差异会怎样改变谣言的传播？我在本科论文里用异质元胞自动机研究这个问题。"), href: "/projects/#rumour-propagation", link: t("Explore the model", "查看传播模型") },
    { id: "home", label: t("Auckland time", "奥克兰时钟"), title: t("A window on New Zealand", "从窗外看新西兰"), description: t("One camera, a mountain and a question: is the summit behind a cloud, or has the light just changed?", "固定机位前的雪山被云遮住了，还是仅仅因为光线变了，就让模型做出了不同判断？"), href: "/projects/#peakwindow", link: t("Explore PeakWindow", "探索 PeakWindow") },
  ];
  const titleId = useId();
  const noteId = useId();
  const whiteboardId = useId();
  const [race,setRace]=useState<DOMRect | null>(null);
  function openRace(){
    const display=artRef.current?.querySelector(".studio-hotspot--build");
    if(display)setRace(display.getBoundingClientRect());
  }
  useEffect(()=>{
    if(new URLSearchParams(window.location?.search).get("play")!=="last-corner")return;
    const id=requestAnimationFrame(openRace);
    return ()=>cancelAnimationFrame(id);
  },[]);
  const [garage,setGarage] = useState(false);
  const [paint,setPaint] = useState("#fc8618");
  const [selected, setSelected] = useState<StudioSpot | null>(null);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [light, setLight] = useState<"day" | "gold" | "blue">("day");
  const [visited, setVisited] = useState({ gold: false, blue: false });
  const [picker, setPicker] = useState(false);
  const [track, setTrack] = useState(false);
  const [bend, setBend] = useState(55);
  const [phase, setPhase] = useState<"idle" | "running" | "finished">("idle");
  const [progress, setProgress] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const lightButton = useRef<HTMLButtonElement>(null);
  const lights = { day: t("Daylight", "日光"), gold: t("Golden hour", "暖阳"), blue: t("Blue hour", "蓝调傍晚") };
  const choiceId = useId();
  const trackId = useId();

  function adjust(value: number) {
    setPhase("idle");
    setProgress(0);
    setBend(value);
  }

  function toggleTrack(open: boolean) {
    setSelected(null);
    setPicker(false);
    setTrack(open);
    adjust(55);
    if (!open) requestAnimationFrame(() => start.current?.focus({ preventScroll: true }));
  }

  useEffect(() => {
    if (track) {
      board.current?.querySelector("button")?.focus({ preventScroll: true });
      // A tap on the car can come from the bottom of a partially scrolled phone.
      board.current?.closest(".studio-hero")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [track]);

  useEffect(() => {
    if (phase !== "running") return;
    const { duration } = simulateTurn(bend);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const before = performance.now();
    let raf: number;
    function update(now: number) {
      const elapsed = reduced ? 1 : Math.min(1, (now - before) / duration);
      setProgress(progressAt(elapsed, bend));
      if (elapsed >= 1) setPhase("finished");
      else raf = requestAnimationFrame(update);
    }
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [phase, bend]);
  const artRef = useRef<HTMLDivElement>(null);
  const selectedButtonRef = useRef<HTMLButtonElement | null>(null);
  const whiteboardTriggerRef = useRef<HTMLButtonElement | null>(null);
  const spot = spots.find(item => item.id === selected);

  function moveScene(event: PointerEvent<HTMLDivElement>) {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    artRef.current?.style.setProperty("--scene-x", `${x * 6}px`);
    artRef.current?.style.setProperty("--scene-y", `${y * 4}px`);
  }

  function resetScene() {
    artRef.current?.style.setProperty("--scene-x", "0px");
    artRef.current?.style.setProperty("--scene-y", "0px");
  }

  function closeNote() {
    setSelected(null);
    selectedButtonRef.current?.focus();
  }

  function openWhiteboard(trigger: HTMLButtonElement) {
    whiteboardTriggerRef.current = trigger;
    setSelected(null);
    resetScene();
    setWhiteboardOpen(true);
  }

  return <div className="studio-home">
    <section className={light === "day" ? "studio-hero" : "studio-hero studio-hero--" + (light === "gold" ? "golden" : "blue")}
      id="top" aria-labelledby={titleId} data-racing={track} data-light={light} onKeyDown={event => {
        if (event.key !== "Escape") return;
        if (picker) { setPicker(false); lightButton.current?.focus({ preventScroll: true }); }
        else if (selected) { event.preventDefault(); closeNote(); }
        else if (track) toggleTrack(false);
      }}>
      <div className="studio-intro" hidden={track}>
        <h1 id={titleId} translate="no" lang="en" aria-label="Grant">Grant<span className="studio-name-stop">.</span></h1>
        <p className="studio-role">
          <svg viewBox="0 0 34 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4h12c4 0 6 2 7 7l2 7c1 5-4 6-7 3l-4-4h-8l-4 4c-3 3-8 2-7-3l2-7c1-5 3-7 7-7Z"/>
            <path d="M8 11h6m-3-3v6"/>
            <circle cx="22" cy="12" r="1.45" stroke="none" fill="currentColor"/><circle cx="25.5" cy="9" r="1.45" stroke="none" fill="currentColor"/>
          </svg>
          {t("Game AI Product Management", "游戏 AI 产品管理")}
        </p>
        <p className="studio-intro__copy">{t("I build AI agents for game designers and evaluate frontier models at ", "我在")}<strong>{t("Tencent’s LIGHTSPEED STUDIOS", "腾讯光子工作室群")}</strong>{t(".", "参与研发游戏策划智能体，评测前沿模型在游戏研发中的表现。")}</p>
        <div className="intro-paths">
          <a href={href("/experience/")}>{t("Explore my work", "了解我的工作")}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9h13m-5-5 5 5-5 5"/></svg></a>
          <a href={href("/resume/")}>{t("View résumé", "查看简历")}</a>
        </div>
      </div>
      <div id={trackId} className="room-editor" ref={board} hidden={!track}>
        {track && <TrackBoard bend={bend} phase={phase} progress={progress} onBend={adjust}
          onRun={() => { setProgress(0); setPhase("running"); }}
          onReset={() => adjust(55)} onBack={() => toggleTrack(false)} />}
      </div>
      <div className="studio-scene" onPointerMove={moveScene} onPointerLeave={resetScene}>
        <div className="studio-scene__movement" ref={artRef}>
          <picture className="studio-scene__picture">
            <source type="image/webp" srcSet="/studio/alpine-day-768.webp 768w, /studio/alpine-day-1200.webp 1200w, /studio/alpine-day-1672.webp 1672w" sizes="(max-width: 760px) 162vw, 100vw" />
            <img className="studio-scene__art" src="/studio/alpine-day-1672.webp" width="1672" height="941" fetchPriority="high" decoding="async"
              alt={t("Grant wearing orange headphones at his mountain studio, testing a racing game beside a miniature alpine circuit and a window above the clouds.", "Grant 戴着橙色耳机，在山顶工作室里测试赛车游戏。桌上是微缩盘山赛道，窗外是雪峰与云海。")} />
          </picture>
          {(["gold", "blue"] as const).map(tone => visited[tone] && (
            <img key={tone} className="evening" data-tone={tone} alt="" width="1672" height="941"
              src={`/studio/alpine-${tone}-1672.webp`}
              srcSet={`/studio/alpine-${tone}-768.webp 768w, /studio/alpine-${tone}-1200.webp 1200w, /studio/alpine-${tone}-1672.webp 1672w`}
              sizes="(max-width: 760px) 162vw, 100vw"
              onLoad={event => { event.currentTarget.dataset.ready = "true"; }} />
          ))}
          <svg className="summit-guides" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true" fill="none">
            <g className="peak-finder" transform="translate(1404 195)" stroke="white" strokeWidth="3" strokeLinecap="round">
              <path d="M-62-23v-17q0-6 6-6h18M62-23v-17q0-6-6-6H38M-62 23v17q0 6 6 6h18M62 23v17q0 6-6 6H38"/>
              <path d="M-8 0H8M0-8V8" strokeWidth="2"/>
            </g>
            <path className="route-trace" pathLength="1" d="M1199 454C1206 440 1265 433 1266 424S1228 413 1228 407Q1228 403 1255 400"/>
          </svg>
          <Circuit bend={bend} position={track ? progress : .16} active={track} light={light} paint={paint} onOpen={() => setGarage(true)} />
          {track && <Dashboard bend={bend} progress={progress} />}
          <div className="studio-hotspots" role="group" aria-label={t("Explore my illustrated workspace", "逛逛我的插画工作室")} hidden={track}>
            <button className="lc-play" type="button" aria-haspopup="dialog" onClick={openRace}
              onPointerEnter={()=>void prepareRace().catch(()=>{})}>
              <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true"><path d="M1 2Q1 0 3 1L15 8Q16 9 15 10L3 17Q1 18 1 16Z"/></svg>
              {t("The Last Corner","决胜弯")}<small>3D</small>
            </button>
            <a className="desk-book" href={href("/resume/")} aria-label={t("Read my résumé", "翻开我的简历")}><span>{t("Résumé", "简历")}</span></a>
            <a className="desk-voice" href={href("/projects/#evovox")} aria-label={t("Listen to EvoVox", "试听 EvoVox")}>
              <svg aria-hidden="true" viewBox="0 0 70 35" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
                {[4,10,19,7,28,16,9,3].map((n,i)=><path key={i} d={`M${7+8*i} ${17-n/2}v${n}`} />)}
              </svg>
              <span>EvoVox</span>
            </a>
            {spots.map(item => <button key={item.id} className={`studio-hotspot studio-hotspot--${item.id}`} type="button"
              aria-label={item.id === "think" ? t("Try the whiteboard", "试试白板实验") : item.label}
              aria-haspopup={item.id === "think" ? "dialog" : undefined}
              aria-pressed={item.id === "think" ? whiteboardOpen : selected === item.id}
              aria-expanded={item.id === "think" ? whiteboardOpen : selected === item.id}
              aria-controls={item.id === "think" ? whiteboardId : noteId}
              onClick={event => {
                if (item.id === "think") { openWhiteboard(event.currentTarget); return; }
                selectedButtonRef.current = event.currentTarget;
                setSelected(current => current === item.id ? null : item.id);
              }}>
              {item.id === "think" && <svg className="board-sketch" viewBox="0 0 180 108" aria-hidden="true">
                <path d="M23 85C38 70 28 36 60 26S97 96 126 75Q149 58 154 23" stroke="#385369" strokeWidth="5" strokeLinecap="round" fill="none"/>
                <circle cx="23" cy="85" r="8" fill="#618571"/><circle cx="60" cy="26" r="8" fill="#eb762c"/>
                <circle cx="126" cy="75" r="8" fill="#e6ab3b"/><circle cx="154" cy="23" r="8" fill="#618571"/>
              </svg>}
              <span className="studio-hotspot__label">{item.id === "think" ? t("Try the whiteboard", "试试白板实验") : item.label}</span>
            </button>)}
          </div>
        </div>
      </div>

      <aside className="studio-note" id={noteId} aria-label={t("Workspace detail", "工作室小记")} aria-live="polite" hidden={!spot}>
        {spot && <><button className="studio-note__close" type="button" aria-label={t("Close workspace detail", "关闭工作室小记")} onClick={closeNote}>×</button><h2>{spot.title}</h2>{spot.id === "home" && <AucklandClock />}<p>{spot.description}</p><a href={href(spot.href)} onClick={() => setSelected(null)}>{spot.link}<span aria-hidden="true">↗</span></a></>}
      </aside>

      <div className="lighting" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPicker(false);
      }}>
        <button type="button" className="light-toggle" aria-label={t("Change studio lighting: ", "切换工作室光线：") + lights[light]} ref={lightButton} aria-expanded={picker} aria-controls={choiceId} onClick={() => setPicker(!picker)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
            {light === "blue" ? <path fill="#ffbf42" d="M10 2a10 10 0 1 0 12 13A10 10 0 0 1 10 2" /> :
              <><circle cx="12" cy="12" r="6" fill="#f58b04" /><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" stroke="#e37d07" strokeWidth="2" strokeLinecap="round" /></>}
          </svg>
          {lights[light]}
          <svg width="14" height="9" viewBox="0 0 14 9" aria-hidden="true"><path d="m1 1 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
        </button>
        <div id={choiceId} role="group" aria-label={t("Studio colours", "工作室光线")} hidden={!picker}>
          {(["day", "gold", "blue"] as const).map(key => <button key={key} type="button" data-tone={key} aria-pressed={light === key}
            onClick={() => {
              if (key !== "day") setVisited(previous => ({ ...previous, [key]: true }));
              setLight(key);
              setPicker(false);
              lightButton.current?.focus({ preventScroll: true });
            }}>{lights[key]}</button>)}
        </div>
      </div>
    </section>
    <nav className="room-extras" aria-label={t("In the studio","工作室导览")}>
        <div className="drive-options">
          <button type="button" className="open-garage" aria-haspopup="dialog" onClick={()=>setGarage(true)}>
            <svg viewBox="0 0 30 24" width="28" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m4 11 3-6q1-2 3-2h10q2 0 3 2l3 6M3 10h24q1.5 0 1.5 3v5H1.5v-5q0-3 1.5-3Zm2 9v2h3v-2m14 0v2h3v-2M6 14h2m14 0h2M13 15h4"/>
            </svg>
            {t("3D garage","三维车库")}
          </button>
        <button type="button" className="try-track" ref={start} onClick={() => toggleTrack(true)} aria-controls={trackId} aria-expanded={track}>
          <svg viewBox="0 0 36 25" width="35" height="24" aria-hidden="true">
            <path d="M4 20Q11 2 17 14T32 5" stroke="currentColor" fill="none" strokeWidth="2.2"/>
            <circle cx="4" cy="20" r="3.5" fill="#6d7840"/><circle cx="32" cy="5" r="4" fill="#ee850b"/>
          </svg>
          {t("Bend lab", "弯道实验")}
        </button>
        </div>
      <button className="studio-intro__experiment" type="button" aria-haspopup="dialog" aria-expanded={whiteboardOpen} aria-controls={whiteboardId} onClick={event => openWhiteboard(event.currentTarget)}>
        <svg width="25" height="24" viewBox="0 0 26 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="22" height="15" rx="3"/><path d="m7 22 3-4m9 4-3-4M6 13l4-4 4 3 5-5"/><circle cx="19" cy="7" r="2.4" fill="#ef981e" stroke="none"/>
        </svg>
        {t("Try the whiteboard", "试试白板实验")}
      </button>
    </nav>

    <WhiteboardExperiment id={whiteboardId} open={whiteboardOpen} onClose={() => setWhiteboardOpen(false)} returnFocusRef={whiteboardTriggerRef} />

    {race && <LastCorner paint={paint} light={light} origin={race} onExit={()=>setRace(null)}/>}
    {garage && <Garage paint={paint} light={light} onPaint={setPaint} onExit={()=>setGarage(false)} />}
    <StudioStory />
  </div>;
}
