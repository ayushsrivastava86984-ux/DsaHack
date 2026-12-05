import React, { useEffect, useMemo, useState } from 'react';
import { ScreenId, VisualConceptCategory, VisualLabPreset } from '../types';
import { getAllVisualPresets, VISUAL_CATEGORIES } from '../data/visualLabData';
import { generatePresetTrace, VisualTraceResult } from '../engine/visualTracer';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Terminal,
} from 'lucide-react';

interface VisualCodeLabPageProps {
  onNavigate: (screen: ScreenId) => void;
  isAdmin?: boolean;
  onOpenContentStudio?: () => void;
}

export const VisualCodeLabPage: React.FC<VisualCodeLabPageProps> = ({
  onNavigate,
  isAdmin = false,
  onOpenContentStudio,
}) => {
  const presets = useMemo(() => getAllVisualPresets(), []);
  const [selectedCategory, setSelectedCategory] = useState<VisualConceptCategory>('sorting');

  const categoryPresets = useMemo(
    () => presets.filter((p) => p.category === selectedCategory),
    [presets, selectedCategory]
  );

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    () => categoryPresets[0]?.id || presets[0]?.id || ''
  );

  const activePreset: VisualLabPreset = useMemo(
    () =>
      categoryPresets.find((p) => p.id === selectedPresetId) ||
      categoryPresets[0] ||
      presets[0],
    [categoryPresets, selectedPresetId, presets]
  );

  const [paramValues, setParamValues] = useState<Record<string, string>>(
    () => activePreset?.defaultParams || {}
  );
  const [trace, setTrace] = useState<VisualTraceResult>(() =>
    generatePresetTrace(activePreset, activePreset.defaultParams)
  );
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);

  useEffect(() => {
    const first = categoryPresets[0];
    if (first && !categoryPresets.some((p) => p.id === selectedPresetId)) {
      setSelectedPresetId(first.id);
    }
  }, [categoryPresets, selectedPresetId]);

  useEffect(() => {
    if (!activePreset) return;
    setParamValues({ ...activePreset.defaultParams });
    const nextTrace = generatePresetTrace(activePreset, activePreset.defaultParams);
    setTrace(nextTrace);
    setStepIndex(0);
    setIsPlaying(false);
  }, [activePreset]);

  useEffect(() => {
    if (!isPlaying || !trace.supported || trace.steps.length === 0) return;
    if (stepIndex >= trace.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.max(180, Math.round(950 / speedMultiplier));
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(trace.steps.length - 1, prev + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, speedMultiplier, trace]);

  const handleStartVisualization = () => {
    const nextTrace = generatePresetTrace(activePreset, paramValues);
    setTrace(nextTrace);
    setStepIndex(0);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const currentStep = trace.steps[stepIndex];

  return (
    <div className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-label="Back to Dashboard"
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[#171717] dark:text-white transition-colors shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-[11px] font-extrabold">
                <FlaskConical className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
                <span>Visual Code Lab</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D8EEDC] text-emerald-950">
                9 Interactive Visualizers
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#171717] dark:text-white mt-1">
              See Every Line Execute in Real Time
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              Step forward, backward, or auto-play deterministic traces to watch variables, loops, arrays, call stacks, stacks, and queues update live.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && onOpenContentStudio && (
            <button
              type="button"
              onClick={onOpenContentStudio}
              className="px-3.5 py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
            >
              Manage Visual Examples
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('playground')}
            className="px-3.5 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
          >
            Multi-Lang Playground →
          </button>
        </div>
      </div>

      {/* 9 Category Selector Pills */}
      <div role="group" aria-label="Visual concept categories" className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {VISUAL_CATEGORIES.map((cat) => {
          const active = cat.id === selectedCategory;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={`p-3 rounded-xl neo-border-sm text-left transition-all min-w-0 ${
                active
                  ? 'neo-shadow bg-[#F4A6C1] text-[#171717] font-extrabold'
                  : 'bg-white dark:bg-[#212121] text-[#171717] dark:text-white hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a]'
              }`}
            >
              <div className="text-xs font-extrabold truncate">{cat.label}</div>
              <div className="text-[10px] opacity-85 truncate mt-0.5">{cat.shortDesc}</div>
            </button>
          );
        })}
      </div>

      {/* Preset & Editable Parameters Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div role="group" aria-label="Program presets" className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
              Program Preset:
            </span>
            {categoryPresets.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === activePreset.id}
                onClick={() => setSelectedPresetId(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold neo-border-sm transition-colors ${
                  p.id === activePreset.id
                    ? 'bg-[#171717] text-white'
                    : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleStartVisualization}
            className="px-4 py-2 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-black neo-btn flex items-center justify-center gap-1.5 shadow-[2px_2px_0px_0px_#171717]"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Start Visualization</span>
          </button>
        </div>

        {/* Dynamic Parameter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
          {Object.entries(activePreset.paramLabels).map(([key, label]) => (
            <div key={key} className="space-y-1">
              <label htmlFor={`visual-param-${key}`} className="block text-[11px] font-bold text-gray-600 dark:text-gray-300">
                {label}
              </label>
              <input
                id={`visual-param-${key}`}
                type="text"
                value={paramValues[key] ?? ''}
                onChange={(e) =>
                  setParamValues((prev) => ({ ...prev, [key]: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] font-mono text-xs text-[#171717] dark:text-white focus:ring-2 focus:ring-[#F4A6C1]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Unsupported Guard */}
      {!trace.supported && (
        <div role="alert" className="p-4 rounded-2xl bg-[#FFF0B3] text-[#171717] neo-border flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs space-y-1">
            <p className="font-extrabold">Unsupported Program Pattern</p>
            <p>{trace.unsupportedReason}</p>
          </div>
        </div>
      )}

      {/* Playback Toolbar */}
      {trace.supported && trace.steps.length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFF4E6] dark:bg-[#212121] neo-border neo-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              disabled={stepIndex <= 0}
              onClick={() => {
                setIsPlaying(false);
                setStepIndex((prev) => Math.max(0, prev - 1));
              }}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1a1a1a] neo-border-sm text-xs font-bold flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Prev Step</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (stepIndex >= trace.steps.length - 1) setStepIndex(0);
                setIsPlaying((p) => !p);
              }}
              className="px-4 py-2 rounded-xl bg-[#171717] text-white neo-border-sm text-xs font-extrabold flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />}
              <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
            </button>

            <button
              type="button"
              disabled={stepIndex >= trace.steps.length - 1}
              onClick={() => {
                setIsPlaying(false);
                setStepIndex((prev) => Math.min(trace.steps.length - 1, prev + 1));
              }}
              className="px-3 py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold flex items-center gap-1 disabled:opacity-40"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div role="group" aria-label="Playback speed" className="flex items-center gap-2 text-xs font-bold">
              <Sliders className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
              <span>Speed:</span>
              {[0.5, 1, 1.5, 2, 3].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={speedMultiplier === spd}
                  onClick={() => setSpeedMultiplier(spd)}
                  className={`px-2 py-1 rounded text-[11px] font-mono neo-border-sm ${
                    speedMultiplier === spd
                      ? 'bg-[#F4A6C1] text-[#171717] font-black'
                      : 'bg-white dark:bg-[#1a1a1a]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div className="text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg bg-white dark:bg-[#1a1a1a] neo-border-sm">
              Step {stepIndex + 1} / {trace.steps.length}
            </div>
          </div>
        </div>
      )}

      {/* Main Split Lab Canvas: Code Line Highlighter + Visual Memory & Variables */}
      {currentStep && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Highlighted Source Code + Current Step Narrative */}
          <div className="lg:col-span-5 min-w-0 space-y-4">
            <div className="rounded-2xl bg-[#171717] text-gray-100 neo-border neo-shadow overflow-hidden">
              <div className="px-4 py-2.5 bg-[#212121] border-b border-[#333333] flex items-center justify-between text-xs font-bold">
                <span className="text-[#F4A6C1]">{activePreset.title}</span>
                <span className="px-2 py-0.5 rounded bg-[#2d2d2d] font-mono text-[10px] uppercase text-[#FFF0B3]">
                  {activePreset.language}
                </span>
              </div>

              <div className="p-3 font-mono text-xs overflow-x-auto space-y-0.5">
                {trace.codeLines.map((line, idx) => {
                  const lineNum = idx + 1;
                  const isActive = lineNum === currentStep.lineNumber;
                  return (
                    <div
                      key={lineNum}
                      aria-current={isActive ? 'step' : undefined}
                      className={`flex items-start gap-3 px-2 py-1 rounded transition-colors ${
                        isActive
                          ? 'bg-[#F4A6C1]/25 border-l-4 border-[#F4A6C1] text-white font-bold'
                          : 'text-gray-300'
                      }`}
                    >
                      <span className="w-5 text-right select-none text-gray-400 shrink-0">
                        {lineNum}
                      </span>
                      <span className="whitespace-pre">{line || ' '}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step Status & Plain-English Explanation */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-2" aria-live="polite">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Execution Narrative
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold neo-border-sm ${
                    currentStep.status === 'Complete'
                      ? 'bg-[#D8EEDC] text-emerald-950'
                      : currentStep.status === 'Swapping'
                      ? 'bg-[#F4A6C1] text-[#171717]'
                      : 'bg-[#FFF0B3] text-[#171717]'
                  }`}
                >
                  {currentStep.status}
                </span>
              </div>
              <p className="text-sm font-bold text-[#171717] dark:text-white leading-relaxed">
                {currentStep.explanation}
              </p>
              <input
                type="range"
                min={0}
                max={Math.max(0, trace.steps.length - 1)}
                value={stepIndex}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStepIndex(Number(e.target.value));
                }}
                aria-label="Execution step scrubber"
                className="w-full accent-[#F4A6C1]"
              />
            </div>
          </div>

          {/* RIGHT: Live Visual Memory, Variables, Call Stack & Stdout */}
          <div className="lg:col-span-7 min-w-0 space-y-4">
            {/* Array Visualizer */}
            {currentStep.arrayState && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    Array State: <span className="font-mono text-[#171717] dark:text-white">{currentStep.arrayState.name}</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-[#FFF0B3] text-[#171717]">Active/Compare</span>
                    <span className="px-2 py-0.5 rounded bg-[#F4A6C1] text-[#171717]">Swapped</span>
                    <span className="px-2 py-0.5 rounded bg-[#D8EEDC] text-[#171717]">Sorted/Found</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-2 sm:gap-2.5 pt-2">
                  {currentStep.arrayState.values.map((val, idx) => {
                    const isSwapped = currentStep.arrayState?.swappedIndices?.includes(idx);
                    const isCompared = currentStep.arrayState?.compareIndices?.includes(idx);
                    const isSorted = currentStep.arrayState?.sortedIndices?.includes(idx);
                    const isActive = currentStep.arrayState?.activeIndices.includes(idx);

                    let cellBg = 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white';
                    if (isSwapped) cellBg = 'bg-[#F4A6C1] text-[#171717] -translate-y-1';
                    else if (isSorted) cellBg = 'bg-[#D8EEDC] text-emerald-950';
                    else if (isCompared || isActive) cellBg = 'bg-[#FFF0B3] text-[#171717] -translate-y-0.5';

                    const pointersForCell = Object.entries(currentStep.arrayState?.pointers || {})
                      .filter(([, pIdx]) => pIdx === idx)
                      .map(([pName]) => pName);

                    return (
                      <div key={idx} className="flex flex-col items-center gap-1 min-w-[44px] sm:min-w-[52px]">
                        <div className="h-4 text-[10px] font-mono font-black text-rose-700 dark:text-[#F4A6C1]">
                          {pointersForCell.join(',')}
                        </div>
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl neo-border-sm flex items-center justify-center font-mono text-sm sm:text-base font-black transition-all shadow-[2px_2px_0px_0px_#171717] ${cellBg}`}
                        >
                          {val}
                        </div>
                        <span className="text-[10px] font-mono text-gray-600 dark:text-gray-400">[{idx}]</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stack LIFO Visualizer */}
            {currentStep.stackState && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Stack Container (LIFO — Top on Top)
                </h2>
                {currentStep.stackState.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#1a1a1a] neo-border-sm text-xs font-mono text-gray-600 dark:text-gray-400 text-center">
                    Stack is empty
                  </div>
                ) : (
                  <div className="flex flex-col-reverse gap-2 max-w-xs">
                    {currentStep.stackState.map((item, idx) => {
                      const isTop = idx === currentStep.stackState!.length - 1;
                      return (
                        <div
                          key={idx}
                          className={`px-4 py-2.5 rounded-xl neo-border-sm font-mono text-sm font-black flex items-center justify-between ${
                            isTop
                              ? 'bg-[#F4A6C1] text-[#171717]'
                              : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white'
                          }`}
                        >
                          <span>{item}</span>
                          {isTop && <span className="text-[10px] font-extrabold uppercase">← TOP</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Queue FIFO Visualizer */}
            {currentStep.queueState && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Queue Container (FIFO — Front → Back)
                </h2>
                {currentStep.queueState.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#FFF4E6]/60 dark:bg-[#1a1a1a] neo-border-sm text-xs font-mono text-gray-600 dark:text-gray-400 text-center">
                    Queue is empty
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {currentStep.queueState.map((item, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-1">
                        <span className="text-[10px] font-mono font-bold text-gray-600 dark:text-gray-400">
                          {idx === 0 ? 'FRONT' : idx === currentStep.queueState!.length - 1 ? 'BACK' : ''}
                        </span>
                        <div
                          className={`px-4 py-2.5 rounded-xl neo-border-sm font-mono text-sm font-black ${
                            idx === 0
                              ? 'bg-[#D8EEDC] text-[#171717]'
                              : 'bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white'
                          }`}
                        >
                          {item}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Recursion Call Stack */}
            {currentStep.callStack.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    Active Call Stack ({currentStep.callStack.length} Frames)
                  </h2>
                </div>
                <div className="flex flex-col-reverse gap-2">
                  {currentStep.callStack.map((frame, fIdx) => (
                    <div
                      key={fIdx}
                      className="p-3 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold"
                    >
                      <span className="break-all">
                        #{frame.depth} · {frame.fnName}
                      </span>
                      {frame.returnVal && (
                        <span className="px-2 py-0.5 rounded bg-[#D8EEDC] neo-border-sm">
                          returns {frame.returnVal}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Variables Watch Table & Console Output */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Live Variables
                </h2>
                <div className="space-y-1.5 font-mono text-xs">
                  {Object.entries(currentStep.variables).map(([name, val]) => {
                    const changed = currentStep.changedVars.includes(name);
                    return (
                      <div
                        key={name}
                        className={`px-3 py-2 rounded-lg neo-border-sm flex items-center justify-between ${
                          changed
                            ? 'bg-[#FFF0B3] text-[#171717] font-black'
                            : 'bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-[#171717] dark:text-gray-200'
                        }`}
                      >
                        <span>{name}</span>
                        <span>{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#171717] text-gray-100 neo-border neo-shadow space-y-2" aria-live="polite">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#D8EEDC]">
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Console Output (stdout)</span>
                </div>
                <pre className="p-3 rounded-xl bg-[#111111] border border-[#2d2d2d] font-mono text-xs text-emerald-300 min-h-[110px] whitespace-pre-wrap">
                  {currentStep.stdout || '(no output printed at this step)'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
