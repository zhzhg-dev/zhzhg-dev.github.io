import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { loadSource, repository, renderAt, plainText, attributes, elements, componentHarness, treeNodes, treeText, withGlobals } from "./support/source-harness.mjs";

const { default: App } = loadSource(resolve(repository, "src/App.tsx"));
const { StudioProjects } = loadSource(resolve(repository, "src/components/StudioProjects.tsx"));
const data = loadSource(resolve(repository, "src/data/profile.ts"));
const { projects, profile } = data;

function primaryNavigation(html) {
  return elements(html, "nav").find(nav => nav["aria-label"] === "Primary navigation");
}

function assertPersonalBackground(html, { complete = true } = {}) {
  const text = plainText(html);
  for (const role of data.experience) {
    const facts = [role.role, role.organisation, role.period, role.summary];
    if (complete) facts.push(...[role.scope, ...Object.values(role.story ?? {})].filter(Boolean));
    for (const fact of facts) assert.ok(text.includes(fact), `preserve ${fact}`);
  }
  for (const item of data.education) {
    for (const fact of [item.degree, item.institution, item.period, item.detail, ...(item.honours ?? []), ...item.courseGroups.flatMap(group => [group.label, ...group.courses])].filter(Boolean)) assert.ok(text.includes(fact));
  }
  const { distinction, recognition, entries } = data.community;
  assert.ok(text.includes(distinction));
  assert.ok(text.includes(recognition));
  for (const entry of entries) {
    for (const fact of [entry.title, entry.organisation, entry.period, entry.description, entry.contribution].filter(Boolean)) assert.ok(text.includes(fact));
  }
  for (const id of ["work-title", "education-title", "community-title"]) assert.ok(html.includes(`id="${id}"`));
  assert.doesNotMatch(html, /toolkit-title|studio-toolkit__group/);
}

test("all routes expose the same three real tabs, exactly one active tab and one primary heading", () => {
  for (const page of ["home", "projects", "contact", "experience"]) {
    const html = renderAt(App, { page });
    const nav = primaryNavigation(html);
    assert.ok(nav);
    const links = elements(nav.markup, "a");
    assert.deepEqual(links.map(link => [link.text, link.href]), [["About", "/"], ["Projects", "/projects/"], ["Contact", "/contact/"]]);
    const selected = links.filter(link => link["aria-current"] === "page");
    assert.equal(selected.length, 1);
    assert.equal(selected[0].text, page === "projects" ? "Projects" : page === "contact" ? "Contact" : "About");
    assert.equal(elements(html, "h1").length, 1);
    assert.match(html, /class="portfolio-shell studio-site"/);
    assert.match(html, /href="#main-content"/);
    assert.match(html, /id="main-content"/);
    assert.match(html, /id="top"/);
    const ids = [...html.matchAll(/<[a-z][^>]*>/g)].map(([tag]) => attributes(tag).id).filter(Boolean);
    assert.equal(ids.length, new Set(ids).size, `${page} has no duplicated section or control identifiers`);
    for (const link of elements(html, "a")) {
      const hash = link.href?.startsWith("#") ? link.href.slice(1)
        : page === "home" && link.href?.startsWith("/#") ? link.href.slice(2) : null;
      if (hash) assert.ok(ids.includes(decodeURIComponent(hash)), `${page} keeps the ${link.href} destination`);
    }
    assert.doesNotMatch(html, /Incoming|Open to internship|internship and graduate opportunities|Compare with the current website/i);
    const work = elements(html, "section").find(section => section["aria-labelledby"] === "work-title");
    if (page === "home" || page === "experience") {
      assert.ok(work, `${page} shows the active internship in its work history`);
      const current = elements(work.markup, "li").filter(record => record.class?.split(" ").includes("background-work__entry--current"));
      assert.equal(current.length, 1);
      assert.match(current[0].text, /Tencent/i);
      assert.match(current[0].text, /Game AI Product Management Intern/i);
    } else if (page === "projects") {
      for (const article of elements(html, "article")) assert.doesNotMatch(article.text, /Tencent|腾讯|LIGHTSPEED STUDIOS/i);
    }
    assert.equal(elements(html, "form").length, 0, "no nonfunctional contact form should be advertised");
  }
});

test("About introduces Grant and owns personal background without turning into a project catalogue", () => {
  const html = renderAt(App, { page: "home" });
  const text = plainText(html);
  assertPersonalBackground(html, { complete: false });
  for (const fact of ["Grant", "Master of Information Technology", "Game AI Product Management Intern", "Graduate Teaching Assistant", "University of Auckland", "mathematics"]) assert.ok(text.toLowerCase().includes(fact.toLowerCase()));
  assert.doesNotMatch(text, /Grant\s+Zhang/);
  assert.match(text, /game AI/i);
  const images = [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) => attributes(tag));
  const hero = elements(html, "section").find(section => section.id === "top");
  assert.ok(hero);
  const heroImages = [...hero.markup.matchAll(/<img\b[^>]*>/g)].map(([tag]) => attributes(tag));
  assert.equal(heroImages.length, 1);
  assert.equal(heroImages[0].src, "/studio/room-day-1672.webp");
  const contextualImages = images.filter(image => image.src !== heroImages[0].src);
  assert.deepEqual(contextualImages.map(i=>i.src), ["/studio/portrait.webp"]);
  assert.equal(contextualImages[0].loading, "lazy");
  for (const project of projects) {
    assert.ok(!images.some(image => image.src === project.cover), "the full project-cover gallery belongs on Projects");
    assert.ok(!text.includes(project.description), `${project.title} complete case stays on Projects`);
  }
  assert.doesNotMatch(html, /studio-projects__grid|studio-project-card__cover/);
  const whiteboards = elements(html, "dialog");
  assert.equal(whiteboards.length, 1, "About has its own closed whiteboard experiment, not a project-case catalogue");
  assert.match(whiteboards[0].markup, /Close whiteboard experiment/);
  assert.doesNotMatch(whiteboards[0].markup.slice(0, whiteboards[0].markup.indexOf(">") + 1), /\sopen(?:\s|=|>)/);
  assert.equal(elements(html, "canvas").length, 1);
  assert.doesNotMatch(html, /<iframe\b|<video\b/);
});

test("the compatible Experience address preserves the complete background and selects About", () => {
  const html = renderAt(App, { page: "experience" });
  assertPersonalBackground(html);
  assert.doesNotMatch(plainText(html), /Folio|ExplainLab|NZ Electricity Intelligence/);
  assert.equal(elements(html, "dialog").length, 0);
});

test("About distinguishes personal research from employment without adding a navigation tab", () => {
  const html = renderAt(App, { page: "home" });
  const introduction = elements(html, "section").find(section => section.id === "studio-about");
  const now = elements(html, "section").find(section => section["aria-labelledby"] === "studio-now-title");
  assert.ok(introduction && now);
  const personalText = plainText(html).toLowerCase();
  for (const fact of ["cellular automata", "Folio", "ExplainLab", "COMPSCI 111", "Open Lab"]) assert.ok(personalText.includes(fact.toLowerCase()));
  assert.match(now.text, /Folio/i);
  assert.match(now.text, /L2R/i);
  assert.ok(elements(now.markup, "a").some(link => link.href === "/projects/#folio"));
  assert.ok(elements(now.markup, "a").some(link => link.href === "/projects/#learn-to-race"));
  assert.equal(elements(primaryNavigation(html).markup, "a").length, 3);
  assert.doesNotMatch(now.text, /Tencent|腾讯|LIGHTSPEED STUDIOS/i);
  assert.doesNotMatch(introduction.markup + now.markup, /<dialog\b|<canvas\b|Incoming|seeking a role/i);
});

test("Contact has actual professional destinations and no invented address, form or project catalogue", () => {
  const html = renderAt(App, { page: "contact" });
  assert.ok(plainText(html).includes("Say hello."));
  assert.equal(elements(html,"textarea").length,1);
  assert.match(html,/Nothing is sent from here/);
  assert.match(plainText(html), /game AI/i);
  const links = elements(html, "a");
  for (const target of [profile.linkedin, profile.github]) {
    const link = links.find(link => link.href === target);
    assert.ok(link?.text);
    assert.equal(link.target, "_blank");
    assert.ok(link.rel?.split(/\s+/).some(value => ["noopener", "noreferrer"].includes(value)));
  }
  assert.doesNotMatch(html, /<form\b|<input\b|mailto:|@gmail\.com|studio-project-card/);
});

test("Projects leads with a single Folio spotlight and six gallery covers, with accessible case triggers and external actions", () => {
  const html = renderAt(App, { page: "projects" });
  const cards = elements(html, "article");
  assert.equal(projects.length, 7);
  assert.equal(cards.length, projects.length);
  const folio = cards.find(card => card.id === "folio");
  const grid = elements(html, "div").find(item => item.class === "studio-projects__grid");
  assert.ok(folio?.class?.split(/\s+/).includes("studio-project-card--spotlight"));
  assert.ok(grid, "the remaining projects share a gallery");
  assert.ok(html.indexOf(folio.markup) < html.indexOf(grid.markup), "the spotlight is before, not part of, the gallery");
  const galleryTitle = elements(html, "h2").find(heading => heading.id === "project-gallery-title");
  assert.equal(galleryTitle?.text, "More projects");
  assert.ok(html.indexOf(galleryTitle.markup) < html.indexOf(grid.markup));
  assert.deepEqual(elements(grid.markup, "article").map(card => card.id), projects.filter(project => project.slug !== "folio").map(project => project.slug));
  assert.doesNotMatch(grid.markup, /studio-project-invite/);
  assert.equal(elements(html, "dialog").length, 1, "one native dialog hosts the selected case");
  const dialog = elements(html, "dialog")[0];
  assert.ok(dialog.id);
  assert.ok(dialog["aria-labelledby"]);
  assert.doesNotMatch(dialog.markup.slice(0, dialog.markup.indexOf(">") + 1), /\sopen(?:\s|=|>)/);
  for (const project of projects) {
    const card = cards.find(card => card.id === project.slug);
    const spotlight = project.slug === "folio";
    assert.ok(card, `${project.title} retains its deep-link identifier`);
    const heading = elements(card.markup, spotlight ? "h2" : "h3").find(item => item.id === card["aria-labelledby"]);
    assert.equal(heading?.text, project.title);
    assert.ok(card.text.includes(project.cardSummary), "the short card summary makes the project understandable before opening");
    const buttons = elements(card.markup, "button");
    assert.equal(buttons.length, 1);
    const [button] = buttons;
    assert.equal(button.type, "button");
    assert.equal(button["aria-label"], `View details: ${project.title}`);
    assert.equal(button["aria-haspopup"], "dialog");
    assert.equal(button["aria-controls"], dialog.id);
    assert.doesNotMatch(button.markup, /<a\b/);
    const image = attributes(button.markup.match(/<img\b[^>]*>/)?.[0] ?? "");
    assert.equal(image.src, project.cover);
    assert.equal(image.alt, project.coverAlt);
    assert.equal(Number(image.width), project.coverWidth);
    assert.equal(Number(image.height), project.coverHeight);
    assert.equal(image.loading, spotlight ? "eager" : "lazy");
    if (spotlight) {
      assert.equal(image.fetchpriority, "high");
      assert.doesNotMatch(button.markup, /project-cover--folio|project-cover__frame/);
    } else {
      assert.notEqual(image.fetchpriority, "high");
    }
    if (["explainlab", "nz-electricity-forecasting"].includes(project.slug)) {
      assert.ok(button.markup.includes(`project-cover--${project.slug}`));
      assert.match(button.markup, /class="project-cover__frame"/);
      assert.match(button.markup, /aria-hidden="true"/);
      assert.doesNotMatch(button.markup, /<canvas\b|<video\b|<iframe\b|<input\b/);
    }
    for (const target of [project.liveUrl, project.sourceUrl].filter(Boolean)) {
      const link = elements(card.markup, "a").find(link => link.href === target);
      assert.ok(link?.text, "the demo/source remains a separately named text link");
      assert.equal(link.target, "_blank");
      assert.ok(link.rel?.includes("noreferrer"));
    }
  }
  assert.deepEqual(elements(folio.markup, "a").map(link => link.href), ["https://github.com/zhzhg-dev/folio"]);
  assert.doesNotMatch(folio.markup, /Live demo/);
  const contact = elements(html, "section").find(section => section["aria-labelledby"] === "contact-title");
  assert.ok(elements(contact?.markup ?? "", "a").some(link => link.href === "/contact/" && link.text.includes("Say hello")));
  const ids = [...html.matchAll(/<[a-z][^>]*>/g)].map(([tag]) => attributes(tag).id).filter(Boolean);
  assert.equal(ids.length, new Set(ids).size);
});

test("valid case hashes render the matching full evidence and malformed hashes leave an empty dialog", () => {
  for (const project of projects) {
    const html = renderAt(StudioProjects, { projects }, `https://zhzhg-dev.github.io/projects/?ref=profile#${project.slug}`);
    const dialog = elements(html, "dialog")[0];
    assert.ok(dialog.text.includes(project.title));
    assert.ok(dialog.text.includes(project.description));
    if (project.decision && !project.caseStudy) assert.ok(dialog.text.includes(project.decision));
    for (const technology of project.technologies) assert.ok(dialog.text.includes(technology));
    const title = elements(dialog.markup, "h2").find(title => title.id === dialog["aria-labelledby"]);
    assert.equal(title?.text, project.title);
    assert.ok(dialog["aria-describedby"]);
    assert.ok(elements(dialog.markup, "p").some(p => p.id === dialog["aria-describedby"]));
    const figure = elements(dialog.markup, "figure")[0];
    assert.ok(figure, "the case shows the actual image separately from its editorial cover");
    const actionLinks = elements(dialog.markup, "a");
    assert.deepEqual(actionLinks.map(link => link.href), [project.liveUrl, project.sourceUrl].filter(Boolean));
    for (const link of actionLinks) {
      assert.ok(dialog.markup.indexOf(link.markup) > dialog.markup.indexOf('class="studio-case__summary"'));
      assert.ok(dialog.markup.indexOf(link.markup) < dialog.markup.indexOf(figure.markup), "the case action appears before the evidence image");
    }
    if (/^Abstract\b/i.test(project.coverAlt)) {
      assert.doesNotMatch(figure.text, /Actual interface|this screenshot/);
    }
    if (project.slug === "folio") {
      assert.ok(dialog.text.includes("Working preview"));
      assert.doesNotMatch(dialog.markup, /Live demo/);
      assert.match(figure.text, /Actual Folio interface/);
      assert.doesNotMatch(figure.text, /edited crop/);
    }
  }
  for (const hash of ["", "#not-a-project", "#constructor", "#%E0%A4%A"]) {
    const html = renderAt(StudioProjects, { projects }, `https://zhzhg-dev.github.io/projects/${hash}`);
    const dialog = elements(html, "dialog")[0];
    assert.ok(dialog.text.includes("Project details"));
    assert.equal(dialog["aria-describedby"], undefined);
  }
});

test("four structured cases expose complete, bounded evidence while compact fallbacks stay distinct", () => {
  assert.deepEqual(projects.filter(project => project.caseStudy).map(project => project.slug), ["folio", "explainlab", "nz-electricity-forecasting", "learn-to-race"]);
  assert.deepEqual(projects.filter(project => project.featured).map(project => project.slug), ["folio", "explainlab", "nz-electricity-forecasting"]);
  for (const project of projects) {
    const html = renderAt(StudioProjects, { projects }, `https://zhzhg-dev.github.io/projects/#${project.slug}`);
    const dialog = elements(html, "dialog")[0];
    if (!project.caseStudy) {
      assert.ok(dialog.text.includes(project.description), "the compact fallback preserves original project facts");
      continue;
    }
    const study = project.caseStudy;
    assert.ok(project.cardSummary && project.cardSummary.length < 100);
    for (const key of ["problem", "contribution", "next"]) {
      assert.ok(study[key].length > 30);
      assert.ok(dialog.text.includes(study[key]), `${project.title} renders ${key}`);
    }
    for (const key of ["decisions", "evidence"]) {
      assert.ok(study[key].length >= 2);
      for (const point of study[key]) {
        assert.ok(point.title.length > 5 && point.body.length > 30);
        assert.ok(dialog.text.includes(point.title));
        assert.ok(dialog.text.includes(point.body));
      }
    }
    const headings = elements(dialog.markup, "h3");
    assert.ok(headings.length >= 5, "problem, contribution, decisions, evidence and next steps are real titled sections");
    assert.equal(new Set(headings.map(heading => heading.text)).size, headings.length);
  }
  const folio = projects.find(project => project.slug === "folio");
  const explainlab = projects.find(project => project.slug === "explainlab");
  const electricity = projects.find(project => project.slug === "nz-electricity-forecasting");
  const folioText = JSON.stringify(folio.caseStudy);
  assert.match(folioText, /optional|enabled separately/i);
  assert.match(folioText, /human|not become verified/i);
  assert.match(folioText, /not.*public demo/i);
  assert.equal(folio.liveUrl, undefined);
  assert.match(JSON.stringify(explainlab.caseStudy), /deterministic/i);
  assert.match(JSON.stringify(explainlab.caseStudy), /not a production benchmark/i);
  const electricityText = JSON.stringify(electricity.caseStudy);
  for (const fact of ["2025 H2", "17.2 MW MAE", "76.9%", "previous-week baseline"]) assert.ok(electricityText.includes(fact));
  assert.match(electricityText, /historical demonstration/);
  assert.match(electricityText, /not a live forecast/);
  assert.doesNotMatch(JSON.stringify(projects), /Tencent|腾讯|Incoming|Open to internship|seeking a role/i);
});

function withGalleryBrowser(callback, { address = "https://zhzhg-dev.github.io/projects/?ref=profile", initialState = { retainedState: "keep me" } } = {}) {
  const listeners = new Map();
  const classes = new Set();
  const writes = [];
  const entries = [{ address, state: initialState }];
  const pending = [];
  let at = 0;
  const browser = {
    location: new URL(address),
    history: {
      get state() { return entries[at].state; },
      get length() { return entries.length; },
      pushState(state, _unused, address) {
        browser.location = new URL(address, browser.location);
        entries.splice(at + 1, entries.length, { address: browser.location.href, state });
        at++;
        writes.push("push");
      },
      replaceState(state, _unused, address) {
        browser.location = new URL(address, browser.location);
        entries[at] = { address: browser.location.href, state };
        writes.push("replace");
      },
      back() { pending.push(-1); writes.push("back"); },
      forward() { pending.push(1); writes.push("forward"); },
      go(delta) { pending.push(delta); writes.push(delta < 0 ? "back" : "forward"); },
    },
    addEventListener(type, listener) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(listener); },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    emit(type) { for (const listener of listeners.get(type) ?? []) listener({ state: browser.history.state }); },
  };
  function flushHistory() {
    while (pending.length) {
      const next = Math.max(0, Math.min(entries.length - 1, at + pending.shift()));
      if (next === at) continue;
      const oldHash = browser.location.hash;
      at = next;
      browser.location = new URL(entries[at].address);
      browser.emit("popstate");
      if (oldHash !== browser.location.hash) browser.emit("hashchange");
    }
  }
  const document = { body: { classList: { add: value => classes.add(value), remove: value => classes.delete(value) } } };
  return withGlobals({ window: browser, document }, () => callback({ browser, classes, writes, listeners, entries, flushHistory, pending, index: () => at }));
}

function mountGallery() {
  const fixture = componentHarness("StudioProjects", { projects });
  const focus = [];
  const triggers = new Map(projects.map(project => [project.slug, { isConnected: true, focus() { focus.push(project.slug); } }]));
  const dialog = { open: false, showModal() { this.open = true; }, close() { this.open = false; } };
  function render() {
    const nodes = treeNodes(fixture.render());
    for (const node of nodes) {
      if (node.type === "dialog") node.props.ref.current = dialog;
      else if (node.type === "button" && node.props.className === "studio-case__close") node.props.ref.current = { focus() { focus.push("close"); } };
      else if (node.type === "button" && node.props["aria-haspopup"] === "dialog") {
        const project = projects.find(project => node.props["aria-label"] === `View details: ${project.title}`);
        node.props.ref(triggers.get(project.slug));
      }
    }
    fixture.flushEffects();
    return nodes;
  }
  function open(project) {
    const button = render().find(node => node.type === "button" && node.props["aria-label"] === `View details: ${project.title}`);
    button.props.onClick({ currentTarget: triggers.get(project.slug) });
    return render();
  }
  function close() {
    render().find(node => node.type === "button" && node.props.className === "studio-case__close").props.onClick();
    return render();
  }
  return { fixture, focus, triggers, dialog, render, open, close };
}

test("case controls synchronize native dialog state, preserve query/history, restore focus and clean listeners", () => {
  withGalleryBrowser(({ browser, classes, writes, listeners, flushHistory }) => {
    const { fixture, focus, dialog, render, open } = mountGallery();
    try {
      render();
      assert.equal(dialog.open, false);
      assert.equal([...listeners.values()].reduce((sum, set) => sum + set.size, 0), 2);
      const selected = projects[1];
      dialog.scrollTop = 500;
      let nodes = open(selected);
      assert.equal(dialog.open, true);
      assert.equal(dialog.scrollTop, 0, "opening a case resets the previous reading position");
      assert.ok(classes.has("studio-case-open"));
      assert.ok(treeText(nodes.find(node => node.type === "dialog")).includes(selected.title));
      assert.equal(browser.location.search, "?ref=profile");
      assert.equal(browser.location.hash, `#${selected.slug}`);
      assert.equal(browser.history.state.retainedState, "keep me");
      assert.equal(writes.at(-1), "push");
      dialog.scrollTop = 500;
      open(projects[0]);
      assert.equal(dialog.scrollTop, 0, "switching to another case starts at its introduction");
      nodes = open(selected);
      nodes.find(node => node.type === "button" && node.props.className === "studio-case__close").props.onClick();
      render();
      assert.equal(dialog.open, false);
      assert.equal(writes.at(-1), "back", "an in-page case closes by returning to its actual base entry");
      flushHistory();
      render();
      assert.equal(browser.location.hash, "");
      assert.equal(focus.at(-1), selected.slug);
      assert.ok(!classes.has("studio-case-open"));
      browser.history.replaceState({ ...browser.history.state, unrelated: "still here" }, "", `/projects/?ref=profile#${projects[2].slug}`);
      browser.emit("popstate");
      nodes = render();
      assert.equal(dialog.open, true);
      assert.ok(treeText(nodes.find(node => node.type === "dialog")).includes(projects[2].title));
      let prevented = false;
      nodes.find(node => node.type === "dialog").props.onCancel({ preventDefault() { prevented = true; } });
      render();
      assert.equal(prevented, true);
      assert.equal(dialog.open, false);
      assert.equal(focus.at(-1), projects[2].slug);
      assert.equal(browser.history.state.unrelated, "still here");
      browser.history.replaceState(browser.history.state, "", "/projects/?ref=profile#%E0%A4%A");
      browser.emit("hashchange");
      render();
      assert.equal(dialog.open, false);
    } finally { fixture.dispose(); }
    assert.equal([...listeners.values()].reduce((sum, set) => sum + set.size, 0), 0);
    assert.ok(!classes.has("studio-case-open"));
  });
});

test("repeated opens and closes reuse the base history entry and rapid cover clicks do not stack cases", () => {
  withGalleryBrowser(({ browser, entries, flushHistory, pending, index }) => {
    const gallery = mountGallery();
    try {
      gallery.render();
      for (const project of projects.slice(0, 4)) {
        gallery.open(project);
        assert.equal(index(), 1);
        assert.equal(entries.length, 2);
        gallery.close();
        gallery.close();
        assert.equal(pending.length, 1, "a second close does not request another history traversal");
        assert.equal(gallery.dialog.open, false);
        flushHistory();
        gallery.render();
        assert.equal(index(), 0);
        assert.equal(browser.location.href, "https://zhzhg-dev.github.io/projects/?ref=profile");
        assert.equal(browser.history.state.retainedState, "keep me");
      }
      const buttons = gallery.render().filter(node => node.type === "button" && node.props["aria-haspopup"] === "dialog");
      buttons[0].props.onClick({ currentTarget: gallery.triggers.get(projects[0].slug) });
      buttons[1].props.onClick({ currentTarget: gallery.triggers.get(projects[1].slug) });
      const nodes = gallery.render();
      assert.equal(index(), 1);
      assert.equal(entries.length, 2, "rapid changes replace the owned case entry, not add another one");
      assert.ok(treeText(nodes.find(node => node.type === "dialog")).includes(projects[1].title));
      gallery.close();
      flushHistory();
      gallery.render();
      assert.equal(index(), 0);
      assert.equal(browser.location.hash, "");
    } finally { gallery.fixture.dispose(); }
  });
});

test("Back and Forward restore case selection, query parameters, unrelated state and originating focus", () => {
  withGalleryBrowser(({ browser, flushHistory, index, entries }) => {
    const gallery = mountGallery();
    try {
      gallery.render();
      gallery.open(projects[0]);
      const caseState = browser.history.state;
      browser.history.back();
      flushHistory();
      gallery.render();
      assert.equal(gallery.dialog.open, false);
      assert.equal(gallery.focus.at(-1), projects[0].slug);
      browser.history.forward();
      flushHistory();
      const reopened = gallery.render();
      assert.equal(gallery.dialog.open, true);
      assert.ok(treeText(reopened.find(node => node.type === "dialog")).includes(projects[0].title));
      assert.deepEqual(browser.history.state, caseState);
      assert.equal(browser.history.state.retainedState, "keep me");
      assert.equal(browser.location.search, "?ref=profile");
      assert.equal(index(), 1);
      assert.equal(entries.length, 2);
      gallery.close();
      flushHistory();
      gallery.render();
      assert.equal(index(), 0);
      assert.equal(gallery.focus.at(-1), projects[0].slug);
    } finally { gallery.fixture.dispose(); }
  });
});

test("first-visit or refreshed case deep links close in place even with a stale instance marker", () => {
  for (const oldMarker of [undefined, { owner: "an-earlier-page-instance", slug: "folio", base: "/projects/?ref=shared" }]) {
    withGalleryBrowser(({ browser, entries, writes, pending }) => {
      const gallery = mountGallery();
      try {
        gallery.render();
        assert.equal(gallery.dialog.open, true);
        gallery.close();
        assert.equal(gallery.dialog.open, false);
        assert.deepEqual(writes, ["replace"]);
        assert.equal(pending.length, 0, "never traverse back out of a first-visit deep link");
        assert.equal(entries.length, 1);
        assert.equal(browser.location.href, "https://zhzhg-dev.github.io/projects/?ref=shared");
        assert.deepEqual(browser.history.state.analytics, { visit: 42 });
        assert.equal(gallery.focus.at(-1), "folio");
      } finally { gallery.fixture.dispose(); }
    }, {
      address: "https://zhzhg-dev.github.io/projects/?ref=shared#folio",
      initialState: { analytics: { visit: 42 }, ...(oldMarker ? { grantPortfolioCase: oldMarker } : {}) },
    });
  }
});

test("a cover clicked while close traversal is pending opens only the latest requested case", () => {
  withGalleryBrowser(({ browser, flushHistory, pending, entries, index }) => {
    const gallery = mountGallery();
    try {
      gallery.render();
      gallery.open(projects[0]);
      const beforeClose = gallery.render().find(node => node.type === "dialog");
      gallery.close();
      beforeClose.props.onClose();
      assert.equal(pending.length, 1, "the native close event does not request an extra traversal");
      gallery.open(projects[1]);
      gallery.open(projects[2]);
      assert.equal(pending.length, 1);
      flushHistory();
      const reopened = gallery.render();
      assert.equal(index(), 1);
      assert.equal(entries.length, 2);
      assert.equal(browser.location.hash, `#${projects[2].slug}`);
      assert.ok(treeText(reopened.find(node => node.type === "dialog")).includes(projects[2].title));
      assert.equal(gallery.dialog.open, true);
      assert.equal(browser.history.state.retainedState, "keep me");
      gallery.close();
      flushHistory();
      gallery.render();
      assert.equal(index(), 0);
      assert.equal(gallery.focus.at(-1), projects[2].slug);
    } finally { gallery.fixture.dispose(); }
  });
});

test("dialog keyboard wrapping and backdrop dismissal use the real source handlers", () => {
  withGalleryBrowser(() => {
    const fixture = componentHarness("StudioProjects", { projects });
    let nodes = treeNodes(fixture.render());
    nodes.find(node => node.type === "button" && node.props["aria-haspopup"] === "dialog").props.onClick({ currentTarget: { isConnected: true, focus() {} } });
    nodes = treeNodes(fixture.render());
    const dialog = nodes.find(node => node.type === "dialog");
    assert.ok(nodes.some(node => node.type === "summary" && treeText(node) === "Full project overview"));
    const focused = [];
    const focusSelectors = [];
    const first = { focus() { focused.push("first"); } };
    const last = { focus() { focused.push("last"); } };
    for (const [target, shiftKey, expected] of [[last, false, "first"], [first, true, "last"]]) {
      let prevented = false;
      dialog.props.onKeyDown({ key: "Tab", target, shiftKey, currentTarget: { querySelectorAll: selector => { focusSelectors.push(selector); return [first, last]; } }, preventDefault() { prevented = true; } });
      assert.equal(prevented, true);
      assert.equal(focused.at(-1), expected);
      assert.ok(focusSelectors.at(-1).split(",").map(selector => selector.trim()).includes("summary"), "the native overview toggle participates in keyboard focus wrapping");
    }
    const target = { getBoundingClientRect: () => ({ left: 10, top: 10, right: 100, bottom: 100 }) };
    dialog.props.onClick({ target, currentTarget: target, clientX: 50, clientY: 50 });
    assert.ok(treeText(treeNodes(fixture.render()).find(node => node.type === "dialog")).includes(projects[0].title), "inside padding must not dismiss the case");
    dialog.props.onClick({ target, currentTarget: target, clientX: 5, clientY: 5 });
    assert.ok(treeText(treeNodes(fixture.render()).find(node => node.type === "dialog")).includes("Project details"));
    fixture.dispose();
  });
});

test("project layout defines three, two and one column modes with reduced-motion and focus support", () => {
  const css = readFileSync(resolve(repository, "src/components/studio-projects.css"), "utf8");
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-height:\s*44px/);
});

test("the case action stays visible without hovering or focusing a cover", () => {
  const css = readFileSync(resolve(repository, "src/components/studio-projects.css"), "utf8");
  const baseAction = css.match(/^\.studio-project-card__explore\s*\{([^}]+)\}/m)?.[1];
  assert.ok(baseAction);
  assert.doesNotMatch(baseAction, /(?:opacity\s*:\s*0(?:\s*;|$)|visibility\s*:\s*hidden|display\s*:\s*none)/);
});

test("project-type stickers are anchored to the cover's upper corner without blocking interaction", () => {
  const css = readFileSync(resolve(repository, "src/components/studio-projects.css"), "utf8");
  const sticker = css.match(/^\.studio-project-card__type\s*\{([^}]+)\}/m)?.[1] ?? "";
  assert.match(css, /\.studio-project-card__media\s*\{[^}]*position:\s*relative/);
  assert.match(sticker, /position:\s*absolute/);
  assert.match(sticker, /inset-block-start:\s*0/);
  assert.match(sticker, /inset-inline-end:/);
  assert.match(sticker, /pointer-events:\s*none/);
});
