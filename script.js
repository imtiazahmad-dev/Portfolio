/* =====================================================
   PORTFOLIO JAVASCRIPT
   - Dark / Light Mode toggle (with persistence)
   - Mobile hamburger menu (ARIA-managed)
   - Active nav link on scroll (IntersectionObserver)
   - Smooth anchor scrolling (offset-corrected)
   - Scroll-reveal animations (IntersectionObserver)
   - Skill bar progress animation (GPU scaleX)
   - Contact form submission (email validation)
   - Scroll progress indicator (rAF-throttled)
   - Cursor spotlight (passive mousemove)
   - Profile card 3D parallax (rAF-guarded)
   - Toast notifications (ARIA live region)
   - Resume / CV modal (focus-managed)
   - Live demo interceptor
   - Reduced-motion aware
   ===================================================== */

(function () {
    'use strict';

    /* ── DOM References ──────────────────────────────────── */
    const preloader       = document.getElementById('preloader');
    const menuToggle      = document.getElementById('menuToggle');
    const themeToggle     = document.getElementById('themeToggle');
    const mobileMenu      = document.getElementById('mobileMenu');
    const mobileLinks     = document.querySelectorAll('.mobile-link');
    const navbar          = document.getElementById('navbar');
    const scrollIndicator = document.querySelector('.scroll-indicator');
    const scrollToTopBtn  = document.getElementById('scrollToTop');
    const sections        = document.querySelectorAll('section[id]');
    const navLinks        = document.querySelectorAll('.nav-link');
    const revealEls       = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    const skillBars       = document.querySelectorAll('.skill-progress');
    const contactForm     = document.getElementById('contactForm');
    const submitBtn       = document.getElementById('submitBtn');
    const profileCard     = document.querySelector('.profile-card');
    const resumeBtn       = document.getElementById('resumeBtn');
    const comingSoonLinks = document.querySelectorAll('[data-coming-soon]');
    const scrollProgress  = document.getElementById('scroll-progress');
    const footerYear      = document.getElementById('footer-year');
    const mediaQuery      = window.matchMedia('(prefers-color-scheme: dark)');
    const prefersReduced  = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ── Theme meta helpers ──────────────────────────────── */
    // There are now TWO theme-color meta tags (light + dark variants)
    const themeMetaLight  = document.querySelector('meta[name="theme-color"][media*="light"]');
    const themeMetaDark   = document.querySelector('meta[name="theme-color"][media*="dark"]');

    /* ── Footer: Dynamic Year ────────────────────────────── */
    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
    }

    /* ── Cursor Spotlight ────────────────────────────────── */
    // Inject spotlight element and drive via CSS custom props on :root
    if (!prefersReduced.matches) {
        const spotlight = document.createElement('div');
        spotlight.className = 'cursor-spotlight';
        spotlight.setAttribute('aria-hidden', 'true');
        document.body.appendChild(spotlight);

        let spotlightTicking = false;
        document.addEventListener('mousemove', (e) => {
            if (spotlightTicking) return;
            spotlightTicking = true;
            requestAnimationFrame(() => {
                document.documentElement.style.setProperty('--spotlight-x', `${e.clientX}px`);
                document.documentElement.style.setProperty('--spotlight-y', `${e.clientY}px`);
                spotlightTicking = false;
            });
        }, { passive: true });
    }

    /* ── Preloader ───────────────────────────────────────── */
    window.addEventListener('load', () => {
        // rAF ensures browser has painted first frame before fading
        requestAnimationFrame(() => {
            setTimeout(() => {
                preloader?.classList.add('fade-out');
                document.body.classList.add('loaded');
            }, 480);
        });
    });

    /* ── Theme Management ────────────────────────────────── */
    function updateThemeToggle(theme) {
        if (!themeToggle) return;
        const isDark = theme === 'dark';
        themeToggle.setAttribute('aria-pressed', String(isDark));
        themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        // Update both themed meta tags
        if (themeMetaLight) themeMetaLight.setAttribute('content', theme === 'dark' ? '#0b0b0f' : '#eff4fb');
        if (themeMetaDark)  themeMetaDark.setAttribute('content',  theme === 'dark' ? '#0b0b0f' : '#eff4fb');
        updateThemeToggle(theme);
    }

    const savedTheme = localStorage.getItem('portfolio-theme');
    applyTheme(savedTheme || (mediaQuery.matches ? 'dark' : 'light'));

    themeToggle?.addEventListener('click', () => {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem('portfolio-theme', nextTheme);
        applyTheme(nextTheme);
    });

    if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', (event) => {
            if (localStorage.getItem('portfolio-theme')) return;
            applyTheme(event.matches ? 'dark' : 'light');
        });
    }

    /* ── Mobile Menu ─────────────────────────────────────── */
    function openMobileMenu() {
        mobileMenu?.classList.add('open');
        mobileMenu?.setAttribute('aria-hidden', 'false');
        menuToggle?.classList.add('active');
        menuToggle?.setAttribute('aria-expanded', 'true');
        menuToggle?.setAttribute('aria-label', 'Close navigation menu');
    }

    function closeMobileMenu() {
        mobileMenu?.classList.remove('open');
        mobileMenu?.setAttribute('aria-hidden', 'true');
        menuToggle?.classList.remove('active');
        menuToggle?.setAttribute('aria-expanded', 'false');
        menuToggle?.setAttribute('aria-label', 'Open navigation menu');
    }

    menuToggle?.addEventListener('click', () => {
        const isOpen = mobileMenu?.classList.contains('open');
        isOpen ? closeMobileMenu() : openMobileMenu();
    });

    mobileLinks.forEach((link) => {
        link.addEventListener('click', closeMobileMenu);
    });

    // Close menu on outside click
    document.addEventListener('click', (e) => {
        if (
            mobileMenu?.classList.contains('open') &&
            !mobileMenu.contains(e.target) &&
            !menuToggle?.contains(e.target)
        ) {
            closeMobileMenu();
        }
    });

    // Close menu on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu?.classList.contains('open')) {
            closeMobileMenu();
            menuToggle?.focus();
        }
    });

    /* ── Coming Soon Links ───────────────────────────────── */
    comingSoonLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const message = link.getAttribute('data-coming-soon') || 'This profile is coming soon.';
            showToast(message, 'error');
        });
    });

    /* ── RAF-Throttled Scroll Handler ────────────────────── */
    // Single scroll listener, all scroll work inside one rAF — zero jank
    let scrollTicking = false;
    let cachedNavH = navbar ? navbar.offsetHeight + 16 : 80;

    function onScroll() {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
            const scrollY = window.scrollY;
            const docH = document.documentElement.scrollHeight - window.innerHeight;

            // Navbar state
            navbar?.classList.toggle('scrolled', scrollY > 60);

            // Scroll indicator
            scrollIndicator?.classList.toggle('hidden', scrollY > 120);

            // Scroll-to-top button
            scrollToTopBtn?.classList.toggle('visible', scrollY > 400);

            // Scroll progress bar (GPU scaleX — zero layout cost)
            if (scrollProgress && docH > 0) {
                scrollProgress.style.transform = `scaleX(${scrollY / docH})`;
            }

            scrollTicking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    /* ── Debounced Resize Handler ────────────────────────── */
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // Recache navbar height after resize (affects smooth-scroll offset)
            cachedNavH = navbar ? navbar.offsetHeight + 16 : 80;
        }, 150);
    }, { passive: true });

    /* ── Active Section via IntersectionObserver ─────────── */
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                navLinks.forEach((link) => link.classList.remove('active'));
                const id = entry.target.getAttribute('id');
                const activeLink = document.querySelector(`.nav-link[href="#${id}"]`);
                activeLink?.classList.add('active');
            }
        });
    }, {
        rootMargin: '-38% 0px -56% 0px',
        threshold: 0
    });

    sections.forEach((section) => sectionObserver.observe(section));

    /* ── Smooth Anchor Scrolling ─────────────────────────── */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;

            e.preventDefault();
            const target = document.querySelector(href);
            if (!target) return;

            // Use cached nav height for accurate offset calculation
            const top = target.getBoundingClientRect().top + window.scrollY - cachedNavH;
            window.scrollTo({ top, behavior: 'smooth' });
        });
    });

    /* ── Scroll Reveal (IntersectionObserver) ────────────── */
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                requestAnimationFrame(() => {
                    entry.target.classList.add('active');
                    // Also activate section-header lines if this is a section-header
                    if (entry.target.classList.contains('section-header')) {
                        entry.target.classList.add('active');
                    }
                    // ── Skill Bars: animate bars inside this revealed card ──
                    const bars = entry.target.querySelectorAll('.skill-progress');
                    if (bars.length) {
                        bars.forEach((bar, i) => {
                            const scale = parseFloat(bar.getAttribute('data-width') || '0') / 100;
                            setTimeout(() => {
                                requestAnimationFrame(() => {
                                    bar.style.transform = `scaleX(${scale})`;
                                });
                            }, 180 + i * 110);
                        });
                    }
                });
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el, index) => {
        // Stagger siblings: cap at 3 * 70ms = 210ms max per group
        el.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
        revealObserver.observe(el);
    });

    // Also observe section-headers for label line animation
    document.querySelectorAll('.section-header').forEach((header) => {
        revealObserver.observe(header);
    });

    /* ── Skill Bars: fallback for bars already in viewport on load ── */
    // In case skill-groups are visible without scrolling (large screens / direct link)
    window.addEventListener('load', () => {
        setTimeout(() => {
            document.querySelectorAll('.skill-group').forEach((group) => {
                const rect = group.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    group.querySelectorAll('.skill-progress').forEach((bar, i) => {
                        // only animate if not already set
                        if (!bar.style.transform) {
                            const scale = parseFloat(bar.getAttribute('data-width') || '0') / 100;
                            setTimeout(() => {
                                requestAnimationFrame(() => {
                                    bar.style.transform = `scaleX(${scale})`;
                                });
                            }, 300 + i * 110);
                        }
                    });
                }
            });
        }, 600);
    });

    /* ── Contact Form ────────────────────────────────────── */
    contactForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!submitBtn) return;

        const name    = document.getElementById('name')?.value.trim()    || '';
        const email   = document.getElementById('email')?.value.trim()   || '';
        const subject = document.getElementById('subject')?.value.trim() || 'Project Discussion';
        const message = document.getElementById('message')?.value.trim() || '';

        // Client-side validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!name) {
            showToast('Please enter your name.', 'error');
            document.getElementById('name')?.focus();
            return;
        }
        if (!email || !emailRegex.test(email)) {
            showToast('Please enter a valid email address.', 'error');
            document.getElementById('email')?.focus();
            return;
        }
        if (!message) {
            showToast('Please enter your message.', 'error');
            document.getElementById('message')?.focus();
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Opening Mail...';

        const body = [
            `Name: ${name}`,
            `Email: ${email}`,
            '',
            'Message:',
            message
        ].join('\n');

        const mailtoUrl = `mailto:codessol321@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        setTimeout(() => {
            window.location.href = mailtoUrl;
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-paper-plane" aria-hidden="true"></i> Send Message';
            showToast('Your email app is opening with the message ready to send.', 'success');
        }, 500);
    });

    /* ── Toast Notification ──────────────────────────────── */
    // Inject keyframes once, reuse CSS class thereafter
    if (!document.getElementById('toastStyles')) {
        const style = document.createElement('style');
        style.id = 'toastStyles';
        style.textContent = `
            @keyframes toastSlideIn {
                from { transform: translate3d(0, 24px, 0) scale(0.96); opacity: 0; }
                to   { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
            }
            @keyframes toastSlideOut {
                from { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
                to   { transform: translate3d(0, 16px, 0) scale(0.96); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }

    function showToast(message, type = 'success') {
        // Remove any existing toast immediately
        document.querySelector('.portfolio-toast')?.remove();

        const bgColor = type === 'success'
            ? 'linear-gradient(180deg, rgba(52, 199, 89, 0.94), rgba(18, 179, 78, 0.94))'
            : 'linear-gradient(180deg, rgba(255, 69, 58, 0.94), rgba(215, 45, 32, 0.94))';

        const icon = type === 'success' ? 'check-circle' : 'exclamation-circle';

        const toast = document.createElement('div');
        toast.className = 'portfolio-toast';
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'assertive');
        toast.setAttribute('aria-atomic', 'true');
        toast.innerHTML = `
            <i class="fas fa-${icon}" aria-hidden="true"></i>
            <span>${message}</span>
        `;

        Object.assign(toast.style, {
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: bgColor,
            color: '#fff',
            padding: '15px 18px',
            borderRadius: '20px',
            fontWeight: '600',
            fontSize: '0.92rem',
            zIndex: '99999',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 18px 40px rgba(15, 23, 42, 0.24)',
            animation: 'toastSlideIn 0.45s cubic-bezier(0.22,1,0.36,1) forwards',
            maxWidth: '360px',
            lineHeight: '1.45',
            border: '1px solid rgba(255,255,255,0.24)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)'
        });

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'toastSlideOut 0.4s cubic-bezier(0.4,0,0.2,1) forwards';
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }

    /* ── Profile Card 3D Parallax (rAF-Guarded) ─────────── */
    if (profileCard && !prefersReduced.matches) {
        // Set transition once on init — not on every mouseleave
        profileCard.style.transition = 'transform 0.7s cubic-bezier(0.22,1,0.36,1)';

        let cardTicking = false;

        profileCard.addEventListener('mousemove', (e) => {
            if (cardTicking) return;
            cardTicking = true;
            requestAnimationFrame(() => {
                const rect = profileCard.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                // Override transition for instant tracking while mouse moves
                profileCard.style.transition = 'transform 0.12s ease-out';
                profileCard.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-4px) scale(1.01)`;
                cardTicking = false;
            });
        }, { passive: true });

        profileCard.addEventListener('mouseleave', () => {
            // Restore spring transition for the return snap
            profileCard.style.transition = 'transform 0.7s cubic-bezier(0.22,1,0.36,1)';
            profileCard.style.transform = '';
        });
    }

    /* ── Scroll To Top ───────────────────────────────────── */
    scrollToTopBtn?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    /* ── Resume / CV Modal ───────────────────────────────── */
    function buildCVModal() {
        if (document.getElementById('cvModal')) return;

        // Inject modal styles once
        const modalStyle = document.createElement('style');
        modalStyle.id = 'cvModalStyles';
        modalStyle.textContent = `
            #cvModal {
                position: fixed; inset: 0; z-index: 100000;
                display: flex; align-items: center; justify-content: center;
                padding: 20px;
                background: rgba(0, 0, 0, 0.52);
                backdrop-filter: blur(22px) saturate(140%);
                -webkit-backdrop-filter: blur(22px) saturate(140%);
                opacity: 0; pointer-events: none;
                transition: opacity 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
            }
            #cvModal.cv-open {
                opacity: 1; pointer-events: auto;
            }
            #cvModalBox {
                position: relative;
                background: var(--surface);
                border: 1px solid var(--line);
                box-shadow: var(--shadow-lift);
                backdrop-filter: blur(28px) saturate(160%);
                -webkit-backdrop-filter: blur(28px) saturate(160%);
                border-radius: var(--radius-xl, 34px);
                padding: 32px 32px 28px;
                max-width: 520px; width: 100%;
                transform: translateY(28px) scale(0.97);
                transition: transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
                opacity: 0;
            }
            #cvModal.cv-open #cvModalBox {
                transform: translateY(0) scale(1); opacity: 1;
            }
            #cvModalClose {
                position: absolute; top: 18px; right: 18px;
                background: var(--surface-strong, rgba(255,255,255,0.84));
                border: 1px solid var(--line);
                width: 38px; height: 38px;
                border-radius: var(--radius-pill, 999px);
                color: var(--text); font-size: 1rem; cursor: pointer;
                display: flex; align-items: center; justify-content: center;
                transition: transform 500ms cubic-bezier(0.34,1.56,0.64,1), box-shadow 300ms ease;
                box-shadow: var(--shadow-soft);
            }
            #cvModalClose:hover {
                transform: rotate(90deg) scale(1.08);
                box-shadow: var(--shadow-lift);
            }
            #cvModalHeader {
                margin-bottom: 20px;
                padding-right: 44px;
            }
            #cvModalLabel {
                display: inline-block;
                font-size: 0.72rem;
                font-weight: 600;
                letter-spacing: 0.12em;
                text-transform: uppercase;
                color: var(--text-muted);
                margin-bottom: 6px;
            }
            #cvModalTitle {
                font-size: 1.35rem;
                font-weight: 700;
                letter-spacing: -0.04em;
                color: var(--text);
                margin: 0 0 4px;
                line-height: 1.2;
            }
            #cvModalSub {
                font-size: 0.88rem;
                color: var(--text-soft);
                margin: 0;
                letter-spacing: -0.02em;
            }
            #cvImgWrap {
                border-radius: var(--radius-md, 22px);
                overflow: hidden;
                border: 1px solid var(--line);
                background: var(--bg-secondary, #f8fbff);
                max-height: 58vh;
                display: flex; align-items: center; justify-content: center;
                box-shadow: inset 0 1px 0 rgba(255,255,255,0.6), var(--shadow-soft);
            }
            [data-theme="dark"] #cvImgWrap {
                background: var(--bg-secondary, #0b0b0f);
            }
            #cvImg {
                width: 100%; height: auto; display: block;
                object-fit: contain;
            }
            #cvDownloadBtn {
                display: inline-flex; align-items: center; justify-content: center; gap: 0.8rem;
                width: 100%; margin-top: 20px;
                min-height: 4.1rem;
                padding: 1.1rem 2rem;
                background: linear-gradient(180deg, #3a3a3c 0%, #1c1c1e 52%, #000000 100%);
                border: 1px solid rgba(28, 28, 30, 0.96);
                box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 28px rgba(0,0,0,0.24);
                color: #fff;
                font-weight: 700;
                font-size: 1rem;
                letter-spacing: -0.03em;
                border-radius: 1.5rem;
                cursor: pointer;
                text-decoration: none;
                transition: transform 500ms cubic-bezier(0.34,1.56,0.64,1), box-shadow 400ms cubic-bezier(0.4,0,0.2,1);
                will-change: transform;
            }
            #cvDownloadBtn:hover {
                transform: translateY(-3px) scale(1.02);
                box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 20px 40px rgba(0,0,0,0.34);
            }
            #cvDownloadBtn:active {
                transform: translateY(0) scale(0.98);
                transition-duration: 100ms;
            }
        `;
        document.head.appendChild(modalStyle);

        // Build modal HTML
        const modal = document.createElement('div');
        modal.id = 'cvModal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'cvModalTitle');
        modal.innerHTML = `
            <div id="cvModalBox">
                <button id="cvModalClose" aria-label="Close CV preview"><i class="fas fa-times"></i></button>
                <div id="cvModalHeader">
                    <span id="cvModalLabel">Resume</span>
                    <p id="cvModalTitle">Imtiaz Ahmad</p>
                    <p id="cvModalSub">Flutter & Firebase Developer &nbsp;·&nbsp; Preview &amp; Download</p>
                </div>
                <div id="cvImgWrap">
                    <img id="cvImg" src="assets/My-CV.png" alt="Imtiaz Ahmad CV" loading="lazy">
                </div>
                <a id="cvDownloadBtn" href="assets/My-CV.png" download="Imtiaz-Ahmad-CV.png">
                    <i class="fas fa-download"></i> Download CV
                </a>
            </div>
        `;
        document.body.appendChild(modal);

        // Close handlers
        const closeModal = () => {
            modal.classList.remove('cv-open');
            document.body.style.overflow = '';
        };

        document.getElementById('cvModalClose').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

        // Download click feedback
        document.getElementById('cvDownloadBtn').addEventListener('click', () => {
            setTimeout(() => {
                showToast('CV download started! 🎉', 'success');
            }, 300);
        });
    }

    resumeBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        buildCVModal();
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                document.getElementById('cvModal')?.classList.add('cv-open');
                document.body.style.overflow = 'hidden';
            });
        });
    });

    /* ── Live Demo Interceptor (Recruiter UX) ──────────────── */
    // Match links using aria-label (title attr was removed in accessibility pass)
    const demoLinks = document.querySelectorAll('.project-link[aria-label*="demo"], .project-link[aria-label*="Demo"]');
    demoLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const card = link.closest('.project-card, article');
            const projectName = card ? (card.querySelector('h3')?.textContent || 'This project') : 'This project';
            showToast(`${projectName} is a mobile app. APK / Play Store access available on request — let's connect!`, 'success');
        });
    });

})();
