import * as T from "three";

// Heading rather than control vertices is the design variable: every layout
// measures the same 167 m. A ghost can use metres and seconds even after tuning.
export function cornerRoute(bends: number) {
  const turns = [[0,0], [9,0], [23,-76], [34,-76], [61,87], [85,87],
    [112,-79], [122,-79], [146,72], [159,0], [167,0]];
  const length = turns[turns.length-1][0];
  const amount = T.MathUtils.clamp(bends / 100, 0, 1);
  const radians = (.95 + amount * .12) * Math.PI / 180;
  const ramp = .095 + amount * .25;
  const frequency = 8;
  const count = frequency * length;
  const line: T.Vector3[] = [new T.Vector3(0,0,33)];
  const headings = new Float64Array(count + 1);
  const curves = new Float64Array(count + 1);
  for (let j = 1; j < turns.length; j++) {
    const [start, from] = turns[j-1], [end, to] = turns[j];
    const span = end - start;
    // Linear increase/decrease of steering curvature at each end of a bend.
    const peak = (to - from) * radians / (1 - ramp);
    for (let i = start * frequency + 1; i <= end * frequency; i++) {
      const f = (i / frequency - start) / span;
      const u = Math.min(f, 1 - f);
      const area = u < ramp ? u*u / (2*ramp) : u - ramp / 2;
      headings[i] = f < .5 ? from*radians + area*peak : to*radians - area*peak;
      curves[i] = peak / span * Math.min(u / ramp, 1);
      const mid = .5 * (headings[i] + headings[i-1]);
      const prev = line[i-1];
      line.push(new T.Vector3(prev.x + Math.sin(mid) / frequency, 0,
        prev.z + Math.cos(mid) / frequency));
    }
  }
  function sample(distance: number) {
    const s = T.MathUtils.clamp(distance, 0, length);
    const i = Math.min(count-1, Math.floor(s*frequency)), f = s*frequency - i;
    const p = line[i].clone().lerp(line[i+1], f);
    p.z += distance - s;
    const angle = T.MathUtils.lerp(headings[i], headings[i+1], f);
    const dir = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const curvature = T.MathUtils.lerp(curves[i], curves[i+1], f);
    return {p, dir, yaw: Math.atan2(-dir.x, -dir.z), curvature};
  }
  return {length, sample};
}

type Route = ReturnType<typeof cornerRoute>;
type Vec = T.Vector3;
type Finish = "terrain" | "paint" | "road" | "water" | "light";
const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const {PI, sin, cos} = Math;
const cream = 0xfff2cc, navy = 0x203950, vermilion = 0xf35b32;
const oak = 0xac5e33, brass = 0xffbb54, glass = 0xffda73;

// One vertex-coloured batch per material in each sector. Opaque, shadowed
// three-dimensional scenery throughout; far-side batches are frustum culled.
function workshop() {
  const root = new T.Group();
  root.name = "Last Corner · alpine valley";
  const batches = new Map<string, {
    finish:Finish; positions:number[]; normals:number[]; colors:number[]; index:number[];
  }>();
  const pigments = new Map<number,T.Color>();
  function rgb(value:number) {
    if (!pigments.has(value)) pigments.set(value, new T.Color(value));
    return pigments.get(value)!;
  }
  function batch(finish:Finish,z:number) {
    const key = finish + Math.floor((z - 32)/36);
    if (!batches.has(key)) batches.set(key, { finish, positions:[], normals:[], colors:[], index:[] });
    return batches.get(key)!;
  }
  // Quads for hand-painted ribbons, markings, roofs, wayfinding and flags.
  function panel(a:Vec,b:Vec,c:Vec,d:Vec,color:number,finish:Finish="paint") {
    const group = batch(finish,a.z);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const col = rgb(color), i = group.positions.length/3;
    for (const p of [a,b,c,d]) {
      group.positions.push(p.x,p.y,p.z);
      group.normals.push(n.x,n.y,n.z);
      group.colors.push(col.r,col.g,col.b);
    }
    group.index.push(i,i+1,i+2);
    if (c!==d) group.index.push(i,i+2,i+3);
  }
  const cube = new T.BoxGeometry();
  const stone = new T.SphereGeometry(1,9,6);
  const spindle = new T.CylinderGeometry(1,1,1,10);
  const point = v(), normal = v(), m = new T.Matrix4(), n = new T.Matrix3();
  const q = new T.Quaternion(), scale = v();
  function mould(g:T.BufferGeometry,at:Vec,color:number,sx:number,sy:number,sz:number,
      rotation = new T.Euler(),finish:Finish="paint") {
    const group = batch(finish,at.z);
    m.compose(at,q.setFromEuler(rotation),scale.set(sx,sy,sz));
    n.getNormalMatrix(m);
    const col = rgb(color), base = group.positions.length / 3;
    const { position, normal: normals } = g.attributes;
    for (let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(m);
      normal.fromBufferAttribute(normals,i).applyNormalMatrix(n);
      group.positions.push(point.x,point.y,point.z);
      group.normals.push(normal.x,normal.y,normal.z);
      const shade = .80 + .20*T.MathUtils.clamp((point.y-at.y)/sy+.6,0,1);
      group.colors.push(col.r*shade,col.g*shade,col.b*shade);
    }
    for (const i of g.index!.array) group.index.push(base+i);
  }
  function block(p:Vec,w:number,h:number,d:number,color:number,yaw=0,tilt=0,finish:Finish="paint") {
    mould(cube,p,color,w,h,d,new T.Euler(0,yaw,tilt,"YXZ"),finish);
  }
  function sphere(p:Vec,x:number,y:number,z:number,color:number,finish:Finish="terrain") {
    mould(stone,p,color,x,y,z,undefined,finish);
  }
  function pole(p:Vec,r:number,h:number,color:number) { mould(spindle,p,color,r,h,r); }
  function release() {
    const materials = new Map<Finish,T.MeshStandardMaterial>();
    for (const [name,b] of batches) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(b.positions,3));
      g.setAttribute("normal", new T.Float32BufferAttribute(b.normals,3));
      g.setAttribute("color", new T.Float32BufferAttribute(b.colors,3));
      g.setIndex(b.index);
      const style = b.finish;
      if (!materials.has(style)) materials.set(style,new T.MeshStandardMaterial({
        vertexColors:true, side:T.DoubleSide,
        emissive:style==="light"?0xffb348:0, emissiveIntensity:.62,
        roughness:style==="water"?.25:style==="paint"?.52:.89,
        metalness:style==="water"?.2:.02,
      }));
      const mesh = new T.Mesh(g,materials.get(style));
      mesh.name = name;
      mesh.castShadow = style==="paint" || style==="terrain";
      mesh.receiveShadow = style!=="light";
      root.add(mesh);
    }
    batches.clear();
    for(const g of [cube,stone,spindle]) g.dispose();
    return root;
  }
  return {release,panel,block,pole,sphere,mould};
}

type Workshop = ReturnType<typeof workshop>;

// A local copy of each road cross-section, used to keep flags, striped kerbs,
// chevron boards and lane paint registered to exactly the same physical path.
function speedway({panel,block,pole}:Workshop, route:Route) {
  const count = (route.length + 7)*2;
  const rows = Array.from({length:count+1},(_,i)=>route.sample(i*.5));
  function pos(i:number,lateral:number,height:number) {
    const {p,dir}=rows[i];
    return v(p.x + dir.z*lateral,height,p.z - dir.x*lateral);
  }
  for (let i=0;i<count;i++) {
    function ribbon(l:number,r:number,y:number,color:number,h=y) {
      panel(pos(i,l,y),pos(i+1,l,y),pos(i+1,r,h),pos(i,r,h),color,"road");
    }
    ribbon(-3.05,3.05,0,0x394450);
    ribbon(-4.1,4.1,-.078,0xd6a263);
    if (i%8<4 && i>4 && Math.abs(i - route.length*2)>4) ribbon(-.065,.065,.016,cream);
    for (const side of [-1,1]) {
      const bend = rows[i].curvature;
      const outer = bend*side<-.045;
      const edge = 3.04*side;
      // Warm maple trim, raised enamel curbing and twin ivory pinstripes.
      ribbon(2.79*side,2.89*side,.013,cream);
      const kerb = Math.abs(bend)>.015 ? (i%5<3?vermilion:cream) : 0xf1ac59;
      ribbon(edge,3.48*side,.07,kerb);
      ribbon(edge,edge,.07,kerb,-.08);
      ribbon(3.48*side,3.48*side,.07,0xbb7242,-.11);
      if (outer && i%3===0) {
        const pin = pos(i,3.71*side,.29);
        block(pin,.14,.79,.14,navy,rows[i].yaw);
        block(pos(i,3.71*side,.63),.19,.12,.19,brass,rows[i].yaw);
      }
      if (outer) {
        const e=3.58*side;
        ribbon(e,e,.15,0xf5c781,.51);
        ribbon(e,e+.15*side,.51,cream);
      }
    }
  }

  // Three brief stretches of timber fencing mark the straights. No crossbar
  // spans the racing line, which also keeps the overhead view unobstructed.
  for(const [first,last,side] of [[4,16,-1],[49,65,1],[127,165,1],[228,240,-1],[319,329,1]]) {
    for (let i=first;i<=last;i+=2){
      const offset = 4.36*side;
      if(i===first || i===last || (i-first)%4===0){
        block(pos(i,offset,.31),.17,.86,.19,oak,rows[i].yaw);
        block(pos(i,offset,.75),.21,.095,.22,cream,rows[i].yaw);
      }
      if(i===last)continue;
      for(const height of [.21,.53]) {
        block(pos(i+1,offset-side*.1,height),.08,.15,1.02,0xdb914d,rows[i+1].yaw);
      }
    }
  }
  for (let i=8;i<route.length*2-8;i+=8) {
    const {curvature:k,yaw} = rows[i];
    if (Math.abs(k)<.088) continue;
    const s = Math.sign(k);
    pole(pos(i,-s*4.23,.46),.066,1.17,oak);
    block(pos(i,-s*4.23,1.21),1.49,.87,.16,navy,yaw);
    block(pos(i,-s*4.23,1.21),1.38,.77,.18,brass,yaw);
    // Reflective pairs point into each turn, in the car's local coordinates.
    for (const sign of [-1,1]) for (const j of [-1,1]) {
      const p=pos(i,s*(-4.2+sign*.26),1.21+.117*j).addScaledVector(rows[i].dir,-.10);
      block(p,.42,.115,.034,navy,yaw,.70*s*j);
    }
  }
  for (const start of [true,false]) {
    const at = start ? 2 : route.length*2;
    for (let j=-6;j<6;j++) for (const side of [-1,0,1]) {
      const p = pos(at,j*.45+.225,.021);
      p.z+=.45*side;
      block(p,.45,.023,.45, (j+side)%2 ? cream : 0x141f2c,0,0,"road");
    }
    for(const s of [-1,1]) {
      block(pos(at,s*3.75,.26),.83,.68,.83,navy);
      pole(pos(at,s*3.75,2.22),.099,4.45,oak);
      pole(pos(at,s*3.75,4.50),.15,.22,brass);
      function flag(u:number,y:number) {
        const p = pos(at,s*(3.79 + 2*u),y-.22*u);
        p.z+=.21*sin(u*7);
        return p;
      }
      for (let j=0;j<12;j++) for(let h=0;h<4;h++) {
        const u=j/12,end=(j+1)/12,y=4.33-h*.325;
        const color = start ? (h===3?cream:vermilion) : (Math.floor(j/2)+h)%2?cream:navy;
        panel(flag(u,y), flag(end,y), flag(end,y-.325),flag(u,y-.325),color);
      }
    }
  }
  // Finish bunting beyond the timing line, not above the moving camera.
  const end = route.sample(route.length+2.6).p;
  for (const s of [-1,1]) pole(end.clone().add(v(6.6*s,2.74)),.115,5.63,oak);
  const rope = (x:number) => end.clone().add(v(x,4.65+.02*x*x,0));
  for(let i=0;i<15;i++) {
    const x=-6.6+i*.88;
    panel(rope(x),rope(x+.88),rope(x+.88).add(v(0,.07)),rope(x).add(v(0,.07)),oak);
    const tip=rope(x+.44).add(v(0,-.91,.06));
    panel(rope(x+.06),rope(x+.82),tip,tip,[vermilion,cream,brass,0x40898b][i%4]);
  }
}

// A real vaulted roof, stone voussoirs and lamps inside the short run-off.
// The mouth is seven metres beyond the timing line, clear of the chase rig.
function gallery({block,panel}:Workshop, p:Vec) {
  const at=(x:number,y:number,z:number)=>v(x+p.x,y,z+p.z);
  const arch=(i:number,r:number,z:number)=>at(cos(i*PI/17)*r,1.32+sin(i*PI/17)*r,z);
  const stone=0xa79b8d;
  block(at(0,-.105,3.5),8,.2,7,0x212a35,0,0,"road");
  const far=at(0,1.32,6.8);
  block(at(0,.61,6.8),7.53,1.42,.12,0x192433);
  for(const s of [-1,1]) {
    block(at(s*4.44,.61,3.5),1.51,1.48,7,stone);
    block(at(s*4.46,.16,.23),1.65,.48,1.07,navy);
    block(at(s*4.46,1.16,.23),1.65,.33,1.07,cream);
    block(at(s*3.24,.04,3.5),.39,.1,7,cream);
    for(let j=0;j<4;j++) block(at(s*3.57,1.36,.42+j*1.69),.27,.55,.24,glass,0,0,"light");
  }
  for(let i=0;i<17;i++){
    const a=arch(i,3.72,0), b=arch(i+1,3.72,0);
    const c=arch(i+1,5.16,0), d=arch(i,5.16,0);
    panel(arch(i,3.72,6.8),arch(i+1,3.72,6.8),far,far,0x192433);
    panel(a,b,arch(i+1,3.72,6.8),arch(i,3.72,6.8),navy);
    panel(d,c,arch(i+1,5.16,6.8),arch(i,5.16,6.8),stone);
    panel(a,b,c,d,i===8?vermilion:i%2?0xdac5a6:cream);
    for(let j=0;j<4;j++) {
      const z=.42+j*1.69;
      panel(arch(i,3.66,z),arch(i+1,3.66,z),arch(i+1,3.66,z+.1),arch(i,3.66,z+.1),glass,"light");
    }
  }
}

// Sculpted pines: one gently curved lathe, with the trunk and a ring of
// denser needles beneath each tier. Soft silhouettes even in close-up.
function bough() {
  return new T.LatheGeometry([ [0,0],[.87,.02],[1,.07],[.91,.15],[.63,.39],
    [.39,.64],[.15,.93],[.06,.99],[0,1] ].map(([x,y])=>new T.Vector2(x,y)),9);
}

function rangerHut({block,panel,pole}:Workshop,x:number,z:number,yaw:number,roof:number) {
  const point=(a:number,h:number,b:number)=>v(x+a*cos(yaw)+b*sin(yaw),h,z+b*cos(yaw)-a*sin(yaw));
  const timber=0x885133, white=0xffeac3;
  block(point(0,.17,0),5.36,.68,4.95,timber,yaw);
  block(point(0,1.62,0),4.94,2.7,4.46,white,yaw);
  block(point(0,.49,0),5.15,.17,4.64,0xfebc66,yaw);
  for(const s of [-1,1]) {
    const top=point(0,4.73,s*2.2);
    panel(point(-2.43,2.93,s*2.2),point(2.43,2.93,s*2.2),top,top,timber);
    block(point(s*1.49,3.88,0),3.86,.27,5.52,roof,yaw,-s*.569);
    for(const j of [-1,1]){
      block(point(s*1.49,3.76,j*2.77),3.91,.18,.12,cream,yaw,-s*.569);
      block(point(s*2.42,1.67,j*2.18),.23,2.69,.23,timber,yaw);
      block(point(s*2.48,1.94,j*1.07),.26,1.34,1.18,timber,yaw);
      block(point(s*2.54,1.95,j*1.07),.19,1.09,.95,glass,yaw,0,"light");
      block(point(s*2.62,1.96,j*1.07),.10,1.15,.11,timber,yaw);
      block(point(s*2.62,1.98,j*1.07),.10,.11,1.07,timber,yaw);
    }
    for(const j of [-1,1]){
      block(point(s*1.51,1.79,j*2.25),1.26,1.45,.2,timber,yaw);
      block(point(s*1.51,1.79,j*2.33),1.01,1.18,.11,glass,yaw,0,"light");
      block(point(s*1.51,1.79,j*2.42),1.13,.12,.1,timber,yaw);
      block(point(s*1.51,1.79,j*2.42),.12,1.24,.1,timber,yaw);
      block(point(s*1.51,1.04,j*2.48),1.44,.23,.53,roof,yaw);
    }
    block(point(s*2.09,.52,-2.78),.14,1.63,.14,timber,yaw);
    block(point(s*1.55,1.29,-2.78),1.27,.13,.15,timber,yaw);
  }
  block(point(0,4.91,0),.39,.27,5.59,cream,yaw);
  block(point(1.56,4.38,.76),.63,2.24,.71,timber,yaw);
  block(point(1.56,5.46,.76),.84,.25,.91,cream,yaw);
  block(point(0,1.45,-2.33),1.08,2.15,.16,navy,yaw);
  block(point(0,1.93,-2.43),.69,.67,.09,glass,yaw,0,"light");
  block(point(0,.18,-2.69),1.81,.38,1.16,oak,yaw);
  pole(point(.35,1.17,-2.49),.07,.14,brass);
}

// The far peaks are irregular rings rather than scaled cones. A dipping
// snowline and alternating triangular facets catch the key light differently.
function summit({panel}:Workshop,x:number,z:number,r:number,h:number,seed:number) {
  const count=14;
  function rock(i:number,tier:number) {
    const theta=i*2*PI/count;
    const height=[-.24,.23,.57+.097*sin(5*theta+seed),.81,.98][tier];
    const spread=[1,.74,.38,.15,.016][tier]*r*
      (1+.16*sin(7*theta+.3*seed)+.08*cos(3*theta+seed));
    return v(x+spread*cos(theta)+tier*.039*r*sin(seed),
      height<0?height:h*height,z+spread*sin(theta)+tier*.04*r*cos(seed));
  }
  const tones=[[0x6c8764,0x71856a,0x829360],[0x7c8288,0x8294a3,0x9d9282],
    [0xcaddeb,0xfaf6f2,0xe2edf6],[0xfffbf3,0xf2f6fd,0xf8ece0]];
  for (let k=0;k<4;k++) for (let i=0;i<count;i++) {
    const a=rock(i,k), b=rock(i,k+1), c=rock(i+1,k+1), d=rock(i+1,k);
    panel(a,b,c,c,tones[k][(i+k+seed)%3],"terrain");
    panel(a,c,d,d,tones[k][(2*i+seed)%3],"terrain");
    if(k===3) {
      const peak = v(x+.156*r*sin(seed),h,z+.16*r*cos(seed));
      panel(b,peak,c,c,cream,"terrain");
    }
  }
}

function balloon({block,panel}:Workshop,x:number,z:number,y:number,r:number,paint:number) {
  const contour = [[.14,-1.18],[.4,-.93],[.78,-.44],[.94,-.11],
    [1,.24],[.93,.58],[.78,.84],[.54,1.04],[.27,1.13],[0,1.15]];
  function vertex(i:number,j:number) {
    const angle=i*PI/12, radius=contour[j][0]*r*(i%2?1:.955);
    return v(x+cos(angle)*radius,y+contour[j][1]*r,z+sin(angle)*radius);
  }
  for(let j=0;j<contour.length-1;j++) for(let i=0;i<24;i++) {
    panel(vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j),i%4<2?paint:cream);
    if(j===0){
      const mid=v(x,y-1.18*r,z);
      panel(vertex(i,0),vertex(i+1,0),mid,mid,oak);
    }
  }
  for(const s of [-1,1]) block(v(x+s*.12*r,y-1.29*r,z),.03*r,.31*r,.03*r,navy);
  block(v(x,y-1.5*r,z),.34*r,.23*r,.34*r,oak);
  block(v(x,y-1.41*r,z),.39*r,.04*r,.39*r,brass);
}

// Small oval harbour with a sailing dinghy and mooring pontoons.
function lake({block,panel,pole,mould}:Workshop, x:number,z:number,rx:number,rz:number) {
  const cylinder=new T.CylinderGeometry(1,1,1,44);
  for(const [scale,y,color] of [[1,.004,0xf4d78c],[.94,.036,0x63cec9],[.805,.06,0x309ab0]]) {
    mould(cylinder,v(x,y-.1,z),color,rx*scale,.2,rz*scale,undefined,"water");
  }
  cylinder.dispose();
  for(let i=-4;i<5;i++){
    const dx=.68*sin(1.5*i), dz=.14*i;
    block(v(x+dx*rx,.078,z+dz*rz),.68,.016,.085,0x99dfd9,0,0,"water");
  }
  for (let i=0;i<7;i++) block(v(x-rx+i*.38,.21,z),.34,.18,1.6,0xc17c49);
  for(const side of [-1,1]) pole(v(x-rx+2.26,.27,z+side*.77),.105,.81,oak);
  block(v(x+.39,.25,z+.44),1.95,.41,.75,vermilion);
  block(v(x+.39,.43,z+.44),2.11,.08,.79,cream);
  pole(v(x+.37,1.48,z+.44),.049,2.31,navy);
  const tack=(dx:number,h:number)=>v(x+.37+dx*.77,h,z+.44-dx*.64);
  for(const sign of [-1,1]) {
    const end=tack(sign*1.04,.81);
    panel(tack(sign*.1,.81),tack(sign*.1,sign<0?2.29:1.96),end,end,sign<0?0xfff7da:brass);
  }
  const tip=tack(.69,2.49);
  panel(tack(0,2.36),tack(0,2.63),tip,tip,vermilion);
}

export function cornerWorld(bends:number) {
  const route = cornerRoute(bends);
  const scene = workshop();
  const {block,sphere,pole,mould}=scene;
  const end=route.sample(route.length).p.z;
  const samples=Array.from({length:176},(_,i)=>route.sample(i).p);
  block(v(0,-.244,(end+49)/2),90,.14,end-17,0xaa6633,0,0,"terrain");
  block(v(0,-.159,(end+49)/2),89.8,.073,end-17,0xe8b567,0,0,"terrain");
  block(v(0,-.139,(end+49)/2),89.2,.055,end-17.26,0x88ab68,0,0,"terrain");
  speedway(scene,route);
  gallery(scene,route.sample(route.length+7).p);
  // Space for the camera AND the car, including the interior of each hairpin.
  function clearance(x:number,z:number) {
    let best=1e8;
    for(const p of samples) best=Math.min(best, (x-p.x)**2+(z-p.z)**2);
    return Math.sqrt(best);
  }
  const occupied:[number,number,number][]=[];
  function reserve(x:number,z:number,r:number) { occupied.push([x,z,r]); }
  function land(x:number,z:number,r:number) {
    return !occupied.some(([a,b,w])=>(a-x)**2+(b-z)**2 < (w+r)**2);
  }
  const cove = (samples[85].z + samples[112].z)/2;
  const shore = Math.min(6,clearance(4,cove)-3.95);
  lake(scene,4,cove,6.4,Math.max(2.35,shore));
  reserve(4,cove,6.5);
  const cottages = [
    [9,47,-.7,vermilion],[-12,42,2.7,0x357470],
    [-18,samples[61].z+9,.27,vermilion],
    [18,samples[85].z-6,-.79,0xc63d25],
    [-17,samples[134].z+8,.88,vermilion],
    [6,end-16,-1.42,0x41607a],[-4,end-1,.4,vermilion],
  ];
  for (const [x,z,angle,roof] of cottages) {
    if (clearance(x,z)<8.1 || !land(x,z,4)) continue;
    rangerHut(scene,x,z,angle,roof);
    reserve(x,z,4.1);
  }
  const ridges = [
    [-37,47,10,13],[-40,57,7,17],[-38,69,8,13],
    [30,52,12,13],[36,cove-6,12,19],[32,cove+8,10,14],
    [-29,end-12,15,15],[-34,end+3,13,18],
    [-16,end+8,11,18],[-7,end+11,8,13],
    [4,end+19,4.3,9],[16,end+11,8.7,13],[24,end+6,14,24],[34,end+6,11,17],
  ];
  ridges.forEach(([x,z,r,h],i)=>{
    const radius=Math.min(r,(clearance(x,z)-4.45)/1.22);
    summit(scene,x,z,radius,h,i+1);
    reserve(x,z,radius*.75);
  });
  reserve(samples[route.length].x,end+10,6.55);
  balloon(scene,11,69,13,2.45,0xff9637);
  balloon(scene,-19,end-2,17,3.4,0xde4628);
  // Stable placement keeps changes to track geometry easy to compare.
  let seed=723;
  const rand=() => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const needles=bough();
  for (let i=0;i<230;i++) {
    const x=rand()*76-38, z=36+rand()*(end-28);
    const gap=clearance(x,z);
    if(gap<5.55 || !land(x,z,1)) continue;
    const size=Math.min(.82+rand()*1.05,(gap-4.3)/2.85);
    const tone=[0x326650,0x386c55,0x5d863d,0x56895d,0x496744][i%5];
    const hill=gap>9 && i%3===0 ? Math.min(gap*.25,2.15):0;
    if(hill) sphere(v(x,-.22,z),hill*2,hill,hill*1.79,0x749c4d);
    pole(v(x,hill+size*.54-.19,z),.17*size,1.13*size,0x915137);
    for(let j=0;j<3;j++) {
      const w=size*(1.08-.168*j);
      mould(needles,v(x,hill+(.56+.77*j)*size-.16,z),tone,w,size*1.55,w,undefined,"terrain");
    }
    reserve(x,z,size*.78);
  }
  needles.dispose();
  const berry=new T.SphereGeometry(.1,5,3);
  for(let i=0;i<325;i++) {
    const sample=route.sample(rand()*route.length),side=i%2?-1:1;
    const {p,dir}=sample;
    const r=rand()*.65+.32;
    const offset=side*(4.75+r+rand()*6);
    const x=p.x+dir.z*offset, z=p.z-dir.x*offset;
    if(z<34 || clearance(x,z)<4.55+r || !land(x,z,.34))continue;
    const rock=i%7===0;
    const color=rock?0x9d9f98:[0x608a45,0x88a649,0x438058,0xa0b45b,0x78a65a][i%5];
    sphere(v(x,-.18,z),r*1.17,r*.92,r,color);
    if(rock || r<.58)continue;
    // Tiny clusters of enameled berries set into the curved canopy.
    for(let j=0;j<4;j++){
      const phi=i+j*2.4, a=.23+.17*j;
      const p=v(x+r*a*1.17*sin(phi),-.18+r*.92*Math.sqrt(1-a*a),z+r*a*cos(phi));
      mould(berry,p,[cream,brass,vermilion][i%3],1,1,1,undefined,"terrain");
    }
  }
  berry.dispose();
  return {root:scene.release(), ...route};
}
