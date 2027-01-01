import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { elements, loadSource, renderAt, repository, treeNodes, treeText, withGlobals } from "./support/source-harness.mjs";

const { default: App } = loadSource(resolve(repository, "src/App.tsx"));
const { experience, education, community, skills, projects, profile } = loadSource(resolve(repository, "src/data/profile.ts"));

function section(html, id) { return elements(html, "section").find(item => item["aria-labelledby"] === id); }

test("Home features two Tencent workstreams, a portrait and three distinct project previews", () => {
  const html = renderAt(App, { page: "home" });
  const introduction = section(html, "agent-heading");
  assert.equal(introduction.id, "studio-about");
  assert.equal(elements(introduction.markup, "h2").length, 1);
  assert.match(introduction.markup, /<img\b[^>]*alpine-portrait\.webp[^>]*loading="lazy"/);
  assert.doesNotMatch(introduction.markup, /study-notebook|<canvas\b|<iframe\b/);
  for (const fact of ["Tencent", "LIGHTSPEED STUDIOS", "Game Design Agent", "Frontier Model Evaluation", "inference costs", "illustrated pitch"]) {
    assert.ok(introduction.text.includes(fact), fact);
  }
  assert.match(introduction.text, /Independent interactive example using preset rules/);
  assert.doesNotMatch(introduction.text, /currently (?:am |working as )?a graduate teaching assistant|and Graduate Teaching Assistant at/i);
  assert.deepEqual(elements(introduction.markup, "a").map(link => link.href), ["/experience/#game-design-agent", "/experience/#model-evaluation"]);
  const research = section(html, "research-heading");
  assert.equal(research.id, "questions");
  const cases = elements(research.markup, "a").filter(link => link.href.startsWith("/projects/#"));
  assert.deepEqual(cases.map(link => link.href), ["/projects/#evovox", "/projects/#learn-to-race", "/projects/#peakwindow"]);
  for (const link of cases) {
    const project = projects.find(item => item.slug === link.href.split("#")[1]);
    assert.ok(project.title.startsWith(elements(link.markup, "h3")[0].text));
    assert.match(link.markup, /<img\b[^>]*loading="lazy"/);
    assert.ok(elements(link.markup, "p")[0].text.endsWith("?"));
  }
  for (const project of projects) {
    if (project.slug !== "evovox" && project.slug !== "peakwindow") assert.ok(!html.includes('src="' + project.cover + '"'));
    assert.ok(!html.includes(project.description), "complete cases stay on Projects");
  }
  assert.doesNotMatch(html, /studio-projects__grid|studio-project-card__cover/);
  for (const page of ["experience", "campus", "contact", "resume"]) {
    assert.doesNotMatch(renderAt(App, { page }), /agent-heading|research-heading|l2r-training-diversity/);
  }
});

test("Home directs recruiters to the dedicated work record, keeping full outcomes on Experience", () => {
  const html = renderAt(App, { page: "home" });
  const hero = elements(html, "section").find(item => item.id === "top");
  const paths = elements(hero.markup, "div").find(item => item.class === "intro-paths");
  assert.deepEqual(elements(paths.markup, "a").map(item => item.href), ["/experience/", "/resume/"]);
  assert.equal(section(html, "work-title"), undefined);
  assert.doesNotMatch(html, /235 likes|155 shares|5 comments|Graduate Teaching Assistant|Multimedia Reporting &amp; Editing Intern/);
  for (const role of experience) {
    for (const fact of [role.scope, ...Object.values(role.story ?? {})].filter(Boolean)) {
      assert.ok(!html.includes(fact), "full role details are not repeated on Home");
    }
  }
  const work = section(renderAt(App, { page: "experience" }), "work-title");
  const entries = elements(work.markup, "article");
  assert.deepEqual(entries.map(item => item.id), ["tencent", "teaching", "newsroom"]);
  assert.equal(entries.length, experience.length);
  for (const [i, job] of experience.entries()) {
    const entry = entries[i];
    for (const fact of [job.role, job.period, job.organisation]) assert.ok(entry.text.includes(fact), fact);
    const disclosures = elements(entry.markup, "details");
    assert.equal(disclosures.length, job.story ? 1 : 0);
    if (job.story) {
      assert.ok(entry.text.includes(job.summary));
      assert.equal(elements(disclosures[0].markup, "summary")[0].text, i === 1 ? "How I taught debugging" : "Behind the story");
      assert.ok(disclosures[0].text.includes(job.story.action));
    }
  }
  const contributions = elements(work.markup, "div").find(item => item.id === "contributions");
  assert.deepEqual(elements(contributions.markup, "h3").map(item => item.text), [
    "Start with the game’s design principles", "Compare the choices other games make", "Make the idea visible",
  ]);
  assert.match(contributions.text, /fictional racing game/i);
  assert.match(contributions.text, /hidden speed bonus/);
  assert.match(entries[0].text, /studio’s knowledge engine/);
  assert.match(entries[0].text, /design documents.*competitive research.*concept art/);
  assert.doesNotMatch(section(html, "agent-heading").text + entries[0].text, /starter questions|onboarding|persona prompt|test(ed|ing) the full workflow|briefings with speaker notes/i);
  assert.match(entries[1].text, /about 30 students across two weekly COMPSCI 111 labs/);
  assert.match(entries[2].text, /credits me as an intern.*235 likes, 155 shares and 5 comments.*WeChat Channels/);
});

test("Campus keeps both degrees, grouped coursework, all honours, the two reported trips and the editor’s role", () => {
  const html = renderAt(App, { page: "campus" });
  assert.equal(section(html, "work-title"), undefined);
  const qualifications = section(html, "education-title");
  const degrees = elements(qualifications.markup, "article");
  assert.equal(degrees.length, education.length);
  for (const [index, qualification] of education.entries()) {
    const degree = degrees[index];
    for (const fact of [qualification.degree, qualification.institution, qualification.period]) {
      assert.ok(degree.text.includes(fact), "degree preserves " + fact);
    }
    const coursework = elements(degree.markup, "details");
    assert.equal(coursework.length, 1);
    assert.equal(elements(coursework[0].markup, "summary")[0].text, "Coursework");
    assert.deepEqual(elements(coursework[0].markup, "dt").map(d => d.text), qualification.courseGroups.map(group => group.label));
    assert.deepEqual(elements(coursework[0].markup, "dd").map(d => d.text), qualification.courseGroups.map(group => group.courses.join(", ")));
  }
  assert.match(degrees[1].text, /second in my cohort by comprehensive assessment/);
  const thesis = elements(degrees[1].markup, "a")[0];
  assert.equal(thesis.href, "/projects/#rumour-propagation");
  assert.match(thesis.text, /modelling rumour spread with heterogeneous cellular automata/);
  assert.deepEqual(elements(section(html, "campus-awards").markup, "li").map(item => item.text), education[1].honours);
  const note = section(html, "community-title");
  assert.deepEqual(elements(note.markup, "h2").map(heading => heading.text), [community.distinction]);
  assert.ok(note.text.includes("Volunteering"));
  assert.ok(note.text.includes(community.overview));
  const intro = elements(note.markup, "div").find(group => group.class === "campus-field-intro");
  assert.match(intro.text, /Gesanghua outreach team.*national award.*2022.*Hongyuan/i);
  assert.doesNotMatch(intro.text, /2021/);
  const reports = elements(note.markup, "article");
  assert.equal(reports.length, 2);
  assert.equal(community.entries.length, reports.length);
  for (const [index, entry] of community.entries.entries()) {
    const report = reports[index];
    assert.equal(report.id, entry.id);
    assert.equal(elements(report.markup, "h3")[0]?.text, entry.title);
    for (const fact of [entry.period, entry.description]) assert.ok(report.text.includes(fact));
    const links = elements(report.markup, "a");
    assert.equal(links.length, 1);
    assert.equal(links[0].href, entry.reportUrl);
    assert.equal(links[0].target, "_blank");
    assert.match(links[0].rel, /\b(?:noopener|noreferrer)\b/);
  }
  assert.match(section(html, "campus-editor").text, /School of Mathematics Student Union.*Hongyuan.*wrote the school’s feature/);
});

test("the printable résumé follows the same roles and evidence and uses the browser print action", () => {
  const html = renderAt(App, { page: "resume" });
  const [sheet] = elements(html, "article").filter(item => item.class === "resume-sheet");
  assert.equal(elements(sheet.markup, "h1")[0].text, "Grant");
  assert.deepEqual(elements(sheet.markup, "h2").map(heading => heading.text), ["Experience", "Selected projects", "Education & honours", "Skills"]);
  for (const role of experience) for (const fact of [role.role, role.period]) assert.ok(sheet.text.includes(fact));
  for (const degree of education) for (const fact of [degree.degree, degree.institution, degree.period]) assert.ok(sheet.text.includes(fact));
  const links = elements(sheet.markup, "a").map(link => link.href);
  for (const url of [profile.linkedin, profile.github, "/experience/", "/projects/", "/campus/", "/campus/#community-title"]) {
    assert.ok(links.includes(url), url);
  }
  assert.deepEqual(links.filter(link => link.startsWith("/projects/#")), [
    "/projects/#learn-to-race", "/projects/#evovox", "/projects/#peakwindow", "/projects/#folio",
  ]);
  assert.match(sheet.text, /10 SAC experiments.*20 million simulation steps.*five-person, 48-run study/);
  assert.match(sheet.text, /21 of 24 unseen words.*mean spectral distance by 4\.8%/);
  assert.match(sheet.text, /JPEG.*\+1\.68 to −0\.17 percentage points/);
  assert.doesNotMatch(sheet.text, /IELTS|GPA|235 likes/);
  const { Resume: Printable } = loadSource(resolve(repository, "src/components/Resume.tsx"), { useContext: context => context._currentValue });
  let printed = 0;
  withGlobals({ window: { print() { printed++; } } }, () => {
    const button = treeNodes(Printable()).find(node => node.type === "button");
    assert.equal(treeText(button), "Print or save PDF");
    assert.equal(printed, 0);
    button.props.onClick();
    assert.equal(printed, 1);
  });
  const css = readFileSync(resolve(repository, "src/components/resume.css"), "utf8").split("@media print")[1];
  assert.match(css, /size:\s*A4 portrait/);
  assert.match(css, /\.site-header.*\.site-footer.*\.resume-tools.*display:\s*none/);
  assert.match(css, /\.resume-job.*break-inside:\s*avoid/);
});

test("all five toolkit groups are directly readable on Projects with no fabricated proficiency scores or persistence", () => {
  const html = renderAt(App, { page: "projects" });
  const toolkit = section(html, "toolkit-title");
  assert.ok(toolkit);
  assert.equal(elements(toolkit.markup, "details").length, 0, "reading skills does not require opening drawers");
  const groups = elements(toolkit.markup, "div").filter(group => group.class === "studio-toolkit__group");
  assert.equal(groups.length, skills.length);
  for (const group of skills) {
    const entry = groups.find(item => elements(item.markup, "h3")[0]?.text === group.category);
    assert.ok(entry);
    assert.deepEqual(elements(entry.markup, "li").map(item => item.text), group.items);
  }
  assert.doesNotMatch(toolkit.markup, /<progress\b|role="(?:progressbar|slider)"|\b\d{1,3}%/);
  const source = readFileSync(resolve(repository, "src/components/StudioToolkit.tsx"), "utf8");
  assert.doesNotMatch(source, /localStorage|sessionStorage|\bfetch\s*\(/);
});
