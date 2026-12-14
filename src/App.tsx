import { useCallback, useEffect, useMemo, useState } from 'react';
import { RoomGame3D } from './components/RoomGame3D';
import { RoomHub } from './components/RoomHub';
import {
  LEVEL_TITLES,
  ROOM_LIST,
  ROOMS,
  type ChoreSpot,
  type RoomId,
} from './data/rooms';
import { playChoreCompleteSound } from './utils/sound';

const STORAGE_KEY = 'home_quest_completed_spots_v2';

function loadSavedSpots(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item) => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read failures
  }
  return new Set();
}

export default function App() {
  const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
    loadSavedSpots(),
  );
  const [currentRoomId, setCurrentRoomId] = useState<RoomId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetEpoch, setResetEpoch] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(Array.from(completedIds)),
      );
    } catch {
      // Ignore storage write failures
    }
  }, [completedIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const { xp, coins, level, levelTitle } = useMemo(() => {
    let totalXp = 0;
    let totalCoins = 0;
    for (const room of ROOM_LIST) {
      for (const spot of room.spots) {
        if (completedIds.has(spot.id)) {
          totalXp += spot.xp;
          totalCoins += spot.coins;
        }
      }
    }
    const lvl = 1 + Math.floor(totalXp / 80);
    const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, lvl - 1)];
    return { xp: totalXp, coins: totalCoins, level: lvl, levelTitle: title };
  }, [completedIds]);

  const currentRoom = currentRoomId ? ROOMS[currentRoomId] : null;

  const handleOpenRoom = useCallback((roomId: RoomId) => {
    setCurrentRoomId(roomId);
    setConfirmReset(false);
  }, []);

  const handleBackToHub = useCallback(() => {
    setCurrentRoomId(null);
    setConfirmReset(false);
  }, []);

  const handleCompleteSpot = useCallback(
    (spot: ChoreSpot) => {
      if (!currentRoom) return;
      setCompletedIds((prev) => {
        if (prev.has(spot.id)) return prev;
        const next = new Set(prev);
        next.add(spot.id);
        const roomComplete = currentRoom.spots.every((s) => next.has(s.id));
        playChoreCompleteSound(roomComplete);
        setToastMessage(
          roomComplete
            ? `${currentRoom.name} Spotless! +${spot.xp} XP · +${spot.coins} Coins`
            : `${spot.title} Done! +${spot.xp} XP · +${spot.coins} Coins`,
        );
        return next;
      });
    },
    [currentRoom],
  );

  const handleResetProgress = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setCompletedIds(new Set());
    setResetEpoch((n) => n + 1);
    setConfirmReset(false);
    setToastMessage('Progress reset. All rooms are ready to clean again!');
  }, [confirmReset]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-dark-background p-2 sm:p-4">
      <main className="relative w-full max-w-[1264px] h-[calc(100vh-1rem)] sm:h-[784px] rounded-lg border-2 border-dark-outline-variant bg-dark-surface-container-low overflow-hidden flex flex-col shadow-2xl">
        {/* Top Header Bar */}
        <header className="px-4 md:px-6 py-3.5 bg-dark-surface-container border-b-2 border-dark-outline-variant flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            {currentRoom && (
              <button
                type="button"
                onClick={handleBackToHub}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded border-2 border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface hover:border-dark-primary font-body text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-base"
                  aria-hidden="true"
                >
                  arrow_back
                </span>
                <span>All Rooms</span>
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-headline text-2xl sm:text-[32px] sm:leading-[38px] font-bold tracking-[-0.25px] text-dark-on-surface truncate">
                {currentRoom
                  ? `HOME QUEST — ${currentRoom.name}`
                  : 'HOME QUEST — Choose a Room to Clean'}
              </h1>
              <p className="font-body text-sm leading-5 text-dark-on-surface-variant truncate">
                {currentRoom
                  ? 'Walk around 360°, equip tools [1–4], and clean every shelf, table, and floor yourself.'
                  : 'Enter the Kitchen, Bedroom, or Living Room in interactive 3D to explore and clean.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-1.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-xs font-semibold tabular-nums whitespace-nowrap">
              <span>
                Lv.{level} {levelTitle}
              </span>{' '}
              • <span>{xp} XP</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-dark-surface-container-highest border border-dark-outline-variant font-label text-xs font-semibold text-accent tabular-nums whitespace-nowrap">
              <span
                className="material-symbols-outlined text-base"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                monetization_on
              </span>
              <span>{coins} Coins</span>
            </div>
            {completedIds.size > 0 && (
              <button
                type="button"
                onClick={handleResetProgress}
                onBlur={() => setConfirmReset(false)}
                className={`px-3 py-1.5 rounded border font-body text-xs whitespace-nowrap transition-colors cursor-pointer ${
                  confirmReset
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline'
                }`}
              >
                {confirmReset ? 'Confirm Reset?' : 'Reset'}
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        {currentRoom ? (
          <RoomGame3D
            key={`${currentRoom.id}-${resetEpoch}`}
            room={currentRoom}
            completedIds={completedIds}
            onCompleteSpot={handleCompleteSpot}
          />
        ) : (
          <RoomHub
            rooms={ROOM_LIST}
            completedIds={completedIds}
            onSelectRoom={handleOpenRoom}
          />
        )}

        {/* Completion Reward Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-lg border-2 border-dark-primary bg-dark-surface-container-low text-dark-primary font-label text-xs font-semibold shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}
      </main>
    </div>
  );
}
