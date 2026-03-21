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
        if (getStartedBtn) getStartedBtn.style.display = "inline-block";
    }

    function showLoggedInUI() {
        if (profileArea) profileArea.style.display = "block";
        if (getStartedBtn) getStartedBtn.style.display = "none";
    }

    try {
        await Clerk.load();

        console.log("Clerk user:", Clerk.user);
        console.log("Clerk session:", Clerk.session);

        if (!Clerk.session || !Clerk.user) {
            showLoggedOutUI();
            return;
        }

        showLoggedInUI();

        const user = Clerk.user;
        const name = user.fullName || user.firstName || user.username || "StudyMaxx User";
        const email = user.primaryEmailAddress?.emailAddress || "No email found";
        const avatar = user.imageUrl || "";

        if (userNameEl) userNameEl.textContent = name;
        if (userEmailEl) userEmailEl.textContent = email;
        if (userAvatarEl) userAvatarEl.src = avatar;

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

        if (logoutBtn) {
            logoutBtn.addEventListener("click", async () => {
                await Clerk.signOut();
                window.location.href = "index.html";
            });
        }

        if (viewProfileBtn) {
            viewProfileBtn.addEventListener("click", () => {
                window.location.href = "dashboard.html";
            });
        }

    } catch (err) {
        console.error("Clerk error:", err);
        showLoggedOutUI();
    }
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
