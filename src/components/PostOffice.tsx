import { useId, useRef, useState } from "react";
import { profile } from "../data/profile";
import { useLanguage } from "../i18n";
import "./post-office.css";

function RoadStamp() {
  return <svg className="post-stamp" viewBox="0 0 156 92" fill="none" aria-hidden="true">
    <g transform="rotate(8 114 46)">
      <rect x="82" y="7" width="64" height="78" fill="#fffaf1" stroke="#dac8a5" strokeWidth="1.5" strokeDasharray="3 3"/>
      <path fill="#ffd9a1" d="M88 13h52v66H88z"/>
      <circle cx="117" cy="32" r="11" fill="#ed8222"/>
      <path fill="#a9ac65" d="M88 33q16 1 28 10t24-5v39H88z"/>
      <path fill="#566f46" d="M88 47q25 7 52-13v45H88z"/>
      <path fill="#fff3cf" d="M117 46q-19 5-1 10t-15 23h24q21-16-5-23t-3-10"/>
      <path stroke="#fff3cf" strokeWidth="2" d="M93 20h10m-5 4h9m17 0h10"/>
    </g>
    <g stroke="#4d604a" strokeWidth="1.6" opacity=".78" transform="rotate(-9 73 53)">
      <circle cx="75" cy="51" r="26"/><circle cx="75" cy="51" r="21"/>
      <path d="M63 45h24v14H63zm0 0 12 9 12-9M2 44q12-7 24 0t25 0M2 51q12-7 24 0t23 0M2 58q12-7 24 0t25 0"/>
    </g>
  </svg>;
}

export function PostOffice() {
  const { t, href } = useLanguage();
  const messageId = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const revision = useRef(0);
  const [topic, setTopic] = useState(-1);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [result, setResult] = useState<{ value: string; status: "copied" | "manual" }>();
  const starters = [
    [t("Hiring", "职位交流"), t("Hi Grant, I’m hiring for a game AI product role. Are you open to a conversation about our team?", "Grant，你好！我们团队正在招聘游戏 AI 产品方向的同事，想和你聊聊这个岗位。")],
    [t("Game AI", "游戏 AI"), t("Hi Grant, given the same game design brief, how would you decide which model’s proposal is worth prototyping?", "Grant，你好！给不同模型同一个玩法设计任务，你会怎么判断哪份方案最值得做成原型？")],
    [t("Projects", "项目交流"), t("Hi Grant, I tried one of your projects and wanted to share something I noticed.", "Grant，你好！我试了你的一个项目，有个小发现想和你聊聊。")],
    [t("Team up", "一起合作"), t("Hi Grant, I’m working on a prototype and would love to compare notes.", "Grant，你好！我正在做一个原型，想和你交流一下思路。")],
  ];
  const draft = drafts[topic] ?? starters[topic]?.[1] ?? "";
  const copy = result?.value === draft ? result.status : "ready";

  function resetCopy() {
    revision.current++;
    setResult(undefined);
  }
  function choose(index: number) {
    resetCopy();
    setTopic(topic === index ? -1 : index);
    requestAnimationFrame(() => {
      const field = editor.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
  }
  async function copyDraft() {
    const request = ++revision.current;
    try {
      await navigator.clipboard.writeText(draft);
      if (revision.current === request && editor.current?.value === draft) setResult({ value: draft, status: "copied" });
    } catch {
      if (revision.current !== request || editor.current?.value !== draft) return;
      editor.current.focus();
      editor.current.select();
      setResult({ value: draft, status: "manual" });
    }
  }

  return <section className="post-office" id="top" aria-labelledby="post-heading">
    <div className="post-desk">
      <div className="post-greeting">
        <h1 id="post-heading">{t("Say hello.", "聊聊吧。")}</h1>
        <p>{t("Working on creative agents or evaluating AI for game development? Let’s talk about product roles and collaborations on LinkedIn.", "你的团队也在做游戏创作智能体，或探索模型在游戏研发中的应用吗？欢迎在 LinkedIn 聊聊产品岗位与合作机会。")}</p>
      </div>
      <img className="post-mailbox" src="/studio/mailbox.webp" width="848" height="544" alt="" />
      <div className="post-addresses">
        {[[profile.linkedin, "LinkedIn", t("A conversation", "从交流开始")], [profile.github, "GitHub", t("Code & experiments", "代码与实验")]].map(([href, label, note]) =>
          <a key={label} href={href} target="_blank" rel="noreferrer">
            <span>{note}</span><strong translate="no">{label} <span aria-hidden="true">↗</span></strong>
          </a>
        )}
      </div>
      <a className="post-cv read-case" href={href("/resume/")}>{t("View or print my résumé", "查看或打印我的简历")}</a>
    </div>
    <div className="post-paper">
      <div className="post-letterhead">
        <h2>{t("To Grant", "写给 Grant")}</h2>
        <RoadStamp />
      </div>
      <div className="post-topics" role="group" aria-label={t("Conversation starters", "选择开场白")}>
        {starters.map(([label], index) => <button key={index} type="button" aria-pressed={topic === index}
          onClick={() => choose(index)}>{label}</button>)}
      </div>
      <div className="post-message">
        <label htmlFor={messageId}>{t("Your draft", "消息草稿")}</label>
        <textarea ref={editor} id={messageId} name="message" value={draft} rows={4} autoComplete="off" aria-describedby={messageId + "-help"}
          onChange={event => { resetCopy(); setDrafts({ ...drafts, [topic]: event.target.value }); }}
          placeholder={t("Pick a topic or write your own note…", "选个话题，或直接写下你的想法…")} />
      </div>
      <div className="post-tools">
        <button className="post-copy" type="button" disabled={!draft.trim()} onClick={copyDraft}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            {copy === "copied" ? <path d="m3 10 5 5L17 5"/> : <><rect x="6" y="6" width="11" height="12" rx="2"/><path d="M13 4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/></>}
          </svg>
          {copy === "copied" ? t("Copied", "已复制") : t("Copy draft", "复制草稿")}
        </button>
        <p id={messageId + "-help"} role="status">{copy === "manual" ? t("Text selected. Copy it manually, then paste it into LinkedIn.", "文字已选中，请手动复制后粘贴到 LinkedIn。")
          : copy === "copied" ? t("Draft copied. Paste it into LinkedIn to send.", "已复制，请粘贴到 LinkedIn 后发送。")
          : t("Copy and paste into LinkedIn. Nothing is sent from here.", "请复制到 LinkedIn 发送。这里不会直接发送消息。")}</p>
      </div>
    </div>
  </section>;
}
