/**
 * High-contrast dark editorial footer inspired by minimalist lookbook layouts.
 */
const EditorialFooter = () => {
    return (
        <footer className="bg-[#0a0a0a] text-white border-t border-border mt-16 overflow-hidden">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">

                {/* Top Metadata Strip */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] tracking-[0.2em] uppercase text-neutral-400">
                    <span>© {new Date().getFullYear()} FITAPP · ALL RIGHTS RESERVED</span>
                    <span>TRACK · CONNECT · ACHIEVE</span>
                </div>

                {/* Giant Wordmark */}
                <div className="relative my-10 sm:my-14 flex items-center justify-center select-none">
                    <span className="font-display font-black uppercase tracking-[0.06em] text-[3.5rem] sm:text-[6.5rem] md:text-[8.5rem] leading-none text-white/90 text-center">
                        FITAPP
                    </span>
                </div>

                {/* Bottom Split Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 pt-6 border-t border-neutral-800/80 text-[11px] text-neutral-400">
                    <p className="text-center md:text-left uppercase tracking-[0.14em] leading-relaxed">
                        Built for athletes, lifters, and everyday movers tracking real progress.
                    </p>

                    <div className="flex justify-center">
                        <div className="bg-stone border border-border text-ink px-6 py-3 rounded-sm text-center">
                            <p className="font-display font-bold text-xs tracking-[0.18em] uppercase">
                                TRAIN CONSISTENTLY
                            </p>
                            <p className="text-[10px] tracking-[0.15em] uppercase text-muted mt-0.5">
                                EVERY REP COUNTS
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-center md:items-end gap-2 uppercase tracking-[0.18em] text-[10px]">
                        <span className="text-white/90 font-semibold">
                            BUILT BY ADITYA SUMAN
                        </span>
                        <div className="flex items-center gap-4">
                            <a
                                href="https://www.linkedin.com/in/aditya-suman-199432321"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-white transition"
                            >
                                LINKEDIN →
                            </a>
                            <a
                                href="https://github.com/aditya2-code/fitapp.git"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-white transition"
                            >
                                GITHUB →
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default EditorialFooter;
