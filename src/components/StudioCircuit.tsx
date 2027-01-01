import { memo, useMemo, useRef, useState, useEffect } from "react";
import { curveHeight } from "../lib/track";
import { useLanguage } from "../i18n";

import type { FloorState, Lighting } from "../lib/studio3d";

type CircuitProps = { light:Lighting; paint:string; bend: number; position: number; active: boolean; onOpen: () => void };

// Project the board into the foreground strip in the room's native coordinates.
// The far bend passes behind the oak support, then curls across the floor.
function onFloor(t: number, bend: number) {
  return { x: 1375 - 640 * t, y: 898 + 54 * (curveHeight(t, bend) - .5) };
}

const Road = memo(function Road({ bend }: { bend: number }) {
  const points = Array.from({ length: 101 }, (_, i) => onFloor(i / 100, bend));
  // Carry the last sample's slope into a wide turn so the inner kerb stays rounded.
  const exitY = points[100].y + 20 * (points[100].y - points[99].y);
  const d = "M1735 2070 C1665 2170 1780 2530 " +
    points.map(({ x, y }) => x + " " + (y / .35).toFixed(1)).join(" L") +
    " C607 " + exitY / .35 + " 484 2580 440 2910";
  return <svg aria-hidden="true" className="room-track" viewBox="0 0 1672 941" preserveAspectRatio="none">
    <defs>
      <linearGradient id="maple" x1="0" x2="1">
        <stop stopColor="#e9ac64"/><stop offset=".24" stopColor="#ffe0ad"/>
        <stop offset=".52" stopColor="#e9ae68"/><stop offset=".76" stopColor="#ffd597"/>
        <stop offset="1" stopColor="#aa643b"/>
      </linearGradient>
      <linearGradient id="asphalt" x1="0" x2=".85" y1=".8" y2=".15">
        <stop stopColor="#33424c"/><stop offset=".38" stopColor="#696d6c"/>
        <stop offset=".67" stopColor="#454c53"/><stop offset="1" stopColor="#323c47"/>
      </linearGradient>
      <clipPath id="under-desk"><path d="M0 0H1360L1409 870Q1424 890 1492 877Q1507 874 1507 853L1622 831Q1630 827 1628 807L1622 625H1672V941H0Z"/></clipPath>
    </defs>
    <g clipPath="url(#under-desk)" fill="none" strokeLinejoin="round">
      <g transform="scale(1 .35)">
        <path d={d} stroke="#56250e" opacity=".36" strokeWidth="175" transform="translate(0 35)"/>
        <path d={d} stroke="#aa622e" strokeWidth="165" transform="translate(0 24)"/>
        <path d={d} stroke="url(#maple)" strokeWidth="165" transform="translate(0 17)"/>
        <path d={d} stroke="#ffe4b3" strokeWidth="165"/>
        <path d={d} stroke="url(#maple)" strokeWidth="158"/>
        <path d={d} stroke="#ae6937" strokeWidth="130"/>
        <path d={d} stroke="url(#asphalt)" strokeWidth="124"/>
        <path d={d} stroke="#f7e1ae" strokeWidth="7" strokeDasharray="24 25"/>
      </g>
    </g>
  </svg>;
});

function CarView(state:FloorState) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const latest=useRef(state);
  const draw=useRef<() => void>(()=>{});
  const [lost,setLost]=useState(false);
  useEffect(()=>{ latest.current=state; draw.current(); },[state]);
  useEffect(()=>{
    const surface=canvas.current!;
    let gone=false;
    let cleanup:(()=>void)|undefined;
    function fallback(){if(!gone)setLost(true);}
    surface.addEventListener("webglcontextlost",fallback);
    import("../lib/studio3d").then(({mountFloor})=>{
      if(gone)return;
      const model=mountFloor(surface);
      const paint=()=>model.draw(latest.current);
      const observer=new ResizeObserver(paint);
      observer.observe(surface);
      draw.current=paint;
      cleanup=()=>{observer.disconnect();model.dispose();};
      paint();
    }).catch(fallback);
    return ()=>{gone=true;surface.removeEventListener("webglcontextlost",fallback);cleanup?.();};
  },[]);
  return lost ? <span aria-hidden="true" className="chequered">⚑</span> : <canvas className="coupe-body" ref={canvas} aria-hidden="true"/>;
}

export function Circuit({ bend, position, active, onOpen, light, paint }: CircuitProps) {
  const { t } = useLanguage();
  const { x, y } = onFloor(position, bend);
  const angle = Math.atan((y - onFloor(position + .01, bend).y) / 6.4) * 180 / Math.PI;
  return <>
    <Road bend={bend} />
    <button type="button" className="room-car" aria-label={t("Open the 3D garage", "打开三维车库")}
      disabled={active} onClick={onOpen}
      style={{ left: x / 16.72 + "%", top: y / 9.41 + "%", transform: "translate(-50%, -81%) rotate(" + (active ? angle * .35 : 0) + "deg)" }}>
      <CarView {...{position,angle,bend,light,paint}}/>
    </button>
  </>;
}

export function Dashboard({bend, progress}: {bend: number; progress: number}) {
  const path = useMemo(() => Array.from({length: 101}, (_, i) =>
    (10 + i * 1.8) + "," + (20 + 78 * curveHeight(i / 100, bend)).toFixed(2)
  ).join(" "), [bend]);
  return <svg className="room-telemetry" aria-hidden="true" viewBox="0 0 200 118" preserveAspectRatio="none">
    <polyline points={path} fill="none" stroke="#64775a" strokeWidth="14" />
    <polyline points={path} fill="none" stroke="#fff7d8" strokeWidth="1.75" strokeDasharray="5 5" />
    <circle cx={10 + 180 * progress} cy={20 + 78 * curveHeight(progress, bend)} r="7" fill="#ff8119" stroke="white" strokeWidth="2"/>
  </svg>;
}
