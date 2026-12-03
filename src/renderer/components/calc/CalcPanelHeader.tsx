/**
 * CalcPanelHeader - A Calc Pokémon panel's title row with its
 * "Copy Text" and "Save to Box" buttons (state in useCalcPanelExport).
 */

interface CalcPanelHeaderProps {
  title: string;
  hasSpecies: boolean;
  justCopied: boolean;
  isSaving: boolean;
  justSaved: boolean;
  onCopyText: () => void;
  onSaveSet: () => void;
}

const BUTTON_CLASS =
  'px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded transition-colors cursor-pointer bg-zinc-800 text-zinc-400 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed';

export default function CalcPanelHeader({
  title,
  hasSpecies,
  justCopied,
  isSaving,
  justSaved,
  onCopyText,
  onSaveSet,
}: CalcPanelHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wide">{title}</h3>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={onCopyText}
          disabled={!hasSpecies}
          title="Copy as Showdown text"
          className={BUTTON_CLASS}
        >
          {justCopied ? 'Copied!' : 'Copy Text'}
        </button>
        <button
          type="button"
          onClick={onSaveSet}
          disabled={!hasSpecies || isSaving}
          title="Save to Box"
          className={BUTTON_CLASS}
        >
          {justSaved ? 'Saved!' : isSaving ? 'Saving...' : 'Save to Box'}
        </button>
      </div>
    </div>
  );
}
