import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One spline is the physical guide, the paint on the road, and the camera rail.
export function course() {
  const path = new T.CatmullRomCurve3([
    [0,10],[-10,10],[-17,7],[-18,-2],[-14,-9],[-7,-10],[-2,-5],
    [2,-5],[8,-10],[16,-8],[18,0],[14,4],[8,4],[5,9],
  ].map(([x,z])=>new T.Vector3(x,0,z)),true);
  path.arcLengthDivisions=1200;
  const length=path.getLength();
  function sample(distance:number) {
    const u=((distance/length)%1+1)%1;
    const p=path.getPointAt(u), dir=path.getTangentAt(u);
    const a=path.getTangentAt((u+.994)%1), b=path.getTangentAt((u+.006)%1);
    const curvature=Math.atan2(a.z*b.x-a.x*b.z,a.dot(b))/(length*.012);
    return {p, dir, curvature, yaw:Math.atan2(-dir.x,-dir.z)};
  }
  return {sample,length};
}

export function scenery(track: ReturnType<typeof course>) {
  const group = new T.Group();
  const piles = new Map<string,T.BufferGeometry[]>();
  function add(g:T.BufferGeometry, color:string, x=0,y=0,z=0, yaw=0) {
    const shapes=piles.get(color) ?? [];
    if(g.index) { const tmp=g.toNonIndexed(); g.dispose(); g=tmp; }
    g.deleteAttribute("uv");
    shapes.push(g.rotateY(yaw).translate(x,y,z));
    piles.set(color,shapes);
  }
  function box(w:number,h:number,d:number,r=.08){
    return new RoundedBoxGeometry(w,h,d,2,r);
  }
  // A layered wooden plinth and velvet inlay.
  add(box(46,2.1,31,1.05),"#ad6941",0,-1.71);
  add(box(46,.54,31,.27),"#edb873",0,-.74);
  add(box(45.5,.54,30.5,.27),"#8db26d",0,-.46);
  add(box(45,.34,30,.17),"#98b969",0,-.22);
  const cream="#fff5c8", red="#ed6035";
  const points=Array.from({length:361},(_,i)=>track.sample(track.length*i/360));
  function strip(l:number,r:number,y:number,color:string,period=0,start=0) {
    const verts:number[]=[];
    for(let i=0;i<360;i++) {
      if(period && (Math.floor(i/period)%2!==start)) continue;
      for(const [index,offset] of [[i,l],[i,r],[i+1,l],[i+1,l],[i,r],[i+1,r]]) {
        const {p,dir}=points[index];
        verts.push(p.x-dir.z*offset,y,p.z+dir.x*offset);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    g.computeVertexNormals();
    add(g,color);
  }
  strip(-2.6,2.6,-.028,"#dac68b");
  strip(-2.15,2.15,0,"#434548");
  strip(-.062,.062,.008,"#2b3131");
  strip(-.044,.044,.014,cream,4);
  for(const sign of [1,-1]){
    const edge=2.14*sign;
    strip(edge-.21,edge+.21,.01,red,3);
    strip(edge-.21,edge+.21,.01,cream,3,1);
    strip(edge-.32,edge+.32,.004,cream);
  }
  for(let i=0;i<10;i++) for(let j=0;j<3;j++){
    add(new T.BoxGeometry(.38,.018,.38),(i+j)%2 ? cream : "#252e35",-.38*j,.021,8.29+i*.38);
  }
  for(const z of [7.32,12.68]){
    add(new T.CylinderGeometry(.07,.12,2.45,10),"#94522f",-.35,1.2,z);
    add(box(1.26,.76,.09),red,.23,2,z);
    add(box(.8,.13,.11),cream,.17,2,z);
  }
  function pebble(x:number,z:number,w:number,h:number,d:number,color:string){
    add(new T.SphereGeometry(1,18,12).scale(w,h,d),color,x,-.1,z);
  }
  pebble(-10,1,4.9,1.95,5.7,"#83ab61");
  pebble(-6,2.8,4,.9,3.2,"#93b95d");
  pebble(10,-2.1,4.35,1.35,2.9,"#76a062");
  // The little pond and the islands are deliberately inside the bends.
  pebble(.35,2.6,4.4,.21,2.9,"#ffe7b1");
  pebble(.35,2.6,4.08,.26,2.59,"#73c6cb");
  for(const [x,z] of [[-1,2],[.1,3],[1.2,1.9]])add(box(.86,.044,.13),"#d3f4e7",x,.17,z);
  const bark="#905639";
  const trees=[
    [-11,-1,1.4,1.7],[-8,2.8,1,1.7],[-12.4,3,.87,1.4],[-6,4,1,.6],
    [10,-3,1.3,1],[12,-1,.82,.8],[7.3,-1,.66,.75],
    [-19,-10,1.1,0],[-20.5,-8,.74,0],[20.35,8,.85,0],[17.5,10,1.36,0],
    [14,11,.79,0],[.1,-12.35,1.18,0],[-2.4,-11.38,.86,0],[2.6,-10.8,.71,0],
    [-18.75,12.25,.84,0],[-16.5,13, .62,0]
  ];
  trees.forEach(([x,z,s,y],i)=>{
    add(new T.CylinderGeometry(.17*s,.24*s,1.8*s,10),bark,x,y+.8*s,z);
    const leaf=["#376753","#61913d","#e8a235","#76a53e","#446d4c"][i%5];
    if(i%2) {
      add(new T.SphereGeometry(1,18,14).scale(1.19*s,1.59*s,1.19*s),leaf,x,y+2.24*s,z);
    } else {
      for(const tier of [0,1,2])add(new T.CylinderGeometry(.22*s,(1.22-.21*tier)*s,1.74*s,18),leaf,x,y+(1.85+.81*tier)*s,z);
    }
  });
  // Cream cabin with a rust roof and a small dark-green door.
  add(box(3.7,2.4,2.8,.18),"#ffdfa8",-9.5,2.9,-.1);
  for(const s of [-1,1])add(box(4.35,.28,2.12).rotateX(s*.55),"#c45134",-9.5,4.56,-.1+s*.83);
  add(box(1,1.9,.18),"#356052",-9.1,2.76,1.34);
  add(box(.72,.78,.14),"#57828a",-10.55,3.2,1.32);
  add(box(.64,1.64,.6),"#ecb980",-10.62,4.85,-.3);
  for(let n=0;n<48;n++){
    const x=21*Math.sin(n*61.1), z=14*Math.cos(n*11.8);
    if(points.some(({p})=>Math.hypot(p.x-x,p.z-z)<3.1) || (Math.abs(x)<5 && Math.abs(z-3)<4))continue;
    pebble(x,z,.62,.51,.45,n%3?"#69954b":"#ecb148");
    pebble(x+.56,z+.24,.32,.3,.34,"#8fa845");
  }
  for(const [color,shapes] of piles){
    const mesh=new T.Mesh(mergeGeometries(shapes),new T.MeshStandardMaterial({color,roughness:.84,side:T.DoubleSide}));
    mesh.receiveShadow=true;
    mesh.castShadow=!["#434548","#2b3131","#dac68b","#98b969"].includes(color);
    group.add(mesh);
    shapes.forEach(g=>g.dispose());
  }
  return group;
}
