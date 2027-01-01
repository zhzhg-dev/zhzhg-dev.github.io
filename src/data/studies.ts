import type { Project } from "./profile";

export const studies: Project[] = [
  {
    slug: "evovox",
    title: "EvoVox",
    classification: { type: "Computational acoustics", focus: "Mechanical speech synthesis" },
    status: "Research prototype",
    cardSummary: "Can a machine learn to speak by changing the shape of a tube?",
    shortDescription: "I built a virtual vocal tract. Air drives coupled oscillators, five mechanical rings shape the tube, and the lips and nasal valve control how sound escapes.",
    description: "EvoVox turns Chinese text or tone-marked pinyin into sequences of mechanical gestures. I built interactive workbenches to inspect air pressure, valve timing and resonance, and exported three printable side-branch designs for future hardware tests.",
    caseStudy: {
      problem: "If two sounds differ, did the tube geometry help, or did a filter simply change the output? A convincing demonstration alone cannot separate the two.",
      contribution: "I used recordings of 48 Mandarin words to tune the mechanism. I then froze the settings and generated five variants for each of 24 unseen words, each with a reference from a new speaker.",
      decisions: [
        { title: "Isolate the mechanical change", body: "With articulation fixed, I tested the resonant side branch alone, the output filter alone, and both together against a two-chamber baseline." },
        { title: "Keep the original voice", body: "The tuned version improved one acoustic metric but increased envelope error on 16 of 24 words. I kept it as an experiment rather than changing the default." },
      ],
      evidence: [
        { title: "21 of 24 words moved closer to the reference spectrum", body: "The combined treatment reduced mean spectral distance by 4.80%. The side branch alone reduced it by only 0.99%. Most of the measured gain came from output filtering." },
        { title: "What the numbers cannot tell us", body: "Each word had one reference. The study measured synthetic sound, not listener comprehension or a physical prototype." },
      ],
      next: "Test whether pressure feedback between the vocal folds and the tube improves the sound before moving to physical hardware.",
    },
    technologies: ["JavaScript", "Digital signal processing", "Physical modelling", "Mandarin phonetics"],
    cover: "/projects/evovox.svg",
    coverAlt: "Cutaway illustration of a mechanical vocal tract with five brass rings",
    coverCaption: "Concept illustration of the vocal tract. The interactive vowel sketch uses simplified browser synthesis, not recordings from the experiment.",
    coverWidth: 960, coverHeight: 540,
  },
  {
    slug: "peakwindow",
    title: "PeakWindow",
    classification: { type: "Computer vision", focus: "Summit visibility" },
    status: "Offline research",
    cardSummary: "Is the model recognising the mountain or the camera’s compression pattern?",
    shortDescription: "I wanted to know whether Taranaki Maunga would still be visible after an hour’s drive. First I had to find out whether an image model could tell the mountain from a cloud.",
    description: "I built an offline observation lab using historical images from one fixed camera in New Plymouth. It lets me inspect ridge evidence, match local patches across dates and study how models react to low contrast, similar silhouettes and JPEG compression.",
    caseStudy: {
      problem: "When contrast falls, a ridge can disappear from a detector while the mountain is still visible. A confident prediction of cloud cover can be misleading.",
      contribution: "I compared four models on 4,398 historical photographs, ran 24 training and validation trials in a separate cross-date matching study, and generated 1,536 synthetic images to isolate shape and texture cues.",
      decisions: [
        { title: "Change the encoding, not the landscape", body: "I shifted the JPEG block grid without changing the scene coordinates, then tested the matcher on independent noise as a control." },
        { title: "Separate observation from prediction", body: "A better view of the present did not reliably improve forecasts at turning points. I paused live forecasting to investigate the visual signal." },
      ],
      evidence: [
        { title: "An apparent advantage disappeared", body: "The learned matcher’s mean advantage over a frozen backbone changed from +1.68 to −0.17 percentage points after shifting the target image’s JPEG grid." },
        { title: "A clue, not a verdict", body: "The matching experiment used only four dates. It suggests an encoding shortcut, but does not establish how much the model relies on it in real scenes." },
      ],
      next: "Validate correspondences against independently marked landmarks, then test generalisation across cameras and seasons.",
    },
    technologies: ["Python", "MobileNetV2", "Contrastive learning", "Image matching"],
    cover: "/projects/peakwindow.svg",
    coverAlt: "Illustration of a snow-capped volcanic peak above forested hills",
    coverCaption: "Illustrated landscape, not a photograph or a live forecast.",
    coverWidth: 960, coverHeight: 540,
  },
];
