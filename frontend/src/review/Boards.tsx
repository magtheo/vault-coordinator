import { useEffect, useState } from "react";
import { boardUrl } from "./api";
import type { Board } from "./types";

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

function Lightbox({ board, version, onClose }: { board: Board; version: string; onClose: () => void }) {
  const [scale, setScale] = useState(0); // 0 = fit
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const [width, setWidth] = useState(0);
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
      <div className="lightscroll">
        <img src={src(board, version)} alt={board.description || board.name}
          onLoad={(e) => setWidth(e.currentTarget.naturalWidth)}
          style={scale && width ? { width: width * scale, maxWidth: "none" } : undefined} />
      </div>
    </div>
  );
}

export function Boards({ boards, version, gallery }: { boards: Board[]; version: string; gallery?: boolean }) {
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
      {zoom && <Lightbox board={zoom} version={version} onClose={() => setZoom(null)} />}
    </>
  );
}
