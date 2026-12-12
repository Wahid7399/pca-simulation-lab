import React from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';

interface PlaybackBarProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  stepTitles: string[];
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSelectStep: (index: number) => void;
  onSpeedChange: (speed: number) => void;
}

export const PlaybackBar: React.FC<PlaybackBarProps> = ({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  stepTitles,
  onTogglePlay,
  onPrev,
  onNext,
  onReset,
  onSelectStep,
  onSpeedChange,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#0f1623] border-t border-slate-800/90">
      {/* Left: Transport Controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onReset}
          title="Reset to Step 1"
          className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={onPrev}
          disabled={currentStep === 0}
          title="Previous Step (Left Arrow)"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          onClick={onTogglePlay}
          title="Play / Pause Walkthrough (Space)"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition shadow-sm shadow-sky-500/20 cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          onClick={onNext}
          disabled={currentStep >= totalSteps - 1}
          title="Next Step (Right Arrow)"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Center: Interactive Step Pills */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {stepTitles.map((title, idx) => {
          const active = idx === currentStep;
          const visited = idx < currentStep;
          return (
            <button
              key={idx}
              onClick={() => onSelectStep(idx)}
              title={title}
              className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono transition cursor-pointer ${
                active
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 font-semibold'
                  : visited
                  ? 'bg-slate-800/90 text-slate-300 border border-slate-700 hover:border-slate-500'
                  : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  active ? 'bg-sky-400 animate-pulse' : visited ? 'bg-emerald-400' : 'bg-slate-600'
                }`}
              />
              <span>S{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Playback Speed & Keyboard Hint */}
      <div className="flex items-center gap-2">
        <span className="hidden md:inline text-[11px] text-slate-500 font-mono">Space · ←/→</span>
        <div className="flex items-center bg-slate-900 rounded-lg border border-slate-800 p-0.5">
          {[0.5, 1, 1.5, 2].map((sp) => (
            <button
              key={sp}
              onClick={() => onSpeedChange(sp)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition cursor-pointer ${
                speed === sp ? 'bg-slate-700 text-sky-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
