document.addEventListener("DOMContentLoaded", () => {
  // --- EXISTING FUNCTIONALITY ---

  // Smooth scroll with offset for sticky header
  document.querySelectorAll('a[href^="#"], button[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href && href.startsWith("#")) {
        e.preventDefault()
        const target = document.querySelector(href)
        if (target) {
          const headerOffset = 80
          const elementPosition = target.getBoundingClientRect().top
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset
          window.scrollTo({ top: offsetPosition, behavior: "smooth" })
        }
      }
    })
  })

  // Intersection Observer for scroll animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -100px 0px",
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        // Applying 'animated' class to the entire section for reveal effect
        entry.target.classList.add('animated');

        // Trigger card-specific animations if the section is one of the grid sections
        if (entry.target.id === 'features' || entry.target.id === 'why-choose-us') {
          entry.target.querySelectorAll('.feature-card').forEach((card) => {
            // Re-apply the staggered animation defined in CSS
            card.style.animation = getComputedStyle(card).animation;
          });
        }
      } else {
        // Optional: Reset state when leaving the view, although generally omitted for performance/simplicity
      }
    })
  }, observerOptions)

  // Observe all major sections for general reveal
  document.querySelectorAll(".why-choose-us, .features, .reviews, .team, .join-us").forEach((el) => {
    observer.observe(el)
  })

  // Observe card headings (title-word) and individual cards for specific stagger effect
  document.querySelectorAll(".title-word, .feature-card, .review-card, .team-card").forEach((el) => {
    observer.observe(el)
  })

  // Parallax effect for hero section
  const hero = document.querySelector(".hero")
  const blobs = document.querySelectorAll(".blob")

  window.addEventListener("scroll", () => {
    const scrollY = window.pageYOffset

    if (hero && window.pageYOffset < window.innerHeight) {
      blobs.forEach((blob, index) => {
        const offset = scrollY * (0.3 + index * 0.1)
        blob.style.transform = `translateY(${offset}px)`
      })
    }
  })

  // Interactive feature cards with mouse tracking (kept for base effect)
  const featureCards = document.querySelectorAll(".feature-card")

  featureCards.forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      const accent = card.querySelector(".card-accent")
      if (accent) {
        accent.style.left = `${x}px`
        accent.style.top = `${y}px`
      }
    })
  })

  // Active navigation link on scroll
  const sections = document.querySelectorAll("section[id]")
  const navLinks = document.querySelectorAll(".nav-link")

  window.addEventListener("scroll", () => {
    let current = ""
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 100
      if (pageYOffset >= sectionTop) {
        current = section.getAttribute("id")
      }
    })

    navLinks.forEach((link) => {
      link.classList.remove("active")
      if (link.getAttribute("href").slice(1) === current) {
        link.style.color = "var(--primary-purple)"
        link.classList.add("active")
      } else {
        link.style.color = "var(--text-secondary)"
        link.classList.remove("active")
      }
    })
  })


  // Logo click animation
  const logo = document.querySelector(".logo")
  logo.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
    logo.style.animation = "none"
    setTimeout(() => {
      logo.style.animation = "spin 0.6s ease"
    }, 10)
  })


  // --- NEW FUNCTIONALITY ---



  // *** NEW: Custom Scroll Indicator Logic ***
  const teamWrapper = document.getElementById('team-marquee-wrapper');
  const thumb = document.getElementById('custom-scroll-thumb');
  const track = document.getElementById('custom-scroll-track');

  if (teamWrapper && thumb && track) {
    const updateThumb = () => {
      // Total width of content that is NOT visible
      const scrollWidth = teamWrapper.scrollWidth - teamWrapper.clientWidth;

      if (scrollWidth <= 0) {
        // Hide indicator if content is not scrollable (e.g., on large desktop)
        track.style.opacity = 0;
        return;
      } else {
        track.style.opacity = 1;
      }

      // Current scroll position ratio (0 to 1)
      const scrollPositionRatio = teamWrapper.scrollLeft / scrollWidth;

      // Width of the fixed track (e.g., 200px from CSS)
      const trackWidth = track.clientWidth;

      // Total combined width of all cards and gaps
      const totalContentWidth = teamWrapper.scrollWidth;

      // Calculate Thumb Width (ratio of visible content vs total content)
      const thumbWidth = (teamWrapper.clientWidth / totalContentWidth) * trackWidth;

      // Calculate max translation distance for the thumb within the track
      const maxThumbTravel = trackWidth - thumbWidth;

      // Calculate the thumb's new left position
      const thumbPosition = scrollPositionRatio * maxThumbTravel;

      // Apply dimensions and position
      thumb.style.width = `${thumbWidth}px`;
      thumb.style.transform = `translateX(${thumbPosition}px)`;
    };

    // Recalculate dimensions on resize and initial load
    const resizeObserver = new ResizeObserver(() => {
      updateThumb();
    });
    resizeObserver.observe(teamWrapper);

    // Update position when user scrolls
    teamWrapper.addEventListener('scroll', updateThumb);

    // Initial call
    updateThumb();
  }


  // 1. Dark / Light Mode Toggle
  const body = document.body;
  const themeToggle = document.getElementById('theme-toggle');

  // Load saved theme or default to dark
  const savedTheme = localStorage.getItem('theme') || 'dark';
  body.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  });

  // 3. Testimonial Carousel (FIXED LOGIC)
  const carousel = document.querySelector('.testimonial-carousel');
  const indicators = document.querySelectorAll('.indicator');
  const slides = document.querySelectorAll('.testimonial-slide');
  // We only care about the original set of reviews (3) for the indicator count
  const totalSlides = 3;
  let currentIndex = 0;

  function getCardWidthWithGap() {
    // Get the width of one slide element
    const cardWidth = slides[0].offsetWidth;
    // The CSS gap is 2.5rem which is approximately 40px for a gap of 2.5rem
    const gap = 40;
    return cardWidth + gap;
  }

  function updateCarousel(index) {
    // Ensure index wraps around when manually controlled
    currentIndex = index % totalSlides;
    if (currentIndex < 0) {
      currentIndex = totalSlides - 1;
    }

    const translateValue = -currentIndex * getCardWidthWithGap();
    carousel.style.transform = `translateX(${translateValue}px)`;

    // Update indicators
    indicators.forEach((indicator, i) => {
      indicator.classList.toggle('active', i === currentIndex);
    });
  }

  // Function for automatic sliding
  function autoSlide() {
    // Logic for infinite visual loop:
    // When we hit the last main slide (index 2), we translate to the first duplicate card (index 3),
    // then immediately snap back to the actual first card (index 0) without transition.

    let nextIndex = currentIndex + 1;

    if (nextIndex >= totalSlides) {
      // Temporarily move to the first duplicate card (index 3) to mask the transition
      const slideWidth = getCardWidthWithGap();
      const transitionIndex = totalSlides; // Index 3
      carousel.style.transition = 'transform 0.5s ease-in-out';
      carousel.style.transform = `translateX(-${transitionIndex * slideWidth}px)`;

      // After the visual slide finishes, snap back to the true start (index 0) instantly
      setTimeout(() => {
        carousel.style.transition = 'none'; // Disable transition for snap back
        currentIndex = 0;
        carousel.style.transform = `translateX(0px)`;

        // Re-enable transition for the next slide event
        setTimeout(() => {
          carousel.style.transition = 'transform 0.5s ease-in-out';
        }, 50);
      }, 500); // Should match carousel CSS transition time

    } else {
      // Normal slide
      currentIndex = nextIndex;
      updateCarousel(currentIndex);
    }

    // Update indicator based on the actual (0-2) position
    indicators.forEach((indicator, i) => {
      indicator.classList.toggle('active', i === currentIndex);
    });
  }

  // Set interval for automatic sliding (e.g., every 5 seconds)
  let slideInterval = setInterval(autoSlide, 5000);

  // Indicator click listener (Clears interval on manual control)
  indicators.forEach(indicator => {
    indicator.addEventListener('click', (e) => {
      clearInterval(slideInterval); // Stop auto slide
      const slideIndex = parseInt(e.target.dataset.slide);
      currentIndex = slideIndex;
      updateCarousel(currentIndex);
      // Restart interval after a delay
      slideInterval = setInterval(autoSlide, 5000);
    });
  });

  window.addEventListener('resize', () => {
    // Recalculate and update position on resize
    updateCarousel(currentIndex);
  });

  // Initial carousel setup
  updateCarousel(currentIndex);


  // 4. 3D Hover Cards (Tilt Effect) (Enhanced Interaction)
  const tiltCards = document.querySelectorAll('.js-3d-card');
  tiltCards.forEach(card => {
    // Set transition property on load for smoothness
    card.style.transition = 'transform 0.4s ease';

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Calculate rotation angles (Max 5 degrees)
      const rotateY = ( (x - centerX) / centerX) * -5;
      const rotateX = ( (y - centerY) / centerY) * 5;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
    });

    card.addEventListener('mouseleave', () => {
      // Keep a slight, smooth transition on mouse leave
      card.style.transition = 'transform 0.8s cubic-bezier(0.23, 1, 0.32, 1)';
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
    });
  });

  // 5. Alert Box Trigger (Success + Error) - REMOVED

});

// Add spin animation for logo click & ripple CSS (kept for existing)
const style = document.createElement("style")
style.textContent = `
  @keyframes spin {
    from { transform: rotateY(0deg); }
    to { transform: rotateY(360deg); }
  }
  
  .btn:active span {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.7);
    animation: ripple-animation 0.6s ease-out;
  }
  
  @keyframes ripple-animation {
    to {
      transform: scale(4);
      opacity: 0;
    }
  }

  .nav-link.active::after {
    width: 100%;
  }
`
document.head.appendChild(style)
