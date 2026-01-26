document.addEventListener("DOMContentLoaded", () => {
  // --- 1. CORE NAVIGATION & UTILITIES ---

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


  // Custom cursor logic
  const dot = document.getElementById("cursor-dot");
  const outline = document.getElementById("cursor-outline");

  window.addEventListener("mousemove", (e) => {
    const posX = e.clientX;
    const posY = e.clientY;

    // Move the solid dot instantly
    dot.style.left = `${posX}px`;
    dot.style.top = `${posY}px`;

    // Move the outline (CSS transition handles the smooth follow)
    outline.style.left = `${posX}px`;
    outline.style.top = `${posY}px`;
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


  // Theme toggle

  const body = document.body;
  const themeToggle = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('theme') || 'dark';
  body.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  });

  // Team section scroll bar

  const teamWrapper = document.getElementById('team-marquee-wrapper');
  const thumb = document.getElementById('custom-scroll-thumb');
  const track = document.getElementById('custom-scroll-track');

  if (teamWrapper && thumb && track) {
    const updateThumb = () => {
      const scrollWidth = teamWrapper.scrollWidth - teamWrapper.clientWidth;
      if (scrollWidth <= 0) {
        track.style.opacity = 0;
        return;
      }
      track.style.opacity = 1;
      const scrollPositionRatio = teamWrapper.scrollLeft / scrollWidth;
      const trackWidth = track.clientWidth;
      const thumbWidth = (teamWrapper.clientWidth / teamWrapper.scrollWidth) * trackWidth;
      const maxThumbTravel = trackWidth - thumbWidth;
      thumb.style.width = `${thumbWidth}px`;
      thumb.style.transform = `translateX(${scrollPositionRatio * maxThumbTravel}px)`;
    };
    new ResizeObserver(updateThumb).observe(teamWrapper);
    teamWrapper.addEventListener('scroll', updateThumb);
    updateThumb();
  }

  // --- 4. Testimonial carousel

  const carousel = document.querySelector('.testimonial-carousel');
  const indicators = document.querySelectorAll('.indicator');
  const slides = document.querySelectorAll('.testimonial-slide');
  const totalSlides = 3; // Number of unique slides
  let currentIndex = 0;

  // Swipe State
  let isDragging = false;
  let startPos = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;
  let animationID = 0;

  function updateCarousel() {
    const cardWidth = slides[0].offsetWidth;
    const gap = parseFloat(getComputedStyle(carousel).gap) || 0;
    const scrollAmount = currentIndex * (cardWidth + gap);
    
    carousel.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
    carousel.style.transform = `translateX(-${scrollAmount}px)`;
    
    indicators.forEach((dot, i) => {
      dot.classList.toggle('active', i === currentIndex);
    });
    prevTranslate = -scrollAmount;
  }

  // Dot Navigation
  indicators.forEach((indicator, i) => {
    indicator.addEventListener('click', () => {
      currentIndex = i;
      updateCarousel();
    });
  });

  // Touch & Mouse Events for Swiping
  function getPositionX(event) {
    return event.type.includes('mouse') ? event.pageX : event.touches[0].clientX;
  }

  function touchStart(event) {
    isDragging = true;
    startPos = getPositionX(event);
    carousel.style.transition = 'none';
    animationID = requestAnimationFrame(animation);
  }

  function touchMove(event) {
    if (isDragging) {
      const currentPosition = getPositionX(event);
      currentTranslate = prevTranslate + currentPosition - startPos;
    }
  }

  function touchEnd() {
    isDragging = false;
    cancelAnimationFrame(animationID);
    const movedBy = currentTranslate - prevTranslate;

    // Threshold of 100px to trigger slide change
    if (movedBy < -100 && currentIndex < totalSlides - 1) currentIndex += 1;
    if (movedBy > 100 && currentIndex > 0) currentIndex -= 1;

    updateCarousel();
  }

  function animation() {
    if (isDragging) {
      carousel.style.transform = `translateX(${currentTranslate}px)`;
      requestAnimationFrame(animation);
    }
  }

  carousel.addEventListener('touchstart', touchStart);
  carousel.addEventListener('touchmove', touchMove);
  carousel.addEventListener('touchend', touchEnd);
  carousel.addEventListener('mousedown', touchStart);
  carousel.addEventListener('mousemove', touchMove);
  carousel.addEventListener('mouseup', touchEnd);
  carousel.addEventListener('mouseleave', touchEnd);

  window.addEventListener('resize', updateCarousel);
  updateCarousel();

  // 3D HOVER CARDS (TILT EFFECT)

  const tiltCards = document.querySelectorAll('.js-3d-card');
  tiltCards.forEach(card => {
    card.style.transition = 'transform 0.4s ease';
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateY = ((x - centerX) / centerX) * -5;
      const rotateX = ((y - centerY) / centerY) * 5;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
      
      const accent = card.querySelector(".card-accent");
      if (accent) {
        accent.style.left = `${x}px`;
        accent.style.top = `${y}px`;
      }
    });

    card.addEventListener('mouseleave', () => {
      card.style.transition = 'transform 0.8s cubic-bezier(0.23, 1, 0.32, 1)';
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
    });
  });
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
