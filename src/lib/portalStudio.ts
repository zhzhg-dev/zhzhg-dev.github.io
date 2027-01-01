import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Profile = [number, number][];
type Finish = "oak" | "paint" | "brass" | "glaze" | "lamp" | "coffee";
const deck = 7.8;
const cream = 0xffebcc, ink = 0x233247, copper = 0xd98a44, orange = 0xeb6c29;
const halfPi = Math.PI / 2;
const box = (w:number,h:number,d:number,r=.06) =>
  new RoundedBoxGeometry(w,h,d,r < .12 ? 1 : 2,r);
const lathe = (profile:Profile, segments=48) =>
  new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
const ring = (r:number,tube:number) => new T.TorusGeometry(r,tube,8,48).rotateX(halfPi);
const cylinder = (r:number,h:number,n=24) => new T.CylinderGeometry(r,r,h,n);
const bead = (r:number) => new T.SphereGeometry(r,12,8);
function outline(w:number,h:number,r:number) {
  const s=new T.Shape(), a=w/2, b=h/2;
  s.moveTo(a-r,-b);
  s.absarc(a-r,-b+r,r,-halfPi,0,false);
  s.absarc(a-r,b-r,r,0,halfPi,false);
  s.absarc(-a+r,b-r,r,halfPi,Math.PI,false);
  s.absarc(-a+r,-b+r,r,Math.PI,Math.PI+halfPi,false);
  return s;
}

// A continuous solid rim, not a panel with a picture on it. The inner bevel
// always stays OUTSIDE the 16 x 9 opening even at the extreme corners.
function bezel(margin:number, thickness:number, depth:number, bevel:number) {
  const w=16+2*margin, h=9+2*margin, r=.02+margin;
  const rim=outline(w+2*thickness,h+2*thickness,r+thickness);
  rim.holes.push(outline(w,h,r));
  return new T.ExtrudeGeometry(rim,{
    depth,curveSegments:6,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,
  });
}

// Fine curved grain on all turned wood, in model space. No image samplers.
function oak() {
  const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.55});
  wood.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 timber;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\n timber = position;"
    );
    shader.fragmentShader = "varying vec3 timber;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>", `#include <color_fragment>
        float u = timber.x + .75 * timber.z;
        float v = timber.z + .82 * timber.y + .15*sin(.41*u) + .065*sin(.82*u + timber.z);
        float grain = .032*sin(v*12.) + .021*sin(v*27. + .3*u) + .014*cos(v*53.);
        float contact = smoothstep(1.7,2.7,length(timber.xz-vec2(-2.,9.4)));
        float mount = smoothstep(.05,1.2,length(max(vec2(0.),abs(timber.xz-vec2(0.,.47))-vec2(3.5,1.14))));
        float shade = (.68+.32*contact)*(.71+.29*mount);
        diffuseColor.rgb *= vec3(1.+grain,1.+1.25*grain,1.+1.55*grain) * shade;
      `
    );
  };
  return wood;
}

export function portalStudio(): T.Group {
  const room = new T.Group();
  room.name = "Studio • desktop";
  const finishes = {
    oak:oak(),
    paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.54}),
    brass:new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.5}),
    glaze:new T.MeshStandardMaterial({vertexColors:true,roughness:.22}),
    lamp:new T.MeshBasicMaterial({vertexColors:true}),
    coffee:new T.MeshStandardMaterial({vertexColors:true,roughness:.32}),
  };
  // Vertex colour lets the keys, casework, leaves, book spines and pencils
  // share a draw call. Geometry is built only once for this scene.
  const batches = new Map<Finish,T.BufferGeometry[]>();
  function put(g:T.BufferGeometry, color:number, x:number,y:number,z:number, finish:Finish="paint") {
    const group=batches.get(finish) ?? [];
    const count=g.getAttribute("position").count;
    const paint=new T.Color(color), colors=new Float32Array(3*count);
    for (let i=0;i<count;i++) paint.toArray(colors,i*3);
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    g.deleteAttribute("uv");
    if(!g.index) g.setIndex(Array.from({length:count},(_,i)=>i));
    group.push(g.translate(x,y,z));
    batches.set(finish,group);
  }
  function stem(a:Point,b:Point,r:number,color:number, finish:Finish) {
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const tube=cylinder(r,v.length(),14);
    tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    put(tube,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,finish);
  }

  const slab=new T.ExtrudeGeometry(outline(59.48,19.48,1.75),{
    depth:.5,bevelSize:.26,bevelThickness:.26,bevelSegments:5,curveSegments:8,
  }).rotateX(-halfPi);
  put(slab,0xeab17c,0,deck-.76,8,"oak");
  put(box(58,.32,18,.16),0xb76c3a,0,6.72,8,"oak");
  for(const x of [-26.5,26.5]) for(const z of [.4,15.6]) {
    put(new T.CylinderGeometry(1.37,.95,6.78,32),0xd89459,x,3.32,z,"oak");
    put(cylinder(1.46,.37),0xb97140,x,6.42,z,"oak");
    put(cylinder(.97,.27),ink,x,-.185,z);
    put(cylinder(.995,.1),copper,x,-.01,z,"brass");
  }

  put(box(7.3,.24,2.5,.11),ink,0,7.92,.47);
  put(box(6.9,.07,2.16,.03),0x455364,0,8.07,.47,"brass");
  put(box(2.62,.67,.82,.16),0x2e3945,0,8.34,.06,"brass");
  put(bezel(.11,.34,.43,.1),ink,0,13.5,-.34);
  put(bezel(.072,.03,.028,.011),0xd69c60,0,13.5,.17,"brass");
  put(bezel(.033,.042,.42,.012),0x101823,0,13.5,-.27);
  put(box(1.07,.086,.026,.012),0xb6f5d7,6.55,8.69,.193,"lamp");
  for (let i=0;i<3;i++) put(bead(.05),copper,5.6-i*.21,8.69,.186,"brass");
  for (const s of [-1,1]) for (let i=0;i<13;i++) {
    put(box(.075,.13,.028,.012),0x111b25,s*(3.35+i*.115),8.69,.192);
  }

  // Turned ceramic with a hollow centre, rolled lip and a real loop handle.
  const cx=-2,cz=9.4, yolk=0xf9a11d;
  put(cylinder(1.92,.126,48),0xa46236,cx,deck+.063,cz,"oak");
  put(ring(1.886,.046),0xc67e41,cx,deck+.105,cz,"oak");
  put(lathe([[0,.127],[1.1,.127],[1.23,.16],[1.3,.23],[1.37,.38],[1.42,.66],
    [1.62,3.34],[1.65,3.65],[1.645,3.73],[1.62,3.78],[1.59,3.8],[1.54,3.8],
    [1.49,3.765],[1.47,3.72],[1.46,3.55],[1.28,.91],[1.13,.4],[0,.4]],64),
    yolk,cx,deck,cz,"glaze");
  put(ring(1.555,.05),0xffdd80,cx,deck+3.758,cz,"glaze");
  const handle=new T.CatmullRomCurve3([
    [-1.5,2.95],[-2.23,3.07],[-2.71,2.74],[-2.76,2.08],[-2.43,1.41],[-1.84,1.09],[-1.4,1.14],
  ].map(([x,y])=>new T.Vector3(x,y,0)));
  put(new T.TubeGeometry(handle,28,.188,12),yolk,cx,deck,cz,"glaze");
  put(cylinder(1.465,.12,64),0x5c2e19,cx,deck+3.43,cz,"coffee");
  put(ring(1.424,.036),0xbd7545,cx,deck+3.48,cz,"coffee");

  // A barista's fern. Each lobe sits just above the meniscus, seen in the orbit shot.
  for(let j=0;j<5;j++) for(const side of [-1,1]) {
    const r=.47-.051*j;
    put(bead(1).scale(r,.009,.115).rotateY(side*.39),
      0xffdfac,cx+side*r*.88,deck+3.491,cz+.39-j*.227,"coffee");
  }
  put(bead(1).scale(.047,.012,.91),0xffe4be,cx,deck+3.494,cz,"coffee");

  // A spring-balanced reading light, pointed towards the road from the left.
  const jointA:Point=[-14.2,8.47,1.9],jointB:Point=[-16.7,13.65,1.9],jointC:Point=[-11.62,16.32,1.9];
  put(cylinder(1.97,.27,40),0xcc965c,-14.2,7.94,1.9,"oak");
  put(cylinder(1.75,.22,40),cream,-14.2,8.165,1.9);
  for(const [a,b] of [[jointA,jointB],[jointB,jointC]]) {
    for(const dz of [-.26,.26]) stem([a[0],a[1],a[2]+dz],[b[0],b[1],b[2]+dz],.165,0xdca066,"oak");
  }
  for(const joint of [jointA,jointB,jointC]) {
    put(cylinder(.45,1,24).rotateX(halfPi),0xbe7a49,...joint,"oak");
    put(cylinder(.225,1.06).rotateX(halfPi),copper,...joint,"brass");
  }
  // The bell, rolled brass lip and luminous diffuser turn as a single assembly.
  const shade=lathe([[1.62,-2.07],[1.68,-2.02],[1.65,-1.94],[1.41,-1.1],[1.19,-.77],
    [.84,-.53],[.6,-.45],[.59,-.13],[.45,-.05],[0,-.05]]);
  const tilt=(g:T.BufferGeometry)=>g.rotateZ(.41).rotateX(-.47);
  put(tilt(shade),0xfce7c7,...jointC,"paint");
  put(tilt(ring(1.615,.059).translate(0,-2.04,0)),copper,...jointC,"brass");
  put(tilt(cylinder(1.61,.08,40).translate(0,-1.995,0)),0xffedb2,...jointC,"lamp");
  put(tilt(bead(1).scale(1.2,.17,1.2).translate(0,-2.05,0)),0xfffae0,...jointC,"lamp");

  // A compact mechanical keyboard. Each row is chamfered with individual keycaps.
  const kx=-14.48,kz=11.8;
  put(box(9.55,.38,4.09,.18),0xc09469,kx,8,kz);
  put(box(9.47,.19,4,.09),0xffe3b6,kx,8.25,kz);
  for(let j=0;j<5;j++) for(let i=0;i<13;i++) {
    if(j===4 && i>3 && i<10) continue;
    const space=j===4 && i===3;
    const color=(!i && !j || i===12 && j===2) ? orange : (space || !i || i===12) ? 0xefbe80 : 0xfff1da;
    put(box(space?4.74:.605,.23,.635,.073),color,
      kx+((space?6:i)-6)*.69,8.442,kz+(j-2)*.72);
  }

  // Stitched, cloth-bound field journals on the opposite side of the desk.
  function book(x:number,z:number,y:number,angle:number,color:number) {
    function part(g:T.BufferGeometry, c:number, dx:number, dy:number, dz:number) {
      put(g.translate(dx,dy,dz).rotateY(angle),c,x,y,z);
    }
    for(const dy of [.066,1.13]) part(box(7.9,.132,5.33),color,0,dy,0);
    part(box(7.68,.98,5.01,.1),0xffe4b7,.015,.594,-.045);
    part(box(7.91,1.18,.75,.275),color,0,.597,2.32);
    for(const dx of [-3.57,-3.4,3.4,3.57]) part(box(.045,.74,.04,.018),0xffca74,dx,.58,2.7);
    for(const dy of [.47,.705]) part(box(2.2,.056,.035,.012),0xffdb98,0,dy,2.701);
  }
  book(15.22,11.5,deck,-.13,0x5a7966);
  book(15.31,11.41,9,.058,0xcb5729);

  function pencil(x:number,z:number,angle:number,body:number) {
    function putStick(g:T.BufferGeometry, c:number, dy:number) {
      put(g.translate(0,dy,0).rotateZ(halfPi).rotateY(angle),c,x,10.35,z);
    }
    putStick(cylinder(.16,5.45,6),body,0);
    putStick(new T.CylinderGeometry(.04,.16,.53,6),0xeab07c,2.98);
    putStick(new T.ConeGeometry(.045,.12,8),ink,3.29);
    putStick(cylinder(.171,.31,12),0xbc955b,-2.85);
    putStick(cylinder(.153,.35,12),0xd38375,-3.18);
  }
  pencil(15.35,11.95,.22,0xf9af24);
  pencil(15.56,10.96,.098,0x316776);

  // A tiny pilea, the same rounded silhouette as the plant beside the mailbox.
  const px=14.4,pz=3.25;
  put(lathe([[0,0],[1.06,0],[1.19,.13],[1.51,2.17],[1.53,2.32],[1.48,2.4],
    [1.38,2.4],[1.33,2.33],[1.32,2.15]]),cream,px,deck,pz,"glaze");
  put(cylinder(1.34,.19),0x614226,px,deck+2.15,pz);
  for(let i=0;i<11;i++) {
    const a=i*2.4, x=px+Math.sin(a)*(1.94-.159*i), z=pz+Math.cos(a)*(1.94-.159*i);
    const y=deck+3.32+.253*i;
    stem([px,deck+2.06,pz],[x,y,z],.076,0x668346,"paint");
    put(bead(1).scale(.84,.164,.96).rotateX(.56).rotateY(a),
      [0x648339,0x84a246,0x9db355,0x51743b][i%4],x,y,z);
  }
  for(const [id,shapes] of batches) {
    const mesh=new T.Mesh(mergeGeometries(shapes),finishes[id]);
    mesh.name="Desktop • "+id;
    mesh.castShadow=mesh.receiveShadow=id!=="lamp";
    room.add(mesh);
    shapes.forEach(g=>g.dispose());
  }
  return room;
}
