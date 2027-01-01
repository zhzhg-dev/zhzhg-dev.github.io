import assert from "node:assert/strict";
import test from "node:test";
import {resolve} from "node:path";
import {loadSource, repository, withGlobals} from "./support/source-harness.mjs";

const file = name => resolve(repository, "src/lib", name + ".ts");
const {cornerRoute}=loadSource(file("cornerWorld"));
const {defaults}=loadSource(file("lastCorner"));

function session(testRun){
  const frames=new Map();
  let now=1000, id=0, view, ghost, disposed=false;
  let route=cornerRoute(50);
  const stage={
    sample:d=>route.sample(d),length:route.length,
    changeLayout:b=>{route=cornerRoute(b)},
    dispose:()=>{disposed=true},
    lowerResolution(){},
    race:(_,last)=>{if(last?.distance)ghost=last.distance},
    intro(){},
  };
  const cache=new Map([[file("raceStage"),{exports:{buildStage:()=>stage}}]]);
  const {mountRace}=loadSource(file("raceEngine"),undefined,cache);
  const host={
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id},
    cancelAnimationFrame:key=>frames.delete(key),
    window:new EventTarget(),document:new EventTarget(),
  };
  withGlobals(host,()=>{
    const engine=mountRace({}, "orange","day",v=>{view=v},{width:0},false);
    function advance(count){
      for(let i=0;i<count;i++){
        now+=1000/60;
        const queued=[...frames.values()];
        frames.clear();
        assert.ok(queued.length<=1);
        queued.forEach(fn=>fn(now));
      }
    }
    testRun({engine,advance,state:()=>view,host,ghost:()=>ghost});
    engine.dispose();
    assert.ok(disposed);
    assert.equal(frames.size,0);
  });
}

test("inspecting the escape and switching tabs suspend the right clock",()=>{
  session(({engine,advance,state,host})=>{
    advance(80);
    assert.equal(state().phase,"intro");
    engine.seek(2.68);
    engine.orbit(40,-35);
    advance(200);
    assert.equal(state().tick,2.68);
    engine.pause();
    advance(400);
    assert.equal(state().phase,"ready");
    engine.start(defaults);
    advance(300);
    host.window.dispatchEvent(new Event("blur"));
    const {time,paused}=state();
    assert.ok(paused && time>0);
    advance(200);
    assert.equal(state().time,time);
    engine.pause();
    advance(1200);
    assert.equal(state().phase,"finish");
  });
});

test("replay uses recorded inputs, and ghosts keep their original clock on a new layout",()=>{
  session(({engine,advance,state,ghost})=>{
    engine.show(false);
    engine.start(defaults);
    advance(245);
    engine.hold("drift",true);
    advance(54);
    engine.hold("drift",false);
    engine.hold("boost",true);
    advance(1200);
    const first=state();
    assert.ok(first.finish>0);
    engine.start(defaults,true);
    advance(1300);
    assert.equal(state().finish,first.finish);
    assert.equal(state().rival,first.rival);
    assert.ok(ghost()>150);
    engine.start({...defaults,bends:100,rival:"calm"},true);
    advance(1300);
    assert.ok(state().projected);
    assert.equal(state().previous,first.finish);
    assert.notEqual(state().finish,first.finish);
  });
});
