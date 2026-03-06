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

  // Premium navbar scroll effect
  const header = document.querySelector(".header");
  const floatingCta = document.querySelector(".floating-cta");

  const updateHeaderState = () => {
    if (!header) return;
    if (window.scrollY > 50) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  };

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState);

  // Intersection Observer for scroll animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -100px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("animated");
        if (entry.target.id === "features" || entry.target.id === "our-mission") {
          entry.target.querySelectorAll(".feature-card").forEach((card) => {
            card.style.animation = getComputedStyle(card).animation;
          });
        }
      }
    });
  }, observerOptions);

  document
      .querySelectorAll(
          ".our-mission, .how-it-works, .features, .reviews, .team, .join-us, .title-word, .feature-card, .review-card, .team-card, .how-card"
      )
      .forEach((el) => {
        observer.observe(el);
      });

  // Parallax effect for hero section blobs
  const hero = document.querySelector(".hero");
  const blobs = document.querySelectorAll(".blob");
  const spotlight = document.querySelector(".hero-spotlight");

  window.addEventListener("scroll", () => {
    const scrollY = window.pageYOffset;

    if (hero && scrollY < window.innerHeight) {
      blobs.forEach((blob, index) => {
        const offset = scrollY * (0.3 + index * 0.1);
        blob.style.transform = `translateY(${offset}px)`;
      });

      if (spotlight) {
        spotlight.style.transform = `translate(-50%, calc(-50% + ${scrollY * 0.12}px))`;
      }
    }

    if (floatingCta) {
      if (scrollY > 200) floatingCta.classList.add("visible");
      else floatingCta.classList.remove("visible");
    }
  });

  // Active navigation link on scroll
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  window.addEventListener("scroll", () => {
    let current = "";

    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 120;
      if (window.pageYOffset >= sectionTop) {
        current = section.getAttribute("id");
      }
    });

    navLinks.forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;

      if (href.slice(1) === current) {
        link.style.color = "var(--primary-purple)";
        link.classList.add("active");
      } else {
        link.style.color = "var(--text-secondary)";
        link.classList.remove("active");
      }
    });
  });

  // hover effect for the cursor
  const outline = document.getElementById("cursor-outline");
  const interactables = document.querySelectorAll("a, button, .js-3d-card, .how-card");

  interactables.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      if (!outline) return;
      outline.style.width = "60px";
      outline.style.height = "60px";
      outline.style.backgroundColor = "rgba(147, 51, 234, 0.1)";
    });

    el.addEventListener("mouseleave", () => {
      if (!outline) return;
      outline.style.width = "40px";
      outline.style.height = "40px";
      outline.style.backgroundColor = "transparent";
    });
  });

  // --- Testimonial carousel
  const carousel = document.querySelector(".testimonial-carousel");
  const indicatorWrap = document.querySelector(".carousel-indicators");
  const slides = Array.from(document.querySelectorAll(".testimonial-slide"));

  if (carousel && indicatorWrap && slides.length) {
    const wrapper = carousel.parentElement;

    let currentIndex = 0;
    let pageCount = 1;
    let visibleCount = 1;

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
      visibleCount = Math.max(1, Math.floor((wrapW + gap) / step));
      pageCount = Math.max(1, slides.length - visibleCount + 1);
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

      if (indicatorWrap.children.length !== pageCount || oldPageCount !== pageCount) {
        buildDots();
      }

      updateCarousel(true);
    }

    function onPointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;

      isDragging = true;
      startX = e.clientX;
      carousel.style.transition = "none";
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

    carousel.addEventListener("dragstart", (e) => e.preventDefault());
    carousel.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("resize", rebuild);

    rebuild();
  }
});

// Animation Styles
const style = document.createElement("style");
style.textContent = `
  @keyframes spin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
  .nav-link.active::after { width: 100%; }
  .floating-cta { opacity: 0; transform: translateY(16px); pointer-events: none; }
  .floating-cta.visible { opacity: 1; transform: translateY(0); pointer-events: auto; }
`;
document.head.appendChild(style);

// Mobile Menu Toggle
document.addEventListener("DOMContentLoaded", function () {
  const menuToggle = document.getElementById("menu-toggle");
  const nav = document.querySelector(".nav");

  if (!menuToggle || !nav) return;

  menuToggle.addEventListener("click", function () {
    menuToggle.classList.toggle("active");
    nav.classList.toggle("mobile-active");
  });

  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach((link) => {
    link.addEventListener("click", function () {
      menuToggle.classList.remove("active");
      nav.classList.remove("mobile-active");
    });
  });

  document.addEventListener("click", function (event) {
    const isClickInsideMenu = nav.contains(event.target);
    const isClickOnToggle = menuToggle.contains(event.target);

    if (!isClickInsideMenu && !isClickOnToggle) {
      menuToggle.classList.remove("active");
      nav.classList.remove("mobile-active");
    }
  });
});