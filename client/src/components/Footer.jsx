export function Footer({ onNavigateHome }) {
  return (
    <footer className="bg-[#4b4b4b] text-gray-200 mt-8 border-t border-gray-600">
      <div className="max-w-[980px] mx-auto px-4 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          {/* Column 1: Brand Wordmark */}
          <div className="col-span-2 sm:col-span-1 flex items-start">
            <a
              href="#top"
              onClick={(e) => {
                if (onNavigateHome) {
                  e.preventDefault();
                  onNavigateHome();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              aria-label="Krikbuzz Live"
              className="inline-flex items-center hover:opacity-90 transition"
            >
              <img
                src="/krikbuzz-logo.png"
                alt="Krikbuzz Live"
                className="h-7 w-auto object-contain"
              />
            </a>
          </div>

          {/* Column 2: APPS */}
          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-white mb-3">
              APPS
            </h3>
            <ul className="space-y-2.5 text-[12px]">
              <li>
                <a
                  href="#apps-android"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67c-.19-.29-.55-.38-.84-.22-.3.16-.42.54-.26.85l1.84 3.18C3.52 11.09 1.69 14.08 1.5 17.5h21c-.19-3.42-2.02-6.41-4.9-8.02zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
                  </svg>
                  <span>Android</span>
                </a>
              </li>
              <li>
                <a
                  href="#apps-ios"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span>iOS</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: FOLLOW US ON */}
          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-white mb-3">
              FOLLOW US ON
            </h3>
            <ul className="space-y-2.5 text-[12px]">
              <li>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                  </svg>
                  <span>Facebook</span>
                </a>
              </li>
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span>Twitter</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.pinterest.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-gray-200 hover:text-white hover:underline transition"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.237 2.636 7.855 6.356 9.312-.088-.791-.167-2.005.035-2.868.181-.78 1.172-4.97 1.172-4.97s-.299-.6-.299-1.486c0-1.39.806-2.428 1.81-2.428.852 0 1.264.64 1.264 1.408 0 .858-.546 2.14-.828 3.33-.236.995.5 1.807 1.48 1.807 1.778 0 3.144-1.874 3.144-4.58 0-2.393-1.72-4.068-4.176-4.068-2.845 0-4.516 2.135-4.516 4.34 0 .859.331 1.781.745 2.281a.3.3 0 0 1 .069.288l-.278 1.133c-.044.183-.145.223-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.525-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.523 0 10-4.477 10-10S17.523 2 12 2z" />
                  </svg>
                  <span>Pinterest</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: COMPANY */}
          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-white mb-3">
              COMPANY
            </h3>
            <ul className="space-y-2 text-[12px]">
              <li>
                <a href="#careers" className="text-gray-200 hover:text-white hover:underline transition">
                  Careers
                </a>
              </li>
              <li>
                <a href="#advertise" className="text-gray-200 hover:text-white hover:underline transition">
                  Advertise
                </a>
              </li>
              <li>
                <a href="#krikbuzz-tv-ads" className="text-gray-200 hover:text-white hover:underline transition">
                  Krikbuzz TV Ads
                </a>
              </li>
              <li>
                <a href="#about-us" className="text-gray-200 hover:text-white hover:underline transition">
                  About Us
                </a>
              </li>
              <li>
                <a href="#privacy-notice" className="text-gray-200 hover:text-white hover:underline transition">
                  Privacy Notice
                </a>
              </li>
              <li>
                <a href="#terms-of-service" className="text-gray-200 hover:text-white hover:underline transition">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/10 text-center">
          <p className="text-[11px] text-gray-300">
            © 2026 Krikbuzz Live (krikbuzz-live-ten-peach.vercel.app). All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
