import React from 'react';
import { MatchesBoard } from '../components/MatchesHomeWidget';

export interface RahatMatchesPageProps {
  [key: string]: unknown;
}

export const RahatMatchesPage: React.FC<RahatMatchesPageProps> = (props) => {
  return (
    <React.Fragment>
      <main
        dir="rtl"
        className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 py-6 px-3.5 sm:px-6 md:px-8"
      >
        <div className="max-w-7xl mx-auto space-y-5">
          <header className="text-center space-y-1.5 pt-1 pb-2">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              نتائج المباريات المباشرة والرياضة
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto font-bold">
              نتائج ومواعيد المباريات الحية في الدوريات العالمية والمحلية بتصميم المربعات العصري بتوقيت رهط والقدس
            </p>
          </header>

          <MatchesBoard fullBoard={true} {...props} />
        </div>
      </main>
    </React.Fragment>
  );
};

export const MatchesPage = RahatMatchesPage;
export const Matches = RahatMatchesPage;
export const LiveMatchesPage = RahatMatchesPage;
export const SportsPage = RahatMatchesPage;
export const Sports = RahatMatchesPage;
export default RahatMatchesPage;
