"use client";

import { PlayerMark } from "@/components/board/PlayerMark";
import { IconButton } from "@/components/ui/IconButton";
import { WinTypeSelect, WinnerSelect } from "@/components/ui/Segmented";
import { TrashIcon } from "@/components/ui/icons";
import { formatClock } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { isTimeLoss, type PlayerSlug, type WinType } from "@/lib/scoring";

export type EditableGame = {
  winner: PlayerSlug;
  winType: WinType;
  timedOut?: boolean;
  nivTimeUsedSec?: number | null;
  giladTimeUsedSec?: number | null;
};

function withWinType(game: EditableGame, winType: WinType): EditableGame {
  return { ...game, winType, timedOut: isTimeLoss(winType) };
}

/** One editable game: winner, win type, delete. Shared by the log builder and the session editor. */
export function GameRow({
  index,
  game,
  busy,
  onChange,
  onRemove,
}: {
  index: number;
  game: EditableGame;
  busy?: boolean;
  onChange: (next: EditableGame) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const hasTime = game.nivTimeUsedSec != null || game.giladTimeUsedSec != null;
  return (
    <li className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--color-ink)]">{t.gameRow.game(index + 1)}</span>
        <IconButton label={t.gameRow.deleteGame(index + 1)} tone="danger" disabled={busy} onClick={onRemove}>
          <TrashIcon width={20} height={20} />
        </IconButton>
      </div>
      <div className="mt-2 space-y-2">
        <WinnerSelect value={game.winner} onChange={(winner) => onChange({ ...game, winner })} />
        <WinTypeSelect value={game.winType} onChange={(winType) => onChange(withWinType(game, winType))} />
      </div>
      {hasTime ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-[var(--color-ink-muted)]" dir="ltr">
          <PlayerMark player="niv" label={`${t.players.niv} ${formatClock(game.nivTimeUsedSec ?? 0)}`} size={16} />
          <PlayerMark player="gilad" label={`${t.players.gilad} ${formatClock(game.giladTimeUsedSec ?? 0)}`} size={16} />
        </p>
      ) : null}
    </li>
  );
}
