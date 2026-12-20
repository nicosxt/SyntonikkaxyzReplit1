import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  LayoutGrid,
  X,
  Clock3,
} from "lucide-react";
import SunCalc from "suncalc";
import GardenRoom from "./GardenRoom";
import garden from "../gardyn.json";
import "./gardyn.css";

const zone = "America/New_York";
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: zone,
  hour: "numeric",
  minute: "2-digit",
});
const iso = new Intl.DateTimeFormat("sv-SE", { timeZone: zone });
const day = 86400000;
const dateLabel = (ms: number, full = false) =>
  new Date(ms).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: full ? "long" : "short",
    day: "numeric",
    ...(full ? { year: "numeric" } : {}),
  });
const lat = 40.737,
  lon = -73.986;
const columns = ["Left", "Center", "Right"];
const varieties = [
  "Green Tatsoi",
  "Green Mustard",
  "Arugula",
  "Cilantro",
  "Swiss Chard",
  "Muir Lettuce",
  "Green Bok Choy",
  "Purple Bok Choy",
  "Chives",
  "Elephant Dill",
  "Chinese White Celery",
  "Alexandria Alpine strawberry",
  "Micro Tom tomato",
];
const names = varieties.map((v, i) =>
  i === 11 ? "Alpine Strawberry" : i === 12 ? "Micro Tom" : v,
);
const compactNames = [
  "Tatsoi",
  "Mustard",
  "Arugula",
  "Cilantro",
  "Chard",
  "Muir",
  "Bok choy",
  "Purple choy",
  "Chives",
  "Dill",
  "Celery",
  "Alpine",
  "Tomato",
];
const sites = garden.germination.flatMap((g, i) =>
  g.plants.map((plant) => ({
    plant,
    sown: g.sown,
    site: ["On the tank lid", "On the sill", "On the fridge"][i],
  })),
);
const slots = Array.from({ length: 30 }, (_, i) => {
  const col = i % 3,
    row = Math.floor(i / 3);
  const pod = garden.pods.find(
    (p) => p.column === "LCR"[col] && p.slot === row + 1,
  );
  const seed = sites.find((s) => s.plant === pod?.plant);
  const plant = varieties.indexOf(pod?.plant ?? "");
  const site = columns[col] + " · Pod " + (row + 1);
  return {
    id: i,
    plant,
    site,
    seed,
    sown: Date.parse(pod?.sown ?? seed?.sown ?? ""),
    name: names[plant] ?? "Empty pod",
    sprouted: Date.parse((pod as { sprouted?: string })?.sprouted ?? ""),
  };
});
const start = Math.min(...slots.filter((s) => s.plant >= 0).map((s) => s.sown));
const plants = slots.filter((s) => s.plant >= 0);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export default function Gardyn() {
  const [now, tick] = useState(() => new Date());
  const [history, setHistory] = useState<number>();
  const [minute, setMinute] = useState<number>();
  const [chosen, choose] = useState(0);
  const [cleared, clear] = useState(false);
  const [pick, setPick] = useState({ serial: 0, instant: false });
  const swap = useRef(false);
  const ease = "cubic-bezier(.23,1,.32,1)";
  // A single live card owns the text and art. Never layer outgoing DOM on top.
  const details = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const animate = swap.current;
    swap.current = false;
    if (!animate || !details.current) return;
    const animations = Array.from(
      details.current.querySelectorAll<HTMLElement>(".gg-card"),
      (el, i) =>
        el.animate(
          [
            { opacity: 0, transform: "translateY(16px) scale(.965)" },
            { opacity: 1, transform: "translateY(0) scale(1)" },
          ],
          {
            duration: 720,
            delay: [0, 155, 275][i],
            easing: ease,
            fill: "backwards",
          },
        ),
    );
    return () => animations.forEach((a) => a.cancel());
  }, [pick]);
  const [panel, open] = useState<"light" | "plants">();
  const dialog = useRef<HTMLDialogElement>(null);
  function closeLight() {
    const el = dialog.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      open(undefined);
      return;
    }
    if (el.dataset.closing) return;
    el.dataset.closing = "true";
    el.animate(
      [
        {
          opacity: getComputedStyle(el).opacity,
          transform: getComputedStyle(el).transform,
        },
        { opacity: 0, transform: "scale(.97)" },
      ],
      { duration: 435, easing: ease },
    ).onfinish = () => {
      delete el.dataset.closing;
      open(undefined);
    };
  }
  useEffect(() => {
    const title = document.title;
    document.title = garden.title;
    const timer = setInterval(() => tick(new Date()), 60000);
    return () => {
      clearInterval(timer);
      document.title = title;
    };
  }, []);
  useEffect(() => {
    if (panel === "light") dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  const today = Date.parse(iso.format(now));
  const date = history ?? today;
  // Anchor the solar calculation at noon in New York, independent of the visitor's zone.
  const times = SunCalc.getTimes(new Date(date + 17 * 3600000), lat, lon);
  const localMinutes = (d: Date) => {
    const [h, m] = d
      .toLocaleTimeString("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
      })
      .split(":");
    return +h * 60 + +m;
  };
  const mins = minute ?? localMinutes(now);
  const instant =
    minute === undefined && date === today
      ? now
      : new Date(
          times.solarNoon.getTime() +
            (mins - localMinutes(times.solarNoon)) * 60000,
        );
  const altitude =
    (SunCalc.getPosition(instant, lat, lon).altitude * 180) / Math.PI;
  const night = clamp((4 - altitude) / 15);
  const warmth = clamp(1 - Math.abs(altitude - 1) / 10);
  const Icon =
    altitude < -6
      ? Moon
      : altitude > 6
        ? Sun
        : instant < times.solarNoon
          ? Sunrise
          : Sunset;
  const selected = plants.find((s) => s.id === chosen)!;
  const age = (date - selected.sown) / day;
  const planted = age >= 0;
  const sprouted = selected.sprouted <= date;
  const status = !planted
    ? "Not sown"
    : sprouted
      ? "Sprouted"
      : !selected.seed && date >= Date.parse(garden.updated)
        ? "Sprouting"
        : "Sown";
  const select = (id: number, instant = false) => {
    clear(false);
    swap.current =
      !panel &&
      !instant &&
      (chosen !== id || cleared) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPick((p) => ({ serial: p.serial + 1, instant }));
    choose(id);
    open(undefined);
  };
  function dismiss() {
    if (panel) return;
    swap.current = false;
    clear(true);
    setPick((p) => ({ serial: p.serial + 1, instant: false }));
  }
  const cycle = (delta: number, instant = false) => {
    const group = plants.filter((s) => s.sown <= date);
    if (!group.length) return;
    select(
      group[
        (group.findIndex((s) => s.id === chosen) + delta + group.length) %
          group.length
      ].id,
      instant,
    );
  };
  const grid = panel === "plants";
  useEffect(() => {
    if (!grid) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") open(undefined);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [grid]);
  return (
    <main
      onClick={(e) => {
        if (
          !(e.target as Element).closest(
            "canvas,button,dialog,input,a,.gg-tools,.gg-map,.gg-index",
          )
        )
          dismiss();
      }}
      className={grid ? "gg gg-inspect" : "gg"}
      style={{ "--night": night, "--warm": warmth } as CSSProperties}
      onKeyDown={(e) => {
        if (!panel && e.key === "ArrowRight") cycle(1, true);
        if (!panel && e.key === "ArrowLeft") cycle(-1, true);
      }}
    >
      <div className="gg-sky" />
      <div className="gg-stars" />
      <header>
        <h1>{garden.title}</h1>
        <p>A hydroponic project for a lovely co-living home</p>
        <div className="gg-date">
          <button
            aria-label="Previous day"
            disabled={date <= start}
            onClick={() => setHistory(date - day)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Return to today"
            onClick={() => setHistory(undefined)}
          >
            <span key={date} className="gg-date-value">
              {dateLabel(date, true)}
            </span>
          </button>
          <button
            aria-label="Next day"
            disabled={date >= today}
            onClick={() =>
              setHistory(date + day >= today ? undefined : date + day)
            }
          >
            <ChevronRight />
          </button>
        </div>
        <button
          className="gg-time"
          onClick={() => open("light")}
          aria-label="Gramercy daylight and time"
        >
          <Icon size={16} /> Gramercy, NY ·{" "}
          {clock.format(minute === undefined ? now : instant)}
          {minute !== undefined ? " · Preview" : ""}
        </button>
      </header>
      <div className="gg-scene">
        <GardenRoom
          grid={grid}
          plants={plants}
          date={date}
          selected={cleared ? -1 : selected.id}
          dismiss={dismiss}
          pick={pick}
          night={night}
          warmth={warmth}
          select={select}
        />
        {grid && (
          <div className="gg-map">
            {Array.from({ length: 10 }, (_, row) => (
              <b key={row} data-row={row} aria-hidden="true">
                {row + 1}
              </b>
            ))}
            {plants
              .filter((s) => !s.seed && s.sown <= date)
              .map((s) => (
                <button
                  key={s.id}
                  data-pod={s.id}
                  data-side={Math.floor(s.id / 3) % 2 ? "left" : "right"}
                  aria-label={s.site + " " + s.name}
                  onClick={() => select(s.id)}
                >
                  <span className="gg-full">{s.name}</span>
                  <span className="gg-short">{compactNames[s.plant]}</span>
                </button>
              ))}
          </div>
        )}
      </div>
      {grid && (
        <aside className="gg-index">
          <div className="gg-top">
            <h2>All plants</h2>
            <button
              aria-label="Back to room"
              onClick={() => {
                open(undefined);
              }}
            >
              <X size={21} />
            </button>
          </div>
          <p>
            {plants.filter((s) => !s.seed && s.sown <= date).length} planted ·{" "}
            {plants.filter((s) => s.seed && s.sown <= date).length} in seed
            containers
          </p>
          <h3>Seed containers</h3>
          <div className="gg-trays">
            {plants
              .filter((p) => p.seed)
              .map((s) => (
                <button key={s.id} onClick={() => select(s.id)}>
                  <img src={"/gramarcy/plant-" + s.plant + ".webp"} alt="" />
                  <span>
                    {s.name}
                    <small>{s.seed?.site}</small>
                  </span>
                </button>
              ))}
          </div>
        </aside>
      )}
      <section
        ref={details}
        className="gg-details"
        data-cleared={cleared}
        aria-label={cleared ? "Plant navigation" : "Selected plant"}
      >
        <div className="gg-card gg-main">
          <div className="gg-info" aria-live="polite">
            <h2>{selected.name}</h2>
            <span>{selected.seed?.site ?? selected.site}</span>
            <div className="gg-age">
              <strong>{planted ? age : "–"}</strong>{" "}
              {age === 1 ? "day" : "days"} old
            </div>
          </div>
          <div className="gg-art">
            <img
              key={selected.id}
              src={"/gramarcy/plant-" + selected.plant + ".webp"}
              alt={selected.name + " at maturity"}
            />
            <span>At maturity</span>
          </div>
        </div>
        <div className="gg-card gg-stat">
          <span>Planted</span>
          <div>{planted ? dateLabel(selected.sown) : "–"}</div>
        </div>
        <div className="gg-card gg-stat">
          <span>{sprouted ? "Sprouted" : "Status"}</span>
          <div>
            <i />
            {sprouted ? dateLabel(selected.sprouted) : status}
          </div>
        </div>
        <nav aria-label="Plant selection">
          <button aria-label="Previous plant" onClick={() => cycle(-1)}>
            <ChevronLeft />
          </button>
          <button
            onClick={() => {
              open("plants");
            }}
          >
            <LayoutGrid size={15} /> All plants
          </button>
          <button aria-label="Next plant" onClick={() => cycle(1)}>
            <ChevronRight />
          </button>
        </nav>
      </section>
      <dialog
        ref={dialog}
        aria-label={panel === "light" ? "Daylight" : "All plants"}
        className={"gg-modal " + (panel === "light" ? "gg-light" : "")}
        onCancel={(e) => {
          e.preventDefault();
          open(undefined);
        }}
        onClick={(e) => {
          if (e.target === dialog.current) closeLight();
        }}
      >
        <div>
          <button className="gg-close" aria-label="Close" onClick={closeLight}>
            <X size={19} />
          </button>
          {panel === "light" && (
            <>
              <h2>Gramercy, Manhattan</h2>
              <p>
                {dateLabel(date, true)} ·{" "}
                {clock.format(minute === undefined ? now : instant)}
              </p>
              <div className="gg-solar">
                <span>
                  <Sunrise /> Sunrise {clock.format(times.sunrise)}
                </span>
                <span>
                  <Sunset /> Sunset {clock.format(times.sunset)}
                </span>
              </div>
              <label>
                Preview daylight
                <input
                  type="range"
                  min="0"
                  max="1439"
                  value={mins}
                  onChange={(e) => setMinute(+e.target.value)}
                />
              </label>
              <button
                className="gg-live"
                onClick={() => {
                  setMinute(undefined);
                  setHistory(undefined);
                  closeLight();
                }}
              >
                <Clock3 size={16} /> Live time
              </button>
              <p className="gg-credit">
                Maine Coon by{" "}
                <a
                  href="https://vinish.dev/free-3d-models/cats"
                  target="_blank"
                  rel="noreferrer"
                >
                  vinish.dev
                </a>{" "}
                (
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY 4.0
                </a>
                ), recolored and animated. Houseplant by{" "}
                <a
                  href="https://tevy.dev/models/potted-houseplant"
                  target="_blank"
                  rel="noreferrer"
                >
                  tevy
                </a>{" "}
                (CC0).
              </p>
            </>
          )}
        </div>
      </dialog>
    </main>
  );
}
