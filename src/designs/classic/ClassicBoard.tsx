import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Character } from '../../types';
import Header from '../../components/Header';
import Toolbar from '../../components/Toolbar';
import RankingTable from '../../components/RankingTable';
import DetailPanel from '../../components/DetailPanel';
import MethodologyModal from '../../components/MethodologyModal';
import Footer from '../../components/Footer';
import { useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { useTheme } from '../../lib/theme';

/** The board as it shipped before the redesign, kept for comparison. */
const ClassicBoard: React.FC = () => {
  const { t, language, setLanguage } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const board = useBoard();
  const [selected, setSelected] = useState<Character | null>(null);
  const [isMethodologyOpen, setMethodologyOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-paper-light text-ink-light dark:bg-paper-dark dark:text-ink-dark">
      <Header
        searchQuery={board.searchQuery}
        onSearchChange={board.setSearchQuery}
        onResetFilters={board.clearFilters}
        theme={theme}
        onToggleTheme={toggleTheme}
        language={language}
        onLanguageChange={setLanguage}
      />

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4">
        {/* The panel column only exists once something is selected; reserving it
            permanently squeezed the ranking into two thirds of the page and
            truncated most of the names. */}
        <div
          className={`grid lg:gap-8 ${selected ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : 'grid-cols-1'}`}
        >
          <div className="min-w-0">
            <div className="pt-8 pb-2">
              <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">
                {t('boardTitle')}
              </h1>
              <p className="mt-1 text-muted-light dark:text-muted-dark">{t('boardSubtitle')}</p>
            </div>

            {board.isError && (
              <div className="my-4 flex items-start gap-3 rounded-lg border border-falling/30 bg-falling/5 px-4 py-3">
                <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0 text-falling" aria-hidden />
                <div className="flex-1">
                  <p className="text-sm font-bold">{t('apiDownTitle')}</p>
                  <p className="text-sm text-muted-light dark:text-muted-dark">{t('apiDownBody')}</p>
                </div>
                <button
                  type="button"
                  onClick={board.refetch}
                  disabled={board.isFetching}
                  className="shrink-0 text-sm font-bold hover:underline disabled:opacity-50"
                >
                  {board.isFetching ? t('retrying') : t('retry')}
                </button>
              </div>
            )}

            {/* Sticky only from sm up: on phones the header wraps to two rows,
                so a fixed top offset would leave a gap or overlap. */}
            <div className="sm:sticky sm:top-16 z-20 bg-paper-light/85 dark:bg-paper-dark/85 backdrop-blur">
              <Toolbar
                filterType={board.filterType}
                onFilterChange={board.setFilterType}
                timePeriod={board.timePeriod}
                onTimePeriodChange={board.setTimePeriod}
                minScore={board.minScore}
                maxScore={board.maxScore}
                onScoreRangeChange={board.setScoreRange}
                onExportCsv={board.exportCsv}
                hasFilters={board.hasFilters}
                onClearFilters={board.clearFilters}
                resultCount={board.filtered.length}
              />
            </div>

            <RankingTable
              characters={board.filtered}
              scoreFor={board.scoreFor}
              selectedId={selected?.id ?? null}
              onSelect={(character) =>
                setSelected((current) => (current?.id === character.id ? null : character))
              }
              isLoading={board.isLoading}
              onClearFilters={board.clearFilters}
            />
          </div>

          {/* On wide screens the panel is a column beside the board; below that
              it overlays, so the ranking never has to shrink to make room. */}
          {selected && (
            <DetailPanel
              character={selected}
              onClose={() => setSelected(null)}
              timePeriod={board.timePeriod}
            />
          )}
        </div>
      </main>

      <Footer
        onOpenMethodology={() => setMethodologyOpen(true)}
        updatedAt={board.metadata?.updated_at}
      />

      {isMethodologyOpen && (
        <MethodologyModal
          onClose={() => setMethodologyOpen(false)}
          weights={board.metadata?.weights}
        />
      )}
    </div>
  );
};

export default ClassicBoard;
