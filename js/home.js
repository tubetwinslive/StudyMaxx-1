document.addEventListener("DOMContentLoaded", () => {
  // Smooth scroll with offset for sticky header
  document.querySelectorAll('a[href^="#"], button[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href && href.startsWith("#")) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          const headerOffset = 80;
          const elementPosition = target.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          window.scrollTo({ top: offsetPosition, behavior: "smooth" });
        }
      }
    });
  });

  // Intersection Observer for scroll animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -100px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animated');
        if (entry.target.id === 'features' || entry.target.id === 'our-mission') {
          entry.target.querySelectorAll('.feature-card').forEach((card) => {
            card.style.animation = getComputedStyle(card).animation;
          });
        }
      }
    });
  }, observerOptions);

  document.querySelectorAll(".our-mission, .features, .reviews, .team, .join-us, .title-word, .feature-card, .review-card, .team-card").forEach((el) => {
    observer.observe(el);
  });

  // Parallax effect for hero section blobs
  const hero = document.querySelector(".hero");
  const blobs = document.querySelectorAll(".blob");
  window.addEventListener("scroll", () => {
    const scrollY = window.pageYOffset;
    if (hero && scrollY < window.innerHeight) {
      blobs.forEach((blob, index) => {
        const offset = scrollY * (0.3 + index * 0.1);
        blob.style.transform = `translateY(${offset}px)`;
      });
    }
  });

  // Active navigation link on scroll
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-link");
  window.addEventListener("scroll", () => {
    let current = "";
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 100;
      if (pageYOffset >= sectionTop) {
        current = section.getAttribute("id");
      }
    });
    navLinks.forEach((link) => {
      if (link.getAttribute("href").slice(1) === current) {
        link.style.color = "var(--primary-purple)";
        link.classList.add("active");
      } else {
        link.style.color = "var(--text-secondary)";
        link.classList.remove("active");
      }
    });
  });




  // hover effect for the cursor
  const interactables = document.querySelectorAll('a, button, .js-3d-card');
  interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
      outline.style.width = '60px';
      outline.style.height = '60px';
      outline.style.backgroundColor = 'rgba(147, 51, 234, 0.1)';
    });
    el.addEventListener('mouseleave', () => {
      outline.style.width = '40px';
      outline.style.height = '40px';
      outline.style.backgroundColor = 'transparent';
    });
  });


  // // Theme toggle
  //
  // const body = document.body;
  // const themeToggle = document.getElementById('theme-toggle');
  // const savedTheme = localStorage.getItem('theme') || 'dark';
  // body.setAttribute('data-theme', savedTheme);
  //
  // themeToggle.addEventListener('click', () => {
  //   const currentTheme = body.getAttribute('data-theme');
  //   const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  //   body.setAttribute('data-theme', newTheme);
  //   localStorage.setItem('theme', newTheme);
  // });

  // Team section scroll bar

  // const teamWrapper = document.getElementById('team-marquee-wrapper');
  // const thumb = document.getElementById('custom-scroll-thumb');
  // const track = document.getElementById('custom-scroll-track');
  //
  // if (teamWrapper && thumb && track) {
  //   const updateThumb = () => {
  //     const scrollWidth = teamWrapper.scrollWidth - teamWrapper.clientWidth;
  //     if (scrollWidth <= 0) {
  //       track.style.opacity = 0;
  //       return;
  //     }
  //     track.style.opacity = 1;
  //     const scrollPositionRatio = teamWrapper.scrollLeft / scrollWidth;
  //     const trackWidth = track.clientWidth;
  //     const thumbWidth = (teamWrapper.clientWidth / teamWrapper.scrollWidth) * trackWidth;
  //     const maxThumbTravel = trackWidth - thumbWidth;
  //     thumb.style.width = `${thumbWidth}px`;
  //     thumb.style.transform = `translateX(${scrollPositionRatio * maxThumbTravel}px)`;
  //   };
  //   new ResizeObserver(updateThumb).observe(teamWrapper);
  //   teamWrapper.addEventListener('scroll', updateThumb);
  //   updateThumb();
  // }

  // --- 4. Testimonial carousel (responsive pages + perfect dots)

  const carousel = document.querySelector(".testimonial-carousel");
  const indicatorWrap = document.querySelector(".carousel-indicators");
  const slides = Array.from(document.querySelectorAll(".testimonial-slide"));

  if (carousel && indicatorWrap && slides.length) {
    const wrapper = carousel.parentElement; // .reviews-carousel-wrapper

    let currentIndex = 0;      // page index (not slide index)
    let pageCount = 1;
    let visibleCount = 1;

    // Drag state (Pointer Events)
    let isDragging = false;
    let startX = 0;
    let currentTranslate = 0;
    let prevTranslate = 0;
    let rafId = 0;

    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

    function getGapPx() {
      const gap = parseFloat(getComputedStyle(carousel).gap);
      return Number.isFinite(gap) ? gap : 0;
    }

    function measure() {
      const cardW = slides[0].offsetWidth;
      const gap = getGapPx();
      const step = cardW + gap;

      const wrapW = wrapper ? wrapper.clientWidth : window.innerWidth;

      // how many cards fit fully in the viewport (1/2/3 depending on breakpoints)
      visibleCount = Math.max(1, Math.floor((wrapW + gap) / step));

      // pages = slides - visible + 1 (minimum 1)
      pageCount = Math.max(1, slides.length - visibleCount + 1);

      // clamp current page
      currentIndex = clamp(currentIndex, 0, pageCount - 1);
    }

    function buildDots() {
      indicatorWrap.innerHTML = "";

      for (let i = 0; i < pageCount; i++) {
        const b = document.createElement("button");
        b.className = "indicator";
        b.type = "button";
        b.setAttribute("aria-label", `Review page ${i + 1} of ${pageCount}`);
        b.addEventListener("click", () => {
          currentIndex = i;
          updateCarousel(true);
        });
        indicatorWrap.appendChild(b);
      }
    }

    function setActiveDot() {
      const dots = Array.from(indicatorWrap.querySelectorAll(".indicator"));
      dots.forEach((dot, i) => dot.classList.toggle("active", i === currentIndex));
    }

    function updateCarousel(withTransition = true) {
      measure();

      const cardW = slides[0].offsetWidth;
      const gap = getGapPx();
      const step = cardW + gap;

      const scrollAmount = currentIndex * step;

      carousel.style.transition = withTransition
          ? "transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)"
          : "none";

      carousel.style.transform = `translateX(-${scrollAmount}px)`;

      prevTranslate = -scrollAmount;
      currentTranslate = prevTranslate;

      setActiveDot();
    }

    function rebuild() {
      const oldPageCount = pageCount;

      measure();

      // rebuild dots only if needed (responsive changes)
      if (indicatorWrap.children.length !== pageCount || oldPageCount !== pageCount) {
        buildDots();
      }
      updateCarousel(true);
    }

    // --- Drag / swipe (pointer events)
    function onPointerDown(e) {
      // only left click for mouse
      if (e.pointerType === "mouse" && e.button !== 0) return;

      isDragging = true;
      startX = e.clientX;
      carousel.style.transition = "none";

      // capture pointer so we keep receiving move/up
      carousel.setPointerCapture?.(e.pointerId);

      rafId = requestAnimationFrame(onAnimFrame);
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      currentTranslate = prevTranslate + dx;
    }

    function onPointerUp() {
      if (!isDragging) return;

      isDragging = false;
      cancelAnimationFrame(rafId);

      const movedBy = currentTranslate - prevTranslate;

      // threshold scales a bit by screen size
      const threshold = Math.max(55, Math.min(110, (wrapper?.clientWidth || 360) * 0.18));

      if (movedBy < -threshold) currentIndex += 1;
      if (movedBy > threshold) currentIndex -= 1;

      currentIndex = clamp(currentIndex, 0, pageCount - 1);
      updateCarousel(true);
    }

    function onAnimFrame() {
      if (!isDragging) return;
      carousel.style.transform = `translateX(${currentTranslate}px)`;
      rafId = requestAnimationFrame(onAnimFrame);
    }

    // Prevent images/text selecting while dragging
    carousel.addEventListener("dragstart", (e) => e.preventDefault());

    carousel.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Rebuild on resize (layout changes = pages change)
    window.addEventListener("resize", rebuild);

    // Initial
    rebuild();
  }

  // 3D HOVER CARDS (TILT EFFECT)

  // const tiltCards = document.querySelectorAll('.js-3d-card');
  // tiltCards.forEach(card => {
  //   card.style.transition = 'transform 0.4s ease';
  //   card.addEventListener('mousemove', (e) => {
  //     const rect = card.getBoundingClientRect();
  //     const x = e.clientX - rect.left;
  //     const y = e.clientY - rect.top;
  //     const centerX = rect.width / 2;
  //     const centerY = rect.height / 2;
  //     const rotateY = ((x - centerX) / centerX) * -5;
  //     const rotateX = ((y - centerY) / centerY) * 5;
  //     card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
  //
  //     const accent = card.querySelector(".card-accent");
  //     if (accent) {
  //       accent.style.left = `${x}px`;
  //       accent.style.top = `${y}px`;
  //     }
  //   });
  //
  //   card.addEventListener('mouseleave', () => {
  //     card.style.transition = 'transform 0.8s cubic-bezier(0.23, 1, 0.32, 1)';
  //     card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
  //   });
  // });
});

// Animation Styles
const style = document.createElement("style");
style.textContent = `
  @keyframes spin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
  .nav-link.active::after { width: 100%; }
`;
document.head.appendChild(style);

// Mobile Menu Toggle
document.addEventListener('DOMContentLoaded', function() {
  const menuToggle = document.getElementById('menu-toggle');
  const nav = document.querySelector('.nav');
  
  if (!menuToggle || !nav) return;
  
  // Toggle menu on button click
  menuToggle.addEventListener('click', function() {
    menuToggle.classList.toggle('active');
    nav.classList.toggle('mobile-active');
  });
  
  // Close menu when a nav link is clicked
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', function() {
      menuToggle.classList.remove('active');
      nav.classList.remove('mobile-active');
    });
  });
  
  // Close menu when clicking outside
  document.addEventListener('click', function(event) {
    const isClickInsideMenu = nav.contains(event.target);
    const isClickOnToggle = menuToggle.contains(event.target);
    
    if (!isClickInsideMenu && !isClickOnToggle) {
      menuToggle.classList.remove('active');
      nav.classList.remove('mobile-active');
    }
  });
});

// Premium navbar scroll effect
window.addEventListener("scroll", () => {
  const header = document.querySelector(".header");
  if (window.scrollY > 50) {
    header.classList.add("scrolled");
  } else {
    header.classList.remove("scrolled");
  }
});

