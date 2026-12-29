import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cat,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Gamepad2,
  Heart,
  Home,
  Lock,
  MessageCircleHeart,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { runnerAudio } from './game/audio.js';
import { CAT_CHARACTERS, getCatById } from './game/cats.js';
import { loadProgress, saveProgress } from './game/messages.js';
import { RunnerEngine } from './game/runnerEngine.js';

const TOAST_STYLE = {
  love: 'bg-[#be123c]/95 border-[#ffe4ec] text-white',
  food: 'bg-[#0f766e]/95 border-[#ccfbf1] text-white',
  coin: 'bg-[#92400e]/95 border-[#fef08a] text-[#fffbeb]',
  secret: 'bg-[#7c2d12]/95 border-[#fde047] text-[#fef9c3]',
  mystery: 'bg-[#7c2d12]/95 border-[#fde047] text-[#fef9c3]',
  milestone: 'bg-[#3730a3]/95 border-[#e0e7ff] text-white',
  danger: 'bg-[#991b1b]/95 border-[#fecaca] text-white',
};

function ToggleRow({ icon: Icon, label, sublabel, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0f172a]/70 px-3.5 py-3 text-left transition active:scale-[0.98]"
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            active ? 'bg-[#14b8a6] text-white' : 'bg-[#334155] text-white/60'
          }`}
        >
          <Icon size={18} />
        </div>
        <div>
          <div className="text-sm font-bold text-white">{label}</div>
          {sublabel && <div className="text-[11px] font-medium text-white/60">{sublabel}</div>}
        </div>
      </div>
      <div
        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
          active ? 'bg-[#14b8a6]' : 'bg-[#334155]'
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
            active ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}

export default function App() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const progressRef = useRef(loadProgress());
  const heartSeqRef = useRef(0);
  const toastSeqRef = useRef(0);

  const [gameState, setGameState] = useState('menu'); // 'menu' | 'select' | 'settings' | 'playing' | 'paused' | 'caught' | 'gameover'
  const [hud, setHud] = useState({
    score: 0,
    distance: 0,
    coins: 0,
    hearts: 0,
    secrets: 0,
    danger: false,
  });

  const [bestScore, setBestScore] = useState(progressRef.current.bestScore);
  const [totalCoins, setTotalCoins] = useState(progressRef.current.totalCoins);
  const [muted, setMuted] = useState(progressRef.current.muted);
  const [musicEnabled, setMusicEnabled] = useState(progressRef.current.musicEnabled);
  const [showControls, setShowControls] = useState(progressRef.current.showControls);
  const [showZezeNotes, setShowZezeNotes] = useState(progressRef.current.showZezeNotes);

  const [selectedCat, setSelectedCat] = useState(progressRef.current.selectedCat);
  const [unlockedCats, setUnlockedCats] = useState(progressRef.current.unlockedCats);
  const [previewCatId, setPreviewCatId] = useState(progressRef.current.selectedCat);

  const [isNewBest, setIsNewBest] = useState(false);
  const [gameOverLine, setGameOverLine] = useState('Yah, ketangkep! Coba lagi, sayang.');
  const [toast, setToast] = useState(null);
  const [specialBanner, setSpecialBanner] = useState(null);
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [activeKeyBtn, setActiveKeyBtn] = useState('');

  const persist = useCallback((patch) => {
    progressRef.current = { ...progressRef.current, ...patch };
    saveProgress(progressRef.current);
  }, []);

  const pushToast = useCallback((text, kind = 'love') => {
    const id = (toastSeqRef.current += 1);
    setToast({ id, text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3150);
  }, []);

  const spawnFloatingHeartsOverlay = useCallback((count = 12) => {
    const batch = [];
    for (let i = 0; i < count; i += 1) {
      const id = (heartSeqRef.current += 1);
      batch.push({
        id,
        left: 16 + Math.random() * 68,
        bottom: 16 + Math.random() * 20,
        size: 18 + Math.random() * 18,
        drift: Math.round((Math.random() - 0.5) * 110),
        rot: Math.round((Math.random() - 0.5) * 36),
        dur: (1.05 + Math.random() * 0.65).toFixed(2),
      });
    }
    setFloatingHearts((prev) => [...prev, ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setFloatingHearts((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 1800);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return undefined;

    const engine = new RunnerEngine(
      mountRef.current,
      {
        onStateChange: (nextState) => {
          setGameState(nextState);
        },
        onHudUpdate: (data) => {
          setHud(data);
        },
        onToast: (text, kind) => {
          pushToast(text, kind);
        },
        onSpecialSurprise: (message) => {
          spawnFloatingHeartsOverlay(18);
          setSpecialBanner({ id: Date.now(), text: message });
          window.setTimeout(() => setSpecialBanner(null), 4200);
        },
        onGameOver: (summary) => {
          setGameOverLine(summary.line);
          const prevBest = progressRef.current.bestScore;
          const brokeBest = summary.score > prevBest;
          const nextBest = Math.max(prevBest, summary.score);
          const nextTotalCoins = progressRef.current.totalCoins + summary.coins;

          // Auto-unlock any cat whose best-score goal has been reached!
          const currentUnlocked = new Set(progressRef.current.unlockedCats);
          CAT_CHARACTERS.forEach((c) => {
            if (c.unlockBest > 0 && nextBest >= c.unlockBest) {
              currentUnlocked.add(c.id);
            }
          });
          const nextUnlocked = Array.from(currentUnlocked);

          persist({
            bestScore: nextBest,
            totalCoins: nextTotalCoins,
            unlockedCats: nextUnlocked,
          });
          setBestScore(nextBest);
          setTotalCoins(nextTotalCoins);
          setUnlockedCats(nextUnlocked);
          setIsNewBest(brokeBest);
          setHud((prev) => ({
            ...prev,
            score: summary.score,
            distance: summary.distance,
            coins: summary.coins,
            hearts: summary.hearts,
            secrets: summary.secrets || 0,
            danger: false,
          }));
          setGameState('gameover');
        },
      },
      {
        catId: progressRef.current.selectedCat,
        showZezeNotes: progressRef.current.showZezeNotes,
      },
    );

    engine.toggleMute(progressRef.current.muted);
    engine.setMusicEnabled(progressRef.current.musicEnabled);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [persist, pushToast, spawnFloatingHeartsOverlay]);

  const handleStart = () => {
    setIsNewBest(false);
    setToast(null);
    setSpecialBanner(null);
    engineRef.current?.setCat(selectedCat, false);
    engineRef.current?.start();
  };

  const handleRestart = () => {
    setIsNewBest(false);
    setToast(null);
    setSpecialBanner(null);
    engineRef.current?.setCat(selectedCat, false);
    engineRef.current?.restart();
  };

  const handleGoToMenu = () => {
    setToast(null);
    setSpecialBanner(null);
    setPreviewCatId(selectedCat);
    engineRef.current?.setCat(selectedCat, false);
    engineRef.current?.goToMenu();
  };

  const handleOpenSelectCat = () => {
    runnerAudio.unlock();
    runnerAudio.playSelectCat();
    setPreviewCatId(selectedCat);
    engineRef.current?.setCat(selectedCat, true);
    engineRef.current?.setMode('select');
  };

  const handleOpenSettings = () => {
    runnerAudio.unlock();
    runnerAudio.playSelectCat();
    engineRef.current?.setMode('settings');
  };

  const handlePreviewCat = (catId) => {
    runnerAudio.unlock();
    runnerAudio.playSelectCat();
    setPreviewCatId(catId);
    engineRef.current?.setCat(catId, true);
  };

  const handleUnlockCat = (cat) => {
    if (unlockedCats.includes(cat.id)) return;
    const canUnlockByBest = cat.unlockBest > 0 && bestScore >= cat.unlockBest;
    const canUnlockByCoins = totalCoins >= cat.unlockCoins;
    if (!canUnlockByBest && !canUnlockByCoins) {
      pushToast(`Butuh ${cat.unlockCoins} koin atau skor ${cat.unlockBest}`, 'coin');
      return;
    }

    const nextCoins = canUnlockByBest ? totalCoins : totalCoins - cat.unlockCoins;
    const nextUnlocked = Array.from(new Set([...unlockedCats, cat.id]));
    persist({
      totalCoins: nextCoins,
      unlockedCats: nextUnlocked,
      selectedCat: cat.id,
    });
    setTotalCoins(nextCoins);
    setUnlockedCats(nextUnlocked);
    setSelectedCat(cat.id);
    runnerAudio.playUnlock();
    spawnFloatingHeartsOverlay(10);
    pushToast(`${cat.name} berhasil dibuka!`, 'milestone');
    engineRef.current?.setCat(cat.id, true);
  };

  const handleChooseCat = () => {
    if (!unlockedCats.includes(previewCatId)) return;
    persist({ selectedCat: previewCatId });
    setSelectedCat(previewCatId);
    runnerAudio.playSelectCat();
    engineRef.current?.setCat(previewCatId, true);
    const chosen = getCatById(previewCatId);
    pushToast(`${chosen.name} siap lari!`, 'milestone');
  };

  const handlePlayFromSelect = () => {
    const targetId = unlockedCats.includes(previewCatId) ? previewCatId : selectedCat;
    persist({ selectedCat: targetId });
    setSelectedCat(targetId);
    setIsNewBest(false);
    setToast(null);
    setSpecialBanner(null);
    engineRef.current?.setCat(targetId, false);
    engineRef.current?.start();
  };

  const handlePauseToggle = () => {
    if (gameState === 'playing') engineRef.current?.pause();
    else if (gameState === 'paused') engineRef.current?.resume();
  };

  const handleMuteToggle = () => {
    setMuted((prev) => {
      const next = !prev;
      persist({ muted: next });
      engineRef.current?.toggleMute(next);
      return next;
    });
  };

  const handleMusicToggle = () => {
    setMusicEnabled((prev) => {
      const next = !prev;
      persist({ musicEnabled: next });
      engineRef.current?.setMusicEnabled(next);
      return next;
    });
  };

  const handleControlsToggle = () => {
    setShowControls((prev) => {
      const next = !prev;
      persist({ showControls: next });
      return next;
    });
  };

  const handleZezeNotesToggle = () => {
    setShowZezeNotes((prev) => {
      const next = !prev;
      persist({ showZezeNotes: next });
      engineRef.current?.setShowZezeNotes(next);
      return next;
    });
  };

  const handleLove = (e) => {
    e.stopPropagation();
    spawnFloatingHeartsOverlay(12);
    engineRef.current?.triggerLoveBurst();
  };

  const flashButton = (id) => {
    setActiveKeyBtn(id);
    window.setTimeout(() => setActiveKeyBtn((cur) => (cur === id ? '' : cur)), 130);
  };

  const handleControl = (action) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    flashButton(action);
    if (action === 'left') engineRef.current?.moveLeft();
    else if (action === 'right') engineRef.current?.moveRight();
    else if (action === 'jump') engineRef.current?.jump();
    else if (action === 'slide') engineRef.current?.slide();
  };

  const previewCat = getCatById(previewCatId);
  const previewUnlocked = unlockedCats.includes(previewCat.id);
  const previewIsSelected = selectedCat === previewCat.id;
  const canAffordPreview =
    totalCoins >= previewCat.unlockCoins ||
    (previewCat.unlockBest > 0 && bestScore >= previewCat.unlockBest);

  const activeCatObj = getCatById(selectedCat);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#172033]">
      {/* Isolated full-viewport 3D WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Danger vignette when enemy chaser closes in */}
      {gameState === 'playing' && hud.danger && (
        <div className="danger-vignette absolute inset-0 z-10" />
      )}

      {/* Floating 2D hearts overlay */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {floatingHearts.map((h) => (
          <div
            key={h.id}
            className="heart-burst-item"
            style={{
              left: `${h.left}%`,
              bottom: `${h.bottom}%`,
              '--drift': `${h.drift}px`,
              '--rot': `${h.rot}deg`,
              '--dur': `${h.dur}s`,
            }}
          >
            <Heart
              size={h.size}
              className="fill-[#fb7185] text-[#ffe4ec] drop-shadow-[0_3px_6px_rgba(225,29,72,0.5)]"
            />
          </div>
        ))}
      </div>

      {/* Special 250m Surprise Banner */}
      {specialBanner && (
        <div
          key={specialBanner.id}
          className="surprise-enter pointer-events-none fixed left-1/2 top-[88px] z-50 w-[90%] max-w-sm rounded-3xl border-2 border-[#fef08a] bg-gradient-to-r from-[#be123c]/95 via-[#d97706]/95 to-[#be123c]/95 px-4 py-3 text-center shadow-2xl"
        >
          <div className="font-display flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest text-[#fef08a]">
            <Sparkles size={14} />
            KEJUTAN SPESIAL +250
            <Sparkles size={14} />
          </div>
          <p className="mt-1 text-sm font-bold leading-snug text-white">{specialBanner.text}</p>
        </div>
      )}

      {/* Compact Zeze message note box */}
      {toast && !specialBanner && (
        <div
          key={toast.id}
          className={`toast-zeze pointer-events-none fixed left-1/2 top-[76px] z-40 max-w-[86vw] rounded-2xl border-2 px-3.5 py-2 text-center shadow-xl sm:top-[84px] ${
            TOAST_STYLE[toast.kind] || TOAST_STYLE.love
          }`}
        >
          {toast.kind !== 'danger' && (
            <div className="mb-0.5 flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-white/85">
              <MessageCircleHeart size={11} />
              <span>Zeze</span>
            </div>
          )}
          <div className="text-xs font-bold leading-snug sm:text-sm">{toast.text}</div>
        </div>
      )}

      {/* ===================== MAIN MENU ===================== */}
      {gameState === 'menu' && (
        <div className="screen-enter pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 safe-top safe-bottom sm:px-6">
          {/* Top utility bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="hud-chip flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-bold text-[#fef08a] sm:text-sm">
                <Trophy size={15} className="text-[#facc15]" />
                <span>{bestScore.toLocaleString('id-ID')}</span>
              </div>
              <div className="hud-chip flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-bold text-[#fde047] sm:text-sm">
                <Coins size={15} className="text-[#facc15]" />
                <span>{totalCoins.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleLove}
                aria-label="Kirim hati"
                className="btn-love btn-game flex h-10 w-10 items-center justify-center rounded-2xl text-white"
              >
                <Heart size={18} className="fill-white" />
              </button>
              <button
                type="button"
                onClick={handleMuteToggle}
                aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
                className="hud-chip btn-game flex h-10 w-10 items-center justify-center rounded-2xl text-white"
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            </div>
          </div>

          {/* Logo & Title positioned cleanly above cat */}
          <div className="flex flex-col items-center pt-1 text-center">
            <span className="font-display mb-1 inline-block rounded-full border-2 border-[#ffe4ec] bg-[#e11d48]/95 px-3.5 py-0.5 text-[11px] font-bold tracking-widest text-white shadow-md">
              ZEZE EDITION
            </span>
            <h1 className="font-display title-shadow text-5xl font-bold leading-none tracking-tight text-white sm:text-6xl">
              CAT &amp; RUN
            </h1>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#121c30]/72 px-3 py-0.5 text-[11px] font-bold text-white/95">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/70"
                style={{ backgroundColor: activeCatObj.swatch }}
              />
              <span>{activeCatObj.name}</span>
            </div>
          </div>

          {/* Bottom actions */}
          <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-2.5 pb-2">
            <button
              type="button"
              onClick={handleStart}
              className="pointer-events-auto btn-primary-play btn-game font-display flex w-full items-center justify-center gap-2.5 rounded-3xl py-3.5 text-2xl font-bold tracking-wide text-white"
            >
              <Play size={26} className="fill-white" />
              PLAY
            </button>

            <div className="pointer-events-auto grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleOpenSelectCat}
                className="btn-secondary-teal btn-game font-display flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-sm font-bold text-white"
              >
                <Cat size={18} />
                PILIH KUCING
              </button>
              <button
                type="button"
                onClick={handleOpenSettings}
                className="btn-menu-dark btn-game font-display flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-sm font-bold text-white"
              >
                <Settings size={18} />
                PENGATURAN
              </button>
            </div>

            <p className="hud-text-shadow pt-0.5 text-[11px] font-semibold text-white/90">
              Swipe / Panah • Hindari rintangan • Kumpulkan kejutan Zeze
            </p>
          </div>
        </div>
      )}

      {/* ===================== PILIH KUCING ===================== */}
      {gameState === 'select' && (
        <div className="screen-enter pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 safe-top safe-bottom">
          {/* Top header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleGoToMenu}
              className="pointer-events-auto hud-chip btn-game flex h-11 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-bold text-white"
            >
              <ArrowLeft size={18} />
              <span>KEMBALI</span>
            </button>

            <div className="hud-chip flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold text-[#fde047]">
              <Coins size={15} className="text-[#facc15]" />
              <span>{totalCoins.toLocaleString('id-ID')}</span>
            </div>
          </div>

          {/* Center label hint (live 3D rotating cat is right here!) */}
          <div className="mb-auto mt-2 text-center">
            <h2 className="font-display title-shadow text-3xl font-bold text-white">
              PILIH KUCING
            </h2>
            <p className="hud-text-shadow text-[11px] font-semibold text-white/90">
              Geser kucing di atas untuk memutar preview 3D
            </p>
          </div>

          {/* Bottom character card + 6-cat strip + buttons */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col gap-2.5 pb-1">
            {/* Selected preview info card */}
            <div className="hud-chip rounded-3xl p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-white">{previewCat.name}</h3>
                    <span className="rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#7dd3fc]">
                      {previewCat.title}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-white/75">{previewCat.desc}</p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-extrabold ${
                    previewIsSelected
                      ? 'border-[#5eead4] bg-[#0f766e] text-[#ccfbf1]'
                      : previewUnlocked
                        ? 'border-white/25 bg-[#334155] text-white'
                        : 'border-[#fbbf24]/60 bg-[#78350f] text-[#fef08a]'
                  }`}
                >
                  {previewIsSelected ? (
                    <>
                      <Check size={12} /> DIPILIH
                    </>
                  ) : previewUnlocked ? (
                    'TERBUKA'
                  ) : (
                    <>
                      <Lock size={11} /> TERKUNCI
                    </>
                  )}
                </span>
              </div>

              {/* 6-cat selection strip */}
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                {CAT_CHARACTERS.map((cat) => {
                  const unlocked = unlockedCats.includes(cat.id);
                  const active = previewCatId === cat.id;
                  const equipped = selectedCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handlePreviewCat(cat.id)}
                      className={`relative flex min-w-[74px] flex-col items-center gap-1 rounded-2xl border-2 px-2 py-2 transition ${
                        active
                          ? 'scale-[1.03] border-[#facc15] bg-[#1e293b]'
                          : 'border-white/15 bg-[#0f172a]/70 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div
                        className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/80 shadow-inner"
                        style={{ backgroundColor: cat.swatch }}
                      >
                        <Cat
                          size={18}
                          className={cat.id === 'putih' || cat.id === 'belang' ? 'text-[#334155]' : 'text-white'}
                        />
                        {!unlocked && (
                          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0f172a] text-[#facc15] ring-1 ring-[#facc15]">
                            <Lock size={9} />
                          </span>
                        )}
                        {equipped && unlocked && (
                          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#14b8a6] text-white ring-1 ring-white">
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className="max-w-[66px] truncate text-[10px] font-bold text-white">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action buttons */}
              <div className="mt-3 flex gap-2">
                {previewUnlocked ? (
                  <button
                    type="button"
                    onClick={handleChooseCat}
                    disabled={previewIsSelected}
                    className={`btn-game font-display flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-bold ${
                      previewIsSelected
                        ? 'border-2 border-[#5eead4]/60 bg-[#0f766e]/70 text-[#ccfbf1]'
                        : 'btn-secondary-teal text-white'
                    }`}
                  >
                    <Check size={17} />
                    {previewIsSelected ? 'DIPILIH' : 'PILIH'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUnlockCat(previewCat)}
                    className={`btn-game font-display flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-2 py-2.5 text-sm font-bold ${
                      canAffordPreview
                        ? 'border-[#fef08a] bg-[#d97706] text-white'
                        : 'border-white/20 bg-[#334155] text-white/75'
                    }`}
                  >
                    {canAffordPreview ? <Unlock size={16} /> : <Lock size={15} />}
                    {bestScore >= previewCat.unlockBest && previewCat.unlockBest > 0
                      ? 'BUKA GRATIS'
                      : `BUKA (${previewCat.unlockCoins} Koin)`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePlayFromSelect}
                  className="btn-primary-play btn-game font-display flex flex-[1.2] items-center justify-center gap-1.5 rounded-2xl py-2.5 text-base font-bold text-white"
                >
                  <Play size={18} className="fill-white" />
                  LANJUT BERMAIN
                </button>
              </div>
              {!previewUnlocked && (
                <p className="mt-2 text-center text-[10px] font-semibold text-[#fde68a]">
                  Syarat buka: kumpulkan {previewCat.unlockCoins} koin atau capai skor{' '}
                  {previewCat.unlockBest}.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== PENGATURAN ===================== */}
      {gameState === 'settings' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f172a]/70 px-5">
          <div className="modal-enter hud-chip flex w-full max-w-sm flex-col gap-3 rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings size={22} className="text-[#facc15]" />
                <h2 className="font-display text-2xl font-bold text-white">PENGATURAN</h2>
              </div>
              <button
                type="button"
                onClick={handleGoToMenu}
                aria-label="Kembali ke menu utama"
                className="btn-game flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#334155] text-white"
              >
                <ArrowLeft size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <ToggleRow
                icon={muted ? VolumeX : Volume2}
                label="Efek Suara (SFX)"
                sublabel="Lompat, koin, rintangan & kejutan"
                active={!muted}
                onClick={handleMuteToggle}
              />
              <ToggleRow
                icon={Music}
                label="Musik Latar"
                sublabel="Irama seru saat berlari"
                active={musicEnabled && !muted}
                onClick={handleMusicToggle}
              />
              <ToggleRow
                icon={Gamepad2}
                label="Tombol Kontrol Layar"
                sublabel="LEFT / RIGHT / JUMP / SLIDE"
                active={showControls}
                onClick={handleControlsToggle}
              />
              <ToggleRow
                icon={MessageCircleHeart}
                label="Pesan dari Zeze"
                sublabel="Pesan lucu & kejutan selama lari"
                active={showZezeNotes}
                onClick={handleZezeNotesToggle}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/60 px-3 py-2 text-center">
                <div className="text-[10px] font-bold uppercase text-white/60">Best Score</div>
                <div className="font-display text-lg font-bold text-[#facc15]">
                  {bestScore.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/60 px-3 py-2 text-center">
                <div className="text-[10px] font-bold uppercase text-white/60">Total Koin</div>
                <div className="font-display text-lg font-bold text-[#fde047]">
                  {totalCoins.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoToMenu}
              className="btn-secondary-teal btn-game font-display mt-1 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-base font-bold text-white"
            >
              <Home size={18} />
              MENU UTAMA
            </button>
          </div>
        </div>
      )}

      {/* ===================== ACTIVE GAMEPLAY HUD ===================== */}
      {(gameState === 'playing' || gameState === 'caught') && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-3 safe-top safe-bottom sm:px-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1.5">
              <div className="hud-chip flex items-baseline gap-2.5 rounded-2xl px-3.5 py-1.5">
                <span className="font-display text-xl font-bold leading-none text-white sm:text-2xl">
                  {hud.score.toLocaleString('id-ID')}
                </span>
                <span className="text-xs font-extrabold text-[#7dd3fc] sm:text-sm">
                  {hud.distance}m
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="hud-chip flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold text-[#fde047]">
                  <Coins size={14} className="text-[#facc15]" />
                  <span>{hud.coins}</span>
                </div>
                {hud.hearts > 0 && (
                  <div className="hud-chip flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold text-[#fda4af]">
                    <Heart size={13} className="fill-[#fb7185] text-[#fb7185]" />
                    <span>{hud.hearts}</span>
                  </div>
                )}
                {hud.secrets > 0 && (
                  <div className="hud-chip flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold text-[#fef08a]">
                    <Sparkles size={13} className="text-[#fde047]" />
                    <span>{hud.secrets}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={handleLove}
                className="btn-love btn-game font-display flex h-11 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-bold text-white"
              >
                <Heart size={16} className="fill-white" />
                <span>LOVE</span>
              </button>
              <button
                type="button"
                onClick={handleMuteToggle}
                aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
                className="hud-chip btn-game flex h-11 w-11 items-center justify-center rounded-2xl text-white"
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button
                type="button"
                onClick={handlePauseToggle}
                aria-label="Jeda game"
                className="hud-chip btn-game flex h-11 w-11 items-center justify-center rounded-2xl text-white"
              >
                <Pause size={18} className="fill-white" />
              </button>
            </div>
          </div>

          {gameState === 'playing' && showControls && (
            <div className="pointer-events-auto mx-auto flex w-full max-w-md items-end justify-between gap-2 pb-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onPointerDown={handleControl('left')}
                  aria-label="Geser kiri"
                  className={`btn-touch btn-game flex h-14 w-16 flex-col items-center justify-center rounded-2xl text-[10px] font-extrabold text-white ${
                    activeKeyBtn === 'left' ? 'btn-touch-active' : ''
                  }`}
                >
                  <ChevronLeft size={24} strokeWidth={3} />
                  <span>LEFT</span>
                </button>
                <button
                  type="button"
                  onPointerDown={handleControl('right')}
                  aria-label="Geser kanan"
                  className={`btn-touch btn-game flex h-14 w-16 flex-col items-center justify-center rounded-2xl text-[10px] font-extrabold text-white ${
                    activeKeyBtn === 'right' ? 'btn-touch-active' : ''
                  }`}
                >
                  <ChevronRight size={24} strokeWidth={3} />
                  <span>RIGHT</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onPointerDown={handleControl('slide')}
                  aria-label="Menunduk atau meluncur"
                  className={`btn-touch btn-game flex h-14 w-16 flex-col items-center justify-center rounded-2xl text-[10px] font-extrabold text-white ${
                    activeKeyBtn === 'slide' ? 'btn-touch-active' : ''
                  }`}
                >
                  <ChevronDown size={24} strokeWidth={3} />
                  <span>SLIDE</span>
                </button>
                <button
                  type="button"
                  onPointerDown={handleControl('jump')}
                  aria-label="Lompat"
                  className={`btn-touch btn-game flex h-14 w-16 flex-col items-center justify-center rounded-2xl text-[10px] font-extrabold text-white ${
                    activeKeyBtn === 'jump' ? 'btn-touch-active' : ''
                  }`}
                >
                  <ChevronUp size={24} strokeWidth={3} />
                  <span>JUMP</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== PAUSE MODAL ===================== */}
      {gameState === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f172a]/72 px-6">
          <div className="modal-enter hud-chip flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl p-6 text-center">
            <h2 className="font-display text-3xl font-bold text-white">PAUSED</h2>
            <p className="text-sm font-semibold text-white/75">
              Skor {hud.score.toLocaleString('id-ID')} • {hud.distance}m
            </p>
            <div className="flex w-full flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="btn-primary-play btn-game font-display flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-lg font-bold text-white"
              >
                <Play size={20} className="fill-white" />
                LANJUTKAN
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="btn-game flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-white/25 bg-[#334155] py-3 text-base font-bold text-white"
              >
                <RotateCcw size={18} />
                RESTART
              </button>
              <button
                type="button"
                onClick={handleGoToMenu}
                className="btn-secondary-teal btn-game font-display flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-base font-bold text-white"
              >
                <Home size={18} />
                MENU UTAMA
              </button>
              <button
                type="button"
                onClick={handleMuteToggle}
                className="btn-game flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#1e293b] py-2 text-xs font-bold text-white/90"
              >
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {muted ? 'Suara: Mati' : 'Suara: Nyala'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== GAME OVER MODAL ===================== */}
      {gameState === 'gameover' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f172a]/76 px-6">
          <div className="modal-enter hud-chip flex w-full max-w-sm flex-col items-center gap-3.5 rounded-3xl p-6 text-center">
            {isNewBest && (
              <span className="font-display rounded-full border-2 border-[#fef08a] bg-[#d97706] px-3 py-0.5 text-xs font-bold tracking-wider text-white">
                NEW BEST SCORE!
              </span>
            )}
            <h2 className="font-display text-3xl font-bold text-white">GAME OVER</h2>
            <p className="text-sm font-bold text-[#fda4af] sm:text-base">{gameOverLine}</p>

            <div className="grid w-full grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/65 px-3 py-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  Skor
                </div>
                <div className="font-display text-2xl font-bold text-white">
                  {hud.score.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/65 px-3 py-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#fde047]/80">
                  Best
                </div>
                <div className="font-display text-2xl font-bold text-[#facc15]">
                  {bestScore.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/65 px-3 py-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  Jarak
                </div>
                <div className="font-display text-lg font-bold text-[#7dd3fc]">
                  {hud.distance}m
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-[#0f172a]/65 px-3 py-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  Koin Run
                </div>
                <div className="font-display text-lg font-bold text-[#fde047]">
                  +{hud.coins}
                </div>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2.5 pt-1">
              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={handleLove}
                  className="btn-love btn-game flex h-12 w-14 shrink-0 items-center justify-center rounded-2xl text-white"
                  aria-label="Love burst"
                >
                  <Heart size={20} className="fill-white" />
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn-primary-play btn-game font-display flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-lg font-bold text-white"
                >
                  <RotateCcw size={19} strokeWidth={2.8} />
                  RESTART
                </button>
              </div>
              <button
                type="button"
                onClick={handleGoToMenu}
                className="btn-secondary-teal btn-game font-display flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-base font-bold text-white"
              >
                <Home size={18} />
                MENU UTAMA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
