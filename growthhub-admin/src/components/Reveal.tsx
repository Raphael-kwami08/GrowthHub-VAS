import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Fades + slides content in the moment it scrolls into view. One IO
 * instance per element, disconnects after first reveal (no re-triggering on
 * scroll-back, which reads as jittery rather than polished). Respects
 * prefers-reduced-motion globally via the CSS transition being a no-op
 * under that media query (see styles/index.css).
 */
export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal${visible ? " reveal-visible" : ""}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
