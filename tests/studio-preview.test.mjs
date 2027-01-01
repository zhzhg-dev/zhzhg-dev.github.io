import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { componentHarness, elements, loadSource, plainText, repository, treeNodes as nodes, treeText as textOf, withGlobals } from "./support/source-harness.mjs";

const { default: App } = loadSource(resolve(repository, "src/App.tsx"));
const { StudioHome } = loadSource(resolve(repository, "src/components/StudioHome.tsx"));

function browserAt(address, callback, matchMedia = () => ({ matches: false })) {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  if (address) {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { location: new URL(address), history: { state: null }, matchMedia },
    });
  } else delete globalThis.window;
  try { return callback(); }
  finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
  }
}

function renderPage(page, address) {
  return browserAt(address, () => renderToStaticMarkup(createElement(App, { page })));
}

function studioHarness() {
  return componentHarness("StudioHome").render;
}

test("the studio introduction is the default Home design with or without query parameters", () => {
  const defaultHtml = renderPage("home");
  assert.match(defaultHtml, /class="studio-hero"/);
  assert.match(defaultHtml, /class="portfolio-shell studio-site"/);
  for (const search of ["", "?v=93d0796", "?design=Studio", "?design=unknown", "?design=studio&ref=preview"]) {
    const html = renderPage("home", `https://zhzhg-dev.github.io/${search}`);
    assert.match(html, /class="studio-hero"/);
    assert.match(html, /class="portfolio-shell studio-site"/);
    assert.doesNotMatch(html, /personal-home__hero|Compare with the current website/);
  }
});

test("all six pages share the studio system and highlight the actual destination", () => {
  const destinations = ["/", "/experience/", "/projects/", "/campus/", "/contact/", "/resume/"];
  for (const page of ["home", "experience", "projects", "campus", "contact", "resume"]) {
    const path = page === "home" ? "/" : `/${page}/`;
    const html = renderPage(page, `https://zhzhg-dev.github.io${path}?design=studio`);
    assert.match(html, /class="portfolio-shell studio-site"/);
    if (page !== "home") assert.doesNotMatch(html, /class="studio-hero"/);
    assert.match(html, new RegExp(`class="page-${page}"`));
    assert.equal(elements(html, "h1").length, 1, page);
    const header = elements(html, "header").find(item => item.class === "site-header");
    const tabs = elements(header.markup, "nav").find(item => item.id === "site-navigation");
    const actions = elements(header.markup, "a");
    assert.deepEqual(elements(tabs.markup, "a").map(item => item.href), destinations.slice(0, 5));
    assert.equal(actions.find(item => item.class === "studio-contact-link").href, "/resume/");
    assert.deepEqual(actions.filter(item => item["aria-current"] === "page").map(item => item.href), [path]);
  }
  const html = renderPage("home", "https://zhzhg-dev.github.io/");
  for (const href of destinations) {
    assert.ok(html.includes(`href="${href}"`), `keep the actual ${href} route`);
  }
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /href="#main-content"/);
  assert.match(html, /id="main-content"/);
  const feature = elements(html, "section").find(item => item.id === "studio-about");
  assert.match(feature.markup, /href="\/experience\/#game-design-agent"/);
  assert.match(feature.markup, /href="\/experience\/#model-evaluation"/);
  assert.match(feature.markup, /id="playground"/);
  const shelf = elements(html, "section").find(item => item.id === "questions");
  const cases = elements(shelf.markup, "a").map(item => item.href).filter(href => href.startsWith("/projects/#"));
  assert.deepEqual(cases, ["/projects/#evovox", "/projects/#learn-to-race", "/projects/#peakwindow"]);
  assert.doesNotMatch(html, /Compare with the current website/);
});

test("the illustrated introduction preserves current personal facts and one meaningful hero image", () => {
  const html = renderToStaticMarkup(createElement(StudioHome));
  const hero = elements(html, "section").find(item => item.id === "top")?.markup;
  assert.ok(hero, "the studio hero remains a distinct introduction above the personal display");
  const text = plainText(html);
  assert.match(text, /Grant\s*\./);
  assert.doesNotMatch(text, /Grant\s+Zhang/);
  const campus = plainText(renderPage("campus"));
  for (const fact of ["Master of Information Technology", "University of Auckland", "Mathematics"]) {
    assert.ok(campus.includes(fact), `preserve ${fact} on Campus`);
    assert.ok(!text.includes(fact), `keep ${fact} off the Home page`);
  }
  assert.match(plainText(hero), /Game AI Product Management/);
  assert.match(plainText(hero), /AI agents.*game designers.*Tencent.*LIGHTSPEED STUDIOS/i);
  assert.doesNotMatch(plainText(hero), /\bintern(?:ship)?\b/i);
  const heroLinks = elements(hero, "a");
  assert.deepEqual(heroLinks.slice(0, 2).map(item => [item.href, item.text]), [
    ["/experience/", "Explore my work"], ["/resume/", "View résumé"],
  ]);
  assert.equal(heroLinks.find(item => item["aria-label"] === "Listen to EvoVox").href, "/projects/#evovox");
  assert.equal(heroLinks.find(item => item["aria-label"] === "Read my résumé").href, "/resume/");
  assert.doesNotMatch(text, /Incoming|Open to internship|seeking a role|looking for (?:a|an) (?:role|internship)|scheduled to start/i);
  assert.doesNotMatch(text, /David Heckhoff|Dennis Snellenberg|production-ready|award-winning/i);
  assert.equal((hero.match(/<img\b/g) || []).length, 1);
  assert.match(hero, /src="\/studio\/alpine-day-1672\.webp"/);
  assert.match(hero, /width="1672"/);
  assert.match(hero, /height="941"/);
  assert.match(hero, /fetchPriority="high"|fetchpriority="high"/);
  assert.match(hero, /alt="[^"]*(?:workspace|studio)[^"]*"/i);
  assert.doesNotMatch(hero, /loading="lazy"/);
  assert.equal(elements(hero, "canvas").length, 1);
  assert.doesNotMatch(html, /<iframe\b|<video\b/);
  assert.match(html, /<aside\b[^>]*aria-label="Workspace detail"[^>]*hidden=""/);
});

test("entering the studio loads only its default lighting without preloading the alternate plates", () => {
  const html = renderPage("home");
  const images = html.match(/<(?:link|source|img)\b[^>]*>/gi).join("\n");
  assert.match(images, /\/studio\/alpine-day-1672\.webp/);
  assert.doesNotMatch(images, /\/studio\/alpine-(?:blue|gold)-|grant-cozy-studio-v2/);
  const assets = ["alpine-day-1672.webp"];
  const bytes = assets.reduce((sum, file) => sum + readFileSync(resolve(repository, "public/studio", file)).length, 0);
  assert.ok(bytes < 190 * 1024, "the largest daylight plate stays under 190 KiB");
});

test("studio colour choices are user-triggered, mutually exclusive and do not interrupt a workspace note", () => {
  const render = studioHarness();
  const lights = ["Daylight", "Golden hour", "Blue hour"];
  const state = () => {
    const current = nodes(render());
    const toggle = current.find(node => node.props.className === "light-toggle");
    const group = current.find(node => node.props.role === "group" && node.props["aria-label"] === "Studio colours");
    assert.ok(group && toggle);
    assert.equal(group.props.id, toggle.props["aria-controls"]);
    assert.equal(group.props.hidden, !toggle.props["aria-expanded"]);
    const choices = nodes(group).filter(node => node.type === "button");
    assert.deepEqual(choices.map(textOf), lights);
    for (const choice of choices) assert.equal(choice.props.type, "button");
    return { toggle, group, choices, hero: current.find(node => node.type === "section" && node.props.id === "top") };
  };
  assert.equal(state().group.props.hidden, true);
  assert.deepEqual(state().choices.map(choice => choice.props["aria-pressed"]), [true, false, false]);
  assert.equal(state().hero.props.className, "studio-hero");
  const screen = nodes(render()).find(node => node.props["aria-label"] === "Game design agent");
  screen.props.onClick({ currentTarget: { focus() {} } });
  let restored = 0;
  state().toggle.props.ref.current = { focus() { restored++; } };
  for (const [index, light] of [[1, "gold"], [2, "blue"], [0, "day"]]) {
    state().toggle.props.onClick();
    const open = state();
    assert.equal(open.group.props.hidden, false);
    open.choices[index].props.onClick();
    const { toggle, group, choices, hero } = state();
    assert.equal(group.props.hidden, true);
    assert.equal(textOf(toggle), lights[index]);
    assert.equal(hero.props["data-light"], light);
    assert.deepEqual(choices.map(option => option.props["aria-pressed"]), lights.map((_, i) => i === index));
    const note = nodes(hero).find(node => node.type === "aside" && node.props["aria-label"] === "Workspace detail");
    assert.equal(note.props.hidden, false);
    assert.ok(textOf(note).includes("Inside a design brief"));
  }
  state().toggle.props.onClick();
  state().hero.props.onKeyDown({ key: "Escape" });
  assert.equal(state().group.props.hidden, true);
  assert.equal(nodes(render()).find(node => node.type === "aside").props.hidden, false);
  assert.equal(restored, 4);
  const source = readFileSync(resolve(repository, "src/components/StudioHome.tsx"), "utf8");
  assert.doesNotMatch(source, /localStorage|sessionStorage|\bsetInterval\s*\(|\bfetch\s*\(/);
});

test("the coupe opens a dedicated garage; the adjustable bend, car and monitor stay in sync", () => {
  let reduced = false;
  let next = 0;
  const frames = new Map();
  withGlobals({
    window: { matchMedia: () => ({ matches: reduced }) },
    performance: { now: () => 0 },
    requestAnimationFrame(callback) { frames.set(++next, callback); return next; },
    cancelAnimationFrame(id) { frames.delete(id); },
  }, () => {
    const studio = componentHarness("StudioHome");
    const state = () => {
      const tree = nodes(studio.render());
      studio.flushEffects();
      const component = name => tree.find(node => node.type?.name === name)?.props;
      const trigger = tree.find(node => node.props.className === "try-track").props;
      const editor = tree.find(node => node.props.id === trigger["aria-controls"]);
      assert.equal(editor.props.hidden, !trigger["aria-expanded"]);
      const board = component("TrackBoard"), car = component("Circuit"), screen = component("Dashboard");
      assert.equal(!!board, car.active);
      if (board) {
        assert.equal(board.bend, car.bend);
        assert.equal(board.bend, screen.bend);
        assert.equal(board.progress, car.position);
        assert.equal(board.progress, screen.progress);
      } else assert.equal(screen, undefined);
      return { board, car, trigger, hero: tree.find(node => node.props.id === "top") };
    };
    const frame = time => {
      for (const [id, callback] of [...frames]) {
        frames.delete(id);
        callback(time);
      }
      return state().board;
    };
    try {
      const entrance = state();
      assert.equal(entrance.board, undefined);
      entrance.trigger.onClick();
      const initial = state().board;
      initial.onBend(85);
      assert.equal(state().board.bend, 85);
      state().board.onRun();
      assert.equal(state().board.phase, "running");
      const halfway = frame(1500);
      assert.ok(halfway.progress > 0 && halfway.progress < 1);
      assert.equal(frame(6000).phase, "finished");
      assert.equal(state().board.progress, 1);
      assert.equal(frames.size, 0);
      state().board.onRun();
      assert.equal(state().board.phase, "running");
      state().board.onReset();
      assert.equal(state().board.phase, "idle");
      assert.equal(state().board.bend, initial.bend);
      assert.equal(state().board.progress, 0);
      assert.equal(frames.size, 0, "reset cancels in-flight animations");
      state().board.onBack();
      assert.equal(frame(7000), undefined);
      state().car.onOpen();
      const garage = nodes(studio.render()).find(item => item.type?.name === "Garage");
      assert.ok(garage);
      garage.props.onPaint("#428070");
      assert.equal(state().car.paint,"#428070");
      garage.props.onExit();
      state().trigger.onClick();
      reduced = true;
      state().board.onRun();
      state();
      assert.equal(frame(1).phase, "finished", "reduced motion goes directly to the result");
      state().hero.props.onKeyDown({ key: "Escape" });
      assert.equal(frame(2), undefined);
    } finally { studio.dispose(); }
    assert.equal(frames.size, 0, "no animation loop survives leaving the experiment");
  });
});

test("the screen and window workspace notes preserve their real content and close or Escape restores trigger focus", () => {
  const render = studioHarness();
  const targets = [
    ["Game design agent", "Inside a design brief", "#playground"],
    ["Auckland time", "A window on New Zealand", "/projects/#peakwindow"],
  ];
  const clockMounted = current => current.some(node => node.type?.name === "AucklandClock");
  const initial = nodes(render());
  const initialAside = initial.find(node => node.type === "aside");
  assert.equal(initialAside.props.hidden, true);
  assert.equal(initialAside.props["aria-live"], "polite");
  assert.equal(clockMounted(initial), false);
  assert.ok(initial.some(node => node.props.role === "group" && node.props["aria-label"] === "Explore my illustrated workspace"));
  for (const [label, title, href] of targets) {
    let focused = 0;
    const trigger = { focus() { focused++; } };
    const button = nodes(render()).find(node => node.type === "button" && node.props["aria-label"] === label);
    assert.equal(button.props.type, "button");
    assert.equal(button.props["aria-controls"], initialAside.props.id);
    assert.equal(typeof button.props.onClick, "function");
    button.props.onClick({ currentTarget: trigger });
    let current = nodes(render());
    let aside = current.find(node => node.type === "aside");
    assert.equal(aside.props.hidden, false);
    assert.ok(textOf(aside).includes(title));
    assert.equal(clockMounted(nodes(aside)), label === "Auckland time");
    assert.ok(nodes(aside).some(node => node.type === "a" && node.props.href === href));
    const selected = current.filter(node => node.type === "button" && node.props.className?.startsWith("studio-hotspot ") && node.props["aria-pressed"]);
    assert.deepEqual(selected.map(node => node.props["aria-label"]), [label]);
    assert.equal(selected[0].props["aria-expanded"], true);
    const close = current.find(node => node.type === "button" && node.props["aria-label"] === "Close workspace detail");
    assert.equal(close.props.type, "button");
    close.props.onClick();
    assert.equal(nodes(render()).find(node => node.type === "aside").props.hidden, true);
    assert.equal(clockMounted(nodes(render())), false);
    assert.equal(focused, 1);

    nodes(render()).find(node => node.type === "button" && node.props["aria-label"] === label).props.onClick({ currentTarget: trigger });
    current = nodes(render());
    const section = current.find(node => node.type === "section" && node.props.id === "top");
    let prevented = false;
    section.props.onKeyDown({ key: "Escape", preventDefault() { prevented = true; } });
    assert.ok(prevented);
    assert.equal(nodes(render()).find(node => node.type === "aside").props.hidden, true);
    assert.equal(clockMounted(nodes(render())), false);
    assert.equal(focused, 2);
  }

  const sameButton = nodes(render()).find(node => node.type === "button" && node.props["aria-label"] === targets[0][0]);
  sameButton.props.onClick({ currentTarget: { focus() {} } });
  nodes(render()).find(node => node.type === "button" && node.props["aria-label"] === targets[0][0]).props.onClick({ currentTarget: { focus() {} } });
  assert.equal(nodes(render()).find(node => node.type === "aside").props.hidden, true, "pressing the active hotspot again closes its note");
});

test("pointer response is bounded and disabled for touch or reduced motion", () => {
  let fine = true;
  let reduce = false;
  browserAt("https://zhzhg-dev.github.io/?design=studio", () => {
    const render = studioHarness();
    const tree = nodes(render());
    const movement = tree.find(node => node.props.className === "studio-scene__movement");
    const changes = new Map();
    movement.props.ref.current = { style: { setProperty(name, value) { changes.set(name, value); } } };
    const scene = tree.find(node => node.props.className === "studio-scene");
    const event = {
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) },
      clientX: 500,
      clientY: 500,
    };
    scene.props.onPointerMove(event);
    assert.equal(changes.get("--scene-x"), "6px");
    assert.equal(changes.get("--scene-y"), "4px");
    scene.props.onPointerMove({ ...event, clientX: -500, clientY: -500 });
    assert.equal(changes.get("--scene-x"), "-6px");
    assert.equal(changes.get("--scene-y"), "-4px");
    scene.props.onPointerLeave();
    assert.equal(changes.get("--scene-x"), "0px");
    assert.equal(changes.get("--scene-y"), "0px");
    changes.clear();
    fine = false;
    scene.props.onPointerMove(event);
    assert.equal(changes.size, 0);
    fine = true;
    reduce = true;
    scene.props.onPointerMove(event);
    assert.equal(changes.size, 0);
  }, query => ({ matches: query.includes("prefers-reduced-motion") ? reduce : fine }));
});

test("the studio layout has explicit mobile, keyboard-focus and reduced-motion treatment", () => {
  const css = readFileSync(resolve(repository, "src/components/studio-home.css"), "utf8");
  const globalCss = readFileSync(resolve(repository, "src/styles.css"), "utf8");
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /\.studio-scene__movement\s*\{[^}]*transform:\s*none;[^}]*transition:\s*none;/);
  assert.match(css, /\.studio-note\[hidden\]\s*\{\s*display:\s*none;/);
  assert.match(css, /\.studio-hotspot:focus-visible/);
  assert.match(globalCss, /:focus-visible/);
  assert.match(css, /object-fit:\s*contain/);
  assert.doesNotMatch(css, /animation:\s*[^;]*(?:infinite)/);
});
