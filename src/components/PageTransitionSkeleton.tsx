import React from 'react';
import type { AppView } from './TopBar';

interface PageTransitionSkeletonProps {
  view: AppView;
}

/**
 * Brief view-matched skeleton rendered during tab transitions so page switches
 * feel smooth and continuous.
 */
export const PageTransitionSkeleton: React.FC<PageTransitionSkeletonProps> = ({
  view,
}) => {
  return (
    <div
      className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8"
      aria-busy="true"
      aria-label="Loading view"
    >
      {/* Shared Header Skeleton */}
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="h-3 w-40 rounded-full skeleton-block" />
          <div className="h-8 w-64 rounded-lg skeleton-block" />
          <div className="h-4 w-80 max-w-full rounded-md skeleton-block" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-lg skeleton-block" />
          <div className="h-9 w-24 rounded-lg skeleton-block" />
        </div>
      </div>

      {view === 'home' && (
        <>
          <div className="bg-card rounded-xl border border-hairline grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="p-5 space-y-3">
                <div className="h-3 w-24 rounded skeleton-block" />
                <div className="h-7 w-20 rounded-md skeleton-block" />
                <div className="h-3 w-28 rounded skeleton-block" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[68px] rounded-full bg-card border border-hairline px-4 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full skeleton-block shrink-0" />
                <div className="h-4 flex-1 rounded skeleton-block" />
              </div>
            ))}
          </div>

          <div className="bg-card rounded-xl border border-hairline divide-y divide-hairline">
            {[0, 1, 2].map((row) => (
              <div key={row} className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded skeleton-block" />
                  <div className="h-3 w-32 rounded skeleton-block" />
                </div>
                <div className="h-4 w-24 rounded skeleton-block" />
              </div>
            ))}
          </div>
        </>
      )}

      {view === 'builder' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-7 space-y-6">
            <div className="bg-card rounded-xl border border-hairline p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="h-5 w-36 rounded skeleton-block" />
                <div className="h-7 w-44 rounded-full skeleton-block" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="h-10 rounded-lg skeleton-block" />
                ))}
              </div>
            </div>

            <div className="bg-card rounded-xl border border-hairline p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-5 w-40 rounded skeleton-block" />
                <div className="h-8 w-36 rounded-lg skeleton-block" />
              </div>
              {[0, 1].map((idx) => (
                <div key={idx} className="h-24 rounded-xl skeleton-block" />
              ))}
            </div>
          </div>

          <div className="xl:col-span-5">
            <div className="bg-card rounded-xl border border-hairline p-6 space-y-5">
              <div className="h-6 w-48 rounded skeleton-block" />
              <div className="h-80 rounded-lg skeleton-block" />
              <div className="h-12 rounded-lg skeleton-block" />
            </div>
          </div>
        </div>
      )}

      {view === 'catalog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-10 w-72 max-w-full rounded-lg skeleton-block" />
            <div className="flex items-center gap-2">
              {[0, 1, 2, 3].map((chip) => (
                <div key={chip} className="h-8 w-24 rounded-full skeleton-block" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((card) => (
              <div
                key={card}
                className="bg-card rounded-xl border border-hairline p-4 flex items-start gap-4"
              >
                <div className="w-20 h-20 rounded-lg skeleton-block shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-3 w-28 rounded skeleton-block" />
                  <div className="h-4 w-40 rounded skeleton-block" />
                  <div className="h-3 w-32 rounded skeleton-block" />
                  <div className="h-4 w-20 rounded skeleton-block" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
