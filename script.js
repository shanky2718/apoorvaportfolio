document.addEventListener('DOMContentLoaded', () => {
    
    // Initialize Lucide Icons if loaded
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    /* ==========================================================================
       1. Preloader Handler
       ========================================================================== */
    const preloader = document.getElementById('preloader');
    window.addEventListener('load', () => {
        setTimeout(() => {
            if (preloader) {
                preloader.style.opacity = '0';
                setTimeout(() => {
                    preloader.style.display = 'none';
                }, 300);
            }
        }, 200);
    });

    /* ==========================================================================
       2. Responsive Navigation Menu
       ========================================================================== */
    const hamburger = document.getElementById('hamburger-menu');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when a link is clicked
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    /* ==========================================================================
       3. Active Navigation Section Link Highlighting
       ========================================================================== */
    const sections = document.querySelectorAll('section');
    
    const highlightNav = () => {
        let scrollY = window.pageYOffset;
        
        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            const sectionTop = current.offsetTop - 100;
            const sectionId = current.getAttribute('id');
            
            if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                document.querySelector('.nav-menu a[href*=' + sectionId + ']')?.classList.add('active');
            } else {
                document.querySelector('.nav-menu a[href*=' + sectionId + ']')?.classList.remove('active');
            }
        });
    };
    
    window.addEventListener('scroll', highlightNav);

    /* ==========================================================================
       4. Dynamic Typing Animation
       ========================================================================== */
    const typingSpan = document.getElementById('typing-text');
    if (typingSpan) {
        const roles = [
            "SAP UI5 Developer",
            "Java Developer",
            "Spring Boot Developer",
            "SAP BTP Consultant"
        ];
        
        let roleIdx = 0;
        let charIdx = 0;
        let isDeleting = false;
        let typingDelay = 100;
        
        const typeEffect = () => {
            const currentRole = roles[roleIdx];
            
            if (isDeleting) {
                typingSpan.textContent = currentRole.substring(0, charIdx - 1);
                charIdx--;
                typingDelay = 40;
            } else {
                typingSpan.textContent = currentRole.substring(0, charIdx + 1);
                charIdx++;
                typingDelay = 100;
            }
            
            if (!isDeleting && charIdx === currentRole.length) {
                // Pause at complete word
                isDeleting = true;
                typingDelay = 2000;
            } else if (isDeleting && charIdx === 0) {
                isDeleting = false;
                roleIdx = (roleIdx + 1) % roles.length;
                typingDelay = 500;
            }
            
            setTimeout(typeEffect, typingDelay);
        };
        
        // Start typing
        setTimeout(typeEffect, 800);
    }


    /* ==========================================================================
       6. Statistics Count Up Animation
       ========================================================================== */
    const statsSection = document.querySelector('.stats-grid');
    const statNumbers = document.querySelectorAll('.stat-number');
    
    if (statsSection && statNumbers.length > 0) {
        const statsObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    statNumbers.forEach(stat => {
                        const target = parseFloat(stat.getAttribute('data-target'));
                        const isFloat = target % 1 !== 0;
                        const duration = 1200; // Total count-up time
                        const stepTime = 15;
                        const steps = duration / stepTime;
                        const increment = target / steps;
                        let current = 0;
                        
                        const countUp = setInterval(() => {
                            current += increment;
                            if (current >= target) {
                                stat.textContent = isFloat ? target.toFixed(1) + "+" : Math.floor(target) + "+";
                                if (target === 100) stat.textContent = "100%"; // Formatting for delivery rate
                                clearInterval(countUp);
                            } else {
                                stat.textContent = isFloat ? current.toFixed(1) + "+" : Math.floor(current) + "+";
                                if (target === 100) stat.textContent = Math.floor(current) + "%";
                            }
                        }, stepTime);
                    });
                    statsObserver.unobserve(statsSection);
                }
            });
        }, {
            threshold: 0.1
        });
        
        statsObserver.observe(statsSection);
    }

    /* ==========================================================================
       7. Back to Top Logic
       ========================================================================== */
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 400) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
        });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
});
