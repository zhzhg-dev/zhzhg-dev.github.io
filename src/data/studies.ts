import type { Project } from "./profile";

export const studies: Project[] = [
  {
    slug: "evovox",
    title: "EvoVox",
    classification: { type: "Computational acoustics", focus: "Mechanical speech synthesis" },
    status: "Research prototype",
    cardSummary: "Can five moving rings shape a virtual voice that speaks Mandarin?",
    shortDescription: "I built a virtual vocal tract that turns Chinese text or tone-marked pinyin into mechanical gestures. Air drives coupled oscillators, five rings reshape the tube, and the lips and nasal valve control how sound escapes.",
    description: "EvoVox turns Chinese text or tone-marked pinyin into sequences of mechanical gestures. I built interactive workbenches to inspect air pressure, valve timing and resonance, and exported three printable side-branch designs for future hardware tests.",
    caseStudy: {
      problem: "The synthesised voice came closer to the recorded spectrum. How much of that gain came from changing the resonant side branch, and how much came from filtering the output?",
      contribution: "I used recordings of 48 Mandarin words to tune the mechanism. I then froze the settings and generated five variants for each of 24 unseen words, each with a reference from a new speaker.",
      decisions: [
        { title: "Hold articulation constant", body: "I compared a resonant side branch, an output filter and both together against a two-chamber baseline, keeping the vocal gestures identical." },
        { title: "Why I kept the original voice", body: "Tuning improved the spectrum but increased envelope error on 16 of 24 words. I kept the original settings as the default." },
      ],
      evidence: [
        { title: "21 of 24 words moved closer to the reference spectrum", body: "The combined treatment reduced mean spectral distance by 4.80%. The side branch alone reduced it by only 0.99%. Most of the measured gain came from output filtering." },
        { title: "Spectral similarity and intelligibility", body: "Each word had one reference recording. The experiment measured simulated acoustics; listener comprehension and physical hardware still need testing." },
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
    shortDescription: "Would Taranaki Maunga still be visible after an hour’s drive? I compared four models on 4,398 photos to see whether they could distinguish a ridge from a bank of cloud.",
    description: "I built an offline observation lab using historical images from one fixed camera in New Plymouth. It lets me inspect ridge evidence, match local patches across dates and study how models react to low contrast, similar silhouettes and JPEG compression.",
    caseStudy: {
      problem: "When contrast falls, a ridge can disappear from a detector while the mountain is still visible. A confident prediction of cloud cover can be misleading.",
      contribution: "I compared four models on 4,398 historical photographs, ran 24 training and validation trials in a separate cross-date matching study, and generated 1,536 synthetic images to isolate shape and texture cues.",
      decisions: [
        { title: "Change the encoding, not the landscape", body: "I shifted the JPEG block grid without changing the scene coordinates, then tested the matcher on independent noise as a control." },
        { title: "Test the observation before the forecast", body: "Better visibility estimates did not reliably predict when clouds would clear or roll in. I paused live forecasting to investigate which visual cues the model used." },
      ],
      evidence: [
        { title: "Shifting the JPEG grid erased the lead", body: "The learned matcher’s mean advantage over a frozen backbone fell from +1.68 to −0.17 percentage points when I shifted the target image’s JPEG grid." },
        { title: "A possible compression shortcut", body: "The matching experiment covered four dates. Testing more dates and cameras would show how often the matcher relies on encoding patterns in real scenes." },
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
