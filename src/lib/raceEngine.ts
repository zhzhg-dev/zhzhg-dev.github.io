import { buildStage } from "./raceStage";
import { INTRO } from "./escapeSet";
import { defaults, newRun, STEP, stepRun, type Driver, type Rules } from "./lastCorner";
import type { Lighting } from "./studio3d";

type Phase = "intro" | "ready" | "start" | "race" | "finish";
type Tape = { controls: number[]; frames: Driver[]; finish: number; bends:number };
export type RaceView = {
  phase:Phase; paused:boolean; overview:boolean; replay:boolean; tick:number; duration:number;
  time:number; speed:number; charge:number; cooling:number; thrust:boolean; turning:boolean; drift:boolean;
  progress:number; opponent:number; finish:number; rival:number; previous?:number; projected:boolean;
};

export function mountRace(canvas:HTMLCanvasElement, paint:string, light:Lighting,
    report:(s:RaceView)=>void, origin:DOMRect, reduced:boolean) {
  const stage=buildStage(canvas,light,paint);
  let phase:Phase=reduced?"ready":"intro", paused=false, overview=false, replay=false;
  let tick=0, counter=0, acc=0, raf=0, stamp=0, lastReport=-Infinity;
  let run=newRun(), rules=defaults, previous:Tape|undefined;
  let tape:Tape={controls:[],frames:[],finish:0,bends:rules.bends};
  const keys=new Set<string>();
  let orbit=0,tilt=0,slow=0;
  let tap=false;
  const active=()=>!paused && (phase==="intro"||phase==="race"||phase==="start");
  const curve=(d:number)=>stage.sample(d).curvature;
  const steer=()=>keys.has("Space")||keys.has("drift");
  const thrust=()=>keys.has("boost")||keys.has("ShiftLeft")||keys.has("ShiftRight")||keys.has("ArrowUp");

  function publish(){
    const p=run.player, r=run.rival;
    report({phase,paused,overview,replay,tick:phase==="start"?counter:tick,duration:INTRO,
      time:p.finish||run.time,speed:Math.round(p.speed*3.6),charge:p.boost,cooling:p.cooling,
      thrust:p.nitro>0,turning:Math.abs(curve(p.distance))>.04,
      drift:replay?!!(tape.controls.at(-1)!&1):steer(),
      progress:p.distance/stage.length,opponent:r.distance/stage.length,finish:p.finish,rival:r.finish,
      previous:previous?.finish,projected:!!previous&&previous.bends!==rules.bends});
  }
  function draw(){
    if(phase==="intro")stage.intro(tick,orbit,tilt);
    else stage.race(run,phase==="race"?previous?.frames[tape.frames.length-1]:undefined,orbit,tilt,overview);
  }
  function render(){
    draw();publish();
    if(active()&&!raf)raf=requestAnimationFrame(frame);
  }
  function drive(){
    const i=tape.controls.length;
    const mask=replay?(previous?.controls[i]??0):(Number(steer())+2*Number(tap||thrust()));
    tap=false;
    stepRun(run,rules,stage.length,curve,!!(mask&1),!!(mask&2));
    tape.controls.push(mask);
    tape.frames.push({...run.player});
    if(run.done){
      phase="finish"; tape.finish=run.player.finish;
      keys.clear();
    }
  }
  function frame(now:number) {
    raf=0;
    if(!active())return;
    const dt=stamp?Math.min(.2,Math.max(0,(now-stamp)/1000)):0;
    if(dt>.039)slow++;else slow=Math.max(0,slow-1);
    if(slow>=14){stage.lowerResolution();slow=0}
    stamp=now;
    if(phase==="intro"){
      tick=Math.min(INTRO,tick+dt);
      if(tick>=INTRO)phase="ready";
    }else if(phase==="start"){
      counter-=dt;
      if(counter<=0)phase="race";
    }else {
      acc+=dt;
      while(acc>=STEP&&!run.done){drive();acc-=STEP}
    }
    draw();
    if(now-lastReport>48||!active()){publish();lastReport=now}
    if(active())raf=requestAnimationFrame(frame);
  }
  function reset(){
    orbit=tilt=stamp=acc=0;
    paused=false;
    tap=false;
    keys.clear();
  }
  function start(next:Rules,copy=false){
    if(run.done)previous=tape;
    rules={...next};
    stage.changeLayout(rules.bends);
    tape={controls:[],frames:[],finish:0,bends:rules.bends};
    run=newRun(); replay=copy&&!!previous;
    reset();phase="start";counter=2.25;render();
  }
  function show(intro:boolean){
    reset();
    run=newRun(); phase=intro?"intro":"ready";tick=0;overview=false;replay=false;
    render();
  }
  function pause(){
    if(phase==="finish"||phase==="ready")return;
    paused=!paused;tap=false;
    keys.clear();
    stamp=orbit=tilt=0;
    render();
  }
  function suspend(){if(active())pause();keys.clear()}
  function press(e:KeyboardEvent) {
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==="KeyP"&&!e.repeat){pause();return}
    if((phase!=="race"&&phase!=="start")||paused||replay)return;
    if(["Space","ArrowUp","ShiftLeft","ShiftRight"].includes(e.code)){
      e.preventDefault();keys.add(e.code);if(e.code!=="Space")tap=true;
    }
  }
  const up=(e:KeyboardEvent)=>keys.delete(e.code);
  const hidden=()=>{if(document.hidden)suspend()};
  const resize=()=>{if(!active())draw()};
  window.addEventListener("keydown",press);
  window.addEventListener("keyup",up);
  window.addEventListener("blur",suspend);
  window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",hidden);
  render();
  if(!reduced && origin.width && origin.top<innerHeight&&origin.bottom>0){
    // Register the projected monitor face with its illustrated counterpart
    // before easing the live WebGL view out over the rest of the room.
    const cx=origin.left+origin.width/2-innerWidth/2;
    const cy=origin.top+origin.height/2-innerHeight/2;
    const ratio=Math.max(origin.width/innerWidth,origin.height/innerHeight);
    const scale=Math.max(ratio,origin.height/stage.displayHeight());
    const dx=Math.max(0,(innerWidth-origin.width/scale)/2);
    const dy=Math.max(0,(innerHeight-origin.height/scale)/2);
    canvas.animate([{
      clipPath:"inset("+dy+"px "+dx+"px round 18px)",
      transform:"translate("+cx+"px,"+cy+"px) rotate(2deg) scale("+scale+")"
    },{clipPath:"inset(0px 0px round 0px)",transform:"translate(0px,0px) rotate(0deg) scale(1)"}],
      {duration:950,easing:"cubic-bezier(.56,0,.18,1)"});
  }

  return {
    start,show,pause,
    switchView(){overview=!overview;render()},
    hold(key:"drift"|"boost",down:boolean){
      if(down&&!paused){keys.add(key);if(key==="boost")tap=true}
      else keys.delete(key);
    },
    seek(t:number){
      if(phase!=="intro")return;
      paused=true;tick=Math.min(INTRO,Math.max(0,t));render();
    },
    orbit(x:number,y:number){
      if(!paused)return;
      orbit+=x*.009;tilt=Math.max(-1.1,Math.min(1.1,tilt+y*.006));draw();
    },
    dispose(){
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown",press);
      window.removeEventListener("keyup",up);
      window.removeEventListener("blur",suspend);
      window.removeEventListener("resize",resize);
      document.removeEventListener("visibilitychange",hidden);
      stage.dispose();
    },
  };
}
