import React, { useEffect, useMemo, useRef, useState } from "react";
import { Music, Pause, Play, Settings2, SkipForward, Timer, Volume2 } from "lucide-react";

type Mode = "focus" | "shortBreak" | "longBreak";
type Theme = "dark" | "light" | "pastel";

type Wallpaper = {
  id: string;
  name: string;
  url: string;
};

type Track = {
  id: string;
  title: string;
  artist: string;
  url: string;
};

const modeLabels: Record<Mode, string> = {
  focus: "Focus",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

const themeClasses: Record<Theme, string> = {
  dark: "text-white",
  light: "text-slate-900",
  pastel: "text-slate-800",
};

const panelClasses: Record<Theme, string> = {
  dark: "bg-black/45 border-white/20",
  light: "bg-white/75 border-slate-300/80",
  pastel: "bg-pink-100/65 border-purple-300/70",
};

const buttonByTheme: Record<Theme, string> = {
  dark: "bg-indigo-500 hover:bg-indigo-400 text-white",
  light: "bg-indigo-600 hover:bg-indigo-500 text-white",
  pastel: "bg-fuchsia-500 hover:bg-fuchsia-400 text-white",
};

const API_BASE = "/api";

function App() {
  const [mode, setMode] = useState<Mode>("focus");
  const [isRunning, setIsRunning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(50 * 60);
  const [theme, setTheme] = useState<Theme>("dark");
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedWallpaper, setSelectedWallpaper] = useState("");
  const [selectedTrack, setSelectedTrack] = useState("");
  const [volume, setVolume] = useState(0.35);
  const [sessionsToday, setSessionsToday] = useState(0);
  const [customDurations, setCustomDurations] = useState({
    focus: 50,
    shortBreak: 5,
    longBreak: 15,
  });

  const [notice, setNotice] = useState("");
  const deadline = useRef(0);
  const touched = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const selectedTrackObj = useMemo(
    () => tracks.find((track) => track.id === selectedTrack),
    [tracks, selectedTrack]
  );

  const selectedWallpaperObj = useMemo(
    () => wallpapers.find((wall) => wall.id === selectedWallpaper),
    [selectedWallpaper, wallpapers]
  );

  useEffect(() => {
    const loadConfig = async () => {
      const [configRes, settingsRes] = await Promise.all([
        fetch(`${API_BASE}/config`),
        fetch(`${API_BASE}/settings`),
      ]);

      const config = await configRes.json();
      const settings = await settingsRes.json();

      if (touched.current) return;
      setWallpapers(config.wallpapers);
      setTracks(config.tracks);
      setTheme(settings.theme);
      setSelectedWallpaper(settings.wallpaperId);
      setSelectedTrack(settings.selectedTrackId);
      setVolume(settings.volume ?? 0.35);
      setCustomDurations(settings.customDurations);
      setRemainingSeconds((settings.customDurations.focus || 50) * 60);
    };

    loadConfig().catch(() => {
      // Keep UI usable even if backend is not available.
      setWallpapers([
        {
          id: "fallback",
          name: "Default",
          url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1920&q=80",
        },
      ]);
      setSelectedWallpaper("fallback");
    });
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const tick = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0) {
        window.clearInterval(tick);
        setIsRunning(false);
        if (mode === "focus") setSessionsToday(count => count + 1);
      }
    }, 250);

    return () => window.clearInterval(tick);
  }, [isRunning, mode]);

  useEffect(() => {
    if (!audioRef.current) {
      return;
    }
    audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (!audioRef.current || !selectedTrackObj?.url) {
      return;
    }
    audioRef.current.src = selectedTrackObj.url;
    audioRef.current.preload = "none";
  }, [selectedTrackObj]);

  const modeSeconds = useMemo(
    () => ({
      focus: customDurations.focus * 60,
      shortBreak: customDurations.shortBreak * 60,
      longBreak: customDurations.longBreak * 60,
    }),
    [customDurations]
  );

  const saveSettings = async (next: Partial<Record<string, unknown>>) => {
    try {
      const response = await fetch(`${API_BASE}/settings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
      });
      if (!response.ok) throw new Error();
      setNotice("");
    } catch {
      setNotice("Settings apply here, but could not be saved. Check the timer API.");
    }
  };

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setIsRunning(false);
    setRemainingSeconds(modeSeconds[nextMode]);
  };

  const formatted = `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(
    remainingSeconds % 60
  ).padStart(2, "0")}`;

  return (
    <main onClickCapture={() => { touched.current = true; }} onChangeCapture={() => { touched.current = true; }}
      className={`min-h-screen bg-cover bg-center transition-all duration-500 ${themeClasses[theme]}`}
      style={{ backgroundImage: `url(${selectedWallpaperObj?.url || ""})` }}
    >
      <div className="min-h-screen bg-black/40 backdrop-blur-[2px]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8">
          {notice && <p role="status">{notice}</p>}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className={`rounded-xl border px-4 py-2 text-sm ${panelClasses[theme]}`}>
              <span className="opacity-80">Sessions Today</span>
              <p className="text-3xl font-bold">{sessionsToday}</p>
            </div>
            <div className={`flex items-center gap-2 rounded-xl border p-2 ${panelClasses[theme]}`}>
              {(["dark", "light", "pastel"] as Theme[]).map((themeOpt) => (
                <button
                  key={themeOpt}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    theme === themeOpt
                      ? buttonByTheme[theme]
                      : "bg-transparent hover:bg-white/20 dark:hover:bg-black/20"
                  }`}
                  onClick={async () => {
                    setTheme(themeOpt);
                    await saveSettings({ theme: themeOpt });
                  }}
                >
                  {themeOpt[0].toUpperCase() + themeOpt.slice(1)}
                </button>
              ))}
            </div>
          </header>

          <section className={`mx-auto w-full max-w-3xl rounded-2xl border p-6 ${panelClasses[theme]}`}>
            <div className="mb-6 flex justify-center gap-2">
              {(Object.keys(modeLabels) as Mode[]).map((modeOption) => (
                <button
                  key={modeOption}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    mode === modeOption
                      ? buttonByTheme[theme]
                      : "bg-white/10 hover:bg-white/20 dark:bg-black/20 dark:hover:bg-black/30"
                  }`}
                  onClick={() => switchMode(modeOption)}
                >
                  {modeLabels[modeOption]}
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center gap-6">
              <div className="relative grid h-72 w-72 place-items-center rounded-full border-4 border-white/30 bg-black/25 text-7xl font-extrabold tracking-wide">
                {formatted}
              </div>
              <div className="flex items-center gap-3">
                <button
                  className={`flex items-center gap-2 rounded-xl px-8 py-3 text-lg font-semibold transition ${buttonByTheme[theme]}`}
                  onClick={() => {
                    if (!isRunning) {
                      const seconds = remainingSeconds || modeSeconds[mode];
                      setRemainingSeconds(seconds);
                      deadline.current = Date.now() + seconds * 1000;
                    }
                    setIsRunning(!isRunning);
                  }}
                >
                  {isRunning ? <Pause size={18} /> : <Play size={18} />}
                  {isRunning ? "Pause" : "Start"}
                </button>
                <button
                  className={`rounded-xl border p-3 transition ${panelClasses[theme]}`}
                  onClick={() => {
                    setIsRunning(false);
                    setRemainingSeconds(modeSeconds[mode]);
                  }}
                  title="Reset timer"
                >
                  <SkipForward size={18} />
                </button>
              </div>
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <div className={`rounded-2xl border p-4 ${panelClasses[theme]}`}>
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
                <Timer size={18} /> Custom Timer
              </h2>
              <div className="space-y-3">
                {(Object.keys(customDurations) as Mode[]).map((item) => (
                  <label key={item} className="block">
                    <span className="text-sm opacity-85">{modeLabels[item]} (minutes)</span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={customDurations[item]}
                      onChange={(event) => {
                        const next = Math.min(180, Math.max(1, Math.round(Number(event.target.value || 1))));
                        setCustomDurations((prev) => ({ ...prev, [item]: next }));
                      }}
                      onBlur={async () => {
                        if (!isRunning) setRemainingSeconds(modeSeconds[mode]);
                        await saveSettings({ customDurations });
                      }}
                      className="mt-1 w-full rounded-lg border border-white/30 bg-black/20 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border p-4 ${panelClasses[theme]}`}>
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
                <Settings2 size={18} /> Wallpaper
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {wallpapers.map((wallpaper) => (
                  <button
                    key={wallpaper.id}
                    className={`overflow-hidden rounded-lg border text-left transition ${
                      wallpaper.id === selectedWallpaper ? "ring-2 ring-indigo-400" : "border-white/30"
                    }`}
                    onClick={async () => {
                      setSelectedWallpaper(wallpaper.id);
                      await saveSettings({ wallpaperId: wallpaper.id });
                    }}
                  >
                    <div
                      className="h-16 w-full bg-cover bg-center"
                      style={{ backgroundImage: `url(${wallpaper.url})` }}
                    />
                    <p className="truncate px-2 py-1 text-xs">{wallpaper.name}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border p-4 ${panelClasses[theme]}`}>
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
                <Music size={18} /> Lofi Player
              </h2>
              <label className="mb-3 block text-sm">
                <span className="mb-1 block opacity-80">Track</span>
                <select
                  className="w-full rounded-lg border border-white/30 bg-black/20 px-3 py-2 text-sm"
                  value={selectedTrack}
                  onChange={async (event) => {
                    setSelectedTrack(event.target.value);
                    await saveSettings({ selectedTrackId: event.target.value });
                  }}
                >
                  {tracks.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.title} - {track.artist}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Volume2 size={16} />
                <input
                  className="w-full accent-indigo-400"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={async (event) => {
                    const nextVolume = Number(event.target.value);
                    setVolume(nextVolume);
                    await saveSettings({ volume: nextVolume });
                  }}
                />
              </label>
              <div className="mt-3 text-xs opacity-80">{selectedTrackObj?.title || "No track selected"}</div>
              <audio ref={audioRef} preload="none" controls loop className="w-full" />
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default App;
