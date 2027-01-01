import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createMotorcar } from "./motorcar";
import { cornerWorld } from "./cornerWorld";
import { escapeSet, flightPoint, INTRO, LAND, JUMP, PORTAL } from "./escapeSet";
import type { Lighting } from "./studio3d";
import type { Driver, Run } from "./lastCorner";

type Track = ReturnType<typeof cornerWorld>;
const {clamp,lerp,smoothstep} = T.MathUtils;
const vec = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const direction = (d:T.Vector3) => Math.atan2(-d.x,-d.z);
const ease = (n:number) => smoothstep(n,0,1);
const scale=.76;
const rivalColor="#1469bb";

function release(set:T.Object3D) {
  const resources=new Set<T.BufferGeometry|T.Material>();
  set.traverse(m=>{
    if(m instanceof T.Mesh || m instanceof T.Line || m instanceof T.Points) {
      resources.add(m.geometry);
      for (const material of [m.material].flat()) resources.add(material);
    }
    if(m instanceof T.InstancedMesh) m.dispose();
  });
  resources.forEach(r=>r.dispose());
}

function racer(ghost=false) {
  const car=createMotorcar();
  const root=car.root;
  root.scale.setScalar(scale);
  const glass=new T.MeshBasicMaterial({color:0x67f6ff,transparent:true,opacity:.34,depthWrite:false});
  root.traverse(part=>{
    if(!(part instanceof T.Mesh))return;
    if(ghost){
      if(part.material!==glass) part.material.dispose();
      part.material=glass;
    }else part.castShadow=true;
  });
  if(!ghost)glass.dispose();
  // Contact darkening under the chassis remains soft even with low-res shadows.
  const shade = new T.Mesh(new T.PlaneGeometry(3,5.3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){ p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 p;void main(){
      float s=length(max(abs(p)-vec2(.32,.5),0.));
      gl_FragColor=vec4(.085,.04,.01,.53*(1.-smoothstep(.03,.57,s)));
    }`
  }));
  shade.rotation.x=-Math.PI/2;
  shade.position.y=.017;
  if(!ghost)root.add(shade);
  else release(shade);
  const jets=new T.Group();
  if(!ghost){
    for(const x of [-.56,.56]) {
      for(const [length,radius,col] of [[1.75,.147,0x55dcff],[1.25,.102,0xfaffff]]){
        const flame=new T.Mesh(new T.ConeGeometry(radius,length,12),
          new T.MeshBasicMaterial({color:col,transparent:true,opacity:length>1.5?.6:1,depthWrite:false}));
        flame.rotation.x=Math.PI/2;
        flame.position.set(x,0,length/2);
        jets.add(flame);
      }
    }
    jets.position.set(0,.35,1.94);
    root.add(jets);
  }
  return {...car,jets,shade};
}
type Vehicle=ReturnType<typeof racer>;

function place(car:Vehicle,track:Track,driver:Driver,lane:number,paint:string,night:boolean){
  const {distance,slide,nitro}=driver;
  const {p,dir,yaw,curvature}=track.sample(distance);
  car.root.position.set(p.x+dir.z*lane,.042,p.z-dir.x*lane);
  car.root.rotation.set(0,yaw+slide*.38,0,"YXZ");
  car.jets.visible=nitro>0;
  car.jets.scale.z=1.1+.29*Math.sin(distance*12.5);
  car.shade.visible=true;
  car.update({paint,night,spin:distance/(.34*scale),steer:clamp(curvature*1.2-slide*.38,-.43,.43),
    lean:clamp(-curvature*driver.speed*.058,-.09,.09),pitch:nitro?.045:0,brake:!!driver.finish||Math.abs(slide)>.3});
}

// The rail is expressed relative to the moving car: first the windscreen,
// then its flank, then its rear. No switch of camera, projection or car.
const shots=[
  [0,0,14,21], [1.25,1.1,14.1,18],[2.35,4.7,13.25,13.2],
  [3.1,1.68,11.95,10.55],[3.95,-1.3,14.55,14.9],[4.85,6.3,14.6,17.1],
  [5.62,8.6,12.1,19.6],[6.25,6.1,12.85,18.5],[6.85,2.3,10.4,18.8],[7.28,1.15,5.7,20.4],
  [8.1,1.4,4.3,22.9],[INTRO,-.45,6.1,24.3],
] as const;
const rail=new T.CatmullRomCurve3(shots.map(([,x,y,z])=>vec(x,y,z)),false,"catmullrom",.43);
function cameraAt(t:number) {
  let i=shots.findIndex(([time])=>time>t);
  if(i<1)i=shots.length-1;
  const u=(t-shots[i-1][0])/(shots[i][0]-shots[i-1][0]);
  return rail.getPoint((i-1+u)/(shots.length-1));
}

export function buildStage(canvas:HTMLCanvasElement,light:Lighting,paint:string) {
  const context=canvas.getContext("webgl2",{antialias:true,alpha:false,powerPreference:"high-performance"});
  if(!context)throw new Error("WebGL 2 required");
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const camera=new T.PerspectiveCamera(45,1,.08,340);
  const scene=new T.Scene();
  const pmrem=new T.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.045,.1,60,{size:64});
  room.dispose();
  pmrem.dispose();
  const night=light==="blue", warm=light==="gold";
  scene.environment=env.texture;
  scene.environmentIntensity=night?.29:.51;
  const haze=night?0x9e90b2:warm?0xffc893:0xffefd8;
  scene.fog=new T.Fog(haze,42,133);
  scene.background=new T.Color(haze);
  const key=new T.DirectionalLight(warm?0xffb465:night?0x9abaff:0xffedce,night?1.45:1.82);
  const fill=new T.HemisphereLight(night?0x7eabff:0xfff9ed,0xffb681,night?.58:.89);
  const edge=new T.DirectionalLight(night?0xffa245:0xffebcc,night?1.65:.7);
  edge.position.set(-5,3,-8);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.3,far:78});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.036;
  key.shadow.bias=-.00017;
  const set=escapeSet(light);
  const player=racer(),rival=racer(),ghost=racer(true);
  scene.add(set,key,key.target,fill,edge,player.root,rival.root,ghost.root);

  // Surface waves live at the aperture itself. Depth testing lets the bonnet
  // occlude the expanding rings before the rear has even left the display.
  const film=new T.Mesh(new T.PlaneGeometry(16,9),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{age:{value:0}},
    vertexShader:`varying vec2 xy;void main(){
      xy=position.xy+vec2(0.,3.15);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 xy;uniform float age;
      void main(){
        float d=length(xy);
        float r=d-age*8.;
        float crest=exp(-abs(r)*18.);
        float glow=exp(-abs(r)*1.4);
        float foam=exp(-abs(r+.52)*11.)*smoothstep(.1,.25,age);
        float edge=smoothstep(7.82,8.,max(abs(xy.x),abs(xy.y-3.15)+3.5));
        float wave=(crest+.42*glow+.48*foam)*(1.-smoothstep(.25,1.,age))*smoothstep(.0,.12,age);
        float light=edge*exp(-abs(age-.38)*6.);
        gl_FragColor=vec4(mix(vec3(.22,.81,1.),vec3(1.),crest+foam),clamp(light+wave,0.,.91));
      }`
  }));
  film.position.set(0,13.5,-.04);
  const flash=new T.PointLight(0x5cdcff,0,6);
  flash.position.set(0,11.8,0);
  scene.add(film,flash);

  let bends=50,track=cornerWorld(bends);
  scene.add(track.root);
  let w=0,h=0,ratio=1,quality=1;
  function lowerResolution(){
    if(quality<=.65)return;
    quality*=.8; w=0;
  }
  function changeLayout(next:number) {
    if(next===bends)return;
    const old=track;
    track=cornerWorld(next);
    bends=next;
    scene.remove(old.root);
    release(old.root);
    scene.add(track.root);
  }
  function resize(){
    const width=canvas.clientWidth||1,height=canvas.clientHeight||1;
    if(width===w&&height===h)return;
    w=width; h=height;
    ratio=Math.min(window.devicePixelRatio,1.65,Math.sqrt(1450000/(w*h)))*quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
  }
  const pivot=vec();
  const lamp=vec(12,23,10);
  function draw(focus:T.Vector3,fov:number,orbit:number,tilt:number){
    if(orbit||tilt){
      // A compact orbit fits inside the monitor aperture. Move the pivot
      // onto the chassis as the viewer leaves the cinematic rail.
      const adjust=ease((Math.abs(orbit)+Math.abs(tilt))/.34);
      focus.lerp(player.root.position.clone().add(vec(0,.7,0)),adjust);
      const arc=new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
      arc.radius=lerp(arc.radius,Math.min(arc.radius,7.9),adjust);
      arc.theta+=orbit; arc.phi=clamp(arc.phi+tilt,.16,1.33);
      camera.position.setFromSpherical(arc).add(focus);
    }
    camera.fov=fov;
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    key.target.position.copy(player.root.position);
    key.position.copy(player.root.position).add(lamp);
    renderer.render(scene,camera);
  }
  function intro(t:number,orbit:number,tilt:number) {
    resize();
    if(camera.view?.enabled)camera.clearViewOffset();
    const age=t-PORTAL+.14;
    film.visible=age>=0&&age<1.1;
    film.material.uniforms.age.value=age;
    flash.intensity=film.visible?16*Math.sin(3.14*age/1.1)**6:0;
    const p=flightPoint(t);
    const dir=flightPoint(t+.012).sub(flightPoint(t-.02));
    const airborne=t>JUMP&&t<LAND;
    const jump=clamp((t-JUMP)/(LAND-JUMP),0,1);
    const impact=Math.max(t-LAND,0);
    const bump=Math.sin(impact*20)*Math.exp(-impact*6);
    const slope=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
    const pitch=airborne?.21-.73*ease(jump)+.52*ease((jump-.78)/.22):t>=LAND?-.035*bump:slope;
    const turn=flightPoint(t+.2).add(flightPoint(t-.2)).addScaledVector(p,-2).x;
    player.root.position.copy(p);
    player.root.position.y+=.048;
    player.root.rotation.set(pitch,direction(dir),airborne?.09*Math.sin(Math.PI*jump):0,"YXZ");
    player.shade.visible=!airborne;
    player.update({paint,night:true,spin:t*33,steer:clamp(turn*.65,-.38,.38),
      lean:clamp(-turn*.17,-.072,.072),pitch:-.032*bump,brake:t>LAND+.18});
    player.jets.visible=t>5.15&&t<6.45;
    player.jets.scale.z=.94+.22*Math.cos(t*49);
    rival.root.visible=true;
    rival.root.position.set(1.25,.04,33); rival.root.rotation.y=Math.PI;
    rival.update({paint:rivalColor,spin:0,steer:0,lean:0,pitch:0,brake:true,night});
    rival.jets.visible=ghost.root.visible=false;
    const view=clamp(t,0,INTRO);
    const aim=ease((t-.82)/1.9);
    // Warm sunlit portal to a close, low three-quarter shot at the lip.
    const follow=ease((t-LAND)/(INTRO-LAND));
    pivot.set(0,13.5,0).lerp(p.clone().add(vec(0,.78,0)),aim)
      .lerp(vec(-.4,.55,35.8),follow);
    camera.position.copy(cameraAt(view));
    camera.position.y+=.16*bump;
    const portrait=clamp((1-camera.aspect)*1.55,0,1);
    camera.position.z+=portrait*(1-aim)*10;
    const banking=ease((t-5.4)/1.04)*(1-ease((t-6.48)/.8));
    camera.position.y+=portrait*banking*1.5;
    camera.position.x-=portrait*banking*5.5;
    const targetFov=lerp(42,53,ease((t-2.4)/2.9));
    const widthComp=clamp((1.36-camera.aspect)*19,0,24);
    const fov=lerp(36,targetFov,aim)+widthComp;
    draw(pivot,fov,orbit,tilt);
  }
  function race(run:Run,old:Driver|undefined,orbit:number,tilt:number,overview:boolean) {
    resize();
    film.visible=false;
    flash.intensity=0;
    // Compose the cars alongside (or above) the results sheet, including
    // when a browser is resized while the race is stopped.
    if(run.done){
      const wide=w>=820||h<=510;
      const x=wide?Math.min(.29,220/w):0;
      const y=wide?0:Math.min(.34,290/h);
      camera.setViewOffset(w,h,x*w,y*h,w,h);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    const d=run.player.distance;
    place(player,track,run.player,-1.25,paint,night);
    place(rival,track,run.rival,1.25,rivalColor,night);
    ghost.root.visible=!!old && !old.finish && Math.abs(old.distance-d)>.12;
    if(ghost.root.visible && old) place(ghost,track,old,-1.25,paint,false);
    const back=track.sample(d-8.7);
    const target=track.sample(d+2.8);
    const zoom=run.player.nitro>0?Math.sin(run.player.nitro*Math.PI):0;
    if(overview){
      camera.position.copy(track.sample(d).p).add(vec(.05,22,-2));
      pivot.copy(track.sample(d).p);
    }else{
      camera.position.copy(back.p).add(vec(-.45,6.1+.4*zoom,0));
      pivot.copy(target.p).add(vec(-.4,.55,0));
    }
    draw(pivot,53+zoom*7+clamp((1.36-camera.aspect)*19,0,24),orbit,tilt);
  }
  return {
    intro,race,changeLayout,lowerResolution,
    displayHeight:()=>9*h/(2*21*Math.tan(camera.fov*Math.PI/360)),
    sample:(d:number)=>track.sample(d), length:track.length,
    dispose(){
      release(scene); key.shadow.dispose(); env.dispose(); renderer.dispose();
    },
  };
}
