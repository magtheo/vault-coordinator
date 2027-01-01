import { useEffect, useRef, useState } from "react";
import { boardUrl } from "./api";
import type { Board, Compare } from "./types";

/** A point on the board, as fractions of its size. */
type Focus = { x: number; y: number };
const CENTRE: Focus = { x: 0.5, y: 0.5 };

const cropCentre = (c: Compare, x: number, y: number): Focus =>
  ({ x: (x + c.crop.width / 2) / c.width, y: (y + c.crop.height / 2) / c.height });

function Shot({ board, version, onZoom }: { board: Board; version: string; onZoom: () => void }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [version]);
  return (
    <figure className="shot">
      {failed ? (
        <p className="notice">The board {board.name} could not be read from GitHub. Use Refresh.</p>
      ) : (
        <button type="button" className="zoomable" onClick={onZoom} aria-label={`Zoom ${board.name}`}>
          <img src={src(board, version)} alt={board.description || board.name}
            onError={() => setFailed(true)} />
        </button>
      )}
      <figcaption><strong>{board.name}</strong> {board.description}</figcaption>
    </figure>
  );
}

const src = (board: Board, version: string) => `${boardUrl(board.name)}?v=${encodeURIComponent(version)}`;

function Lightbox({ board, version, focus = CENTRE, initial = 0, onClose }: {
  board: Board; version: string; focus?: Focus; initial?: number; onClose: () => void;
}) {
  const [scale, setScale] = useState(initial); // 0 = fit
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const [width, setWidth] = useState(0);
  // Zooming keeps the point of interest in the middle of the screen.
  useEffect(() => {
    const box = scroller.current;
    const img = box?.querySelector("img");
    if (!box || !img || !scale || !width) return;
    box.scrollLeft = img.offsetWidth * focus.x - box.clientWidth / 2;
    box.scrollTop = img.offsetHeight * focus.y - box.clientHeight / 2;
  }, [scale, width, focus.x, focus.y]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={board.name}>
      <div className="lightbar">
        <span>{board.name}</span>
        {[0, 1, 2].map((s) => (
          <button key={s} type="button" aria-pressed={scale === s} onClick={() => setScale(s)}>
            {s === 0 ? "Fit" : `${s}×`}
          </button>
        ))}
        <button type="button" onClick={onClose} autoFocus>Close</button>
      </div>
      <div className="lightscroll" ref={scroller}>
        <img src={src(board, version)} alt={board.description || board.name}
          onLoad={(e) => setWidth(e.currentTarget.naturalWidth)}
          style={scale && width ? { width: width * scale, maxWidth: "none" } : undefined} />
      </div>
    </div>
  );
}

/** Enlarged crops of one board, one column per state, readable on a phone. */
export function Comparison({ compare, boards, version }: {
  compare?: Compare | null; boards: Board[]; version: string;
}) {
  const [focus, setFocus] = useState<Focus | null>(null);
  const board = boards.find((b) => b.name === compare?.board);
  if (!compare || !board) return null;
  const pct = (n: number) => `${n * 100}%`;
  return (
    <section className="compare" aria-label="Enlarged comparison">
      <h3>Enlarged comparison: {compare.columns.map((c) => c.label).join(" vs ")}</h3>
      <p className="muted">Crops of {board.name}. Tap one to zoom the full board there.</p>
      {compare.rows.map((row) => (
        <div key={row.label}>
          <p className="muted">{row.label}</p>
          <div className="crops" style={{ gridTemplateColumns: `repeat(${compare.columns.length}, minmax(0, 1fr))` }}>
            {compare.columns.map((col) => (
              <figure key={col.label}>
                <button type="button" className="crop" aria-label={`Zoom ${col.label}, ${row.label}`}
                  style={{ aspectRatio: `${compare.crop.width} / ${compare.crop.height}` }}
                  onClick={() => setFocus(cropCentre(compare, col.x, row.y))}>
                  <img src={src(board, version)} alt={`${col.label}, ${row.label}`} style={{
                    width: pct(compare.width / compare.crop.width),
                    left: pct(-col.x / compare.crop.width),
                    top: pct(-row.y / compare.crop.height),
                  }} />
                </button>
                <figcaption>
                  {[col.label, row.label, compare.heading && `${compare.heading} heading`].filter(Boolean).join(" · ")}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
      {focus && <Lightbox board={board} version={version} focus={focus} initial={2} onClose={() => setFocus(null)} />}
    </section>
  );
}

export function Boards({ boards, version, compare, gallery }: {
  boards: Board[]; version: string; compare?: Compare | null; gallery?: boolean;
}) {
  // The compared board zooms onto its last state in the last row shown.
  const lamp = compare && cropCentre(compare, compare.columns[compare.columns.length - 1].x,
    compare.rows[compare.rows.length - 1].y);
  const [zoom, setZoom] = useState<Board | null>(null);
  const primary = boards.filter((b) => b.primary);
  const rest = boards.filter((b) => !b.primary);
  return (
    <>
      <span className="badge live">LIVE · board images from GitHub</span>
      {primary.map((b) => <Shot key={b.name} board={b} version={version} onZoom={() => setZoom(b)} />)}
      {gallery && rest.length > 0 && (
        <details>
          <summary>Other boards from batches 1–3 ({rest.length})</summary>
          <div className="gallery">
            {rest.map((b) => <Shot key={b.name} board={b} version={version} onZoom={() => setZoom(b)} />)}
          </div>
        </details>
      )}
      {zoom && (
        <Lightbox board={zoom} version={version} onClose={() => setZoom(null)}
          focus={lamp && zoom.name === compare?.board ? lamp : undefined} />
      )}
    </>
  );
}
