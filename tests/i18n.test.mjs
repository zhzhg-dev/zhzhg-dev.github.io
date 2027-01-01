import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { elements, loadSource, plainText, repository, treeNodes, treeText, withGlobals } from "./support/source-harness.mjs";

const cache = new Map();
const { LanguageProvider, resolveLanguage, localizedHref } = loadSource(resolve(repository, "src/i18n.tsx"), undefined, cache);
const { WhiteboardExperiment } = loadSource(resolve(repository, "src/components/WhiteboardExperiment.tsx"), undefined, cache);
const { TrackBoard } = loadSource(resolve(repository, "src/components/TrackBoard.tsx"), undefined, cache);
const { default: App } = loadSource(resolve(repository, "src/App.tsx"), undefined, cache);
const labProps = { open: false, onClose() {}, returnFocusRef: { current: null }, id: "bilingual-whiteboard" };

function renderLab(language) {
  return renderToStaticMarkup(createElement(LanguageProvider, { initialLanguage: language }, createElement(WhiteboardExperiment, labProps)));
}

function renderPage(page, language, slug) {
  const pathname = page === "home" ? "/" : `/${page}/`;
  return withGlobals({ window: slug ? { location: new URL(`https://zhzhg-dev.github.io${pathname}?lang=${language}#${slug}`), history: { state: null } } : undefined },
    () => renderToStaticMarkup(createElement(LanguageProvider, { initialLanguage: language }, createElement(App, { page }))));
}

function stateHooks(contextValue) {
  const slots = [];
  let cursor = 0;
  return {
    restart() { cursor = 0; },
    hooks: {
      useState(initial) {
        const index = cursor++;
        if (!slots[index]) slots[index] = { value: typeof initial === "function" ? initial() : initial };
        return [slots[index].value, next => { slots[index].value = typeof next === "function" ? next(slots[index].value) : next; }];
      },
      useId() { return `bilingual-${cursor++}`; },
      useRef(initial) {
        const index = cursor++;
        if (!slots[index]) slots[index] = { current: initial };
        return slots[index];
      },
      useContext(context) { return contextValue ? contextValue() : context._currentValue; },
      useEffect() { cursor++; },
      useMemo(callback) { cursor++; return callback(); },
      useCallback(callback) { cursor++; return callback; },
    },
  };
}

test("a fresh entrance defaults to English and only an explicit Chinese URL selects Chinese", () => {
  for (const [search, expected] of [
    ["", "en"], ["?v=release", "en"], ["?lang=en", "en"], ["?lang=zh", "zh"],
    ["?v=172d7ef&lang=en", "en"], ["?v=release&lang=zh", "zh"],
    ["?lang=fr", "en"], ["?lang=EN", "en"], ["?lang=ZH", "en"], ["?lang=", "en"],
  ]) assert.equal(resolveLanguage(search), expected, search || "bare entrance");
});

test("the actual provider renders its no-browser default in English rather than Chinese", () => {
  const html = withGlobals({ window: undefined }, () => renderToStaticMarkup(createElement(LanguageProvider, null, createElement(App, { page: "home" }))));
  const header = elements(html, "header").find(element => element.class === "site-header");
  assert.deepEqual(elements(elements(header.markup, "nav")[0].markup, "a").map(link => link.text), ["Home", "Experience", "Projects", "Campus", "Contact"]);
  assert.match(plainText(html), /Game AI Product Management.*Tencent’s LIGHTSPEED STUDIOS/i);
  assert.equal(elements(header.markup, "button").find(button => button["aria-label"] === "Switch to English")["aria-pressed"], "true");
});

test("localized internal addresses retain route, query and project hash without modifying external or same-page links", () => {
  assert.equal(localizedHref("/", "zh"), "/?lang=zh");
  assert.equal(localizedHref("/projects/#learn-to-race", "en"), "/projects/?lang=en#learn-to-race");
  assert.equal(localizedHref("/projects/?v=release&lang=en#folio", "zh"), "/projects/?v=release&lang=zh#folio");
  for (const path of ["#studio-about", "https://github.com/zhzhg-dev", "//example.com/path", "mailto:hello@example.com", "relative-path"]) {
    assert.equal(localizedHref(path, "zh"), path);
  }
});

const pageCopy = {
  home: {
    zh: ["游戏 AI 产品管理", "腾讯光子工作室群", "游戏策划智能体", "前沿模型评测", "推理成本", "了解我的工作", "查看简历", "EvoVox", "L2R", "PeakWindow"],
    en: ["Game AI Product Management", "Tencent’s LIGHTSPEED STUDIOS", "Game Design Agent", "Frontier Model Evaluation", "model selection", "Explore my work", "View résumé", "EvoVox", "L2R", "PeakWindow"],
  },
  experience: {
    zh: ["游戏策划智能体", "假想策划案例", "腾讯光子工作室群", "前沿模型评测", "从采访到成片", "研究生助教", "融媒采编", "奥克兰大学", "洛阳广播电视台"],
    en: ["Game Design Agent", "A fictional racing game", "Tencent / LIGHTSPEED STUDIOS", "Frontier Model Evaluation", "Behind the story", "Graduate Teaching Assistant", "Multimedia Reporting & Editing Intern", "University of Auckland", "Luoyang Radio and Television Station"],
  },
  campus: {
    zh: ["校园与荣誉", "教育背景", "本科荣誉", "志愿活动", "信息技术硕士", "西南民族大学", "国家级优秀团队", "学生会宣传部负责人"],
    en: ["Campus & honours", "Education", "Undergraduate honours", "Volunteering", "Master of Information Technology", "Southwest Minzu University", "National Outstanding Team", "Head of Communications, Student Union"],
  },
  projects: {
    zh: ["项目与探索", "点选留声机、小车或雪峰，打开对应的研究项目。", "EvoVox", "PeakWindow", "Folio", "产品与工程", "项目归档", "ExplainLab", "L2R Autonomous Racing", "查看详情", "在线体验", "源代码", "打个招呼", "我的工具箱", "产品与评估"],
    en: ["Projects", "Choose the gramophone, car or mountain to explore a research project.", "EvoVox", "PeakWindow", "Folio", "Products & engineering", "Project archive", "ExplainLab", "L2R Autonomous Racing", "View details", "Live demo", "Source", "Say hello", "My toolkit", "Product & evaluation"],
  },
  contact: {
    zh: ["聊聊吧。", "从交流开始", "代码与实验", "游戏 AI", "LinkedIn", "GitHub", "查看或打印我的简历", "职位交流"],
    en: ["Say hello.", "A conversation", "Code & experiments", "Game AI", "LinkedIn", "GitHub", "View or print my résumé", "Hiring"],
  },
  resume: {
    zh: ["游戏 AI 产品管理实习生", "打印或另存为 PDF", "代表项目", "教育背景与荣誉", "专业技能", "游戏策划智能体", "前沿模型评测", "推理成本", "优秀毕业生", "国家级优秀团队"],
    en: ["Game AI Product Management Intern", "Print or save PDF", "Selected projects", "Education & honours", "Skills", "AI agent for game designers", "frontier models", "inference costs", "Outstanding Graduate", "National Outstanding Team"],
  },
};

for (const page of Object.keys(pageCopy)) {
  for (const language of ["zh", "en"]) {
    test(page + " renders complete " + language + " copy with the matching language choice and Grant-only identity", () => {
      const html = renderPage(page, language);
      const text = plainText(html);
      for (const expected of pageCopy[page][language]) assert.ok(text.includes(expected), page + "/" + language + " includes " + expected);
      assert.doesNotMatch(text, /Grant Zhang|Zhang Zihang|张子航|张梓航/);
      const header = elements(html, "header").find(element => element.class === "site-header");
      assert.ok(header);
      const brand = elements(header.markup, "a").find(link => link.class === "brand");
      assert.equal(brand.text, "Grant");
      assert.equal(brand.href, "/?lang=" + language);
      const languageButtons = elements(header.markup, "button");
      assert.equal(languageButtons.length, 2);
      assert.equal(languageButtons.find(button => button["aria-label"] === "切换到中文")["aria-pressed"], String(language === "zh"));
      assert.equal(languageButtons.find(button => button["aria-label"] === "Switch to English")["aria-pressed"], String(language === "en"));
      const nav = elements(header.markup, "nav")[0];
      assert.equal(nav["aria-label"], language === "zh" ? "主导航" : "Primary navigation");
      const tabs = elements(nav.markup, "a");
      assert.deepEqual(tabs.map(tab => tab.text), language === "zh" ? ["首页", "职业经历", "项目", "校园", "联系"] : ["Home", "Experience", "Projects", "Campus", "Contact"]);
      assert.deepEqual(tabs.map(tab => tab.href), ["/", "/experience/", "/projects/", "/campus/", "/contact/"].map(path => localizedHref(path, language)));
      const resume = elements(header.markup, "a").find(link => link.class === "studio-contact-link");
      assert.equal(resume.text, language === "zh" ? "简历" : "Résumé");
      assert.equal(resume.href, localizedHref("/resume/", language));
      assert.deepEqual([...tabs, resume].filter(tab => tab["aria-current"] === "page").map(tab => tab.href),
        [localizedHref(page === "home" ? "/" : "/" + page + "/", language)]);
      assert.equal(elements(html, "h1").length, 1);
      if (page === "home") assert.equal(elements(html, "h1")[0].text.replace(/\s/g, ""), "Grant.");
      for (const link of elements(html, "a").filter(link => link.href?.startsWith("/") && !link.href.startsWith("//"))) {
        assert.equal(new URL(link.href, "https://zhzhg-dev.github.io").searchParams.get("lang"), language, link.text + " preserves chosen language");
      }
      assert.ok(elements(html, "footer").some(footer => /© \d{4} Grant/.test(footer.text)));
    });
  }
}

test("only Campus has the bilingual education index with real, keyboard-focusable targets", () => {
  for (const [language, label, links] of [
    ["en", "On this page", ["Education", "Honours", "Volunteering", "Leadership"]],
    ["zh", "本页导航", ["教育背景", "荣誉", "志愿活动", "学生工作"]],
  ]) {
    const html = renderPage("campus", language);
    const index = elements(html, "nav").find(nav => nav["aria-label"] === label);
    assert.ok(index);
    const anchors = ["education-title", "honours", "community-title", "leadership"];
    assert.deepEqual(elements(index.markup, "a").map(link => [link.href, link.text]),
      anchors.map((id, i) => ["#" + id, links[i]]));
    const targets = [...elements(html, "h2"), ...elements(html, "section")];
    for (const id of anchors) assert.equal(targets.find(entry => entry.id === id)?.tabindex, "-1");
    for (const page of ["home", "projects", "experience", "contact", "resume"]) {
      assert.equal(elements(renderPage(page, language), "nav").some(nav => nav["aria-label"] === label), false);
    }
  }
});

test("old work and education bookmarks preserve language and queries at the new destinations", () => {
  const { default: RedirectApp } = loadSource(resolve(repository, "src/App.tsx"), {
    useContext(context) { return context._currentValue; },
    useEffect(callback) { callback(); },
  });
  for (const [from, hash, to, anchor] of [
    ["home", "#work-title", "experience", "#work-title"],
    ["home", "#handbook", "experience", ""],
    ...["home", "experience"].flatMap(from => ["#education-title", "#community-title"].map(hash => [from, hash, "campus", hash])),
  ]) {
    for (const language of ["en", "zh"]) {
      const search = "?v=release&lang=" + language;
      const redirects = [];
      const location = { hash, search, replace(url) { redirects.push(url); } };
      withGlobals({ window: { location } }, () => RedirectApp({ page: from }));
      assert.deepEqual(redirects, ["/" + to + "/" + search + anchor]);
      assert.ok(renderPage(to, language).includes('id="' + (anchor.slice(1) || "top") + '"'));
    }
  }
});

test("both Tencent workstreams are visible and directly addressable in each language", () => {
  for (const language of ["en", "zh"]) {
    const zh = language === "zh";
    const home = renderPage("home", language);
    const hero = elements(home, "section").find(item => item.id === "top");
    assert.match(hero.text, zh ? /游戏策划智能体.*评测前沿模型/ : /AI agents.*evaluate frontier models/i);
    const links = elements(home, "a").map(item => item.href);
    const work = renderPage("experience", language);
    const focus = elements(work, "div").find(item => item.class === "career-focus");
    const sections = elements(focus.markup, "section");
    assert.deepEqual(sections.map(item => item.id), ["game-design-agent", "model-evaluation"]);
    assert.deepEqual(elements(focus.markup, "h2").map(item => item.text),
      zh ? ["游戏策划智能体", "前沿模型评测"] : ["Game Design Agent", "Frontier Model Evaluation"]);
    for (const { id } of sections) assert.ok(links.includes(localizedHref("/experience/#" + id, language)));
    assert.match(sections[1].text, zh ? /战斗录像.*C\+\+.*基准成绩.*失败案例.*推理成本/ : /combat clip.*C\+\+.*benchmark scores.*fail.*inference cost/i);
    const job = elements(renderPage("resume", language), "div").find(item => item.class === "resume-job");
    const bullets = elements(job.markup, "li");
    assert.equal(bullets.length, 2);
    assert.match(bullets[0].text, zh ? /游戏策划智能体/ : /agent for game designers/);
    assert.match(bullets[1].text, zh ? /前沿模型评测.*模型选型/ : /frontier models.*model selection/);
    assert.doesNotMatch(plainText(home + work + job.markup), /\bPPTs?\b|汇报材料|同时关注|not publicly named|名称不公开/i);
  }
});

test("the bilingual hero identifies Tencent; Experience and Résumé keep the full role and changeover", () => {
  const expectedCopy = {
    en: { employer: /Tencent/i, title: "Game AI Product Management Intern", start: "16 Nov 2026 — Present", scope: /agents?/i, teaching: "Graduate Teaching Assistant", end: /Jul(?:y)? 2026.*16 Nov(?:ember)? 2026/ },
    zh: { employer: /腾讯/, title: "游戏 AI 产品管理实习生", start: "2026 年 11 月 16 日 — 至今", scope: /智能体/, teaching: "研究生助教", end: /2026 年 7 月.*2026 年 11 月 16 日/ },
  };
  for (const [language, copy] of Object.entries(expectedCopy)) {
    const hero = elements(renderPage("home", language), "section").find(section => section.id === "top");
    assert.ok(hero);
    const label = elements(hero.markup, "p").find(item => item.class === "studio-role");
    assert.equal(label?.text, language === "en" ? "Game AI Product Management" : "游戏 AI 产品管理");
    assert.match(hero.text, copy.employer);
    assert.match(hero.text, copy.scope);
    assert.doesNotMatch(hero.markup, /\bintern(?:ship)?\b|实习/i);
    const paths = elements(hero.markup, "div").find(item => item.class === "intro-paths");
    assert.deepEqual(elements(paths.markup, "a").map(link => link.href), ["/experience/", "/resume/"].map(path => localizedHref(path, language)));
    for (const page of ["experience", "resume"]) {
      const html = renderPage(page, language);
      const records = page === "experience"
        ? elements(elements(html, "section").find(section => section["aria-labelledby"] === "work-title").markup, "article")
        : elements(html, "div").filter(item => item.class === "resume-job");
      assert.equal(records.length, 3);
      assert.equal(records.filter(entry => entry.text.includes(copy.start)).length, 1);
      const [internship, teaching] = records;
      assert.ok(internship.text.includes(copy.title));
      assert.match(internship.text, copy.employer);
      assert.ok(internship.text.includes(copy.start));
      assert.match(internship.text, copy.scope);
      assert.match(internship.text, language === "zh" ? /竞品研究.*(?:图文提案|概念图)/ : /competitive research.*concept art/i);
      assert.match(internship.text, language === "zh" ? /前沿模型评测.*多模态推理.*推理成本/ : /frontier model.*multimodal reasoning.*inference cost/i);
      assert.doesNotMatch(internship.text, /PPT|slideshows|例会|采纳|开场问题|人设|新手引导|汇报材料|starter questions|onboarding cards|persona prompt|briefings/i);
      assert.doesNotMatch(internship.markup, /<details\b|<dl\b|\d+\s*[%％]/, "no unsupported business outcomes");
      assert.ok(teaching.text.includes(copy.teaching));
      assert.match(teaching.text, copy.end);
      assert.match(teaching.text, /COMPSCI 111/);
      assert.doesNotMatch(teaching.text, /Present|至今/);
      for (const record of records) assert.doesNotMatch(record.text, /scheduled|计划于|预计结束|即将入职/i);
    }
  }
});

test("switching languages keeps page descriptions and social previews current", () => {
  let language = "en";
  const { default: MetadataApp } = loadSource(resolve(repository, "src/App.tsx"), {
    useContext() { return { language, t: (en, zh) => language === "zh" ? zh : en }; },
    useEffect(callback) { callback(); },
  });
  for (const page of Object.keys(pageCopy)) {
    const values = new Map();
    const document = {
      querySelector(selector) { return { setAttribute(key, value) { values.set(selector + ":" + key, value); } }; },
    };
    for (language of ["en", "zh", "en"]) {
      withGlobals({ document, window: { location: { hash: "" } } }, () => MetadataApp({ page }));
      const descriptions = ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']
        .map(selector => values.get(selector + ":content"));
      assert.equal(new Set(descriptions).size, 1);
      for (const description of descriptions) {
        if (page === "home" || page === "experience") {
          assert.match(description, language === "en" ? /Tencent/i : /腾讯/);
          assert.match(description, language === "en" ? /game AI/i : /游戏(?:\s*AI|策划智能体)/i);
        }
        if (page === "home") assert.doesNotMatch(description, /\bintern(?:ship)?\b|实习/i);
        assert.equal(/[\u4e00-\u9fff]/.test(description), language === "zh");
        assert.doesNotMatch(description, /scheduled to start|计划入职|即将入职/i);
      }
      assert.equal(values.get('meta[property="og:locale"]:content'), language === "en" ? "en_NZ" : "zh_CN");
      assert.equal(values.get('meta[property="og:title"]:content'), document.title);
      assert.equal(values.get('meta[name="twitter:title"]:content'), document.title);
      assert.equal(values.get('link[rel="canonical"]:href'), "https://zhzhg-dev.github.io/" + (page === "home" ? "" : page + "/"));
    }
  }
});

test("three research previews link to the bilingual projects, with full L2R attribution in the study", () => {
  for (const language of ["en", "zh"]) {
    const home = renderPage("home", language);
    const section = elements(home, "section").find(item => item["aria-labelledby"] === "research-heading");
    assert.ok(section);
    assert.doesNotMatch(section.text, /Tencent|腾讯|LIGHTSPEED STUDIOS/i);
    const notes = elements(section.markup, "a").filter(link => link.href.includes("#"));
    assert.deepEqual(notes.map(note => note.href), ["evovox", "learn-to-race", "peakwindow"].map(slug => localizedHref("/projects/#" + slug, language)));
    assert.deepEqual(notes.map(note => elements(note.markup, "h3")[0].text), ["EvoVox", "L2R", "PeakWindow"]);
    assert.match(notes[0].text, language === "en" ? /Mechanical speech/ : /仿生机械发声/);
    assert.match(notes[1].text, language === "en" ? /Reinforcement learning/ : /强化学习/);
    assert.match(notes[2].text, language === "en" ? /Computer vision/ : /计算机视觉/);
    const projects = renderPage("projects", language, "learn-to-race");
    const racing = elements(projects, "dialog")[0];
    assert.match(racing.text, /10\s+(?:次\s*)?SAC/i);
    assert.match(racing.text, language === "en" ? /simulat/i : /仿真|模拟/);
    assert.match(racing.text, language === "en" ? /48-run study.*team results/i : /48 次训练.*团队成果/);
    for (const slug of ["folio", "explainlab"]) assert.ok(elements(projects, "article").some(article => article.id === slug));
  }
});

test("the independent game design demo localises and recomputes all three mechanics without losing state", () => {
  let language = "en";
  const state = stateHooks(() => ({ language, t: (en, zh) => language === "zh" ? zh : en }));
  const { DesignPlayground } = loadSource(resolve(repository, "src/components/Career.tsx"), state.hooks);
  const render = () => { state.restart(); return treeNodes(DesignPlayground()); };
  const buttons = () => render().filter(item => item.type === "button");
  const range = () => render().find(item => item.type === "input" && item.props.type === "range");
  const reply = () => treeText(render().find(item => item.props["aria-live"] === "polite"));
  for (const [index, choices] of [["Racing", "赛车"], ["Combat", "战斗"], ["Companion", "伙伴"]].entries()) {
    buttons()[index].props.onClick();
    assert.deepEqual(buttons().map(button => button.props["aria-pressed"]), [0, 1, 2].map(i => index === i));
    for (language of ["en", "zh"]) {
      assert.equal(treeText(buttons()[index]), choices[language === "zh" ? 1 : 0]);
      const { min, max, step } = range().props;
      const results = new Set();
      for (let value = min; value <= max; value += step) {
        range().props.onChange({ currentTarget: { valueAsNumber: value } });
        assert.equal(range().props.value, value);
        assert.ok(range().props["aria-valuetext"].includes(String(value)));
        assert.equal(/[\u4e00-\u9fff]/.test(reply()), language === "zh");
        results.add(reply());
      }
      assert.equal(results.size, [11, 7, 8][index]);
      assert.ok(reply().includes(["240", "21", "1.6"][index]));
    }
  }
  language = "en";
  buttons()[0].props.onClick();
  assert.equal(range().props.value, 12);
  assert.match(reply(), /240 m/);
  for (const page of ["home", "experience"]) {
    assert.match(plainText(renderPage(page, "en")), /Independent interactive example using preset rules/);
    assert.match(plainText(renderPage(page, "zh")), /独立制作的互动示例，基于预设规则运行/);
  }
});

test("the bilingual toolkit belongs only to Projects and follows the complete cover gallery", () => {
  for (const [language, title] of [["en", "My toolkit"], ["zh", "我的工具箱"]]) {
    const html = renderPage("projects", language);
    const [toolkit] = elements(html, "section").filter(item => item["aria-labelledby"] === "toolkit-title");
    const grid = elements(html, "div").find(item => item.id === "collection");
    assert.ok(toolkit && grid);
    assert.ok(html.indexOf(toolkit.markup) >= html.indexOf(grid.markup) + grid.markup.length);
    assert.deepEqual(elements(html, "h2").filter(item => item.id === "toolkit-title").map(item => item.text), [title]);
    assert.equal(elements(toolkit.markup, "div").filter(item => item.class === "studio-toolkit__group").length, 5);
    for (const page of ["home", "experience", "campus", "contact", "resume"]) {
      const other = renderPage(page, language);
      assert.doesNotMatch(other, /toolkit-title|studio-toolkit__group/);
      assert.ok(!plainText(other).includes(title));
    }
  }
});

test("only Experience expands teaching and television outcomes in both languages", () => {
  const copy = {
    en: {
      media: "Multimedia Reporting & Editing Intern",
      teaching: "Graduate Teaching Assistant",
      disclosure: ["Behind the story", "How I taught debugging"],
      evidence: ["three months", "Luoyang TV’s local news bulletin", "Erlitou", "interviews", "voice-over", "credits me as an intern", "235 likes, 155 shares and 5 comments", "WeChat Channels"],
      teachingEvidence: ["about 30 students", "two weekly COMPSCI 111 labs", "Open Lab", "trace errors"],
    },
    zh: {
      media: "融媒采编",
      teaching: "研究生助教",
      disclosure: ["从采访到成片", "我的调试教学方法"],
      evidence: ["三个月", "洛阳电视台《新闻联播》", "二里头绿松石龙形器", "采访", "配音", "「洛阳融媒」微信视频号获 235 次点赞、155 次转发和 5 条评论"],
      teachingEvidence: ["两组 COMPSCI 111 实验课", "约 30 名学生", "Open Lab", "定位报错"],
    },
  };
  for (const [language, expected] of Object.entries(copy)) {
    const full = renderPage("experience", language);
    const home = renderPage("home", language);
    const resume = renderPage("resume", language);
    for (const title of [expected.media, expected.teaching]) {
      assert.ok(!plainText(home).includes(title));
      const detail = elements(full, "article").find(item => elements(item.markup, "h3")[0]?.text === title);
      assert.ok(detail);
      const disclosures = elements(detail.markup, "details");
      assert.equal(disclosures.length, 1);
      assert.equal(elements(disclosures[0].markup, "summary")[0].text, expected.disclosure[title === expected.media ? 0 : 1]);
      for (const fact of title === expected.media ? expected.evidence : expected.teachingEvidence) {
        assert.ok(detail.text.includes(fact), language + " outcome includes " + fact);
      }
      assert.ok(plainText(resume).includes(title));
      if (title === expected.media) assert.equal(elements(detail.markup, "a").length, 0, "no unverified WeChat video link");
    }
    assert.doesNotMatch(resume, /235 likes|235 次点赞|<details\b/);
    for (const html of [home, full, resume]) assert.doesNotMatch(plainText(html), /IELTS Teaching Assistant|雅思助教/);
  }
});

test("bilingual education lists grouped coursework and undergraduate honours without displaying master's GPA", () => {
  const copy = {
    en: {
      graduate: "Master of Information Technology",
      bachelor: "Bachelor of Science in Information and Computational Science",
      courses: ["Foundations of Machine Learning", "Advanced Topics in Database Systems", "System Dynamics and Complex Modelling"],
      undergraduate: [["Computing", ["Data Structures and Algorithms", "Object-Oriented Programming"]], ["Mathematics", ["Mathematical Analysis", "Advanced Algebra", "Probability Theory"]]],
      honours: /Outstanding Graduate.*Outstanding Student.*Sichuan Province Grade A Certificate/,
    },
    zh: {
      graduate: "信息技术硕士",
      bachelor: "信息与计算科学 · 理学学士",
      courses: ["机器学习基础", "高级数据库系统专题", "系统动力学与复杂建模"],
      undergraduate: [["计算机", ["数据结构与算法", "面向对象程序设计"]], ["数学", ["数学分析", "高等代数", "概率论"]]],
      honours: /优秀毕业生.*优秀学生.*四川省大学生综合素质 A 级证书/,
    },
  };
  for (const [language, expected] of Object.entries(copy)) {
    const html = renderPage("campus", language);
    const education = elements(html, "section").find(item => item["aria-labelledby"] === "education-title");
    assert.ok(education);
    const degrees = elements(education.markup, "article");
    const graduate = degrees.find(item => item.text.includes(expected.graduate));
    const bachelor = degrees.find(item => item.text.includes(expected.bachelor));
    assert.ok(graduate && bachelor);
    assert.doesNotMatch(graduate.text, /\bGPA\b|grade point average|绩点/i);
    assert.equal(elements(graduate.markup, "dt").length, 3);
    const courseTitles = degree => elements(degree.markup, "dd").map(item => item.text.split(language === "zh" ? "、" : ", "));
    for (const title of expected.courses) assert.ok(courseTitles(graduate).flat().includes(title));
    const honours = elements(html, "section").find(item => item.id === "honours");
    assert.ok(honours);
    assert.equal(elements(honours.markup, "li").length, 3);
    assert.match(honours.text, expected.honours);
    const labels = elements(bachelor.markup, "dt").map(item => item.text);
    assert.deepEqual(courseTitles(bachelor).map((courses, index) => [labels[index], courses]),
      expected.undergraduate, "selected undergraduate maths and computer science courses appear separately");
    assert.equal(elements(bachelor.markup, "a")[0].href, localizedHref("/projects/#rumour-propagation", language));
  }
});

test("Campus leads with the team award and keeps the official field reports and student role distinct", () => {
  const copy = {
    en: { category: "Volunteering", honour: "National Outstanding Team", team: "Gesanghua outreach team", school: "Southwest Minzu University", locations: ["Hongyuan", "Xiangcheng"] },
    zh: { category: "志愿活动", honour: "国家级优秀团队", team: "格桑花", school: "西南民族大学数学学院", locations: ["红原", "乡城"] },
  };
  const reportUrls = ["https://sxxy.swun.edu.cn/info/1052/1327.htm", "https://sxxy.swun.edu.cn/info/1052/1413.htm"];
  for (const [language, expected] of Object.entries(copy)) {
    const html = renderPage("campus", language);
    const card = elements(html, "section").find(note => note["aria-labelledby"] === "community-title");
    const leadership = elements(html, "section").find(note => note.id === "leadership");
    assert.ok(card && leadership);
    assert.deepEqual(elements(card.markup, "h2").map(heading => heading.text), [expected.honour]);
    for (const fact of [expected.category, expected.team, expected.school]) assert.ok(card.text.includes(fact), language + " preserves " + fact);
    const reports = elements(card.markup, "article");
    assert.equal(reports.length, 2);
    assert.deepEqual(elements(card.markup, "a").map(link => link.href), reportUrls);
    for (const [index, report] of reports.entries()) {
      assert.match(report.text, index === 0 ? /\b2022\b/ : /\b2021\b/);
      assert.ok(report.text.includes(expected.locations[index]));
      assert.equal(elements(report.markup, "h3").length, 1);
      const links = elements(report.markup, "a");
      assert.deepEqual(links.map(link => [link.href, link.target]), [[reportUrls[index], "_blank"]]);
    }
    assert.ok(!reports[1].text.includes(expected.honour), "the earlier 2021 trip is not attributed the 2022 team award");
    if (language === "zh") {
      assert.match(reports[0].text, /科普.*撰写/);
      assert.match(leadership.text, /学生会宣传部负责人.*全程.*红原.*学院官网/);
      assert.doesNotMatch(reports[1].text, /撰写|执笔/);
    } else {
      assert.match(reports[0].text, /mathematics.*my Hongyuan report/i);
      assert.match(leadership.text, /communications.*School of Mathematics.*Hongyuan.*wrote/i);
      assert.doesNotMatch(reports[1].text, /wrote|authored/i);
    }
    assert.doesNotMatch(card.text, /Official award list|查看全国优秀团队名单|party history|ideological education|党史|思想政治|政治学习/i);
    assert.doesNotMatch(card.text, /led the team|won an individual award|获个人奖项|带领团队/i);
    for (const page of ["home", "experience"]) assert.doesNotMatch(renderPage(page, language), /community-title|education-title"[^>]*>Education|sxxy\.swun/);
  }
});

test("project cases keep their English identities while translating full evidence and contribution details", () => {
  for (const [slug, title] of [["evovox", "EvoVox"], ["peakwindow", "PeakWindow"], ["folio", "Folio"], ["explainlab", "ExplainLab"], ["nz-electricity-forecasting", "NZ Electricity Intelligence"], ["learn-to-race", "L2R Autonomous Racing"]]) {
    const chinese = renderPage("projects", "zh", slug);
    const english = renderPage("projects", "en", slug);
    const chineseCase = elements(chinese, "dialog")[0];
    const englishCase = elements(english, "dialog")[0];
    for (const expected of [title, "想解决的问题", "我做了什么", "关键选择", "结果与局限", "下一步", "完整项目介绍"]) {
      assert.ok(chineseCase.text.includes(expected), `${slug}/zh includes ${expected}`);
    }
    for (const expected of [title, "The problem", "My work", "Key decisions", "Evidence & limitations", "Next iteration", "Full project overview"]) {
      assert.ok(englishCase.text.includes(expected), `${slug}/en includes ${expected}`);
    }
    assert.doesNotMatch(chineseCase.text, /The problem|My work|Key decisions|Evidence & limitations|Next iteration/);
    assert.equal(elements(chineseCase.markup, "h2")[0].text, title);
    if (slug === "evovox" || slug === "peakwindow") {
      const facts = slug === "evovox" ? ["21", "24", "4.80%", "0.99%"] : ["4,398", "1,536", "JPEG", "+1.68", "−0.17"];
      for (const fact of facts) for (const dialog of [chineseCase, englishCase]) assert.ok(dialog.text.includes(fact), slug + ": " + fact);
    }
    if (slug === "learn-to-race") {
      for (const expected of ["10 次 SAC", "48 次训练", "团队成果", "0.11", "0.68", "不是完整跑完一圈的成功率", "实体车辆"]) assert.ok(chineseCase.text.includes(expected));
    }
  }
});

test("the track experiment localizes the controls, bend slider, and illustrative result", () => {
  for (const [initialLanguage, title, back, run, reset, slider, replay, result] of [
    ["en", "Can it take the turn?", "Back to studio", "Run the car", "Reset", "Bend sharpness", "Run again", /Simulated corner speed: \d+ km\/h/],
    ["zh", "能顺利过弯吗？", "返回工作室", "开始试跑", "重置", "弯道急缓", "再跑一次", /模拟过弯速度：\d+ 公里\/小时/],
  ]) {
    const render = phase => renderToStaticMarkup(createElement(LanguageProvider, { initialLanguage },
      createElement(TrackBoard, { bend: 65, progress: phase === "finished" ? 1 : 0, phase })));
    const idle = render("idle");
    assert.equal(elements(idle, "h2")[0].text, title);
    assert.deepEqual(elements(idle, "button").map(button => button.text), [back, run, reset]);
    const range = idle.match(/<input\b[^>]*type="range"[^>]*>/)?.[0];
    assert.ok(range?.includes('aria-label="' + slider + '"'));
    const finished = render("finished");
    assert.deepEqual(elements(finished, "button").map(button => button.text), [back, replay, reset]);
    assert.match(elements(finished, "p").find(item => item.role === "status").text, result);
  }
});

test("the whiteboard renders its full controls, instructions, model choices and accessible names in either language", () => {
  const chinese = renderLab("zh");
  const english = renderLab("en");
  for (const text of ["曲线，越灵活越好吗？", "选中的数据点", "数据点高度", "直线", "平缓曲线", "灵活曲线", "显示未见数据", "拟合误差", "未见数据误差", "尚未显示", "重置实验", "模拟数据", "RMSE"]) {
    assert.ok(chinese.includes(text), `Chinese includes ${text}`);
  }
  assert.ok(elements(chinese, "button").some(button => button["aria-label"] === "关闭白板实验"));
  assert.equal(elements(chinese, "button").filter(button => /^调整第 \d+ 个数据点$/.test(button["aria-label"] ?? "")).length, 7);
  assert.ok(elements(chinese, "a").some(link => link.href === "/campus/?lang=zh#education-title"));
  assert.doesNotMatch(chinese, /Selected point|Point height|Close experiment|Curve flexibility|Show unseen points/);
  for (const text of ["How much curve is enough?", "Selected point", "Point height", "Straight line", "Gentle curve", "Flexible curve", "Show unseen points", "Simulated data"]) {
    assert.ok(english.includes(text), `English includes ${text}`);
  }
  assert.ok(elements(english, "a").some(link => link.href === "/campus/?lang=en#education-title"));
});

test("switching the whiteboard language preserves curve selection, edited data and revealed checks", () => {
  let language = "en";
  const value = () => ({ language, t: (en, zh) => language === "zh" ? zh : en, href: path => localizedHref(path, language), setLanguage() {} });
  const state = stateHooks(value);
  const { WhiteboardExperiment: Lab } = loadSource(resolve(repository, "src/components/WhiteboardExperiment.tsx"), state.hooks);
  const render = () => { state.restart(); return treeNodes(Lab(labProps)); };
  let nodes = render();
  nodes.find(node => node.type === "button" && node.props["aria-label"] === "Flexible curve").props.onClick();
  nodes = render();
  nodes.find(node => node.type === "input" && node.props.type === "range").props.onChange({ currentTarget: { value: "79" } });
  nodes = render();
  nodes.find(node => node.props.className === "whiteboard-lab__reveal").props.onClick();
  nodes = render();
  const curve = nodes.find(node => node.props.className === "whiteboard-lab__curve").props.d;
  const errors = treeText(nodes.find(node => node.props.className === "whiteboard-lab__errors"));
  language = "zh";
  nodes = render();
  assert.equal(nodes.find(node => node.type === "button" && node.props["aria-label"] === "灵活曲线").props["aria-pressed"], true);
  assert.equal(nodes.find(node => node.type === "input" && node.props.type === "range").props.value, 79);
  assert.equal(nodes.find(node => node.props.className === "whiteboard-lab__curve").props.d, curve);
  assert.equal(nodes.find(node => node.props.className === "whiteboard-lab__reveal").props["aria-pressed"], true);
  assert.match(treeText(nodes.find(node => node.props.className === "whiteboard-lab__reveal")), /隐藏未见数据/);
  assert.deepEqual(treeText(nodes.find(node => node.props.className === "whiteboard-lab__errors")).match(/\d+\.\d/g), errors.match(/\d+\.\d/g));
  assert.ok(nodes.some(node => node.props.className === "whiteboard-lab__check-dot"));
});

test("English-first initialization and explicit switching do not access browser storage or lose project history", () => {
  let address = new URL("https://zhzhg-dev.github.io/projects/?v=release#folio");
  const historyState = { studioProject: "folio", grantPortfolioCase: { owner: "existing-owner", slug: "folio", base: "/projects/?v=release" } };
  let storageAccesses = 0;
  const browser = {
    get location() { return address; },
    get localStorage() { storageAccesses++; throw new Error("Storage blocked"); },
    history: { state: historyState, replaceState(state, _title, url) { assert.equal(state, historyState); address = new URL(url, address); } },
  };
  withGlobals({ window: browser }, () => {
    const state = stateHooks();
    const { LanguageProvider: Provider } = loadSource(resolve(repository, "src/i18n.tsx"), state.hooks);
    const render = () => { state.restart(); return Provider({ children: null }); };
    let rendered = render();
    assert.equal(rendered.props.value.language, "en");
    assert.doesNotThrow(() => rendered.props.value.setLanguage("zh"));
    rendered = render();
    assert.equal(rendered.props.value.language, "zh");
    assert.equal(rendered.props.value.t("Hello", "你好"), "你好");
    assert.equal(address.pathname, "/projects/");
    assert.equal(address.searchParams.get("v"), "release");
    assert.equal(address.searchParams.get("lang"), "zh");
    assert.equal(address.hash, "#folio");
    assert.equal(rendered.props.value.href("/contact/"), "/contact/?lang=zh");
    assert.equal(storageAccesses, 0, "the entrance and switch must work without reading or writing storage");
  });
});

test("a legacy saved Chinese preference cannot override a fresh English entrance, while explicit Chinese survives links and refresh", () => {
  let address = new URL("https://zhzhg-dev.github.io/");
  let storageReads = 0, storageWrites = 0;
  const browser = {
    get location() { return address; },
    localStorage: { getItem() { storageReads++; return "zh"; }, setItem() { storageWrites++; } },
    history: { state: { unrelated: "retained" }, replaceState(state, _title, url) { this.state = state; address = new URL(url, address); } },
  };
  withGlobals({ window: browser }, () => {
    const mount = () => {
      const state = stateHooks();
      const { LanguageProvider: Provider } = loadSource(resolve(repository, "src/i18n.tsx"), state.hooks);
      const render = () => { state.restart(); return Provider({ children: null }).props.value; };
      return { render };
    };
    const entrance = mount();
    assert.equal(entrance.render().language, "en");
    entrance.render().setLanguage("zh");
    assert.equal(entrance.render().language, "zh");
    assert.equal(address.searchParams.get("lang"), "zh");
    assert.equal(mount().render().language, "zh", "refresh keeps the explicit language in the current URL");
    address = new URL(entrance.render().href("/projects/#folio"), address);
    assert.equal(mount().render().language, "zh", "an internal page link carries Chinese without a saved preference");
    assert.equal(address.hash, "#folio");
    address = new URL("https://zhzhg-dev.github.io/?v=release");
    assert.equal(mount().render().language, "en", "a new plain entrance is English even after a previous Chinese visit");
    assert.equal(storageReads, 0);
    assert.equal(storageWrites, 0);
  });
});
