window.addEventListener("load", async () => {

    const profileArea = document.getElementById("profileArea");
    const getStartedBtn = document.getElementById("getStartedBtn");
    const dropdown = document.getElementById("profileDropdown");
    const userNameEl = document.getElementById("userName");
    const userEmailEl = document.getElementById("userEmail");
    const userAvatarEl = document.getElementById("userAvatar");
    const logoutBtn = document.getElementById("logoutBtn");
    const viewProfileBtn = document.getElementById("viewProfileBtn");

    function showLoggedOutUI() {
        if (profileArea) profileArea.style.display = "none";
        if (getStartedBtn) getStartedBtn.style.display = "";
    }

    function showLoggedInUI() {
        if (profileArea) profileArea.style.display = "block";
        if (getStartedBtn) getStartedBtn.style.display = "none";
    }

    try {
        await Clerk.load();

        if (!Clerk.user) {
            showLoggedOutUI();
            return;
        }

        // Logged in
        showLoggedInUI();

        const user = Clerk.user;

        const name =
            user.fullName ||
            user.firstName ||
            user.username ||
            "StudyMaxx User";

        const email =
            user.primaryEmailAddress?.emailAddress ||
            "No email found";

        const avatar = user.imageUrl || "";

        if (userNameEl) userNameEl.innerText = name;
        if (userEmailEl) userEmailEl.innerText = email;
        if (userAvatarEl) userAvatarEl.src = avatar;

        //  DROPDOWN TOGGLE
        if (profileArea && dropdown) {
            profileArea.addEventListener("click", (e) => {
                e.stopPropagation();
                dropdown.classList.toggle("show");
            });

            document.addEventListener("click", (e) => {
                if (!profileArea.contains(e.target)) {
                    dropdown.classList.remove("show");
                }
            });
        }

        //  LOGOUT
        if (logoutBtn) {
            logoutBtn.addEventListener("click", async () => {
                await Clerk.signOut();
                window.location.href = "index.html";
            });
        }

        //  VIEW PROFILE
        if (viewProfileBtn) {
            viewProfileBtn.addEventListener("click", () => {
                window.location.href = "profile.html";
            });
        }

    } catch (err) {
        console.error("Clerk error:", err);
        showLoggedOutUI();
    }
});

const cursorDot = document.querySelector('.cursor-dot');
const cursorOutline = document.querySelector('.cursor-outline');

if (cursorDot && cursorOutline) {
    document.addEventListener('mousemove', (e) => {
        cursorDot.style.left = e.clientX + 'px';
        cursorDot.style.top = e.clientY + 'px';
        cursorOutline.style.left = e.clientX + 'px';
        cursorOutline.style.top = e.clientY + 'px';
    });

    document.addEventListener('mouseenter', () => {
        cursorDot.style.opacity = '1';
        cursorOutline.style.opacity = '1';
    });

    document.addEventListener('mouseleave', () => {
        cursorDot.style.opacity = '0';
        cursorOutline.style.opacity = '0';
    });
}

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
