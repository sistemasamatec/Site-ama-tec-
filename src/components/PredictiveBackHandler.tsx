import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { navigateWithTransition } from '../lib/routePrefetch';

/**
 * Predictive Back handler:
 * 1) Tags browser POP (back/forward) navigation for directional View Transitions.
 * 2) Enables mobile left-edge swipe-back gesture with live visual peek feedback.
 */
export function PredictiveBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const [swipeProgress, setSwipeProgress] = useState(0);
  const trackingRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  });

  useEffect(() => {
    if (navigationType === 'POP') {
      document.documentElement.dataset.navDirection = 'back';
      const t = window.setTimeout(() => {
        delete document.documentElement.dataset.navDirection;
      }, 240);
      return () => window.clearTimeout(t);
    }
  }, [location.pathname, navigationType]);

  useEffect(() => {
    const canGoBack = () => location.pathname !== '/' && window.history.length > 1;

    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth >= 1024 || !canGoBack() || e.touches.length !== 1) return;
      const touch = e.touches[0];
      // Activate only inside left 24px screen edge zone
      if (touch.clientX <= 24) {
        trackingRef.current = {
          active: true,
          startX: touch.clientX,
          startY: touch.clientY,
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!trackingRef.current.active || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - trackingRef.current.startX;
      const dy = Math.abs(touch.clientY - trackingRef.current.startY);
      if (dy > 48 && dx < 32) {
        trackingRef.current.active = false;
        setSwipeProgress(0);
        return;
      }
      if (dx > 12) {
        setSwipeProgress(Math.min(1, (dx - 12) / 110));
      } else {
        setSwipeProgress(0);
      }
    };

    const onTouchEnd = () => {
      if (!trackingRef.current.active) return;
      const shouldBack = swipeProgress >= 0.72;
      trackingRef.current.active = false;
      setSwipeProgress(0);
      if (shouldBack) {
        navigateWithTransition(navigate, -1, { direction: 'back' });
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [location.pathname, navigate, swipeProgress]);

  return (
    <AnimatePresence>
      {swipeProgress > 0.05 && (
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: Math.round(swipeProgress * 22) }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
          aria-hidden="true"
          className={`fixed left-[calc(0.5rem+env(safe-area-inset-left,0px))] top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full flex items-center justify-center shadow-lg border transition-colors pointer-events-none ${
            swipeProgress >= 0.72
              ? 'bg-[#0B1F3A] text-[#F2B84B] border-[#F2B84B]'
              : 'bg-white/95 text-[#0B1F3A] border-slate-200'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
