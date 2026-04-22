/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Upload, Sliders, Image as ImageIcon, RefreshCw, Layers, Zap, Move, HardDrive, Cpu, Terminal, Dices } from "lucide-react";

// --- Types ---

interface GlitchSettings {
  gridSize: number;
  intensity: number;
  maxOffset: number;
  speed: number;
  uvIntensity: number;
  showScanlines: boolean;
}

// --- Components ---

const Slider = ({
  label,
  value,
  min,
  max,
  onChange,
  unit = "",
  icon: Icon,
  description,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
  unit?: string;
  icon?: any;
  description: string;
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-widest text-neutral-300">
          {Icon && <Icon size={12} className="stroke-[1.5px]" />}
          {label}
        </div>
        <p className="text-[10px] text-neutral-600 font-medium tracking-tight leading-none uppercase">{description}</p>
      </div>
      <span className="font-mono text-[12px] font-bold tabular-nums text-white">
        {value}{unit}
      </span>
    </div>
    <div className="relative group flex items-center h-4">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-[1px] bg-neutral-800 rounded-none appearance-none cursor-crosshair accent-white hover:bg-neutral-700 transition-all outline-none"
      />
      {/* Decorative vertical ticks */}
      <div className="absolute inset-0 flex justify-between pointer-events-none px-0.5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="w-[1px] h-1 bg-neutral-800 self-center" />
        ))}
      </div>
    </div>
  </div>
);

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [settings, setSettings] = useState<GlitchSettings>({
    gridSize: 24,
    intensity: 15,
    maxOffset: 12,
    speed: 150,
    uvIntensity: 5,
    showScanlines: true,
  });

  const [glitchState, setGlitchState] = useState<{
    indices: Set<number>;
    offsets: Record<number, { x: number; y: number; opacity: number; blur: number; uvX: number; uvY: number }>;
  }>({
    indices: new Set(),
    offsets: {},
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [isHoveringPreview, setIsHoveringPreview] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (image) URL.revokeObjectURL(image);
      const url = URL.createObjectURL(file);
      setImage(url);

      const img = new Image();
      img.onload = () => {
        setAspectRatio(img.width / img.height);
      };
      img.src = url;
    }
  };

  useEffect(() => {
    if (!image) return;

    const interval = setInterval(() => {
      const totalCells = settings.gridSize * settings.gridSize;
      const numGlitching = Math.floor(totalCells * (settings.intensity / 100));
      const newIndices = new Set<number>();
      const newOffsets: Record<number, { x: number; y: number; opacity: number; blur: number; uvX: number; uvY: number; scale: number; blend: string }> = {};

      const randomCount = Math.min(numGlitching, totalCells);
      for (let i = 0; i < randomCount; i++) {
        const randomIndex = Math.floor(Math.random() * totalCells);
        newIndices.add(randomIndex);
        
        // Displacement
        const x = (Math.random() - 0.5) * settings.maxOffset;
        const y = (Math.random() - 0.5) * settings.maxOffset;
        
        // Sampling Corruption: Pick a completely different block of the image if intensity is high
        // This is what the user meant: sampling from "elsewhere" in the image
        const isExtreme = Math.random() < (settings.uvIntensity / 100) * 2;
        const uvX = isExtreme ? (Math.random() - 0.5) * 200 : (Math.random() - 0.5) * settings.uvIntensity;
        const uvY = isExtreme ? (Math.random() - 0.5) * 200 : (Math.random() - 0.5) * settings.uvIntensity;

        const opacity = 0.8 + Math.random() * 0.2;
        const blur = Math.random() < 0.2 ? Math.random() * 4 : 0;
        const scale = 1 + (Math.random() - 0.5) * 0.4; // Random zoom on the fragment
        
        // Random blend modes for more "digital" feel
        const blends = ["normal", "screen", "difference", "exclusion", "hard-light"];
        const blend = blends[Math.floor(Math.random() * (isExtreme ? blends.length : 1))];

        newOffsets[randomIndex] = { x, y, opacity, blur, uvX, uvY, scale, blend };
      }

      setGlitchState({ indices: newIndices, offsets: newOffsets });
    }, settings.speed);

    return () => clearInterval(interval);
  }, [image, settings]);

  const gridCells = useMemo(() => {
    const cells = [];
    const size = settings.gridSize;
    for (let i = 0; i < size * size; i++) {
      const row = Math.floor(i / size);
      const col = i % size;
      cells.push({ id: i, row, col });
    }
    return cells;
  }, [settings.gridSize]);

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-[#0A0A0A] text-white selection:bg-white selection:text-black overflow-hidden font-mono">
      {/* Sidebar Tool */}
      <aside className="w-full lg:w-[320px] lg:h-full h-[45vh] border-b lg:border-b-0 lg:border-r border-neutral-900 bg-[#0A0A0A] z-20 flex flex-col flex-shrink-0 overflow-y-auto shadow-2xl lg:shadow-none">
        <header className="p-4 lg:p-6 border-b border-neutral-900 shrink-0">
          <div className="flex items-center mb-2 lg:mb-4">
            <h1 className="text-xs lg:text-sm font-bold tracking-[0.2em] uppercase">Glitch Grid Playground</h1>
          </div>
          <div className="flex flex-col gap-1">
            <div className="h-[1px] w-full bg-neutral-900" />
            <div className="flex justify-between text-[9px] lg:text-[10px] text-neutral-600 font-bold uppercase tracking-widest text-nowrap">
              <span>Interactive Grid Tool</span>
              <span>v1.0.4</span>
            </div>
          </div>
        </header>

        <section className="p-4 lg:p-6 space-y-8 lg:space-y-10 flex-1">
          {/* File Handler */}
          <div className="space-y-3 lg:space-y-4">
             <div className="flex items-center gap-2">
               <HardDrive size={10} className="text-neutral-500" />
               <h2 className="text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-500">Image Source</h2>
             </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="group relative w-full aspect-video lg:aspect-square max-h-32 lg:max-h-48 flex flex-col items-center justify-center gap-2 lg:gap-4 border-[0.5px] border-neutral-800 hover:border-neutral-400 bg-neutral-900/20 transition-all overflow-hidden"
            >
              {image ? (
                <div className="absolute inset-0 opacity-20 filter grayscale invert group-hover:opacity-40 transition-opacity">
                  <img src={image} className="w-full h-full object-cover" alt="Source" />
                </div>
              ) : null}
              <div className="relative flex flex-col items-center gap-1 lg:gap-2">
                <Upload size={16} className="text-neutral-500 group-hover:text-white transition-colors stroke-[1px]" />
                <span className="text-[7px] lg:text-[8px] font-bold tracking-widest text-neutral-600 group-hover:text-neutral-300">
                  {image ? "REPLACE IMAGE" : "UPLOAD IMAGE"}
                </span>
              </div>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
            </button>
          </div>

          {/* Parameters */}
          <div className="space-y-6 lg:space-y-8 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal size={10} className="text-neutral-500" />
                <h2 className="text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-500">Settings</h2>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setSettings({
                    gridSize: Math.floor(Math.random() * (64 - 8 + 1)) + 8,
                    intensity: Math.floor(Math.random() * 45) + 5,
                    maxOffset: Math.floor(Math.random() * 80),
                    speed: Math.floor(Math.random() * 400) + 50,
                    uvIntensity: Math.floor(Math.random() * 30),
                    showScanlines: Math.random() > 0.3,
                  })}
                  className="p-1 text-neutral-600 hover:text-white transition-colors"
                  title="Randomize Entropy"
                >
                  <Dices size={12} />
                </button>
                <button 
                  onClick={() => setSettings({ gridSize: 24, intensity: 15, maxOffset: 12, speed: 150, uvIntensity: 5, showScanlines: true })}
                  className="p-1 text-neutral-600 hover:text-white transition-colors"
                  title="Flush Cache"
                >
                  <RefreshCw size={12} />
                </button>
              </div>
            </div>

            <Slider 
              label="Granularity" 
              value={settings.gridSize} 
              min={8} 
              max={64} 
              onChange={(val) => setSettings((s) => ({ ...s, gridSize: val }))} 
              icon={Layers} 
              description="Number of divisions in the grid"
            />
            <Slider 
              label="Entropy" 
              value={settings.intensity} 
              min={0} 
              max={60} 
              unit="%" 
              onChange={(val) => setSettings((s) => ({ ...s, intensity: val }))} 
              icon={Sliders} 
              description="Quantity of active glitch blocks"
            />
            <Slider 
              label="Deviation" 
              value={settings.maxOffset} 
              min={0} 
              max={100} 
              unit="px" 
              onChange={(val) => setSettings((s) => ({ ...s, maxOffset: val }))} 
              icon={Move} 
              description="Max distance for shift jitter"
            />
            <Slider 
              label="UV Corruption" 
              value={settings.uvIntensity} 
              min={0} 
              max={50} 
              unit="%" 
              onChange={(val) => setSettings((s) => ({ ...s, uvIntensity: val }))} 
              icon={RefreshCw} 
              description="Source mapping misalignment"
            />
            <Slider 
              label="Frequency" 
              value={settings.speed} 
              min={20} 
              max={800} 
              unit="ms" 
              onChange={(val) => setSettings((s) => ({ ...s, speed: val }))} 
              icon={Zap} 
              description="Rate of artifact generation"
            />
            
               <div className="flex items-center justify-between pt-4">
               <span className="text-[11px] font-bold text-neutral-600 tracking-widest uppercase">Scan_Lines</span>
               <button 
                onClick={() => setSettings(s => ({ ...s, showScanlines: !s.showScanlines }))}
                className={`w-8 h-3 border-[0.5px] transition-colors relative flex items-center px-0.5 ${settings.showScanlines ? 'border-white bg-white/10' : 'border-neutral-800'}`}
               >
                 <div className={`w-1.5 h-1.5 bg-white transition-transform ${settings.showScanlines ? 'translate-x-4.5' : 'translate-x-0'}`} />
               </button>
            </div>
          </div>
        </section>

        <footer className="p-6 border-t border-neutral-900 bg-black">
          <div className="flex items-center justify-between">
             <div className="text-[10px] text-neutral-700 tracking-widest uppercase font-bold">
               Creative Pixel Engine
             </div>
             <div className="text-[10px] text-neutral-800 uppercase font-bold">
               Ref 363760546
             </div>
          </div>
        </footer>
      </aside>

      {/* Main Preview */}
      <main className="flex-1 relative flex items-center justify-center p-4 lg:p-20 bg-black overflow-hidden group min-h-0">
        <AnimatePresence mode="wait">
          {image ? (
            <motion.div
              key="image-container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative shadow-[0_0_100px_rgba(255,255,255,0.02)] border-[0.5px] border-neutral-900 overflow-hidden"
              style={{ 
                aspectRatio: aspectRatio,
                maxHeight: "100%",
                maxWidth: "100%",
                width: aspectRatio > 1 ? "100%" : "auto",
                height: aspectRatio <= 1 ? "100%" : "auto",
              }}
              onMouseEnter={() => setIsHoveringPreview(true)}
              onMouseLeave={() => setIsHoveringPreview(false)}
            >
              {/* Image Base */}
              <img
                src={image}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                alt="Source"
              />

              {/* Grid Layer */}
              <div
                className="absolute inset-0 grid"
                style={{
                  gridTemplateColumns: `repeat(${settings.gridSize}, 1fr)`,
                  gridTemplateRows: `repeat(${settings.gridSize}, 1fr)`,
                }}
              >
                {gridCells.map((cell) => {
                  const isGlitching = glitchState.indices.has(cell.id);
                  const glitch = glitchState.offsets[cell.id];
                  
                  const baseBgX = (cell.col / (settings.gridSize - 1)) * 100;
                  const baseBgY = (cell.row / (settings.gridSize - 1)) * 100;

                  // Apply UV Mapping offset when glitching
                  const bgX = isGlitching ? baseBgX + glitch.uvX : baseBgX;
                  const bgY = isGlitching ? baseBgY + glitch.uvY : baseBgY;

                  return (
                    <motion.div
                      key={cell.id}
                      animate={{
                        x: isGlitching ? glitch.x : 0,
                        y: isGlitching ? glitch.y : 0,
                        opacity: isGlitching ? 1 : 0,
                        filter: isGlitching ? `blur(${glitch.blur}px) contrast(1.4) brightness(1.1)` : 'blur(0px)',
                        scale: isGlitching ? glitch.scale : 1,
                      }}
                      transition={{
                        type: "tween",
                        ease: "linear",
                        duration: settings.speed / 1000,
                      }}
                      className="w-full h-full relative"
                      style={{
                        backgroundImage: `url(${image})`,
                        backgroundSize: `${settings.gridSize * 100 * (isGlitching ? glitch.scale : 1)}% ${settings.gridSize * 100 * (isGlitching ? glitch.scale : 1)}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                        backgroundRepeat: "no-repeat",
                        mixBlendMode: (isGlitching ? glitch.blend : "normal") as any,
                      }}
                    />
                  );
                })}
              </div>

              {/* Scanlines Effect */}
              {settings.showScanlines && (
                <div className="absolute inset-0 pointer-events-none opacity-20">
                  <div className="w-full h-full bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
                </div>
              )}

              {/* Hover Overlay UI */}
              <AnimatePresence>
                {isHoveringPreview && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 border-[0.5px] border-white/20 pointer-events-none flex items-center justify-center"
                  >
                     <div className="w-12 h-12 border-t-[0.5px] border-l-[0.5px] border-white/40 absolute top-4 left-4" />
                     <div className="w-12 h-12 border-t-[0.5px] border-r-[0.5px] border-white/40 absolute top-4 right-4" />
                     <div className="w-12 h-12 border-b-[0.5px] border-l-[0.5px] border-white/40 absolute bottom-4 left-4" />
                     <div className="w-12 h-12 border-b-[0.5px] border-r-[0.5px] border-white/40 absolute bottom-4 right-4" />
                     <div className="text-[10px] bg-black/80 px-2 py-1 border-[0.5px] border-white/20 uppercase tracking-[0.4em] font-bold">
                       Image Preview
                     </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-8 text-neutral-700 font-mono"
            >
              <div className="w-48 h-48 border-[0.5px] border-neutral-900 flex items-center justify-center relative group overflow-hidden">
                 <div className="absolute inset-[10px] border-[0.5px] border-neutral-900 border-dashed animate-[spin_20s_linear_infinite]" />
                 <ImageIcon size={32} className="text-neutral-800" />
                 <div className="absolute bottom-2 left-2 text-[8px] font-bold tracking-widest uppercase text-neutral-800">Empty</div>
              </div>
              <div className="text-center space-y-4">
                 <p className="text-[10px] tracking-[0.3em] uppercase opacity-50">Awaiting source input...</p>
                 <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-10 py-2 border-[0.5px] border-neutral-800 hover:border-white transition-all text-[10px] font-bold uppercase tracking-[0.2em]"
                 >
                   Inject_File
                 </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global UI Overlays */}
        <div className="absolute top-4 lg:top-8 left-4 lg:left-8 text-[9px] lg:text-[11px] font-bold text-neutral-800 uppercase tracking-[0.3em] lg:tracking-[0.5em] select-none text-nowrap pointer-events-none">
          Grid Playground 1.0
        </div>
      </main>
    </div>
  );
}
