import type { RoomData } from '../data/rooms';
import { RoomImage } from './RoomImage';

interface RoomHubProps {
  rooms: RoomData[];
  completedIds: Set<string>;
  onSelectRoom: (roomId: RoomData['id']) => void;
}

export function RoomHub({ rooms, completedIds, onSelectRoom }: RoomHubProps) {
  return (
    <section
      aria-label="Room Selector Hub"
      className="flex-1 p-6 md:p-8 flex flex-col justify-center gap-6 overflow-y-auto"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {rooms.map((room) => {
          const done = room.spots.filter((s) => completedIds.has(s.id)).length;
          const total = room.spots.length;
          const pct = Math.round((done / total) * 100);
          const isAllClean = done === total;

          return (
            <article
              key={room.id}
              className="rounded-lg border-2 border-dark-outline-variant bg-dark-surface-container overflow-hidden flex flex-col justify-between h-full transition-colors duration-150 hover:border-dark-outline"
            >
              <div>
                <div className="relative h-48 overflow-hidden bg-dark-surface-container-lowest">
                  <RoomImage
                    src={isAllClean ? room.previewClean : room.previewMessy}
                    alt={`${room.name} (${isAllClean ? 'Clean' : 'Needs Cleaning'})`}
                    fallbackIcon={room.icon}
                    fallbackLabel={room.name}
                    className="w-full h-full object-cover transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full font-label text-xs font-semibold tabular-nums ${
                      isAllClean
                        ? 'bg-dark-primary text-dark-on-primary'
                        : 'bg-dark-surface-container-low/95 text-accent border border-dark-outline-variant/60'
                    }`}
                  >
                    {pct}% Clean
                  </span>
                </div>

                <div className="p-4 flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="material-symbols-outlined text-base text-dark-primary"
                      aria-hidden="true"
                    >
                      {room.icon}
                    </span>
                    <h2 className="font-headline text-[22px] leading-[26px] font-bold text-dark-on-surface">
                      {room.name}
                    </h2>
                  </div>
                  <p className="font-body text-sm leading-5 text-dark-on-surface-variant">
                    {room.desc}
                  </p>
                  <p className="font-label text-xs font-semibold text-dark-on-surface-variant mt-1 tabular-nums">
                    {done} / {total} Quests Completed
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  type="button"
                  onClick={() => onSelectRoom(room.id)}
                  className="w-full py-2 px-4 rounded border-2 border-dark-primary bg-dark-primary text-dark-on-primary font-body text-sm whitespace-nowrap hover:brightness-105 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary cursor-pointer"
                >
                  {isAllClean ? 'Revisit Clean Room' : `Clean ${room.name}`}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
