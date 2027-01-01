import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { componentHarness, loadSource, repository, treeNodes, treeText, withGlobals } from "./support/source-harness.mjs";

const { projects } = loadSource(resolve(repository, "src/data/profile.ts"));

test("the compact collection and shelf preserve project filters and project identity", () => {
  const fixture = componentHarness("StudioProjects", { projects });
  const nodes = () => treeNodes(fixture.render());
  const cards = () => nodes().filter(node => node.type === "article").map(node => node.props.id);
  const filter = label => nodes().find(node => node.props["aria-controls"] === "collection" && treeText(node).startsWith(label)).props.onClick();
  try {
    assert.equal(fixture.render().props["data-view"], "shelf");
    filter("Apps");
    assert.deepEqual(cards(), ["folio", "course-review-system", "svelte-study-planner"]);
    nodes().find(node => node.props["aria-label"] === "Index").props.onClick();
    assert.equal(fixture.render().props["data-view"], "index");
    assert.deepEqual(cards(), ["folio", "course-review-system", "svelte-study-planner"]);
    filter("Simulations");
    assert.deepEqual(cards(), ["evovox", "explainlab", "rumour-propagation"]);
    filter("Machine learning");
    assert.deepEqual(cards(), ["learn-to-race", "peakwindow", "nz-electricity-forecasting"]);
    filter("All");
    assert.deepEqual(cards(), ["evovox", "learn-to-race", "peakwindow", "folio", "explainlab", "nz-electricity-forecasting", "course-review-system", "svelte-study-planner", "rumour-propagation"]);
  } finally { fixture.dispose(); }
});

test("paging within the filtered set replaces the current case rather than trapping Back", () => {
  const writes = [];
  const browser = {
    location: new URL("https://zhzhg-dev.github.io/projects/?lang=en"),
    matchMedia: () => ({ matches: true }),
    history: {
      pushState(state, _, url) { this.state = state; browser.location = new URL(url, browser.location); writes.push("push"); },
      replaceState(state, _, url) { this.state = state; browser.location = new URL(url, browser.location); writes.push("replace"); },
      back() { writes.push("back"); },
    },
  };
  withGlobals({ window: browser }, () => {
    const fixture = componentHarness("StudioProjects", { projects });
    const nodes = () => treeNodes(fixture.render());
    const click = label => nodes().find(node => node.props["aria-label"] === label).props.onClick({ currentTarget: {} });
    try {
      assert.equal(fixture.render().props["data-view"], "shelf");
      nodes().find(node => node.props["aria-label"] === "Index").props.onClick();
      assert.equal(fixture.render().props["data-view"], "index");
      nodes().find(node => node.props["aria-controls"] === "collection" && treeText(node).startsWith("Machine learning")).props.onClick();
      click("View details: NZ Electricity Intelligence");
      click("Next project");
      assert.equal(browser.location.hash, "#learn-to-race");
      click("Next project");
      assert.equal(browser.location.hash, "#peakwindow");
      click("Previous project");
      assert.equal(browser.location.hash, "#learn-to-race");
      click("Close case study");
      assert.deepEqual(writes, ["push", "replace", "replace", "replace", "back"]);
    } finally { fixture.dispose(); }
  });
});
