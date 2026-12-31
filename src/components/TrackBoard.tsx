import { useId, useMemo } from "react";
import { useLanguage } from "../i18n";
import { APEX, curveHeight, simulateTurn } from "../lib/track";
import "./track-board.css";

type TrackBoardProps = {
  bend: number;
  phase: "idle" | "running" | "finished";
  progress: number;
  onBend: (value: number) => void;
  onRun: () => void;
  onReset: () => void;
  onBack: () => void;
};

const percent = (n: number) => `${100 * n}%`;

export function TrackBoard({ bend, phase, progress, onBend, onRun, onReset, onBack }: TrackBoardProps) {
  const { t } = useLanguage();
  const titleId = useId();
  const rangeId = useId();
  const running = phase === "running";
  const { speed } = simulateTurn(bend);
  const route = useMemo(() => Array.from({ length: 121 }, (_, i) =>
    `${i * 4},${(180 * curveHeight(i / 120, bend)).toFixed(2)}`
  ).join(" "), [bend]);

  const instruction = t("Drag the orange dot to change the bend.", "上下拖动橙色圆点，改变弯道。");
  const message = {
    idle: instruction,
    running: t("Watch it slow down before each turn.", "看看小车在入弯前如何减速。"),
    finished: t(`Simulated corner speed: ${speed} km/h.`, `模拟过弯速度：${speed} 公里/小时。`),
  };

  return <section className="track-board" aria-labelledby={titleId}>
    <div className="track-board__frame">
      <button type="button" className="track-board__back" onClick={onBack}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
        {t("Back to studio", "返回工作室")}
      </button>
      <h2 id={titleId}>{t("Can it take the turn?", "能顺利过弯吗？")}</h2>
      <p role="status">{message[phase]}</p>

      <div className="track-board__plot">
        <div className="track-board__route">
          <svg aria-hidden="true" viewBox="0 0 480 180" preserveAspectRatio="none">
            <polyline points={route} />
          </svg>
          {[0, 1].map(x => <span aria-hidden="true" key={x} className="track-board__pin"
            style={{ left: percent(x), top: percent(curveHeight(x, bend)) }} />)}
          <label className="track-board__control" htmlFor={rangeId}
            style={{ left: percent(APEX), top: percent(curveHeight(APEX, 100)), bottom: percent(1 - curveHeight(APEX, 0)) }}>
            <input id={rangeId} type="range" min="0" max="100" step="1" value={bend}
              aria-label={t("Bend sharpness", "弯道急缓")} aria-orientation="vertical"
              aria-valuetext={t(`${bend}%, estimated ${speed} km/h`, `弯度 ${bend}%，预计时速 ${speed} 公里`)}
              onChange={event => onBend(event.currentTarget.valueAsNumber)} disabled={running} />
            <span aria-hidden="true" className="track-board__magnet" style={{ bottom: bend + "%" }} />
          </label>
          {running && <span className="track-board__runner" aria-hidden="true"
            style={{ left: percent(progress), top: percent(curveHeight(progress, bend)) }} />}
        </div>
      </div>

      <div className="track-board__actions">
        <button type="button" className="track-board__start" onClick={running ? undefined : onRun} aria-disabled={running}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3Q4 1 6 2L17 9Q19 10 17 11L6 18Q4 19 4 17Z" /></svg>
          {running ? t("Running…", "试跑中…") : phase === "finished" ? t("Run again", "再跑一次") : t("Run the car", "开始试跑")}
        </button>
        <button type="button" className="track-board__reset" onClick={onReset}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .3 5.5" /></svg>
          {t("Reset", "重置")}
        </button>
      </div>
      <span aria-hidden="true" className="track-board__marker" />
    </div>
  </section>;
}
