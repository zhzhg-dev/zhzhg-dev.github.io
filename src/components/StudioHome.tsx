import { Circuit, Dashboard } from "./StudioCircuit";
import { Garage } from "./Garage";
import { TrackBoard } from "./TrackBoard";
import { progressAt, simulateTurn } from "../lib/track";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { AucklandClock } from "./AucklandClock";
import { WhiteboardExperiment } from "./WhiteboardExperiment";
import { StudioAbout } from "./StudioAbout";
import { useLanguage } from "../i18n";
import "./studio-home.css";

type StudioSpot = "build" | "think" | "home";

export function StudioHome() {
  const { t, href } = useLanguage();
  const spots: { id: StudioSpot; label: string; title: string; description: string; href: string; link: string }[] = [
    { id: "build", label: t("At the screen", "屏幕里的项目"), title: t("From an idea to something useful.", "让想法成为能用的东西。"), description: t("I build research tools, systems experiments, and forecasting projects. AI is most interesting to me when I can put it to the test.", "我做研究工具、系统实验和预测项目。对我来说，AI 最有趣的地方，是把它放进真实的问题里，看看它到底能做到什么。"), href: "/projects/", link: t("Explore my projects", "看看我的项目") },
    { id: "think", label: t("On the board", "白板上的想法"), title: t("A little mathematical curiosity.", "一点数学上的好奇心。"), description: t("My background is in Information and Computational Science. I like understanding the assumptions behind a model, not just the answer it gives.", "我的本科专业是信息与计算科学。我喜欢弄清楚模型背后的假设，而不只是拿到一个答案。"), href: "/#education-title", link: t("My background", "我的学习背景") },
    { id: "home", label: t("Auckland time", "奥克兰时钟"), title: t("Auckland, New Zealand.", "新西兰，奥克兰。"), description: t("This is home while I work in game AI and study at the University of Auckland.", "我在这座城市做游戏 AI，也在奥克兰大学读书。"), href: "/#studio-about", link: t("A little more about me", "再了解我一点") },
  ];
  const titleId = useId();
  const noteId = useId();
  const whiteboardId = useId();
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
        <p className="studio-welcome">{t("Hi, make yourself at home.", "嗨，欢迎来我的小工作室。")}</p>
        <h1 id={titleId} translate="no" lang="en" aria-label="Grant">Grant<span className="studio-name-stop">.</span></h1>
        <p className="studio-role">{t("Game AI Product Management", "游戏 AI 产品管理")}</p>
        <p className="studio-intro__copy">{t("I test how AI plays and build tools for game developers.", "我研究 AI 怎么玩游戏，也为游戏开发者做工具。")}</p>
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
      </div>
      <div id={trackId} className="room-editor" ref={board} hidden={!track}>
        {track && <TrackBoard bend={bend} phase={phase} progress={progress} onBend={adjust}
          onRun={() => { setProgress(0); setPhase("running"); }}
          onReset={() => adjust(55)} onBack={() => toggleTrack(false)} />}
      </div>
      <div className="studio-scene" onPointerMove={moveScene} onPointerLeave={resetScene}>
        <div className="studio-scene__movement" ref={artRef}>
          <picture className="studio-scene__picture">
            <source type="image/webp" srcSet="/studio/room-day-768.webp 768w, /studio/room-day-1200.webp 1200w, /studio/room-day-1672.webp 1672w" sizes="(max-width: 760px) 162vw, 100vw" />
            <img className="studio-scene__art" src="/studio/room-day-1672.webp" width="1672" height="941" fetchPriority="high" decoding="async"
              alt={t("Grant in a green sweater at his studio desk, with a miniature track and an arched window overlooking the harbour.", "Grant 穿着绿毛衣坐在工作室桌前，地上有一段微型赛道，拱窗外是海湾。")} />
          </picture>
          {(["gold", "blue"] as const).map(tone => visited[tone] && (
            <img key={tone} className="evening" data-tone={tone} alt="" width="1672" height="941"
              src={`/studio/room-${tone}-1672.webp`}
              srcSet={`/studio/room-${tone}-768.webp 768w, /studio/room-${tone}-1200.webp 1200w, /studio/room-${tone}-1672.webp 1672w`}
              sizes="(max-width: 760px) 162vw, 100vw"
              onLoad={event => { event.currentTarget.dataset.ready = "true"; }} />
          ))}
          <Circuit bend={bend} position={track ? progress : .16} active={track} light={light} paint={paint} onOpen={() => setGarage(true)} />
          {track && <Dashboard bend={bend} progress={progress} />}
          <div className="studio-hotspots" role="group" aria-label={t("Explore my illustrated workspace", "逛逛我的插画工作室")} hidden={track}>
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
                <path d="M16 85Q49 -14 87 49T163 26" stroke="#878c4d" strokeWidth="3" fill="none"/>
                <circle cx="16" cy="85" r="8" fill="#919853"/><circle cx="62" cy="21" r="8" fill="#ef7921"/>
                <circle cx="122" cy="80" r="8" fill="#f9b633"/><circle cx="163" cy="26" r="8" fill="#989c50"/>
              </svg>}
              <span className="studio-hotspot__label">{item.id === "think" ? t("Try the whiteboard", "试试白板实验") : item.label}</span>
            </button>)}
          </div>
        </div>
      </div>

      <aside className="studio-note" id={noteId} aria-label={t("Workspace detail", "工作室小记")} aria-live="polite" hidden={!spot}>
        {spot && <><button className="studio-note__close" type="button" aria-label={t("Close workspace detail", "关闭工作室小记")} onClick={closeNote}>×</button><h2>{spot.title}</h2>{spot.id === "home" && <AucklandClock />}<p>{spot.description}</p><a href={href(spot.href)}>{spot.link}<span aria-hidden="true">↗</span></a></>}
      </aside>

      <div className="lighting" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPicker(false);
      }}>
        <button type="button" className="light-toggle" ref={lightButton} aria-expanded={picker} aria-controls={choiceId} onClick={() => setPicker(!picker)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
            {light === "blue" ? <path fill="#ffbf42" d="M10 2a10 10 0 1 0 12 13A10 10 0 0 1 10 2" /> :
              <><circle cx="12" cy="12" r="6" fill="#f58b04" /><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" stroke="#e37d07" strokeWidth="2" strokeLinecap="round" /></>}
          </svg>
          {lights[light]}
          <svg width="14" height="9" viewBox="0 0 14 9" aria-hidden="true"><path d="m1 1 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
        </button>
        <div id={choiceId} role="group" aria-label={t("Studio colours", "工作室光线")} hidden={!picker}>
          {(["day", "gold", "blue"] as const).map(key => <button key={key} type="button" aria-pressed={light === key}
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
      <a href="#studio-about">{t("About me", "关于我")} ↓</a>
      <a href="#questions">{t("Explorations", "探索笔记")} ↓</a>
      <a href="#handbook">{t("Background", "经历手册")} ↓</a>
      <button className="studio-intro__experiment" type="button" aria-haspopup="dialog" aria-expanded={whiteboardOpen} aria-controls={whiteboardId} onClick={event => openWhiteboard(event.currentTarget)}>
        {t("Try the whiteboard", "试试白板实验")}
      </button>
    </nav>

    <WhiteboardExperiment id={whiteboardId} open={whiteboardOpen} onClose={() => setWhiteboardOpen(false)} returnFocusRef={whiteboardTriggerRef} />

    {garage && <Garage paint={paint} light={light} onPaint={setPaint} onExit={()=>setGarage(false)} />}
    <StudioAbout />
  </div>;
}
