import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { repository, loadSource, componentHarness, treeNodes, withGlobals } from "./support/source-harness.mjs";
const lib = module => loadSource(resolve(repository,"src/lib",module+".ts"));
const { drive, newLap, cornerLimit } = lib("slot");

test("pedals control velocity; entering too fast causes a slide, unlike braking in advance",()=>{
  const gas=newLap(), brake=newLap();
  for(const lap of [gas,brake])for(let i=0;i<150;i++)drive(lap,"gas",0,140,1/120);
  assert.ok(brake.speed>10);
  assert.ok(cornerLimit(.24)<cornerLimit(.05));
  for(let i=0;i<42;i++){
    drive(gas,"gas",0,140,1/120);
    drive(brake,"brake",0,140,1/120);
  }
  drive(gas,"gas",.24,140,1/120);
  drive(brake,"coast",.24,140,1/120);
  assert.ok(brake.speed<gas.speed);
  assert.equal(gas.slips,1);
  assert.equal(brake.slips,0);
});

test("a closed lap follows its geometry, stops on the line and does not restart itself",()=>{
  const {course}=lib("miniature");
  const {length,sample}=course();
  assert.ok(sample(0).p.distanceTo(sample(length).p)<1e-6);
  const lap=newLap();
  drive(lap,"coast",0,length,.1);
  assert.deepEqual(lap,newLap());
  for(let i=0;i<3600&&!lap.complete;i++)drive(lap,"gas",sample(lap.distance).curvature,length,1/120);
  assert.equal(lap.complete,true);
  assert.ok(lap.time>length/17 && lap.time<25);
  assert.equal(lap.distance,length);
  const finish={...lap};
  drive(lap,"gas",0,length,1/120);
  assert.deepEqual(lap,finish);
});

test("the car uses real meshes; all four wheels roll but only the front axle steers",()=>{
  const {createMotorcar}=lib("motorcar");
  const {root,update}=createMotorcar();
  const [body,...wheels]=root.children;
  let meshes=0;
  root.traverse(o=>{if(o.isMesh) { meshes++; assert.ok(o.geometry.attributes.position.count>0); }});
  assert.ok(meshes>10);
  assert.equal(wheels.length,4);
  update({spin:1.5,steer:.34,lean:.035,pitch:-.02,paint:"#428070",night:true,brake:true});
  assert.equal(body.rotation.z,.035);
  assert.equal(body.rotation.x,-.02);
  assert.equal(wheels.filter(w=>w.rotation.y===.34).length,2);
  for (const w of wheels) {
    assert.equal(w.rotation.y,w.position.z<0?.34:0);
    assert.equal(w.children[0].rotation.x,-1.5);
  }
});

test("the studio car opens an independent garage and stays in the chosen paint on exit",()=>{
  withGlobals({window:{matchMedia:()=>({matches:false})}},()=>{
    const home=componentHarness("StudioHome");
    const props=name=>treeNodes(home.render()).find(n=>n.type?.name===name)?.props;
    try {
      props("Circuit").onOpen();
      assert.ok(props("Garage"));
      assert.equal(props("TrackBoard"),undefined);
      props("Garage").onPaint("#428070");
      props("Garage").onExit();
      assert.equal(props("Garage"),undefined);
      assert.equal(props("Circuit").paint,"#428070");
    }finally{home.dispose();}
  });
});
