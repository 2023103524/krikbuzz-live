import { useEffect } from 'react';

const INFO_TOPICS = {
  android: {
    title: 'Krikbuzz Live for Android (PWA)',
    badge: 'Installable Web App · Native Play Store Coming Soon',
    body: 'Krikbuzz Live supports Progressive Web App (PWA) installation on Android Chrome. Open your browser menu and select "Install app" or "Add to Home Screen" for fullscreen live match alerts and offline scorecard caching.',
  },
  ios: {
    title: 'Krikbuzz Live for iOS (PWA)',
    badge: 'Installable Web App · App Store Coming Soon',
    body: 'On iPhone or iPad Safari, tap the Share icon and choose "Add to Home Screen" to launch Krikbuzz Live as a standalone mobile match centre with offline scorecard caching.',
  },
  careers: {
    title: 'Careers at Krikbuzz Live',
    badge: 'Engineering · Cricket Data · Product',
    body: 'We build low-latency sports streaming systems, real-time WebSocket engines, and grounded sports AI experiences.',
  },
  advertise: {
    title: 'Advertise with Krikbuzz Live',
    badge: 'Partnerships & Sponsorships',
    body: 'Reach engaged cricket fans across live match centres, over-by-over prediction contests, and curated match highlights.',
  },
  'tv-ads': {
    title: 'Krikbuzz Live Brand Campaigns',
    badge: 'Media Showcase',
    body: 'Explore our digital broadcast showcase celebrating global international tournaments, domestic championships, and T20 league cricket.',
  },
  about: {
    title: 'About Krikbuzz Live',
    badge: 'Real-Time Cricket Match Centre',
    body: 'Krikbuzz Live delivers sub-second WebSocket ball-by-ball updates, format-aware T20/ODI/Test simulations, over run predictions, moderated fan chat, and strictly data-grounded Match AI.',
  },
  privacy: {
    title: 'Privacy Notice',
    badge: 'Data & Session Security',
    body: 'Accounts store only your display name, normalized email, hashed password, and prediction points. Browser notifications and match reminders remain local to your device unless enabled by you.',
  },
  terms: {
    title: 'Terms of Service',
    badge: 'Fair Play & Fan Chat Conduct',
    body: 'All match predictions and fan chat messages follow fair-play rules: 1 prediction per fan per over locked at first delivery, and automated moderation against abuse or spam.',
  },
};

export function InfoModal({ topicKey, onClose }) {
  useEffect(() => {
    if (!topicKey) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [topicKey, onClose]);

  if (!topicKey || !INFO_TOPICS[topicKey]) {
    return null;
  }

  const info = INFO_TOPICS[topicKey];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-modal-title"
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-[#009270] mb-1">
              {info.badge}
            </span>
            <h2 id="info-modal-title" className="text-base font-extrabold text-gray-900">
              {info.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>
        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">{info.body}</p>
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#009270] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#007a5e] transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
