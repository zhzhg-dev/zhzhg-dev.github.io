import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "../i18n";
import type { Project } from "../data/profile";

type Display = (overlay: ReactNode) => ReactNode;

export const labSlugs = ["evovox", "learn-to-race", "peakwindow"];

// The public sound sketch is a source / filter demonstration. No recorded speech,
// model weights, or private training artefacts are loaded in the browser.
const vowels = {
  a: [730, 1090, 2440],
  i: [270, 2290, 3010],
  u: [300, 870, 2240],
};

function VowelBench({ display }: { display: Display }) {
  const { t } = useLanguage();
  const [cm, setCm] = useState(17);
  const [vowel, setVowel] = useState<keyof typeof vowels>("a");
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const engine = useRef<{ audio: AudioContext; bands: BiquadFilterNode[] } | null>(null);
  const formants = vowels[vowel].map(f => Math.round(f * 17 / cm));

  useEffect(() => {
    const active = engine.current;
    if (active) active.bands.forEach((band, i) => {
      band.frequency.setTargetAtTime(vowels[vowel][i] * 17 / cm, active.audio.currentTime, .012);
    });
  }, [cm, vowel]);
  useEffect(() => () => {
    if (engine.current) void engine.current.audio.close();
    engine.current = null;
  }, []);

  async function speak() {
    if (engine.current) {
      void engine.current.audio.close();
      engine.current = null;
      setPlaying(false);
      return;
    }
    setError(false);
    try {
      const audio = new AudioContext();
      const source = audio.createOscillator();
      source.type = "sawtooth";
      const envelope = audio.createGain();
      envelope.connect(audio.destination);
      const bands = formants.map((frequency, index) => {
        const band = audio.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.value = frequency;
        band.Q.value = frequency / [100, 145, 190][index];
        const amplitude = audio.createGain();
        amplitude.gain.value = [1, .65, .32][index];
        source.connect(band).connect(amplitude).connect(envelope);
        return band;
      });
      engine.current = { audio, bands };
      setPlaying(true);
      await audio.resume();
      if (engine.current?.audio !== audio) return;
      const now = audio.currentTime;
      source.frequency.setValueAtTime(134, now).linearRampToValueAtTime(123, now + 1.6);
      envelope.gain.setValueAtTime(0, now).linearRampToValueAtTime(.64, now + .08)
        .setValueAtTime(.64, now + 1.3).linearRampToValueAtTime(0, now + 1.6);
      source.onended = () => {
        if (engine.current?.audio !== audio) return;
        engine.current = null;
        void audio.close();
        setPlaying(false);
      };
      source.start(now);
      source.stop(now + 1.62);
    } catch {
      if (engine.current) void engine.current.audio.close();
      engine.current = null;
      setPlaying(false);
      setError(true);
    }
  }

  return <>
    {display(<svg viewBox="0 0 960 540" className="bench-graphic" aria-hidden="true">
      <g transform="translate(0 250) rotate(-6 480 0)">
        {formants.map((frequency, i) => <g key={i} transform={`translate(${294 + i * 164} ${-143 - frequency / 56})`}>
          <path d={`M0 0v${20 + frequency / 56}`} stroke="#b9e4dd" strokeWidth="2"/>
          <rect x="-33" y="-6" width="66" height="13" rx="6.5" fill="#ffc16a"/>
        </g>)}
        <g className={playing ? "bench-sound" : ""}>
          <path d="M864-39Q880 0 864 39M879-58Q906 0 879 58M902-89Q939 0 902 89" fill="none" stroke="#ffc16a" strokeWidth="8" strokeLinecap="round"/>
        </g>
      </g>
      <path d="M58 483H902" stroke="#b6e8ee" opacity=".4"/>
      <polyline points={Array.from({ length: 401 }, (_, x) => {
        const wave = formants.reduce((sum, f, i) => sum + Math.sin(x * f * .00035) * [1, .6, .3][i], 0);
        return `${60 + x * 2.1},${483 + wave * 18 * Math.sin(x * Math.PI / 400)}`;
      }).join(" ")} fill="none" stroke="#ffdb99" strokeWidth="3"/>
    </svg>)}
    <div className="bench-panel">
      <div className="bench-options" role="group" aria-label={t("Vowel", "元音")}>
        {(Object.keys(vowels) as (keyof typeof vowels)[]).map(key => <button key={key} type="button" aria-pressed={key === vowel} onClick={() => setVowel(key)}>/{key}/</button>)}
        <button type="button" className="bench-play" onClick={speak}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d={playing ? "M3 3h10v10H3Z" : "M3 1L15 8L3 15Z"}/></svg>
          {playing ? t("Stop", "停止") : t("Play vowel", "试听元音")}
        </button>
      </div>
      <label>{t("Tube length", "声管长度")} <input type="range" min="12" max="24" value={cm} onChange={e => setCm(+e.target.value)} aria-valuetext={cm + " cm"}/><span>{cm} cm</span></label>
      <p>{error ? t("Audio is unavailable in this browser.", "此浏览器暂时无法播放声音。") : t("Simplified synthesis. Resonances:", "简化元音合成。共振频率：")} {!error && formants.join(" / ") + " Hz"}</p>
    </div>
  </>;
}

function RidgeBench({ display }: { display: Display }) {
  const { t } = useLanguage();
  const [minute, setMinute] = useState(30);
  const [edges, setEdges] = useState(true);
  const blur = useId();
  const x = 20 + minute * 16;
  const obscured = Math.abs(490 - x) < 155;
  const time = minute === 60 ? "11:00" : "10:" + String(minute).padStart(2, "0");
  return <>
    {display(<svg viewBox="0 0 960 540" aria-hidden="true" className="bench-graphic">
      <defs><filter id={blur} x="-30%" y="-70%" width="160%" height="240%"><feGaussianBlur stdDeviation="7"/></filter></defs>
      <g transform={`translate(${x} 120)`} filter={`url(#${blur})`}>
        <ellipse rx="250" ry="32" cy="20" fill="#d4e4e9"/>
        <ellipse rx="175" ry="46" fill="#fcf7e8"/>
        <ellipse rx="107" ry="50" cy="-17" cx="-23" fill="#fffaeb"/>
        <ellipse rx="190" ry="22" cy="22" cx="85" fill="#edf0e9" opacity=".83"/>
      </g>
      {edges && <path d="M299 231L338 218L384 178L408 170L458 118L473 119L490 104L511 106L540 136L556 140L595 180L626 190L658 219L722 255" fill="none" stroke="#21526b" strokeWidth="5" strokeDasharray="10 8"/>}
      <g fill="none" stroke="#fff" strokeWidth="3"><path d="M50 86V52H85M875 52H910V86M50 454V488H85M875 488H910V454"/></g>
    </svg>)}
    <div className="bench-panel">
      <div className="bench-options">
        <button type="button" aria-pressed={edges} onClick={() => setEdges(!edges)}>{t("Ridge outline", "山脊轮廓")}</button>
        <strong aria-live="polite">{obscured ? t("Cloud cover", "云层遮挡") : t("Summit visible", "山顶可见")}</strong>
      </div>
      <label>{t("Time", "时间")} <input type="range" min="0" max="60" step="5" value={minute} aria-valuetext={time} onChange={e => setMinute(+e.target.value)}/><span>{time}</span></label>
      <p>{t("Drag to move the clouds. Illustrated sequence, not a forecast.", "拖动时间轴移动云层。模拟序列，不是实时预报。")}</p>
    </div>
  </>;
}

function RacingBench({ display }: { display: Display }) {
  const { t } = useLanguage();
  const [synthetic, setSynthetic] = useState(false);
  const [varied, setVaried] = useState(true);
  const gains = synthetic ? [.16, .75] : [.11, .68];
  const progress = gains[Number(varied)];
  return <>
    {display(<svg viewBox="0 0 960 540" aria-hidden="true" className="bench-graphic bench-circuit">
      <g transform="rotate(-90 480 270)" fill="none" strokeWidth="32">
        {[0, 1].map(i => <g key={i}>
          <circle cx="480" cy="270" r={176 + i * 42} stroke="#48665e"/>
          <circle cx="480" cy="270" r={176 + i * 42} stroke={i === 1 ? "#ffcc68" : "#bee0d5"} pathLength="1" strokeDasharray={gains[i] + " 1"} opacity={i === Number(varied) ? 1 : .4}/>
        </g>)}
      </g>
      <g textAnchor="middle" fill="#fffbed">
        <text x="480" y="247" fontSize="31">{varied ? t("100 tracks", "100 条赛道") : t("1 track", "1 条赛道")}</text>
        <text x="480" y="331" fontSize="89" fontWeight="700">{progress}</text>
      </g>
      <path d="M0 368Q105 130 228 211L210 355Q90 320 0 501M960 55Q920 289 738 329L753 185Q873 179 960 0" fill="#fef8d7" opacity=".07"/>
    </svg>)}
    <div className="bench-panel">
      <div role="group" aria-label={t("Test maps", "测试地图")} className="bench-options">
        <button type="button" aria-pressed={!synthetic} onClick={() => setSynthetic(false)}>{t("23 circuit maps", "23 张赛道地图")}</button>
        <button type="button" aria-pressed={synthetic} onClick={() => setSynthetic(true)}>{t("20 synthetic", "20 条合成赛道")}</button>
      </div>
      <div role="group" aria-label={t("Training tracks", "训练赛道")} className="bench-options">
        <button type="button" aria-pressed={!varied} onClick={() => setVaried(false)}>{t("1 track", "1 条赛道")}</button>
        <button type="button" aria-pressed={varied} onClick={() => setVaried(true)}>{t("100 tracks", "100 条赛道")}</button>
        <strong aria-live="polite">{progress} {t("laps", "圈")}</strong>
      </div>
      <p>{t("Grid A, SAC. Mean lap progress in simulation, not a success rate.", "Grid A 下 SAC 仿真的平均单圈进度，不是完赛率。")}</p>
    </div>
  </>;
}

export function StudyInstrument({ project, renderMedia }: { project: Project; renderMedia?: Display }) {
  const display = renderMedia ?? (overlay => <div className="bench-poster">
    {project.slug !== "learn-to-race" && <img src={project.cover} alt={project.coverAlt} width="960" height="540"/>}
    {overlay}
  </div>);
  return <div className="study-instrument">
    {project.slug === "evovox" ? <VowelBench display={display} />
      : project.slug === "peakwindow" ? <RidgeBench display={display}/>
      : <RacingBench display={display}/>}
  </div>;
}
