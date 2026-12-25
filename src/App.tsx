import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloudFog,
  CloudRain,
  Moon,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GladeExplorerEngine } from './game/engine';
import type { ExplorerHudState, WeatherType, WorldId, WorldTimeOfDay } from './game/types';
import { WORLD_CATALOG, WORLD_ORDER } from './game/worldCatalog';

const INITIAL_WORLDS = WORLD_ORDER.map((id) => {
  const w = WORLD_CATALOG[id];
  return {
    slot: w.slot,
    id: w.id,
    name: w.name,
    accentColor: w.accentColor,
    timeLabel: w.timeLabel,
    weatherLabel: w.weatherLabel,
    imageUrl: w.imageUrl,
  };
});

const INITIAL_HUD: ExplorerHudState = {
  currentWorldId: 'cloudspire',
  currentSlot: 1,
  worldName: WORLD_CATALOG.cloudspire.name,
  timeLabel: WORLD_CATALOG.cloudspire.timeLabel,
  weatherLabel: WORLD_CATALOG.cloudspire.weatherLabel,
  weather: WORLD_CATALOG.cloudspire.weather,
  timeOfDay: WORLD_CATALOG.cloudspire.timeOfDay,
  accentColor: WORLD_CATALOG.cloudspire.accentColor,
  locationName: 'Bastion Terrace',
  headingDeg: 0,
  cardinal: 'N',
  muted: false,
  promptLabel: null,
  noticeText: '',
  transitionAlpha: 0,
  transitionLabel: null,
  transitionAccent: WORLD_CATALOG.cloudspire.accentColor,
  worlds: INITIAL_WORLDS,
};

function TimeIcon({ time }: { time: WorldTimeOfDay }) {
  if (time === 'dawn') return <Sunrise className="w-3.5 h-3.5" aria-hidden="true" />;
  if (time === 'golden') return <Sun className="w-3.5 h-3.5" aria-hidden="true" />;
  if (time === 'dusk') return <Sunset className="w-3.5 h-3.5" aria-hidden="true" />;
  if (time === 'night') return <Moon className="w-3.5 h-3.5" aria-hidden="true" />;
  return <Sun className="w-3.5 h-3.5" aria-hidden="true" />;
}

function WeatherIcon({ weather }: { weather: WeatherType }) {
  if (weather === 'rain') return <CloudRain className="w-3.5 h-3.5" aria-hidden="true" />;
  if (weather === 'snow') return <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />;
  if (weather === 'mist') return <CloudFog className="w-3.5 h-3.5" aria-hidden="true" />;
  if (weather === 'fireflies') return <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />;
  return <Sun className="w-3.5 h-3.5" aria-hidden="true" />;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GladeExplorerEngine | null>(null);
  const [hud, setHud] = useState<ExplorerHudState>(INITIAL_HUD);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new GladeExplorerEngine(mountRef.current, (state) => {
      setHud(state);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleWarp = useCallback((id: WorldId) => {
    engineRef.current?.warpToWorld(id);
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#181c26]">
      {/* Pure unobstructed 3D portal-hub world canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Smooth radial portal warp fade transition */}
      {hud.transitionAlpha > 0.01 && (
        <div
          className="fixed inset-0 z-20 pointer-events-none flex flex-col items-center justify-center transition-none"
          style={{
            opacity: hud.transitionAlpha,
            background: `radial-gradient(circle at center, ${hud.transitionAccent}33 0%, rgba(16,18,26,0.96) 72%)`,
          }}
        >
          {hud.transitionLabel && (
            <div className="font-display text-2xl md:text-3xl tracking-tight text-[#faf5ea] text-shadow-soft">
              {hud.transitionLabel}
            </div>
          )}
        </div>
      )}

      {/* Minimal HUD: current world name + time/weather badge + quick 6-portal indicator + mute */}
      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between px-4 py-4 sm:px-6 sm:py-5 md:px-7 md:py-6 box-border overflow-hidden">
        <div className="flex items-start justify-between gap-2.5 sm:gap-4 w-full min-w-0">
          {/* Top-left: Compass + World Name + Time/Weather badge */}
          <div
            className="flex items-center gap-2.5 sm:gap-3 text-[#faf4e8] rounded-full pl-2 pr-3.5 sm:pr-4 py-1.5 min-w-0 max-w-[58%] sm:max-w-none"
            style={{
              backgroundColor: 'rgba(20, 18, 26, 0.58)',
              border: '1px solid rgba(250, 244, 232, 0.16)',
            }}
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="shrink-0 sm:w-8 sm:h-8"
            >
              <circle
                cx="18"
                cy="18"
                r="15.5"
                stroke={hud.accentColor}
                strokeWidth="1.5"
                fill="rgba(16,14,22,0.5)"
              />
              <g transform={`rotate(${-hud.headingDeg} 18 18)`}>
                <path d="M18 6 L20.8 18 L18 15.8 L15.2 18 Z" fill="#f2bf66" />
                <path d="M18 30 L20.5 18 L18 20.2 L15.5 18 Z" fill="rgba(250,244,232,0.48)" />
              </g>
            </svg>
            <div className="leading-tight min-w-0">
              <div className="flex items-baseline gap-1.5 sm:gap-2 min-w-0">
                <span
                  className="font-display text-sm sm:text-base md:text-lg font-medium tracking-tight truncate"
                  data-testid="world-name"
                >
                  {hud.worldName}
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#faf4e8]/70 tabular-nums shrink-0">
                  {hud.cardinal}
                </span>
              </div>
              <div
                className="flex items-center gap-1.5 sm:gap-2 text-[9.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.12em] uppercase text-[#faf4e8]/85 mt-0.5 whitespace-nowrap overflow-hidden"
                data-testid="atmosphere-badge"
              >
                <span className="inline-flex items-center gap-1 shrink-0">
                  <TimeIcon time={hud.timeOfDay} />
                  {hud.timeLabel}
                </span>
                <span className="text-[#faf4e8]/40 shrink-0">·</span>
                <span className="inline-flex items-center gap-1 truncate">
                  <WeatherIcon weather={hud.weather} />
                  <span className="truncate">{hud.weatherLabel}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Top-right: Quick 6-Portal Map Indicator + Mute */}
          <div className="flex items-center gap-1.5 pr-0.5 pointer-events-auto shrink-0">
            <div
              className="flex items-center gap-0.5 sm:gap-1 rounded-full p-1 shrink-0"
              style={{
                backgroundColor: 'rgba(20, 18, 26, 0.62)',
                border: '1px solid rgba(250, 244, 232, 0.18)',
              }}
              role="group"
              aria-label="Portals"
            >
              {hud.worlds.map((w) => {
                const active = w.id === hud.currentWorldId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    tabIndex={-1}
                    title={`${w.slot} · ${w.name} (${w.timeLabel}, ${w.weatherLabel})`}
                    aria-label={`Enter portal ${w.slot}: ${w.name}`}
                    aria-pressed={active}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleWarp(w.id);
                    }}
                    className={`hud-btn h-6 w-6 sm:h-7 sm:w-7 rounded-full flex items-center justify-center text-[10.5px] sm:text-[11px] font-semibold tabular-nums cursor-pointer transition-transform shrink-0 ${
                      active ? 'text-[#181a22] scale-105' : 'text-[#faf4e8]/85 hover:text-[#faf4e8] hover:bg-[#faf4e8]/12'
                    }`}
                    style={active ? { backgroundColor: w.accentColor } : undefined}
                  >
                    {w.slot}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              className="hud-btn h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center text-[#faf4e8]/85 hover:text-[#faf4e8] cursor-pointer shrink-0"
              style={{
                backgroundColor: 'rgba(20, 18, 26, 0.62)',
                border: '1px solid rgba(250, 244, 232, 0.18)',
              }}
            >
              {hud.muted ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Transient whisper-soft proximity cue (portal / sheep / lantern) */}
        <div className="flex flex-col items-center gap-1 pb-1.5 px-2">
          {hud.promptLabel && (
            <div
              className="text-xs md:text-sm tracking-wide text-[#faf4e8] px-3.5 py-1.5 rounded-full text-center max-w-[92%]"
              style={{
                backgroundColor: 'rgba(20, 18, 26, 0.62)',
                border: '1px solid rgba(250, 244, 232, 0.16)',
              }}
              data-testid="prompt-label"
            >
              {hud.promptLabel}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
