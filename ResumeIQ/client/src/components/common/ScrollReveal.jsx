import React, { useEffect, useRef } from 'react';

export default function ScrollReveal({ children, className = '', as: Element = 'div', selector = 'article, .interactive-card, [data-scroll-reveal]' }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!root || !('IntersectionObserver' in window) || reducedMotion) return undefined;

    const targets = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

    const revealNewTargets = () => {
      root.querySelectorAll(selector).forEach((target, index) => {
        if (targets.has(target)) return;
        targets.add(target);
        target.classList.add('scroll-reveal');
        target.style.setProperty('--reveal-delay', `${(index % 4) * 55}ms`);
        observer.observe(target);
      });
    };

    const mutations = new MutationObserver(revealNewTargets);
    revealNewTargets();
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      targets.forEach((target) => {
        target.classList.remove('scroll-reveal', 'is-visible');
        target.style.removeProperty('--reveal-delay');
      });
    };
  }, [selector]);

  return <Element ref={rootRef} className={className}>{children}</Element>;
}
