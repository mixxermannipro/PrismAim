import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DownloadCloud, RotateCw, Sparkles } from 'lucide-react';
import { useUpdater } from '../core/updater';
import { APPLE_EASE } from './motion';
import { AppButton } from './Primitives';

/**
 * Schickes Update-Banner am unteren Bildschirmrand.
 *
 * Erscheint automatisch, wenn eine neue Version gefunden wurde:
 * zeigt den Download-Fortschritt und nach Abschluss die Option,
 * die App mit einem Klick neu zu starten.
 */
export const UpdateBanner: React.FC = () => {
  const { state, dismissed, supported, installAndRestart, checkNow, dismiss } =
    useUpdater();

  const visible = supported && state.status === 'available' && !dismissed;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.22, ease: APPLE_EASE }}
          className="fixed bottom-6 left-1/2 z-50 w-[min(480px,calc(100vw-48px))] -translate-x-1/2 rounded-[13px] border border-white/[0.11] bg-[#242428]/95 px-4 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="status"
          aria-live="polite"
        >
          {!state.downloaded && state.status !== 'error' && (
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#0A84FF]/15 text-[#0A84FF]">
                <DownloadCloud className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium text-[#F5F5F7]">
                  Neue Version {state.version} wird geladen
                  {state.progress !== null ? ` · ${state.progress}%` : '…'}
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#0A84FF] transition-[width] duration-300"
                    style={{ width: `${state.progress ?? 8}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {state.status === 'error' && (
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#FF453A]/15 text-[#FF6961]">
                <RotateCw className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium text-[#F5F5F7]">
                  Update-Problem
                </div>
                <div className="mt-0.5 truncate text-[11.5px] text-[#8E8E93]">
                  {state.error}
                </div>
              </div>
              <AppButton
                size="sm"
                variant="ghost"
                onClick={() => void checkNow()}
              >
                Erneut versuchen
              </AppButton>
            </div>
          )}

          {state.downloaded && (
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#30D158]/15 text-[#30D158]">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium text-[#F5F5F7]">
                  Version {state.version} ist bereit
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#8E8E93]">
                  Ein Neustart aktiviert das Update.
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <AppButton size="sm" variant="ghost" onClick={dismiss}>
                  Später
                </AppButton>
                <AppButton
                  size="sm"
                  variant="primary"
                  onClick={() => void installAndRestart()}
                >
                  Jetzt neu starten
                </AppButton>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};