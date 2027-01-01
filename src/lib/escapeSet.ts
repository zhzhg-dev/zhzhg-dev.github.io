import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { portalStudio } from "./portalStudio";
import type { Lighting } from "./studio3d";

export const PORTAL = 2.55;
export const JUMP = 5.62;
export const LAND = 7.28;
export const INTRO = 8.75;
const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
const segment = (points:number[][]) => new T.CatmullRomCurve3(points.map(([x,y,z])=>v(x,y,z)));
const pass = segment([[-5,9.7,-60],[4,9.7,-46],[-4,9.7,-34],[3.6,9.7,-22],[.5,9.7,-10],[0,9.7,-4],[0,9.7,0]]);
const ramp = segment([[0,9.7,0],[.27,9.58,2.15],[2.67,8.74,5.1],[4.08,8.31,8.5],[3.12,8.23,11.05],[.12,8.18,13.6],[-1.17,8.32,16.1],[-1.25,8.72,18]]);

export function flightPoint(time:number) {
  if(time < PORTAL) return pass.getPointAt(.405 + .595 * Math.max(0,time)/PORTAL);
  if(time < JUMP) return ramp.getPointAt((time-PORTAL)/(JUMP-PORTAL));
  // Constant gravity in virtual time, followed by deceleration into the start box.
  if(time < LAND) {
    const u=(time-JUMP)/(LAND-JUMP);
    return v(-1.25,8.72+3.5*u-12.22*u*u,18+10*u);
  }
  const t = T.MathUtils.clamp((time-LAND)/(INTRO-LAND),0,1);
  return v(-1.25,0,33-5*(1-t)**2);
}

// All presentation geometry below is solid, including the racing surface beyond
// the monitor. A wall with a physical opening hides the pass outside its bezel.
export function escapeSet(light:Lighting) {
  const root = portalStudio();
  const groups = new Map<string,T.BufferGeometry[]>();
  const blue = light==="blue", sunset=light==="gold";
  function add(g:T.BufferGeometry,col:string,x=0,y=0,z=0) {
    const list=groups.get(col)??[];
    if(g.index) { const source=g; g=source.toNonIndexed(); source.dispose(); }
    g.deleteAttribute("uv");
    list.push(g.translate(x,y,z));
    groups.set(col,list);
  }
  function box(w:number,h:number,d:number,c:string,x:number,y:number,z:number) {
    add(new T.BoxGeometry(w,h,d),c,x,y,z);
  }
  const amber="#ffb746", white="#fff3d0", red="#ef5422", navy="#293e52", wall="#ffe4c8";
  function ribbon(curve:T.CatmullRomCurve3, half:number) {
    const count=160;
    const samples=Array.from({length:count+1},(_,i)=>{
      const p=curve.getPointAt(i/count),dir=curve.getTangentAt(i/count);
      return {p,side: i===0||i===count?v(1,0,0):v(dir.z,0,-dir.x).normalize()};
    });
    function band(a:number,ya:number,b:number,yb:number,c:string,pattern=0,phase=0) {
      const positions:number[]=[];
      for(let i=0;i<count;i++){
        if(pattern && Math.floor(i/pattern)%2!==phase) continue;
        for(const [j,x,y] of [[i,a,ya],[i,b,yb],[i+1,a,ya],[i+1,a,ya],[i,b,yb],[i+1,b,yb]]){
          const {p,side}=samples[j];
          positions.push(p.x+side.x*x,p.y+y,p.z+side.z*x);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.computeVertexNormals();
      add(g,c);
    }
    band(-half,0,half,0,"#435366");
    band(-.042,.012,.042,.012,white,5);
    for (const sign of [-1,1]) {
      const e=half*sign;
      band(e,.016,e-sign*.2,.016,white);
      band(e,.022,e-sign*.2,.022,red,6);
      band(e,.02,e,-.12,amber);
      band(e,-.12,e,-.32,"#874524");
      band(e,-.32,e,-.37,"#ffbc64");
      band(e,.02,e+sign*.075,.02,amber);
    }
    band(-half,-.37,half,-.37,"#a65a24");
  }
  ribbon(pass,1.86); ribbon(ramp,1.86);
  for(let i=1;i<12;i++){
    const p=ramp.getPointAt(i/12);
    const h=p.y-8.095;
    add(new T.CylinderGeometry(.35,.47,h,16),"#ca7942",p.x,7.8+h/2,p.z);
  }
  // An actual aperture, not a screen quad.
  for(const side of [-1,1]) box(144,114,.32,wall,side*80,12,-.66);
  box(16,90,.32,wall,0,63,-.66);
  box(16,40,.32,wall,0,-11,-.66);
  box(108,1,72,"#93b878",0,8.95,-37);
  const land = segment([[0,0,22],[0,0,28],[0,0,33.05]]);
  ribbon(land,3.02);
  for(const side of [-1,1]) {
    for(let i=0;i<3;i++) {
      add(new T.BoxGeometry(.14,.026,.63).rotateY(side*-.62),amber,side*.2,.024,24+i*1.15);
    }
  }
  // Layered pines and snowy summits seen through the monitor and over the valley.
  function fir(x:number,y:number,z:number,s:number){
    add(new T.CylinderGeometry(.12*s,.23*s,1.5*s,8),"#965c31",x,y+.67*s,z);
    for(let k=0;k<3;k++){
      add(new T.ConeGeometry((1.3-k*.22)*s,2*s,12),["#1e5748","#357959","#70a159"][k],x,y+(1.6+k*.85)*s,z);
    }
  }
  for(let j=0;j<42;j++){
    const p=pass.getPointAt(.02+.93*j/42);
    fir(p.x+((j%2)?-1:1)*(4.75+Math.cos(j*2)*.95),9.39,p.z,.43+.84*(1+Math.sin(j*3.9))*.5);
  }
  for(let i=0;i<9;i++)for (const s of [-1,1]){
    const x=(i-4)*12,y=s>0?0:9,z=s>0?194:-65;
    const h=14+11*(Math.sin(i*7.97)+1)/2;
    const scale=s>0?1.8:1;
    add(new T.ConeGeometry(h*.86*scale,h*scale,9),i%2?"#7b9db2":"#82a1a0",x*scale,y+h*scale/2,z);
    add(new T.ConeGeometry(h*.29*scale,h*.327*scale,9),white,x*scale,y+h*scale*.84,z);
  }

  for(let i=-15;i<16;i++) {
    box(5.998,.42,240,["#e2a568","#e5af76","#ebb580","#ebb073"][Math.abs(i)%4],i*6,-.53,94);
  }
  // Low side walls ground the camera when the desk drops out of view.
  for(const s of [-1,1]) {
    box(1,7,190,wall,s*62,2.96,79);
    box(1.3,.35,190,navy,s*62,6.45,79);
    for(let j=0;j<22;j++)fir(s*54,-.34,j*7+9,1.8+Math.sin(j*4));
  }
  for(let j=0;j<26;j++) {
    const x=Math.sin(j*19)*57,y=22+Math.cos(j*11)*5,z=j%2?-57:148;
    add(new T.SphereGeometry(1,14,8).scale(6,1.35,2),white,x,y,z);
  }
  for(const [color,geos] of groups) {
    const mesh=new T.Mesh(mergeGeometries(geos), new T.MeshStandardMaterial({color,roughness:.71,side:T.DoubleSide}));
    mesh.receiveShadow=true;
    root.add(mesh);
    geos.forEach(g=>g.dispose());
  }
  const sky=new T.Mesh(new T.SphereGeometry(200,40,22),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{
      high:{value:new T.Color(blue?"#293578":sunset?"#f29067":"#439ced")},
      low:{value:new T.Color(blue?"#e59886":sunset?"#ffe598":"#fff2cf")},
    },
    vertexShader:"varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec3 ray;uniform vec3 high, low;
      void main(){gl_FragColor=vec4(mix(low,high,smoothstep(.0,.39,normalize(ray).y)),1.);
      #include <colorspace_fragment>
      }`
  }));
  sky.position.z=45;
  sky.renderOrder=-99;
  root.add(sky);
  return root;
}
