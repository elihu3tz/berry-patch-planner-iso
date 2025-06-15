
// GreenhousePlanner.tsx
import React, { useState, useEffect, useRef } from "react";
import { OnboardingTooltip } from "./OnboardingTooltip";
import { Button } from "@/components/ui/button";

const ROWS = 10;
const COLS = 20;
const ROW_LABELS = "ABCDEFGHIJ".split("");
const TILE_SIZE = 64; // px, scales responsively
const X_OFFSET = 0.5; // Isometric x alignment offset (for floating-point accuracy)
const Y_OFFSET = 0.25; // Isometric y alignment offset

type PlantType = "titan" | "biloxi";
type PlantData = {
  type: PlantType;
  coordinate: string; // e.g. "B7"
  x: number;
  z: number;
  sprite: string;
  layer: "plants";
};

type Settings = {
  irrigation: boolean;
};

const useResponsiveTile = () => {
  // Responsive tile sizing, based on viewport.
  const [size, setSize] = useState(TILE_SIZE);
  useEffect(() => {
    const handler = () => {
      const vwTile = Math.floor((window.innerWidth - 64) / COLS); // padding
      const vhTile = Math.floor((window.innerHeight - 200) / ROWS);
      setSize(Math.max(32, Math.min(72, Math.min(vwTile, vhTile))));
    };
    handler();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return size;
};

const getCoord = (row: number, col: number) =>
  `${ROW_LABELS[row]}${col + 1}`;

const initialPlants: PlantData[] = [];

export const GreenhousePlanner: React.FC = () => {
  const [plants, setPlants] = useState<PlantData[]>(initialPlants);
  const [hovered, setHovered] = useState<PlantData | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [settings, setSettings] = useState<Settings>({ irrigation: true });
  const tileSize = useResponsiveTile();

  // On first mount, show onboarding
  useEffect(() => {
    if (!window.localStorage.getItem("onboardingComplete")) {
      setShowOnboarding(true);
    }
  }, []);

  const gridWidth = tileSize * COLS;
  const gridHeight = tileSize * (ROWS + 0.5);

  // Placement logic (handle click/tap)
  function handleTileInteraction(row: number, col: number) {
    const coord = getCoord(row, col);
    if (plants.find((p) => p.coordinate === coord)) return;
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
    // Biloxi on left, Titan on right
    const type: PlantType = col < COLS / 2 ? "biloxi" : "titan";
    const sprite = "/lovable-uploads/1a0a229e-216f-475b-a8b7-268ef6876006.png";
    setPlants([
      ...plants,
      {
        type,
        coordinate: coord,
        x: col,
        z: row,
        sprite,
        layer: "plants",
      },
    ]);
  }

  // Export behaviors
  function handleExport(type: "json" | "csv") {
    if (plants.length === 0) return;
    if (type === "json") {
      const json = JSON.stringify(plants, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "greenhouse-layout.json";
      a.click();
      URL.revokeObjectURL(url);
    } else {
      // CSV: type,coordinate,x,z
      let csv = "type,coordinate,x,z\n";
      for (const p of plants)
        csv += `${p.type},${p.coordinate},${p.x},${p.z}\n`;
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "greenhouse-layout.csv";
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  // Helper to align all objects in isometric projection (x,z to pixel)
  const toIso = (col: number, row: number) => {
    const x = (col - row) * (tileSize / 2) + gridWidth / 2 - tileSize / 2;
    const y = (col + row) * (tileSize / 4) + 32;
    return { left: x, top: y };
  };

  // For tooltips (mobile/desktop): only 1 plant at a time
  const [tooltip, setTooltip] = useState<PlantData | null>(null);

  // Touch support: tap-and-hold for tooltip, tap to place
  const tileRefs = useRef<(HTMLDivElement | null)[][]>(
    Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  );

  useEffect(() => {
    // Mobile "long press" plant for tooltip
    let timer: number;
    const handleTouch = (plant: PlantData, idx: number) => {
      return () => {
        timer = window.setTimeout(() => setTooltip(plant), 400);
      };
    };
    const handleEnd = () => {
      clearTimeout(timer);
    };
    plants.forEach((plant, i) => {
      const tile = tileRefs.current?.[plant.z]?.[plant.x];
      if (tile) {
        tile.addEventListener("touchstart", handleTouch(plant, i));
        tile.addEventListener("touchend", handleEnd);
        tile.addEventListener("touchcancel", handleEnd);
      }
    });
    return () => {
      plants.forEach((plant, i) => {
        const tile = tileRefs.current?.[plant.z]?.[plant.x];
        if (tile) {
          tile.removeEventListener("touchstart", handleTouch(plant, i));
          tile.removeEventListener("touchend", handleEnd);
          tile.removeEventListener("touchcancel", handleEnd);
        }
      });
    };
  }, [plants]);

  // UI
  return (
    <div className="w-full h-full flex flex-col items-center justify-center overflow-auto">
      {showOnboarding && (
        <OnboardingTooltip onDone={() => setShowOnboarding(false)} />
      )}
      {/* "Settings" simple toggle */}
      <div className="flex flex-row gap-4 items-center my-4 px-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            setSettings((s) => ({ ...s, irrigation: !s.irrigation }))
          }
        >
          {settings.irrigation ? "Irrigation: On" : "Irrigation: Off"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => handleExport("json")}>
          Export JSON
        </Button>
        <Button size="sm" variant="outline" onClick={() => handleExport("csv")}>
          Export CSV
        </Button>
      </div>
      {/* Grid */}
      <div
        className="relative"
        style={{
          width: gridWidth,
          height: gridHeight,
          maxWidth: "100vw",
          maxHeight: "80vh",
        }}
      >
        {Array.from({ length: ROWS }).map((_, row) =>
          Array.from({ length: COLS }).map((_, col) => {
            const coord = getCoord(row, col);
            const iso = toIso(col, row);
            const plant = plants.find((p) => p.coordinate === coord);
            // Which tile base? Even rows = gravel, odd = soil.
            const baseTile =
              row % 2 === 1
                ? "/lovable-uploads/15e3719c-2dbf-42aa-8f7d-3001a6a21b07.png"
                : "/lovable-uploads/dd33b28a-17d7-4d18-a32f-43a5c2023c97.png";
            return (
              <div
                key={coord}
                className="absolute group"
                ref={(el) => {
                  if (!tileRefs.current[row]) tileRefs.current[row] = [];
                  tileRefs.current[row][col] = el;
                }}
                style={{
                  ...iso,
                  width: tileSize,
                  height: tileSize,
                  zIndex: 10 + row * 2 + (plant ? 1 : 0),
                  cursor: plant ? "pointer" : "crosshair",
                  touchAction: "manipulation",
                }}
                tabIndex={0}
                aria-label={`Tile ${coord}`}
                onClick={() => !plant && handleTileInteraction(row, col)}
                onMouseEnter={() => plant && setHovered(plant)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => plant && setHovered(plant)}
                onBlur={() => setHovered(null)}
              >
                {/* Base tile */}
                <img
                  src={baseTile}
                  alt={row % 2 === 1 ? "Gravel tile" : "Soil tile"}
                  draggable={false}
                  className={`select-none pointer-events-none w-full h-full`}
                  style={{ userSelect: "none" }}
                />
                {/* Coordinate */}
                <div
                  className="absolute left-1 bottom-1 text-xs font-mono text-muted-foreground pointer-events-none drop-shadow"
                  style={{ userSelect: "none", opacity: 0.88 }}
                >
                  {coord}
                </div>
                {/* Plant */}
                {plant && (
                  <img
                    src={"/lovable-uploads/1a0a229e-216f-475b-a8b7-268ef6876006.png"}
                    alt={
                      plant.type === "titan"
                        ? "Titan blueberry plant"
                        : "Biloxi blueberry plant"
                    }
                    className={`absolute left-1/2 -translate-x-1/2 bottom-[14%] w-[80%] transition-transform hover-scale`}
                    style={{
                      filter:
                        hovered === plant || tooltip === plant
                          ? "drop-shadow(0 0 16px #ffe07388)"
                          : "",
                      zIndex: 21,
                    }}
                    onClick={(e) => {
                      setTooltip(plant);
                      e.stopPropagation();
                    }}
                    onMouseEnter={() => setHovered(plant)}
                    onMouseLeave={() => setHovered(null)}
                  />
                )}
                {/* Dripper module */}
                {plant && (
                  <img
                    src="/lovable-uploads/df2efb75-5497-435e-8aa2-fda7469be0ff.png"
                    alt="Dripper module"
                    className="absolute left-1/2 -translate-x-1/2 bottom-[-6%] w-[44%]"
                    style={{
                      zIndex: 22,
                      pointerEvents: "none",
                    }}
                    draggable={false}
                  />
                )}
              </div>
            );
          })
        )}

        {/* Pipes: one horizontal per row, above the row */}
        {settings.irrigation &&
          Array.from({ length: ROWS }).map((_, row) => {
            // For every row, draw a "T" pipe piece; horizontal stretch.
            const isoStart = toIso(0, row);
            const isoEnd = toIso(COLS - 1, row);
            return (
              <div
                key={`pipe-row-${row}`}
                style={{
                  position: "absolute",
                  left: isoStart.left - tileSize / 2,
                  top: isoStart.top - tileSize / 2.4,
                  height: tileSize * 0.26,
                  width: (isoEnd.left - isoStart.left) + tileSize,
                  zIndex: 6 + row,
                  pointerEvents: "none",
                  display: "flex",
                  alignItems: "center",
                  flexDirection: "row",
                  gap: 0,
                }}
              >
                {Array.from({ length: COLS }).map((_, col) => (
                  <img
                    src="/lovable-uploads/ef9fb7ed-b881-4ea4-9ccb-a443c854757f.png"
                    alt="Pipe T"
                    key={`pipe-${row}-${col}`}
                    style={{
                      height: "100%",
                      width: tileSize * 0.85,
                      objectPosition: "-100% 0", // Shift to show T pipe middle
                      objectFit: "contain",
                    }}
                    draggable={false}
                  />
                ))}
              </div>
            );
          })}

        {/* Tooltip for plant info (desktop/pressed) */}
        {(hovered || tooltip) && (
          <div
            className="absolute z-[300] animate-fade-in"
            style={{
              left: ((hovered || tooltip)?.x ?? 0) * (tileSize / 2) +
                ((hovered || tooltip)?.z ?? 0) * (-tileSize / 2) +
                gridWidth / 2 +
                tileSize,
              top:
                ((hovered || tooltip)?.x ?? 0 + (hovered || tooltip)?.z ?? 0) *
                  (tileSize / 4) +
                30,
            }}
            aria-live="polite"
          >
            <div className="flex flex-col items-center bg-popover/95 border rounded-lg shadow-lg px-4 py-3 gap-2 min-w-[130px] max-w-[200px]">
              {/* Large berry illustration */}
              <img
                src="/lovable-uploads/e337aa46-a28e-4a67-b59f-02d38dbb53a8.png"
                alt="Plant detail"
                className="w-14 h-14 object-contain mx-auto"
                draggable={false}
                style={{
                  pointerEvents: "none",
                  filter: "drop-shadow(0 2px 8px #0002)",
                }}
              />
              <div className="font-semibold text-base mb-1 text-center">
                {(hovered || tooltip)?.type === "titan"
                  ? "Titan"
                  : "Biloxi"}{" "}
                {(hovered || tooltip)?.coordinate}
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setTooltip(null)}
                tabIndex={-1}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
      {/* Legend */}
      <div className="mt-4 grid grid-cols-3 gap-4 place-items-center text-xs">
        <div className="flex items-center gap-2">
          <img
            src="/lovable-uploads/1a0a229e-216f-475b-a8b7-268ef6876006.png"
            alt="Titan PLant"
            className="w-6 h-6"
          />
          <span className="font-bold">Titan</span>
        </div>
        <div className="flex items-center gap-2">
          <img
            src="/lovable-uploads/1a0a229e-216f-475b-a8b7-268ef6876006.png"
            alt="Biloxi Plant"
            className="w-6 h-6"
            style={{ filter: "hue-rotate(-20deg)" }}
          />
          <span className="font-bold">Biloxi</span>
        </div>
        <div className="flex items-center gap-2">
          <img
            src="/lovable-uploads/ef9fb7ed-b881-4ea4-9ccb-a443c854757f.png"
            alt="Pipe"
            className="w-8 h-6 select-none pointer-events-none"
            style={{ objectPosition: "-100% 0" }}
          />
          <img
            src="/lovable-uploads/df2efb75-5497-435e-8aa2-fda7469be0ff.png"
            alt="Dripper"
            className="w-4 h-4 select-none pointer-events-none"
          />
          <span className="font-bold">Irrigation system</span>
        </div>
      </div>
    </div>
  );
};

