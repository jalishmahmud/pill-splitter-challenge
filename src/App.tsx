import React, { useRef, useState, useEffect } from "react";
import type { Radii, Piece, Point, DrawState, DragState } from "./types";

const MIN_PILL = 40;
const MIN_PART = 20;
const RADIUS = 20;
const BORDER_PX = 1;
const GAP = 2;

function randColor(): string {
  const h = Math.floor(Math.random() * 360);
  return `hsla(${h}, 70%, 60%, 0.6)`;
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [pieces, setPieces] = useState<Piece[]>([]);
  const idRef = useRef<number>(1);
  const nextId = () => `p${idRef.current++}`;

  const [cursor, setCursor] = useState<Point>({ x: 0, y: 0 });

  const drawRef = useRef<DrawState>({
    active: false,
    sx: 0,
    sy: 0,
    moved: false,
  });
  const [drawRect, setDrawRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const dragRef = useRef<DragState>({ active: false, id: null, ox: 0, oy: 0 });

  useEffect(() => {
    const el = containerRef.current;
    function onPointerMove(e: PointerEvent) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = Math.round(e.clientX - r.left);
      const cy = Math.round(e.clientY - r.top);
      setCursor({ x: cx, y: cy });

      if (drawRef.current.active) {
        const sx = drawRef.current.sx;
        const sy = drawRef.current.sy;
        const x = Math.min(sx, cx);
        const y = Math.min(sy, cy);
        const w = Math.abs(cx - sx);
        const h = Math.abs(cy - sy);
        setDrawRect({ x, y, width: w, height: h });
        if (Math.abs(cx - sx) > 6 || Math.abs(cy - sy) > 6)
          drawRef.current.moved = true;
      }

      if (dragRef.current.active) {
        setPieces((prev) =>
          prev.map((p) => {
            if (p.id !== dragRef.current.id) return p;
            const el = containerRef.current!;
            return {
              ...p,
              x: clamp(cx - dragRef.current.ox, 0, el.clientWidth - p.width),
              y: clamp(cy - dragRef.current.oy, 0, el.clientHeight - p.height),
            };
          })
        );
      }
    }

    function onPointerUp(e: PointerEvent) {
      if (!el) return;

      if (drawRef.current.active) {
        const r = el.getBoundingClientRect();
        const ex = Math.round(e.clientX - r.left);
        const ey = Math.round(e.clientY - r.top);
        const dx = Math.abs(ex - drawRef.current.sx);
        const dy = Math.abs(ey - drawRef.current.sy);

        if (!drawRef.current.moved && dx <= 6 && dy <= 6) {
          handleSplit(drawRef.current.sx, drawRef.current.sy);
        } else {
          const finalX = Math.min(drawRef.current.sx, ex);
          const finalY = Math.min(drawRef.current.sy, ey);
          const w = Math.max(MIN_PILL, Math.abs(ex - drawRef.current.sx));
          const h = Math.max(MIN_PILL, Math.abs(ey - drawRef.current.sy));
          setPieces((prev) => [
            ...prev,
            {
              id: nextId(),
              x: clamp(finalX, 0, el.clientWidth - MIN_PILL),
              y: clamp(finalY, 0, el.clientHeight - MIN_PILL),
              width: Math.min(w, el.clientWidth),
              height: Math.min(h, el.clientHeight),
              color: randColor(),
              radii: { tl: RADIUS, tr: RADIUS, bl: RADIUS, br: RADIUS },
            },
          ]);
        }

        drawRef.current.active = false;
        drawRef.current.moved = false;
        setDrawRect(null);
      }

      if (dragRef.current.active) {
        dragRef.current.active = false;
        dragRef.current.id = null;
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  function containerSize() {
    const el = containerRef.current;
    if (!el) return { w: 0, h: 0 };
    return { w: el.clientWidth, h: el.clientHeight };
  }

  function onContainerPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button && e.button !== 0) return;
    if (e.target !== containerRef.current) return;

    const el = containerRef.current;
    if (!el) return;

    const r = el.getBoundingClientRect();
    const x = Math.round(e.clientX - r.left);
    const y = Math.round(e.clientY - r.top);
    drawRef.current.active = true;
    drawRef.current.sx = x;
    drawRef.current.sy = y;
    drawRef.current.moved = false;
    setDrawRect({ x, y, width: 0, height: 0 });
  }

  function onPiecePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    id: string
  ) {
    e.stopPropagation();
    if (e.button && e.button !== 0) return;

    const el = containerRef.current;
    if (!el) return;

    const r = el.getBoundingClientRect();
    const cx = Math.round(e.clientX - r.left);
    const cy = Math.round(e.clientY - r.top);
    const p = pieces.find((x) => x.id === id);
    if (!p) return;

    dragRef.current.active = false;
    dragRef.current.id = id;
    dragRef.current.ox = cx - p.x;
    dragRef.current.oy = cy - p.y;
    dragRef.current.startX = cx;
    dragRef.current.startY = cy;
    dragRef.current.moved = false;

    function onMove(ev: PointerEvent) {
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();

      const mx = Math.round(ev.clientX - r.left);
      const my = Math.round(ev.clientY - r.top);
      if (!dragRef.current.active) {
        if (
          Math.abs(mx - dragRef.current.startX!) > 4 ||
          Math.abs(my - dragRef.current.startY!) > 4
        ) {
          dragRef.current.active = true;
        }
      }
      if (dragRef.current.active) {
        const el = containerRef.current!;
        setPieces((prev) =>
          prev.map((pp) => {
            if (pp.id !== dragRef.current.id) return pp;
            return {
              ...pp,
              x: clamp(mx - dragRef.current.ox, 0, el.clientWidth - pp.width),
              y: clamp(my - dragRef.current.oy, 0, el.clientHeight - pp.height),
            };
          })
        );
      }
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();

      const ex = Math.round(ev.clientX - r.left);
      const ey = Math.round(ev.clientY - r.top);
      const dx = Math.abs(ex - dragRef.current.startX!);
      const dy = Math.abs(ey - dragRef.current.startY!);

      if (!dragRef.current.active && dx <= 4 && dy <= 4) {
        handleSplit(ex, ey);
      }
      dragRef.current.active = false;
      dragRef.current.id = null;
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function getRadiiForPart(
    partPos: { x: number; y: number; width: number; height: number },
    original: Piece
  ): Radii {
    const r = original.radii || {
      tl: RADIUS,
      tr: RADIUS,
      bl: RADIUS,
      br: RADIUS,
    };

    const l = original.x,
      t = original.y,
      rght = original.x + original.width,
      b = original.y + original.height;

    return {
      tl: partPos.x === l && partPos.y === t ? r.tl : 0,
      tr: partPos.x + partPos.width === rght && partPos.y === t ? r.tr : 0,
      bl: partPos.x === l && partPos.y + partPos.height === b ? r.bl : 0,
      br:
        partPos.x + partPos.width === rght && partPos.y + partPos.height === b
          ? r.br
          : 0,
    };
  }

  function handleSplit(splitX: number, splitY: number) {
    const { w: cw, h: ch } = containerSize();
    setPieces((prev) => {
      const next: Piece[] = [];
      prev.forEach((p) => {
        const l = p.x,
          t = p.y,
          r = p.x + p.width,
          b = p.y + p.height;
        const hitV = splitX > l && splitX < r;
        const hitH = splitY > t && splitY < b;

        if (!hitV && !hitH) {
          next.push(p);
          return;
        }
        const pushPiece = (obj: Omit<Piece, "id" | "color">) =>
          next.push({ ...obj, id: nextId(), color: p.color });

        if (hitV && hitH) {
          const leftW = splitX - l;
          const rightW = r - splitX;
          const topH = splitY - t;
          const bottomH = b - splitY;
          const okTL = leftW >= MIN_PART && topH >= MIN_PART;
          const okTR = rightW >= MIN_PART && topH >= MIN_PART;
          const okBL = leftW >= MIN_PART && bottomH >= MIN_PART;
          const okBR = rightW >= MIN_PART && bottomH >= MIN_PART;

          if (okTL && okTR && okBL && okBR) {
            pushPiece({
              x: l,
              y: t,
              width: leftW,
              height: topH,
              radii: getRadiiForPart(
                { x: l, y: t, width: leftW, height: topH },
                p
              ),
            });
            pushPiece({
              x: splitX,
              y: t,
              width: rightW,
              height: topH,
              radii: getRadiiForPart(
                { x: splitX, y: t, width: rightW, height: topH },
                p
              ),
            });
            pushPiece({
              x: l,
              y: splitY,
              width: leftW,
              height: bottomH,
              radii: getRadiiForPart(
                { x: l, y: splitY, width: leftW, height: bottomH },
                p
              ),
            });
            pushPiece({
              x: splitX,
              y: splitY,
              width: rightW,
              height: bottomH,
              radii: getRadiiForPart(
                { x: splitX, y: splitY, width: rightW, height: bottomH },
                p
              ),
            });
            return;
          }
          if (leftW >= MIN_PART && rightW >= MIN_PART) {
            pushPiece({
              x: l,
              y: t,
              width: leftW,
              height: p.height,
              radii: getRadiiForPart(
                { x: l, y: t, width: leftW, height: p.height },
                p
              ),
            });
            pushPiece({
              x: splitX,
              y: t,
              width: rightW,
              height: p.height,
              radii: getRadiiForPart(
                { x: splitX, y: t, width: rightW, height: p.height },
                p
              ),
            });
            return;
          }
          if (topH >= MIN_PART && bottomH >= MIN_PART) {
            pushPiece({
              x: l,
              y: t,
              width: p.width,
              height: topH,
              radii: getRadiiForPart(
                { x: l, y: t, width: p.width, height: topH },
                p
              ),
            });
            pushPiece({
              x: l,
              y: splitY,
              width: p.width,
              height: bottomH,
              radii: getRadiiForPart(
                { x: l, y: splitY, width: p.width, height: bottomH },
                p
              ),
            });
            return;
          }
          pushPiece(movePieceAway(p, splitX, splitY, cw, ch));
          return;
        }
        if (hitV) {
          const leftW = splitX - l;
          const rightW = r - splitX;
          if (leftW >= MIN_PART && rightW >= MIN_PART) {
            pushPiece({
              x: l,
              y: t,
              width: leftW,
              height: p.height,
              radii: getRadiiForPart(
                { x: l, y: t, width: leftW, height: p.height },
                p
              ),
            });
            pushPiece({
              x: splitX,
              y: t,
              width: rightW,
              height: p.height,
              radii: getRadiiForPart(
                { x: splitX, y: t, width: rightW, height: p.height },
                p
              ),
            });
            return;
          }
          pushPiece(movePieceAwayVertical(p, splitX, cw));
          return;
        }
        if (hitH) {
          const topH = splitY - t;
          const bottomH = b - splitY;
          if (topH >= MIN_PART && bottomH >= MIN_PART) {
            pushPiece({
              x: l,
              y: t,
              width: p.width,
              height: topH,
              radii: getRadiiForPart(
                { x: l, y: t, width: p.width, height: topH },
                p
              ),
            });
            pushPiece({
              x: l,
              y: splitY,
              width: p.width,
              height: bottomH,
              radii: getRadiiForPart(
                { x: l, y: splitY, width: p.width, height: bottomH },
                p
              ),
            });
            return;
          }
          pushPiece(movePieceAwayHorizontal(p, splitY, ch));
          return;
        }
      });
      return next;
    });
  }

  function movePieceAwayVertical(p: Piece, splitX: number, containerW: number) {
    const leftTargetRight = splitX - GAP;
    const leftX = clamp(leftTargetRight - p.width, 0, containerW - p.width);
    const leftDist = Math.abs(leftX - p.x);
    const rightTargetLeft = splitX + GAP;
    const rightX = clamp(rightTargetLeft, 0, containerW - p.width);
    const rightDist = Math.abs(rightX - p.x);
    const chosenX = leftDist <= rightDist ? leftX : rightX;
    return { ...p, x: chosenX };
  }

  function movePieceAwayHorizontal(
    p: Piece,
    splitY: number,
    containerH: number
  ) {
    const topTargetBottom = splitY - GAP;
    const topY = clamp(topTargetBottom - p.height, 0, containerH - p.height);
    const topDist = Math.abs(topY - p.y);
    const bottomTargetTop = splitY + GAP;
    const bottomY = clamp(bottomTargetTop, 0, containerH - p.height);
    const bottomDist = Math.abs(bottomY - p.y);
    const chosenY = topDist <= bottomDist ? topY : bottomY;
    return { ...p, y: chosenY };
  }

  function movePieceAway(
    p: Piece,
    splitX: number,
    splitY: number,
    containerW: number,
    containerH: number
  ) {
    const v = movePieceAwayVertical(p, splitX, containerW);
    const h = movePieceAwayHorizontal(p, splitY, containerH);
    const vDist = Math.abs(v.x - p.x);
    const hDist = Math.abs(h.y - p.y);
    return vDist <= hDist ? v : h;
  }

  function radiiStyle(radii?: Radii) {
    if (!radii) return { borderRadius: RADIUS };
    return {
      borderTopLeftRadius: radii.tl,
      borderTopRightRadius: radii.tr,
      borderBottomLeftRadius: radii.bl,
      borderBottomRightRadius: radii.br,
    };
  }

  return (
    <div className="h-screen w-screen bg-gray-50">
      <div
        ref={containerRef}
        className="relative flex-1 h-[calc(100vh)] bg-gradient-to-br from-white to-gray-100 overflow-hidden no-select cursor-crosshair"
        onPointerDown={onContainerPointerDown}
      >
        <div
          className="absolute top-0 bottom-0 bg-black/30 pointer-events-none"
          style={{ left: cursor.x - 1, width: 2 }}
        />
        <div
          className="absolute left-0 right-0 bg-black/30 pointer-events-none"
          style={{ top: cursor.y - 1, height: 2 }}
        />

        {pieces.map((p) => (
          <div
            key={p.id}
            onPointerDown={(e) => onPiecePointerDown(e, p.id)}
            className="absolute"
            style={{
              left: p.x,
              top: p.y,
              width: p.width,
              height: p.height,
              background: p.color,
              border: `${BORDER_PX}px solid rgba(0,0,0,0.10)`,
              boxSizing: "border-box",
              touchAction: "none",
              cursor: "grab",
              ...radiiStyle(p.radii),
            }}
          />
        ))}

        {drawRect && (
          <div
            className="absolute border-2 border-dashed border-slate-400 pointer-events-none"
            style={{
              left: drawRect.x,
              top: drawRect.y,
              width: drawRect.width,
              height: drawRect.height,
              borderRadius: RADIUS,
            }}
          />
        )}
      </div>
    </div>
  );
}
