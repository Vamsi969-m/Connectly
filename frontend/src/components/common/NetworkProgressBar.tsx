import { useEffect, useRef, useState } from "react";
import { subscribeToNetworkActivity } from "../../services/api";

const SHOW_DELAY_MS = 180;
const SLOW_AFTER_MS = 4000;
const HIDE_AFTER_MS = 350;

function NetworkProgressBar() {
  const [pending, setPending] = useState(0);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [slow, setSlow] = useState(false);
  const visibleRef = useRef(false);

  useEffect(() => subscribeToNetworkActivity(setPending), []);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    if (pending > 0) {
      const showTimer = window.setTimeout(() => {
        setVisible(true);
        setProgress(12);
      }, SHOW_DELAY_MS);
      const slowTimer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);

      return () => {
        window.clearTimeout(showTimer);
        window.clearTimeout(slowTimer);
      };
    }

    setSlow(false);

    if (!visibleRef.current) {
      setProgress(0);
      return;
    }

    setProgress(100);
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, HIDE_AFTER_MS);

    return () => window.clearTimeout(hideTimer);
  }, [pending]);

  useEffect(() => {
    if (!visible || pending === 0) return;

    const rampTimer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 90) return current;
        return Math.min(90, current + Math.max(1, (90 - current) * 0.12));
      });
    }, 300);

    return () => window.clearInterval(rampTimer);
  }, [visible, pending]);

  if (!visible && progress === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100]">
      <div
        role="progressbar"
        aria-label="Loading"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-hidden={!visible}
        className={`brand-gradient h-1 origin-left shadow-soft transition-all duration-300 ease-out ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        style={{ width: `${progress}%` }}
      />
      {slow && visible && (
        <div className="shadow-card absolute right-4 top-3 rounded-full border border-orange-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-orange-700">
          Slow connection. Still loading...
        </div>
      )}
    </div>
  );
}

export default NetworkProgressBar;
