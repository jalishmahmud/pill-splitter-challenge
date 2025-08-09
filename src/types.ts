export type Radii = {
  tl: number;
  tr: number;
  bl: number;
  br: number;
};

export type Piece = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  radii?: Radii;
};

export type Point = { x: number; y: number };

export type DrawState = {
  active: boolean;
  sx: number;
  sy: number;
  moved: boolean;
};

export type DragState = {
  active: boolean;
  id: string | null;
  ox: number;
  oy: number;
  startX?: number;
  startY?: number;
  moved?: boolean;
};
