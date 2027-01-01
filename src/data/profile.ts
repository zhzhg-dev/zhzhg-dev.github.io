import { studies } from "./studies";

export type Experience = {
  role: string;
  organisation: string;
  period: string;
  summary: string;
  evaluation?: string;
  status?: "current";
  scope?: string;
  story?: {
    situation: string;
    task: string;
    action: string;
    result: string;
    evidenceNote?: string;
  };
};

export type Project = {
  slug: string;
  title: string;
  classification: { type: string; focus: string };
  status: string;
  description: string;
  shortDescription?: string;
  cardSummary: string;
  caseStudy?: {
    problem: string;
    contribution: string;
    decisions: { title: string; body: string }[];
    evidence: { title: string; body: string }[];
    next: string;
  };
  decisionTitle?: string;
  decision?: string;
  technologies: string[];
  cover: string;
  coverAlt: string;
  coverCaption?: string;
  coverWidth?: number;
  coverHeight?: number;
  coverPosition?: "top" | "center";
  coverFit?: "cover" | "contain";
  liveUrl?: string;
  sourceUrl?: string;
  featured?: boolean;
};

export type Education = {
  degree: string;
  institution: string;
  period: string;
  detail?: string;
  courseGroups: { label: string; courses: string[] }[];
  honours?: string[];
};

export const profile = {
  name: "Grant",
  alternativeName: "Zhang Zihang",
  headline:
    "I build AI agents for game designers and evaluate frontier models at Tencent’s LIGHTSPEED STUDIOS.",
  location: "Auckland, New Zealand",
  availability: "Game AI Product Management Intern at Tencent LIGHTSPEED STUDIOS",
  github: "https://github.com/zhzhg-dev",
  linkedin: "https://www.linkedin.com/in/grant-zhang-zahz/",
  canonicalUrl: "https://zhzhg-dev.github.io/",
  about: [
    "At Tencent’s LIGHTSPEED STUDIOS, I work on a game design agent and evaluate frontier models for game development. I’m also pursuing a Master of Information Technology at the University of Auckland.",
    "Outside work, I build tools like Folio, a research workspace that keeps each finding connected to its source. At university, I compared reinforcement learning policies on unfamiliar simulated racetracks with the L2R team.",
    "Teaching introductory computing taught me to ask where an explanation stops making sense. I bring the same question to the tools I build.",
  ],
};

export const navigation = [
  { label: "Home", href: "/", page: "home" },
  { label: "Experience", href: "/experience/", page: "experience" },
  { label: "Projects", href: "/projects/", page: "projects" },
  { label: "Campus", href: "/campus/", page: "campus" },
  { label: "Contact", href: "/contact/", page: "contact" },
] as const;

export const experience: Experience[] = [
  {
    role: "Game AI Product Management Intern",
    organisation: "Tencent / LIGHTSPEED STUDIOS",
    period: "16 Nov 2026 — Present",
    summary: "Co-developed an AI agent for game designers that connects studio knowledge, competitive research and concept art to turn gameplay ideas into illustrated proposals for review.",
    evaluation: "Evaluated frontier models on multimodal reasoning and Unreal Engine C++ tasks. Compared benchmark scores, failure cases and inference costs to guide model selection.",
    status: "current",
    scope: "Based in Auckland, New Zealand.",
  },
  {
    role: "Graduate Teaching Assistant",
    organisation: "University of Auckland · School of Computer Science",
    period: "Jul 2026 — 16 Nov 2026",
    summary: "Taught about 30 students across two weekly COMPSCI 111 labs. In Open Lab, I coached students to read error messages, isolate the cause and test a fix independently.",
    story: {
      situation: "Students in introductory computing labs arrived with different levels of programming experience.",
      task: "Help students understand lab and assignment instructions, get their tools working, and troubleshoot independently.",
      action: "I taught web fundamentals, file systems and introductory programming. In drop-in sessions, I helped students break down assignment requirements and trace errors from their development setup to the code itself.",
      result: "Provided hands-on support to about 30 students across two weekly COMPSCI 111 lab groups, in addition to drop-in Open Lab support.",
    },
  },
  {
    role: "Multimedia Reporting & Editing Intern",
    organisation: "Luoyang Radio and Television Station · Multimedia Centre",
    period: "Jan 2024 — Mar 2024",
    summary: "Over three months, I worked on Luoyang TV’s local news bulletin and short-form reporting. Our video on Erlitou’s turquoise dragon, which credits me as an intern, drew 235 likes, 155 shares and 5 comments on Luoyang Rongmei’s WeChat Channels account.",
    story: {
      situation: "The Multimedia Centre produced both Luoyang TV’s local news bulletin and short stories for digital platforms.",
      task: "Support reporters and producers with reporting and editing for TV and digital stories, preparing material for broadcast deadlines.",
      action: "I worked on interviews, scripts, voice-over and editing, matching narration to footage and checking pacing and sound with the production team.",
      result: "Contributed to Luoyang TV’s local news bulletin and received an intern credit on the Erlitou video. The Luoyang Rongmei WeChat Channels post showed 235 likes, 155 shares and 5 comments when captured.",
      evidenceNote: "Source: Luoyang Rongmei on WeChat Channels. The counts describe this post at the time of capture, not my individual performance.",
    },
  },
];

export const projects: Project[] = [
  {
    slug: "folio",
    title: "Folio",
    classification: { type: "AI product", focus: "Research evidence tracking" },
    status: "Working preview",
    description:
      "Folio is a local-first research workspace. It connects bilingual passage search, side-by-side comparisons and editable briefs through versioned citations. On-device AI and manual cloud backups are optional.",
    shortDescription:
      "When a source changes, Folio shows which findings need a second look and preserves the evidence behind the original brief.",
    cardSummary: "Trace a research brief back to the exact passage, page and version behind each finding.",
    caseStudy: {
      problem:
        "A report can change after a team has made a decision. How can a reviewer reconstruct what the team knew at the time and find the conclusions that need revisiting?",
      contribution:
        "I designed Folio around the citation. A researcher can search in English or Chinese, compare evidence for competing options, then carry the original passages into an editable brief.",
      decisions: [
        {
          title: "Pin each citation to a source version",
          body: "Folio stores the passage, page and revision together. A new edition flags linked findings for review without overwriting the original evidence or the author’s text.",
        },
        {
          title: "Separate AI suggestions from verification",
          body: "The workspace runs without a model. With optional on-device AI, a human reviewer still decides whether the suggested text and evidence support a finding.",
        },
      ],
      evidence: [
        {
          title: "Review a change before updating the brief",
          body: "In the working preview, reviewers can inspect flagged findings alongside their sources, compare options and decide when to update the brief. Document snapshots preserve earlier drafts.",
        },
        {
          title: "Local by default",
          body: "Local projects require no account. Manual cloud backups preserve a copy, not a shared live session. The code is public; the hosted workspace is for the owner, not a public demo.",
        },
      ],
      next:
        "Test recovery on larger workspaces and score AI suggestions on two separate questions: did the model find a relevant passage, and does that passage support the claim?",
    },
    decisionTitle: "Review stays a human decision",
    decision:
      "Source updates flag affected findings for review. They don’t silently rewrite a conclusion or mark it as verified.",
    technologies: [
      "React",
      "TypeScript",
      "WebLLM / WebGPU",
      "IndexedDB",
      "Web Workers",
    ],
    cover: "/projects/folio.png",
    coverAlt:
      "Folio comparison workspace with linked sources, evidence review status, and a decision brief action",
    coverCaption: "Actual Folio interface: the comparison workspace with source-linked evidence.",
    coverWidth: 1440,
    coverHeight: 1000,
    coverPosition: "top",
    sourceUrl: "https://github.com/zhzhg-dev/folio",
    featured: true,
  },
  {
    slug: "explainlab",
    title: "ExplainLab",
    classification: { type: "Systems simulation", focus: "Distributed systems reliability" },
    status: "Live systems lab",
    description:
      "ExplainLab simulates retry storms, cache stampedes and overloaded queues. Its deterministic engine runs two strategies on the same traffic, with bilingual explanations and shareable links that reproduce the experiment.",
    shortDescription:
      "When a service slows down, does retrying help it recover or keep it overloaded? Replay the same traffic under two policies and watch the requests diverge.",
    cardSummary: "Replay a traffic spike to see how retries, caches and queues affect recovery.",
    caseStudy: {
      problem:
        "A queue can appear faster simply because it rejects more requests. Comparing two policies requires the same traffic and an account of what happened to every request.",
      contribution:
        "I built a deterministic discrete-event simulator and a timeline that shows where two policies start to diverge. Changing one policy lets a reader trace its effects on the queue, latency and failures.",
      decisions: [
        {
          title: "Compare policies on the same workload",
          body: "A shared seed fixes request arrivals and service costs. A separate random stream controls retries, so changing the retry policy leaves the original workload intact.",
        },
        {
          title: "Count unfinished requests",
          body: "The timeline pairs successful-request latency with failures, rejections and pending work. A drop in average latency is easier to interpret when the missing requests are visible.",
        },
      ],
      evidence: [
        {
          title: "Three experiments you can replay",
          body: "Change a retry, cache or queue setting and share the resulting timeline. The scenario link includes the version and seed so another reader can replay the same experiment.",
        },
        {
          title: "A teaching model, not a production benchmark",
          body: "The simulator isolates policy behaviour by omitting network delays and distributed coordination. The cache experiment follows a single hot key.",
        },
      ],
      next:
        "Use feedback on the replay and explanations to refine the model before testing a new scenario such as circuit breakers.",
    },
    decisionTitle: "Both strategies get the same workload",
    decision:
      "Shared arrival times and seeded service costs make policy comparisons reproducible. Failures, rejections, and pending requests stay visible beside successful-request latency.",
    technologies: [
      "TypeScript",
      "React",
      "Discrete-event simulation",
      "Web Workers",
      "Vitest",
    ],
    cover: "/projects/explainlab-landscape.jpg",
    coverAlt:
      "ExplainLab retry-storm experiment comparing fixed retries with exponential backoff and jitter",
    coverWidth: 1265,
    coverHeight: 712,
    coverPosition: "top",
    liveUrl: "https://zhzhg-dev.github.io/explainlab/",
    sourceUrl: "https://github.com/zhzhg-dev/explainlab",
    featured: true,
  },
  {
    slug: "nz-electricity-forecasting",
    title: "NZ Electricity Intelligence",
    classification: { type: "Machine learning", focus: "Electricity demand forecasting" },
    status: "Live ML demo",
    description:
      "I built a forecasting pipeline for New Zealand’s Upper North Island using 52,608 electricity-market periods. The dashboard compares demand forecasts across four horizons, estimates wholesale price-spike risk and explains uncertainty using historical data.",
    shortDescription:
      "On the July–December 2025 holdout, my one-hour demand forecast for New Zealand’s Upper North Island cut mean absolute error by 76.9% against the same hour a week earlier.",
    cardSummary: "On the 2025 H2 holdout, one-hour demand MAE fell 76.9% against the previous-week baseline.",
    caseStudy: {
      problem:
        "Last week’s demand is a useful benchmark until weather or consumption patterns change. A separate question is how often a price-spike warning is right when spikes are rare.",
      contribution:
        "I built a reproducible pipeline from market and weather data to a forecast dashboard. It validates inputs, builds time-aware features and compares each model with simple baselines, down to errors during peak demand.",
      decisions: [
        {
          title: "Keep future information out of model selection",
          body: "Each forecast uses only information available at the time. I selected models on expanding time windows and reserved July–December 2025 for the final evaluation.",
        },
        {
          title: "Show the cost of false alarms",
          body: "The dashboard pairs demand forecasts with empirical intervals and errors. For price spikes, I report precision, recall, event frequency and false alarms alongside ROC-AUC.",
        },
      ],
      evidence: [
        {
          title: "17.2 MW mean absolute error at one hour",
          body: "On the 2025 H2 holdout, the selected one-hour model recorded 17.2 MW MAE for the Upper North Island, 76.9% below the previous-week baseline.",
        },
        {
          title: "Peak demand remains a challenge",
          body: "The repository’s error breakdown shows where forecasts struggle during high demand. Changes in the frequency of price spikes also make warning scores harder to compare across market conditions.",
        },
      ],
      next:
        "Test archived weather forecasts and rolling retraining. The dashboard is a historical demonstration, not a live forecast or a source of market advice.",
    },
    decisionTitle: "Evaluate on later, unseen data",
    decision:
      "The 1-hour model recorded 17.2 MW MAE on the untouched July–December 2025 holdout. Models were selected using earlier time blocks, not a random split.",
    technologies: [
      "Python",
      "scikit-learn",
      "Time series",
      "Streamlit",
      "GitHub Actions",
    ],
    cover: "/projects/nz-electricity-forecast.png",
    coverAlt:
      "NZ Electricity Intelligence dashboard showing market coverage and demand forecast metrics",
    coverWidth: 1280,
    coverHeight: 720,
    liveUrl: "https://nz-electricity-forecasting.streamlit.app/",
    sourceUrl: "https://github.com/zhzhg-dev/nz-electricity-forecasting",
    featured: true,
  },
  {
    slug: "learn-to-race",
    title: "L2R Autonomous Racing",
    classification: { type: "Reinforcement learning", focus: "Autonomous racing simulation" },
    status: "Research milestone complete",
    description:
      "Training-Track Diversity for Zero-Shot Autonomous Racing: Comparing PPO and SAC. A five-person University of Auckland COMPSCI 760 research project in Semester Two 2026, with experiments, the final report and presentation complete. The team conducted 48 training runs across four training-pool sizes, three random seeds and two configurations, targeting approximately 2 million environment steps per run. All evaluation took place in F1TENTH simulation, including tests on real-circuit maps; there was no physical vehicle deployment.",
    shortDescription:
      "In our 48-run study, the team results showed that SAC agents in Grid A covered more of an unfamiliar circuit after training on 100 tracks instead of one. The ranking of PPO and SAC changed with the simulation settings.",
    cardSummary: "Does training on 100 tracks instead of one help racing agents handle an unfamiliar circuit?",
    caseStudy: {
      problem:
        "A racing agent can memorise a circuit. Our five-person team tested whether PPO and SAC could transfer to new layouts without extra training, holding the target step budget constant.",
      contribution:
        "I completed 10 SAC training runs across Grid A (4) and Grid B (6), totalling about 20 million environment steps. I verified the Windows training setup and documented progress and results for our team. I wrote Section II (Related Work) and worked with teammates on the presentation narrative and slides.",
      decisions: [
        {
          title: "Vary the tracks, hold the budget steady",
          body: "We tested PPO and SAC on pools of 1, 5, 20 and 100 tracks across three random seeds and two configurations. Each run targeted roughly 2 million environment steps.",
        },
        {
          title: "Test zero-shot transfer on 43 layouts",
          body: "We used 10 validation tracks for tuning and checkpoint selection, then tested in F1TENTH simulation on 20 unseen synthetic tracks and 23 real-circuit maps. We compared results across seeds and configurations.",
        },
      ],
      evidence: [
        {
          title: "Grid A: SAC covered more of each lap",
          body: "With 100 training tracks instead of one, SAC’s mean fractional-lap progress rose from 0.11 to 0.68 on simulated real-circuit maps and from 0.16 to 0.75 on unseen synthetic tracks. This measures distance around a lap, not full-lap success rate.",
        },
        {
          title: "The algorithm ranking changed across configurations",
          body: "Grid A and Grid B produced different rankings. Neither algorithm consistently gained more from track diversity, and reactive controllers remained competitive.",
        },
        {
          title: "What affected the comparison",
          body: "Each condition used three seeds. PPO received more tuning, and Grid B changed both PPO settings and the collision penalty. An early track-width diagnosis also used test geometry, reducing the independence of the final evaluation.",
        },
      ],
      next:
        "Repeat the simulation with fresh development and test tracks, more seeds and one configuration change at a time.",
    },
    technologies: [
      "Python",
      "F1TENTH Gym",
      "Gymnasium",
      "Stable-Baselines3",
      "PPO",
      "SAC",
      "NumPy / pandas",
      "Matplotlib",
    ],
    cover: "/projects/l2r-training-diversity.png",
    coverAlt:
      "Selected F1TENTH simulation replay on Oschersleben comparing Grid A SAC trained on 1 versus 100 tracks",
    coverCaption:
      "Selected team replay on Oschersleben: Grid A SAC, seed 1, trained on 1 versus 100 tracks. This is simulation, not physical driving; one replay is not an aggregate success rate. Source: COMPSCI 760 Group 4 repository.",
    coverWidth: 1600,
    coverHeight: 746,
    coverFit: "contain",
    sourceUrl: "https://github.com/TipperChristopher/Group-4-COMPSCI760",
  },
  {
    slug: "course-review-system",
    title: "Course Review & Campus Platform",
    classification: { type: "Full-stack development", focus: "Campus course information" },
    status: "Live demo",
    cardSummary: "Find courses by keyword, sort the results and explore campus discussions.",
    description:
      "I built backend APIs for course search and sorting on a MERN campus platform. I integrated MongoDB, added map links and helped deploy the site where students browse courses and discuss campus life.",
    technologies: ["React", "Node.js", "Express", "MongoDB", "REST APIs"],
    cover: "/projects/course-review.webp",
    coverAlt: "Course Review System live demo home page",
    coverWidth: 1280,
    coverHeight: 720,
    liveUrl: "https://zhzhg-dev.github.io/course-review-system/",
    sourceUrl: "https://github.com/zhzhg-dev/course-review-system",
  },
  {
    slug: "svelte-study-planner",
    title: "Svelte Study Planner",
    classification: { type: "Front-end development", focus: "Study task management" },
    status: "Live demo",
    cardSummary: "Plan study tasks and pick up where you left off, with progress saved in the browser.",
    description:
      "I built a responsive SvelteKit planner that lets students create, filter and complete tasks while tracking their progress. Browser storage keeps the task list between visits without a backend.",
    technologies: ["SvelteKit", "JavaScript", "localStorage", "Responsive UI"],
    cover: "/projects/study-planner.webp",
    coverAlt: "Svelte Study Planner live demo dashboard",
    coverWidth: 1280,
    coverHeight: 720,
    liveUrl: "https://zhzhg-dev.github.io/svelte-study-planner/",
    sourceUrl: "https://github.com/zhzhg-dev/svelte-study-planner",
  },
  {
    slug: "rumour-propagation",
    title: "Rumour Propagation Simulation",
    classification: { type: "Mathematical modelling", focus: "Rumour spread" },
    status: "Undergraduate thesis",
    cardSummary: "How do individual decisions to share a rumour change the way it spreads?",
    description:
      "For my undergraduate thesis, I modelled a population with different sharing behaviours using heterogeneous cellular automata. The simulation connects local decisions to the spread of a rumour across the population.",
    technologies: [
      "Mathematical modelling",
      "Cellular automata",
      "Simulation",
      "Complex systems",
    ],
    cover: "/projects/rumour-simulation.webp",
    coverAlt:
      "Abstract cellular automata grid showing an uneven propagation wave",
    coverWidth: 1280,
    coverHeight: 720,
  },
  ...studies,
];

export const projectStats = {
  total: projects.length,
  live: projects.filter((project) => project.liveUrl).length,
  source: projects.filter((project) => project.sourceUrl).length,
};

export const skills = [
  {
    category: "Product & evaluation",
    items: [
      "Requirements analysis",
      "Prototyping",
      "Research workflows",
      "Model evaluation",
      "Evidence review",
      "Technical communication",
    ],
  },
  {
    category: "Programming",
    items: ["Python", "Java", "JavaScript", "TypeScript", "C", "C++"],
  },
  {
    category: "Web & backend",
    items: [
      "React",
      "Svelte",
      "Node.js",
      "Express",
      "REST APIs",
      "MongoDB",
      "HTML",
      "CSS",
    ],
  },
  {
    category: "AI & data",
    items: [
      "Machine learning",
      "Reinforcement learning",
      "Data analysis",
      "Mathematical modelling",
      "On-device AI",
      "Retrieval evaluation",
      "scikit-learn",
      "pandas",
      "NumPy",
    ],
  },
  {
    category: "Tools",
    items: ["Git", "GitHub Actions", "Docker", "VS Code", "Postman"],
  },
];

export const education: Education[] = [
  {
    degree: "Master of Information Technology",
    institution: "University of Auckland",
    period: "2026 — Present",
    courseGroups: [
      { label: "Machine learning & data", courses: ["Foundations of Machine Learning", "Advanced Topics in Machine Learning", "Health Data Analytics"] },
      { label: "Software & databases", courses: ["Creating Maintainable Software", "Software Tools and Techniques", "Advanced Topics in Database Systems"] },
      { label: "Modelling & consultancy", courses: ["System Dynamics and Complex Modelling", "IT Consultancy"] },
    ],
  },
  {
    degree: "Bachelor of Science in Information and Computational Science",
    institution: "Southwest Minzu University",
    period: "2020 — 2024",
    detail:
      "2nd in cohort by comprehensive assessment · Thesis: Rumor Propagation Model Based on Heterogeneous Cellular Automata",
    courseGroups: [
      { label: "Computing", courses: ["Data Structures and Algorithms", "Object-Oriented Programming"] },
      { label: "Mathematics", courses: ["Mathematical Analysis", "Advanced Algebra", "Probability Theory"] },
    ],
    honours: ["Outstanding Graduate", "Outstanding Student", "Sichuan Province Grade A Certificate for University Students’ Comprehensive Quality"],
  },
];

export const communityReportUrls = {
  hongyuan: "https://sxxy.swun.edu.cn/info/1052/1327.htm",
  xiangcheng: "https://sxxy.swun.edu.cn/info/1052/1413.htm",
} as const;

export type Community = {
  distinction: string;
  recognition: string;
  overview: string;
  entries: {
    id: keyof typeof communityReportUrls;
    title: string;
    organisation: string;
    period: string;
    description: string;
    contribution?: string;
    reportUrl: string;
  }[];
};

export const community: Community = {
  distinction: "National Outstanding Team",
  recognition: "Team recognition for the 2022 Hongyuan outreach programme.",
  overview: "Across two summers in western Sichuan, my classmates and I taught children in remote communities, helped herders on the grasslands, and took part in on-site work at a research base.",
  entries: [
    {
      id: "hongyuan",
      title: "Mathematics outreach in Hongyuan County",
      organisation: "Gesanghua Outreach Team · School of Mathematics, Southwest Minzu University",
      period: "Summer 2022",
      description: "Our team brought mathematics to highland pastoral communities through science outreach talks.",
      contribution: "I took part throughout and wrote the school’s published report as Head of Communications for the School of Mathematics Student Union.",
      reportUrl: communityReportUrls.hongyuan,
    },
    {
      id: "xiangcheng",
      title: "Community volunteering in Xiangcheng County",
      organisation: "School of Mathematics, Southwest Minzu University",
      period: "Summer 2021",
      description: "In Xiangcheng, Garzê, I joined classmates from the School of Mathematics to support families in remote communities.",
      reportUrl: communityReportUrls.xiangcheng,
    },
  ],
};
