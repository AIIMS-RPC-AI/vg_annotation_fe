import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslation } from "react-i18next";

import { LayerList } from "./LayerList.tsx";
import { LayerPattern, LayerShape } from "./LayerShape.tsx";
import {
  layoutMarkers,
  moveLayer,
  removeLayer,
  renameLayer,
  setAllVisible,
  toggleLayer,
} from "./layers.ts";
import {
  buildLayer,
  CLICK_TOOLS,
  DEFAULT_PEN,
  distance,
  emptyDocument,
  extendPolygon,
  nextZoom,
  penFromPreset,
  pushHistory,
  type AnnotationDocument,
  type Layer,
  type Pen,
  type Point,
  type Tool,
  type UiTool,
} from "./model.ts";
import { loadOutlineUri } from "./svgLoader.ts";
import { SYMBOL_SETS } from "./symbolData.ts";
import { BUTTON, Toolbar } from "./Toolbar.tsx";
import { findView, type AnatomyView } from "./templates.ts";

/** Gutter beside the image, as a fraction of the image width, that holds the number markers. */
const GUTTER = 0.09;
type Snapshot = AnnotationDocument | null;

interface Props {
  doc: AnnotationDocument | null;
  /** The views the builder's template offers; a saved drawing keeps its own view even if absent here. */
  views: readonly AnatomyView[];
  readOnly: boolean;
  /** null means "no marks": the answer is cleared rather than storing an empty drawing. */
  onChange: (doc: AnnotationDocument | null) => void;
}

/** Drawing surface: outline, marks, number markers, toolbar, and the mark list. */
export function AnnotationCanvas({ doc, views, readOnly, onChange }: Props) {
  const { t } = useTranslation();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [viewId, setViewId] = useState(views[0]?.id ?? "");
  const [tool, setTool] = useState<UiTool>("freeform");
  const [pen, setPen] = useState<Pen>(DEFAULT_PEN);
  const [stamp, setStamp] = useState("");
  const [textContent, setTextContent] = useState("");
  const [draft, setDraft] = useState<Point[]>([]);
  const [hover, setHover] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [zoom, setZoom] = useState(100);
  const [showMarkers, setShowMarkers] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [outline, setOutline] = useState<string | null>(null);

  // Derived, not copied into state: a builder template change must replace the view at once.
  const view =
    (doc && findView(doc.background.imageId)) ||
    views.find((v) => v.id === viewId) ||
    views[0];
  const layers = doc?.layers ?? [];

  useEffect(() => {
    let cancelled = false;
    setOutline(null);
    if (view) {
      void loadOutlineUri(view.asset).then((uri) => {
        if (!cancelled) setOutline(uri);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [view]);

  if (!view) return null;
  const { width, height } = view;
  const scale = width / 1000;
  const gutter = showMarkers ? width * GUTTER : 0;
  const aspect = (width + 2 * gutter) / height;
  const markers = showMarkers ? layoutMarkers(layers, width / height) : [];
  const gesture = draft.length > 0;

  const commit = (next: Snapshot) => {
    setPast((p) => pushHistory(p, doc));
    setFuture([]);
    onChange(next);
  };
  const edit = (change: (d: AnnotationDocument) => AnnotationDocument) => {
    if (doc) commit(change(doc));
  };
  const addLayer = (layer: Layer) =>
    commit({ ...(doc ?? emptyDocument(view)), layers: [...layers, layer] });

  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [doc, ...f]);
    setPast((p) => p.slice(0, -1));
    onChange(past[past.length - 1]);
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => pushHistory(p, doc));
    setFuture((f) => f.slice(1));
    onChange(future[0]);
  };

  const toPoint = (e: PointerEvent<SVGSVGElement>): Point => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: (-gutter + ((e.clientX - rect.left) / rect.width) * (width + 2 * gutter)) / width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };
  const newId = () => crypto.randomUUID();

  const finishDraft = (points: readonly Point[] = draft) => {
    const layer =
      tool === "polygon" || tool === "curve"
        ? buildLayer(tool, points, pen, newId())
        : null;
    setDraft([]);
    setHover(null);
    if (layer) addLayer(layer);
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (readOnly) return;
    if (tool === "pan") {
      const box = scrollRef.current;
      if (!box) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      panRef.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop };
      return;
    }
    const p = toPoint(e);
    if (tool === "text") {
      addLayer(buildLayer("text", [p], pen, newId(), textContent)!);
      return;
    }
    if (tool === "polygon") {
      const next = extendPolygon(draft, p);
      if (next.action === "close") finishDraft();
      else setDraft(next.points);
      return;
    }
    if (tool === "curve") {
      if (!draft.length || distance(draft[draft.length - 1], p) >= 0.005) {
        setDraft([...draft, p]);
      }
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setDraft([p]);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const pan = panRef.current;
    if (pan && scrollRef.current) {
      scrollRef.current.scrollLeft = pan.left - (e.clientX - pan.x);
      scrollRef.current.scrollTop = pan.top - (e.clientY - pan.y);
      return;
    }
    if (!gesture || readOnly) return;
    const p = toPoint(e);
    if (CLICK_TOOLS.has(tool)) setHover(p);
    else if (dragging) setDraft((d) => (tool === "freeform" ? [...d, p] : [d[0], p]));
  };
  const onUp = () => {
    panRef.current = null;
    if (!dragging) return;
    setDragging(false);
    const layer =
      tool === "pan" || tool === "text"
        ? null
        : buildLayer(tool, draft, pen, newId(), textContent);
    setDraft([]);
    if (layer) addLayer(layer);
  };
  const cancelDraft = () => {
    setDraft([]);
    setHover(null);
    setDragging(false);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") cancelDraft();
    if (e.key === "Enter" && CLICK_TOOLS.has(tool) && draft.length) finishDraft();
  };

  const pickTool = (next: UiTool) => {
    cancelDraft();
    setTool(next);
    setStamp("");
    setPen((p) => ({ ...p, label: "" }));
  };
  const pickStamp = (id: string) => {
    cancelDraft();
    setStamp(id);
    const preset = SYMBOL_SETS.flatMap((s) => s.presets).find((s) => s.id === id);
    if (!preset) return;
    setTool(preset.tool);
    setPen((p) => penFromPreset({ ...preset, label: t(`anno__stamp_${preset.id}`, { defaultValue: preset.label }) }, p));
  };
  const zoomTo = (action: "in" | "out" | "fit") =>
    setZoom((z) => (action === "fit" ? 100 : nextZoom(z, action)));

  // Live preview of the gesture in progress, built with the same code that will save it.
  const previewPen: Pen = { ...pen, strokeStyle: "dashed" };
  const draftLayer: Layer | null = !gesture
    ? null
    : CLICK_TOOLS.has(tool)
      ? ({
          id: "draft",
          tool: tool === "curve" ? "curve" : "freeform",
          label: "",
          color: pen.color,
          strokeWidth: pen.width,
          strokeStyle: "dashed",
          ...(tool === "polygon" && pen.fillPattern && pen.fillPattern !== "none"
            ? { fillPattern: pen.fillPattern }
            : {}),
          points: hover ? [...draft, hover] : draft,
          closed: tool === "polygon" && draft.length > 1,
        } as Layer)
      : tool === "pan" || tool === "text"
        ? null
        : buildLayer(tool as Tool, draft, previewPen, "draft", textContent);
  const selected = layers.find((l) => l.id === selectedId);
  const halo: Layer | null = selected
    ? ({ ...selected, color: "#facc15", strokeWidth: selected.strokeWidth * 3 + 4, strokeStyle: undefined, fillPattern: undefined, visible: true } as Layer)
    : null;
  const viewList = views.some((v) => v.id === view.id) ? views : [view, ...views];

  return (
    <div className="space-y-2">
      {readOnly ? (
        <div className="flex items-center gap-2">
          <button type="button" className={BUTTON} aria-label={t("anno__zoom_out")} onClick={() => zoomTo("out")}>
            −
          </button>
          <span className="min-w-10 text-center text-sm">{zoom}%</span>
          <button type="button" className={BUTTON} aria-label={t("anno__zoom_in")} onClick={() => zoomTo("in")}>
            +
          </button>
          <button type="button" className={BUTTON} onClick={() => zoomTo("fit")}>
            {t("anno__zoom_fit")}
          </button>
        </div>
      ) : (
        <Toolbar
          views={viewList}
          viewId={view.id}
          viewLocked={layers.length > 0}
          onView={setViewId}
          tool={tool}
          stamp={stamp}
          onTool={pickTool}
          onStamp={pickStamp}
          pen={pen}
          onPen={(patch) => setPen((p) => ({ ...p, ...patch }))}
          textContent={textContent}
          onText={setTextContent}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          canClear={layers.length > 0}
          onUndo={undo}
          onRedo={redo}
          onClear={() => commit(null)}
          zoom={zoom}
          onZoom={zoomTo}
          showMarkers={showMarkers}
          onToggleMarkers={() => setShowMarkers((s) => !s)}
          drafting={draft.length > 0 && CLICK_TOOLS.has(tool)}
          onFinish={() => finishDraft()}
        />
      )}
      <div
        ref={scrollRef}
        className="max-h-[75vh] overflow-auto rounded-md border border-gray-200 bg-white"
        tabIndex={0}
        onKeyDown={onKey}
      >
        <svg
          ref={svgRef}
          viewBox={`${-gutter} 0 ${width + 2 * gutter} ${height}`}
          role="img"
          aria-label={t(`anno__view_desc_${view.id}`, { defaultValue: view.description })}
          className="mx-auto block"
          style={{
            width: `calc(min(100%, ${70 * aspect}vh) * ${zoom / 100})`,
            aspectRatio: `${width + 2 * gutter} / ${height}`,
            touchAction: "none",
            userSelect: "none",
            cursor: tool === "pan" ? "grab" : readOnly ? "default" : "crosshair",
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={cancelDraft}
          onDoubleClick={() => {
            if (CLICK_TOOLS.has(tool) && draft.length) finishDraft();
          }}
        >
          <defs>
            {layers.map((l) => (
              <LayerPattern key={l.id} layer={l} id={`${uid}${l.id}`} scale={scale} />
            ))}
            {draftLayer && <LayerPattern layer={draftLayer} id={`${uid}draft`} scale={scale} />}
          </defs>
          {outline && <image href={outline} width={width} height={height} />}
          {halo && (
            <g opacity={0.55}>
              <LayerShape layer={halo} width={width} height={height} patternId="" />
            </g>
          )}
          {layers.map((l) => (
            <LayerShape key={l.id} layer={l} width={width} height={height} patternId={`${uid}${l.id}`} />
          ))}
          {draftLayer && (
            <LayerShape layer={draftLayer} width={width} height={height} patternId={`${uid}draft`} />
          )}
          {markers.map((m) => {
            const layer = layers.find((l) => l.id === m.id);
            const cx = m.side === "left" ? -gutter / 2 : width + gutter / 2;
            const cy = m.y * height;
            const r = gutter * 0.32;
            return (
              <g
                key={m.id}
                style={{ cursor: "pointer" }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedId((s) => (s === m.id ? null : m.id));
                }}
              >
                <line
                  x1={m.side === "left" ? 0 : width}
                  y1={cy}
                  x2={m.anchor.x * width}
                  y2={m.anchor.y * height}
                  stroke={layer?.color}
                  strokeWidth={scale * 1.5}
                  strokeDasharray={`${scale * 4} ${scale * 4}`}
                  opacity={0.7}
                />
                <circle cx={cx} cy={cy} r={r} fill={layer?.color} stroke={m.id === selectedId ? "#facc15" : "white"} strokeWidth={scale * 3} />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={r * 1.2} fontWeight="bold" fill="white" fontFamily="sans-serif">
                  {m.number}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <LayerList
        layers={layers}
        selectedId={selectedId}
        readOnly={readOnly}
        onSelect={setSelectedId}
        onRename={(id, label) => edit((d) => renameLayer(d, id, label))}
        onToggle={(id) => edit((d) => toggleLayer(d, id))}
        onRemove={(id) => {
          if (selectedId === id) setSelectedId(null);
          edit((d) => removeLayer(d, id));
        }}
        onMove={(id, dir) => edit((d) => moveLayer(d, id, dir))}
        onShowAll={(visible) => edit((d) => setAllVisible(d, visible))}
      />
    </div>
  );
}
