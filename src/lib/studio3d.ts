import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createMotorcar } from "./motorcar";
import { course, scenery } from "./miniature";
import { newLap, drive, cornerLimit, type Lap, type Pedal } from "./slot";

export type Lighting = "day" | "blue" | "gold";
export type FloorState = {position:number; angle:number; bend:number; paint:string; light: Lighting};
export type RaceMode = "garage" | "map" | "follow";
export type Telemetry = Lap & {ahead:number; lapLength:number};
export type Controls = {
  mode:RaceMode; angle:number; pitch:number; pedal:Pedal; paint:string;
  steer:number; reset:number; paused:boolean; light:Lighting;
};

function disposeScene(scene:T.Object3D) {
  const resources = new Set<T.BufferGeometry | T.Material>();
  scene.traverse(obj=>{
    if(obj instanceof T.Mesh) {
      resources.add(obj.geometry);
      for(const m of [obj.material].flat())resources.add(m);
    }
  });
  resources.forEach(resource=>resource.dispose());
}

function studio(canvas: HTMLCanvasElement, detailed:boolean){
  const context=canvas.getContext("webgl2",{antialias:true,alpha:true,premultipliedAlpha:true});
  if(!context) throw new Error("WebGL 2 unavailable");
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, detailed ? 1.6 : 2));
  const scene=new T.Scene();
  const pmrem=new T.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.055,.1,50,{size:64});
  room.dispose();
  pmrem.dispose();
  scene.environment=env.texture;
  scene.environmentIntensity=.47;
  const hemi=new T.HemisphereLight(0xfffbef,0xffc791,1.05);
  const key=new T.DirectionalLight(0xffead2,2.35);
  key.position.set(-12,23,-7);
  const rim=new T.DirectionalLight(0xffebc2,1.1);
  rim.position.set(7,5,9);
  scene.add(key,rim,hemi);
  const car=createMotorcar();
  scene.add(car.root);
  let light:Lighting|undefined;
  function setLight(value:Lighting) {
    if(value===light)return;
    light=value;
    const blue=value==="blue", gold=value==="gold";
    key.color.set(blue?0x8eacff:gold?0xffbd78:0xffebdc);
    key.intensity=blue?1.36:2.05;
    rim.color.set(blue?0xffba6b:0xfff1cf);
    rim.intensity=blue?1.72:.88;
    hemi.intensity=blue?.45:.92;
    scene.environmentIntensity=blue?.22:.40;
  }
  const size=new T.Vector2();
  function resize(){
    const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1);
    renderer.getSize(size);
    if(w!==size.x || h!==size.y) renderer.setSize(w,h,false);
    return w/h;
  }
  function dispose(){
    disposeScene(scene);
    key.shadow.dispose();
    env.dispose();
    renderer.dispose();
  }
  return {scene,renderer,car,key,resize,dispose,setLight};
}

export function mountFloor(canvas:HTMLCanvasElement){
  const {scene,renderer,car,resize,dispose,setLight}=studio(canvas,false);
  const cam=new T.OrthographicCamera(-2.5,2.5,1.6,-1.6,.1,60);
  cam.position.set(-8,3.7,-6);
  cam.lookAt(0,.87,0);
  function draw({position,angle,bend,paint,light}:FloorState){
    const aspect=resize();
    cam.right=Math.max(2.52,aspect*1.32);
    cam.left=-cam.right;
    cam.top=cam.right/aspect;
    cam.bottom=-cam.top;
    cam.updateProjectionMatrix();
    const turn=Math.cos((position-1/3)*2.56*Math.PI)*bend/100;
    car.root.rotation.y=-angle*.022;
    car.update({spin:position*41,steer:-turn*.45,lean:turn*.05,pitch:-.02*Math.abs(turn),brake:Math.abs(turn)>.65,night:light==="blue",paint});
    setLight(light);
    renderer.render(scene,cam);
  }
  return {draw,dispose};
}

export function mountTable(canvas:HTMLCanvasElement, c:Controls, report:(t:Telemetry)=>void){
  const {scene,renderer,car,key,resize,dispose,setLight}=studio(canvas,true);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.bias=-.00048;
  key.shadow.normalBias=.039;
  const cam=new T.PerspectiveCamera(33,1,.05,200);
  const track=course();
  const base=scenery(track);
  // Soft contact beneath the axles, evaluated in local space as the car turns.
  const occlusion=new T.Mesh(new T.PlaneGeometry(3.24,5.36),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 local; void main(){
      local=(uv-.5)*2.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 local; void main(){
      vec2 d=abs(local);
      float edge=length(max(d-vec2(.28,.47),0.));
      float axle=length((d-vec2(.51,.46))*vec2(1.,1.45));
      float shade=.50*(1.-smoothstep(.0,.52,edge))+.36*(1.-smoothstep(.0,.25,axle));
      gl_FragColor=vec4(.13,.07,.03,shade);
    }`,
  }));
  occlusion.rotation.x=-Math.PI/2;
  occlusion.position.y=.012;
  car.root.add(occlusion);
  const stand=new T.Group();
  for (const [radius,height,y,color] of [[3.32,.32,-.43,0xaf6334],[3.34,.16,-.21,0xe7ab63],[3.18,.14,-.07,0x9baf80]]){
    const disc=new T.Mesh(new T.CylinderGeometry(radius,radius,height,96),new T.MeshStandardMaterial({color}));
    disc.position.y=y;
    disc.receiveShadow=true;
    stand.add(disc);
  }
  const ring=new T.Mesh(new T.TorusGeometry(2.92,.018,8,96),new T.MeshStandardMaterial({color:0xffefb1}));
  ring.rotation.x=Math.PI/2;
  stand.add(ring);
  const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.19}));
  ground.rotation.x=-Math.PI/2;
  ground.receiveShadow=true;
  car.root.traverse(o=>{if(o instanceof T.Mesh && o!==occlusion)o.castShadow=true;});
  scene.add(stand,base,ground);
  let lap=newLap(), last=0, token=0, resetCount=c.reset, lastReport=0;
  function tick(now:number){
    token=0;
    const garage=c.mode==="garage";
    let dt=last ? Math.max(0,Math.min(.125,(now-last)/1000)) : 0;
    last=now;
    if(resetCount!==c.reset){lap=newLap();resetCount=c.reset;}
    if(!garage && !c.paused && !document.hidden){
      while(dt>0 && !lap.complete){
        const delta=Math.min(1/120,dt);
        drive(lap,c.pedal,track.sample(lap.distance).curvature,track.length,delta);
        dt-=delta;
      }
    }
    const aspect=resize();
    const {p,curvature,yaw,dir}=track.sample(lap.distance);
    const ahead=Math.min(...[1,3,5,7].map(d=>cornerLimit(track.sample(lap.distance+d).curvature)));
    const brake=c.pedal==="brake";
    const steer=garage?c.steer:Math.atan(1.52*curvature);
    const lean=garage?0:T.MathUtils.clamp(-curvature*lap.speed**2*.004,-.06,.06);
    car.update({paint:c.paint,night:c.light==="blue",spin:lap.distance/(.34*.69),
      steer,brake,lean,pitch:garage||!lap.speed?0:brake?-.055:c.pedal==="gas"?.023:0});
    setLight(c.light);
    base.visible=!garage;
    stand.visible=garage;
    ground.position.y=garage?-.6:-2.8;
    const range=garage?4:29;
    Object.assign(key.shadow.camera,{left:-range,right:range,top:range,bottom:-range,far:70});
    key.shadow.camera.updateProjectionMatrix();
    car.root.position.set(0,.01,0);
    car.root.scale.setScalar(garage?1:.69);
    car.root.rotation.y=garage?0:yaw+.46*lap.slide;
    cam.fov=33;
    if(garage){
      const radius=Math.max(10.85,10.35/aspect);
      cam.position.set(-Math.sin(c.angle)*Math.cos(c.pitch), Math.sin(c.pitch), -Math.cos(c.angle)*Math.cos(c.pitch)).multiplyScalar(radius);
      cam.position.y+=.55;
      cam.lookAt(0,.38,0);
    }else{
      car.root.position.copy(p).y=.03;
      if(c.mode==="follow"){
        cam.fov=49;
        const focus=track.sample(lap.distance+2.25).p;
        const back=track.sample(lap.distance-5);
        cam.position.copy(back.p).addScaledVector(dir,-1.3).y=4.9;
        cam.lookAt(focus.x,.36,focus.z);
      }else{
        const radius=Math.max(70,91/aspect);
        cam.position.set(.06,.89,.45).multiplyScalar(radius);
        cam.lookAt(0,0,1.4);
      }
    }
    cam.aspect=aspect;
    cam.updateProjectionMatrix();
    renderer.render(scene,cam);
    const active=!garage && !lap.complete && !c.paused && !document.hidden && (lap.time>0 || c.pedal==="gas");
    if(!active || now-lastReport>55){
      report({...lap,ahead,lapLength:track.length});
      lastReport=now;
    }
    if(active)token=requestAnimationFrame(tick);
    else last=0;
  }
  function draw(){if(!token)token=requestAnimationFrame(tick);}
  const observer=new ResizeObserver(draw);
  observer.observe(canvas);
  draw();
  return {draw,dispose:()=>{
    cancelAnimationFrame(token);
    observer.disconnect();
    dispose();
  }};
}
