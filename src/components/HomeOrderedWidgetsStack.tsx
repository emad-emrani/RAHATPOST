import React, { useEffect, useMemo, useState } from 'react';
import {
  loadRahatDashboardState,
  subscribeRahatAppearance,
  type HomeBlockOrderItem,
} from '../data/rahatAppearanceEngine';
import { BusesHomeWidget } from './BusesHomeWidget';
import { SectionsMenuBar } from './SectionsMenuBar';
import { MatchesHomeWidget } from './MatchesHomeWidget';
import { DirectoryLogoGrid } from './DirectoryLogoGrid';

export interface HomeOrderedWidgetsStackProps {
  renderLegacyHome?: () => React.ReactNode;
  [key: string]: unknown;
}

export const HomeOrderedWidgetsStack: React.FC<HomeOrderedWidgetsStackProps> = ({
  renderLegacyHome,
}) => {
  const [dashState, setDashState] = useState(() => loadRahatDashboardState());

  useEffect(() => {
    return subscribeRahatAppearance((next) => {
      setDashState(next);
    });
  }, []);

  const orderedManagedBlocks = useMemo(() => {
    const managedIds = new Set([
      'block-rahat-buses',
      'block-sections-menu',
      'block-live-matches',
      'block-directory-grid',
    ]);
    return [...dashState.homeBlocks]
      .filter((b) => managedIds.has(b.id) && b.enabled)
      .sort((a, b) => a.order - b.order);
  }, [dashState.homeBlocks]);

  const renderBlock = (blk: HomeBlockOrderItem) => {
    if (blk.id === 'block-rahat-buses') {
      return <BusesHomeWidget key={blk.id} />;
    }
    if (blk.id === 'block-sections-menu') {
      return <SectionsMenuBar key={blk.id} />;
    }
    if (blk.id === 'block-live-matches') {
      return <MatchesHomeWidget key={blk.id} isHomeWidget={true} />;
    }
    if (blk.id === 'block-directory-grid') {
      return <DirectoryLogoGrid key={blk.id} isHomeWidget={true} />;
    }
    return null;
  };

  return (
    <React.Fragment>
      {/* Top Priority Managed Widgets (Ordered directly by AdminDashboard) */}
      <div
        dir="rtl"
        className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 pt-3 pb-2 space-y-5"
      >
        {orderedManagedBlocks.map((blk) => renderBlock(blk))}
      </div>

      {/* Original Home Page News & Content */}
      {renderLegacyHome ? renderLegacyHome() : null}
    </React.Fragment>
  );
};

export default HomeOrderedWidgetsStack;
