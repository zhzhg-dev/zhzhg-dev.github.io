import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Controls, Lighting, Telemetry, RaceMode } from "../lib/studio3d";
import { newLap, type Pedal } from "../lib/slot";
import { useLanguage } from "../i18n";
import "./garage.css";

type Props = {paint:string; light:Lighting; onPaint:(color:string)=>void; onExit:()=>void};
export function Garage({paint,light,onExit,onPaint}:Props){
  const {t}=useLanguage();
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const [status,setStatus]=useState<"starting"|"ready"|"unavailable">("starting");
  const [snapshot,report]=useState<Telemetry>({...newLap(),ahead:17,lapLength:1});
  const [settings,setSettings]=useState<Controls>({
    mode:"garage", angle:1.01,pitch:.36,steer:.24,paint,pedal:"coast",reset:0,paused:false,light,
  });
  const control=useRef({...settings});
  const draw=useRef<()=>void>(()=>{});
  const drag=useRef<{x:number;y:number;angle:number;pitch:number}|null>(null);
  const garage=settings.mode==="garage";
  function change(next:Partial<Controls>){
    Object.assign(control.current,next);
    setSettings({...control.current});
    draw.current();
  }
  function switchMode(mode:RaceMode){
    change({mode,pedal:"coast",paused:false});
  }
  useEffect(()=>{
    const box=dialog.current!;
    const surface=canvas.current!;
    const controls=control.current;
    let ended=false;
    let dispose:(()=>void)|undefined;
    const before=document.activeElement;
    box.showModal();
    function stop(){
      change({pedal:"coast",paused:true});
      drag.current=null;
    }
    function failed(){
      if(!ended)setStatus("unavailable");
    }
    import("../lib/studio3d").then(({mountTable})=>{
      if(ended)return;
      const stage=mountTable(surface,controls,report);
      dispose=stage.dispose;
      draw.current=stage.draw;
      setStatus("ready");
    }).catch(failed);
    surface.addEventListener("webglcontextlost",failed);
    window.addEventListener("blur",stop);
    document.addEventListener("visibilitychange",stop);
    return ()=>{
      ended=true;
      window.removeEventListener("blur",stop);
      document.removeEventListener("visibilitychange",stop);
      surface.removeEventListener("webglcontextlost",failed);
      dispose?.();
      box.close();
      if(before instanceof HTMLElement)before.focus({preventScroll:true});
    };
  },[]);
  const paints=[
    ["#fc8618",t("Tangerine","柑橘橙")],["#428070",t("Pine","松石绿")],
    ["#54a9e0",t("Sky","晴空蓝")],["#d24d3f",t("Cherry","樱桃红")],
  ];
  const pedals:Record<string,Pedal>={ArrowUp:"gas",ArrowDown:"brake",w:"gas",s:"brake"};
  function pedal(value:Pedal){
    if(!snapshot.complete)change({pedal:value,paused:false});
  }
  function hold(e:PointerEvent<HTMLButtonElement>,value:Pedal){
    e.currentTarget.setPointerCapture(e.pointerId);
    pedal(value);
  }
  const turn=(d:number)=>change({angle:settings.angle+d});
  const atLimit=snapshot.speed>snapshot.ahead;
  return <dialog ref={dialog} className="garage" aria-labelledby="garage-title"
    onCancel={e=>{e.preventDefault();onExit();}}
    onClick={e=>{if(e.target===dialog.current)onExit();}}
    onKeyDown={e=>{
      if(garage || !pedals[e.key])return;
      e.preventDefault();
      if(!e.repeat)pedal(pedals[e.key]);
    }}
    onKeyUp={e=>{if(!garage && pedals[e.key]===settings.pedal)pedal("coast");}}>
    <div className="garage-shell">
      <div className="garage-bar">
        <h2 id="garage-title">{t("Grant’s garage","Grant 的车库")}</h2>
        {status==="ready" && <div className="garage-mode">
          <button aria-pressed={garage} onClick={()=>switchMode("garage")}>{t("Garage","看车")}</button>
          <button aria-pressed={!garage} onClick={()=>switchMode(window.matchMedia("(prefers-reduced-motion: reduce)").matches?"map":"follow")}>{t("Time trial","计时赛")}</button>
        </div>}
        <button className="garage-close" aria-label={t("Close garage","关闭车库")} onClick={onExit}>×</button>
      </div>
      <div className="garage-stage" data-mode={settings.mode} data-light={light}>
        <canvas ref={canvas} role="img" aria-label={garage?t("3D rally coupe on a turntable","转台上的三维拉力赛车"):t("A slot car racing round a miniature circuit","微缩赛道上的轨道赛车")}
          onPointerDown={e=>{
            if(!garage)return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current={x:e.clientX,y:e.clientY,angle:settings.angle,pitch:settings.pitch};
          }}
          onPointerMove={e=>{
            const start=drag.current;
            if(!start||!garage)return;
            change({angle:start.angle-(e.clientX-start.x)*.011,pitch:Math.max(.11,Math.min(1.35,start.pitch+(e.clientY-start.y)*.008))});
          }} onLostPointerCapture={()=>{drag.current=null;}}/>
        {status!=="ready"?<p className="garage-message" role="status">{status==="starting"?t("Building the model…","正在组装模型…"):t("The garage needs WebGL 2. You can still try the bend experiment in the studio.","车库需要 WebGL 2。你仍可以回到工作室体验弯道实验。")}</p>:
        garage?<div className="turn-controls">
          <button onClick={()=>turn(-Math.PI/6)} aria-label={t("Rotate left","向左旋转")}>↶</button>
          <span>{t("Drag to rotate","拖动旋转")}</span>
          <button onClick={()=>turn(Math.PI/6)} aria-label={t("Rotate right","向右旋转")}>↷</button>
        </div>:<>
          <div className="garage-time"><b>{snapshot.time.toFixed(2)} s</b> <span>{Math.round(snapshot.speed*3.6)} km/h</span></div>
          <button className="garage-camera" onClick={()=>switchMode(settings.mode==="map"?"follow":"map")}>{settings.mode==="map"?t("Chase cam","跟车视角"):t("Overhead","俯视视角")}</button>
          <progress value={snapshot.distance} max={snapshot.lapLength} aria-label={t("Lap progress","单圈进度")} />
          {(snapshot.complete||settings.paused)&&<div className="garage-message" role="status">
            <b>{snapshot.complete?t("Lap complete","完成一圈"):t("Paused","已暂停")}</b>
            {snapshot.complete&&<p>{snapshot.time.toFixed(2)} s · {t("Slides: ","打滑次数：")}{snapshot.slips}</p>}
            <button onClick={()=>change({reset:settings.reset+Number(snapshot.complete),pedal:"coast",paused:false})}>{snapshot.complete?t("New lap","再来一圈"):t("Resume","继续")}</button>
          </div>}
        </>}
      </div>
      {status==="ready" && (garage?<div className="garage-bottom">
        <div className="car-colours" role="group" aria-label={t("Paint","车漆")}>
          {paints.map(([color,label])=><button key={color} style={{background:color}} aria-label={label} aria-pressed={paint===color} onClick={()=>{onPaint(color);change({paint:color});}}/>)}
        </div>
        <label>{t("Front wheels","前轮转向")}<input type="range" min={-45} max={45} step="1" value={Math.round(-settings.steer*100)} onChange={e=>change({steer:-e.target.valueAsNumber/100})}/></label>
        <button className="garage-play" onClick={()=>switchMode(window.matchMedia("(prefers-reduced-motion: reduce)").matches?"map":"follow")}>{t("Take a lap","上赛道")} ↗</button>
      </div>:<div className="garage-bottom garage-pedals">
        <p><strong>{snapshot.sliding?t("Sliding!","打滑！"):atLimit?t("Ease off","松油门"):t("Slot car","轨道赛车")}</strong>
        {t("Auto-steer. Hold ↑ for gas, ↓ to brake before bends.","自动转向。按住 ↑ 加速，入弯前按 ↓ 刹车。")}</p>
        <button className="garage-reset" onClick={()=>change({pedal:"coast",paused:false,reset:settings.reset+1})} aria-label={t("Restart lap","重新开始")}>↺</button>
        {(["brake","gas"] as const).map(value=><button className={"pedal-"+value} key={value} aria-pressed={settings.pedal===value}
          disabled={snapshot.complete} onPointerDown={e=>hold(e,value)}
          onLostPointerCapture={()=>{if(control.current.pedal===value)pedal("coast");}}
          onKeyDown={e=>{if(e.key===" "||e.key==="Enter")pedal(value);}}
          onKeyUp={e=>{if(e.key===" "||e.key==="Enter")pedal("coast");}}
          onBlur={()=>{if(control.current.pedal===value)pedal("coast");}}
        >{value==="gas"?t("Gas ↑","油门 ↑"):t("Brake ↓","刹车 ↓")}</button>)}
      </div>)}
    </div>
  </dialog>;
}
