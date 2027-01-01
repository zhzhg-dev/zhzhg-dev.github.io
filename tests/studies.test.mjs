import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { componentHarness, loadSource, repository, treeNodes, treeText } from "./support/source-harness.mjs";

const { projects } = loadSource(resolve(repository, "src/data/profile.ts"));
function bench(slug) {
  const fixture = componentHarness("StudyInstrument", { project:projects.find(p=>p.slug===slug) });
  const content = () => {
    const root = fixture.render();
    const child = root.props.children;
    return child.type(child.props);
  };
  const find = kind => treeNodes(content()).filter(node=>node.type===kind);
  return {
    text: () => treeText(content()),
    select: label => find("button").find(b=>treeText(b).replaceAll(" ", "") === label.replaceAll(" ", "")).props.onClick(),
    slide: value => find("input")[0].props.onChange({target:{value}}),
    dispose:fixture.dispose,
  };
}

test("the illustrated cloud sequence changes the visibility without claiming a forecast", () => {
  const lab = bench("peakwindow");
  try {
    assert.match(lab.text(), /Cloud cover/);
    lab.slide(0);
    assert.match(lab.text(), /Summit visible.*10:00/);
    lab.slide(60);
    assert.match(lab.text(), /11:00.*not a forecast/);
  } finally { lab.dispose(); }
});

test("SAC comparison preserves the four measured simulation means", () => {
  const lab = bench("learn-to-race");
  try {
    assert.match(lab.text(), /0\.68 laps/);
    lab.select("1 track");
    assert.match(lab.text(), /0\.11 laps/);
    lab.select("20 synthetic");
    assert.match(lab.text(), /0\.16 laps/);
    lab.select("100 tracks");
    assert.match(lab.text(), /0\.75 laps.*not a success rate/);
  } finally { lab.dispose(); }
});

test("changing vowel and tube length updates the local formant model", () => {
  const lab = bench("evovox");
  try {
    assert.match(lab.text(), /730 \/ 1090 \/ 2440 Hz/);
    lab.select("/i/");
    assert.match(lab.text(), /270 \/ 2290 \/ 3010 Hz/);
    lab.slide(20);
    assert.match(lab.text(), /230 \/ 1947 \/ 2559 Hz/);
  } finally { lab.dispose(); }
});
