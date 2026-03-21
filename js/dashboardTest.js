/* Dashboard JS
   - Clerk auth gate
   - Theme toggle (same idea as your existing)
   - Profile dropdown
   - Custom cursor hover
   - Local stats + activity (stored in localStorage)
*/

const LS_KEYS = {
    stats: "smx_dash_stats_v1",
    activity: "smx_dash_activity_v1",
    lastDay: "smx_dash_last_day_v1"
};

function qs(sel) { return document.querySelector(sel); }
function qsa(sel) { return Array.from(document.querySelectorAll(sel)); }

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function safeFirstName(fullName) {
    if (!fullName) return "Student";
    return fullName.trim().split(/\s+/)[0] || "Student";
}

function loadStats() {
    const raw = localStorage.getItem(LS_KEYS.stats);
    const base = { minutesToday: 0, pomodoroSessions: 0, flashcardsCreated: 0, streak: 1 };
    try { return raw ? { ...base, ...JSON.parse(raw) } : base; } catch { return base; }
}
function saveStats(stats) {
    localStorage.setItem(LS_KEYS.stats, JSON.stringify(stats));
}

function loadActivity() {
    const raw = localStorage.getItem(LS_KEYS.activity);
    try { return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveActivity(items) {
    localStorage.setItem(LS_KEYS.activity, JSON.stringify(items.slice(0, 12)));
}

function pushActivity(title, sub) {
    const items = loadActivity();
    items.unshift({
        title,
        sub,
        ts: Date.now()
    });
    saveActivity(items);
    renderActivity();
}

function timeAgo(ts) {
    const diff = Date.now() - ts;
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
}

function renderStats() {
    const s = loadStats();
    qs("#statMinutes").textContent = s.minutesToday;
    qs("#statPomo").textContent = s.pomodoroSessions;
    qs("#statCards").textContent = s.flashcardsCreated;
    qs("#statStreak").textContent = s.streak;
}

function renderActivity() {
    const list = qs("#activityList");
    if (!list) return;
    const items = loadActivity();

    if (items.length === 0) {
        list.innerHTML = `
      <div class="act">
        <div class="act-top">
          <div class="act-title">No activity yet</div>
          <div class="act-time">—</div>
        </div>
        <div class="act-sub">Use Quick Actions to start learning.</div>
      </div>
    `;
        return;
    }

    list.innerHTML = items.map(it => `
    <div class="act">
      <div class="act-top">
        <div class="act-title">${escapeHtml(it.title)}</div>
        <div class="act-time">${timeAgo(it.ts)}</div>
      </div>
      <div class="act-sub">${escapeHtml(it.sub || "")}</div>
    </div>
  `).join("");
}

function escapeHtml(str) {
    return String(str || "")
        .replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;")
        .replaceAll('"',"&quot;")
        .replaceAll("'","&#039;");
}

function rotateTip() {
    const tips = [
        "Try 25 minutes focus + 5 minutes break.",
        "Explain a concept out loud — it sticks better.",
        "Create flashcards only for what you forget.",
        "Do 1 small task now to build momentum.",
        "Revise before sleep for better memory."
    ];
    const el = qs("#tipText");
    if (!el) return;
    el.textContent = tips[Math.floor(Math.random() * tips.length)];
}

function updateGreetingUI(name) {
    const hour = new Date().getHours();
    const kicker = qs("#dashKicker");
    const footer = qs("#footerDate");

    let g = "Good Evening";
    if (hour < 12) g = "Good Morning";
    else if (hour < 18) g = "Good Afternoon";

    if (kicker) kicker.textContent = g;
    qs("#dashUserFirst").textContent = safeFirstName(name);

    if (footer) {
        const d = new Date();
        footer.textContent = d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "short", day: "numeric" });
    }
}

/* Streak rule (simple):
   - if new day since last open => streak +1 (max 365)
   - resets minutesToday daily
*/
function dailyRollOver() {
    const last = localStorage.getItem(LS_KEYS.lastDay);
    const now = todayKey();
    let s = loadStats();

    if (!last) {
        localStorage.setItem(LS_KEYS.lastDay, now);
        saveStats(s);
        return;
    }

    if (last !== now) {
        s.minutesToday = 0;
        s.streak = Math.min(365, (s.streak || 1) + 1);
        saveStats(s);
        localStorage.setItem(LS_KEYS.lastDay, now);
        pushActivity("New day started", "Streak updated and daily minutes reset.");
    }
}

function wireThemeToggle() {
    const body = document.body;
    const themeToggle = qs("#theme-toggle");
    const savedTheme = localStorage.getItem("theme") || "dark";
    body.setAttribute("data-theme", savedTheme);

    if (!themeToggle) return;
    themeToggle.addEventListener("click", () => {
        const currentTheme = body.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        body.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
    });
}

function wireProfileDropdown() {
    const profileArea = qs("#profileArea");
    const dropdown = qs("#profileDropdown");
    if (!profileArea || !dropdown) return;

    profileArea.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("show");
    });

    document.addEventListener("click", () => dropdown.classList.remove("show"));
}

function wireSidebarToggle() {
    const btn = qs("#sidebarToggle");
    const sidebar = qs("#dashSidebar");
    if (!btn || !sidebar) return;

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        btn.classList.toggle("active");
        sidebar.classList.toggle("open");
    });

    document.addEventListener("click", () => {
        btn.classList.remove("active");
        sidebar.classList.remove("open");
    });
}

function wireQuickActions() {
    qsa(".qa").forEach(btn => {
        btn.addEventListener("click", () => {
            const action = btn.dataset.action;
            if (!action) return;

            if (action === "tutor") {
                pushActivity("Opened AI Tutor", "Started a new question session.");
                window.location.href = "chat.html";
            }
            if (action === "voice") {
                pushActivity("Opened Voice Tutor", "Started voice mode.");
                window.location.href = "voice.html";
            }
            if (action === "flashcards") {
                pushActivity("Opened Flashcards", "Creating new cards.");
                window.location.href = "flashcards.html";
            }
            if (action === "pomodoro") {
                pushActivity("Started Pomodoro", "Focus time.");
                window.location.href = "pomodoro.html";
            }
            if (action === "planner") {
                pushActivity("Opened Study Planner", "Planning the day.");
                window.location.href = "study_reminder.html";
            }
        });
    });

    const addPomoBtn = qs("#addPomoBtn");
    const addCardsBtn = qs("#addCardsBtn");
    const addMinutesBtn = qs("#addMinutesBtn");

    if (addPomoBtn) addPomoBtn.addEventListener("click", () => {
        const s = loadStats();
        s.pomodoroSessions += 1;
        saveStats(s);
        renderStats();
        pushActivity("Pomodoro logged", "+1 session added.");
    });

    if (addCardsBtn) addCardsBtn.addEventListener("click", () => {
        const s = loadStats();
        s.flashcardsCreated += 5;
        saveStats(s);
        renderStats();
        pushActivity("Flashcards logged", "+5 flashcards added.");
    });

    if (addMinutesBtn) addMinutesBtn.addEventListener("click", () => {
        const s = loadStats();
        s.minutesToday += 25;
        saveStats(s);
        renderStats();
        pushActivity("Focus time logged", "+25 minutes added.");
    });

    const clearActivityBtn = qs("#clearActivityBtn");
    if (clearActivityBtn) clearActivityBtn.addEventListener("click", () => {
        saveActivity([]);
        renderActivity();
    });

    const resetLocalBtn = qs("#resetLocalBtn");
    if (resetLocalBtn) resetLocalBtn.addEventListener("click", () => {
        localStorage.removeItem(LS_KEYS.stats);
        localStorage.removeItem(LS_KEYS.activity);
        localStorage.removeItem(LS_KEYS.lastDay);
        dailyRollOver();
        renderStats();
        renderActivity();
        pushActivity("Dashboard reset", "Local stats cleared.");
    });
}

/* Cursor (matches your global cursor) */
function wireCursor() {
    const dot = qs("#cursor-dot");
    const outline = qs("#cursor-outline");
    if (!dot || !outline) return;

    window.addEventListener("mousemove", (e) => {
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
        outline.style.left = `${e.clientX}px`;
        outline.style.top = `${e.clientY}px`;
    });

    const interactables = qsa("a, button, .qa, .tool-card, .side-link");
    interactables.forEach(el => {
        el.addEventListener("mouseenter", () => {
            outline.style.width = "60px";
            outline.style.height = "60px";
            outline.style.backgroundColor = "rgba(147, 51, 234, 0.1)";
        });
        el.addEventListener("mouseleave", () => {
            outline.style.width = "40px";
            outline.style.height = "40px";
            outline.style.backgroundColor = "transparent";
        });
    });
}

/* Clerk + init */
async function initDashboard() {
    wireThemeToggle();
    wireSidebarToggle();
    wireCursor();
    rotateTip();

    // Daily logic first
    dailyRollOver();
    renderStats();
    renderActivity();

    try {
        await Clerk.load();

        if (!Clerk.user) {
            // not logged in => kick to home (or open sign-in)
            window.location.href = "index.html";
            return;
        }

        // Logged in UI
        qs("#profileArea").style.display = "block";

        const name = Clerk.user.fullName || Clerk.user.firstName || "Student";
        const email = (Clerk.user.primaryEmailAddress && Clerk.user.primaryEmailAddress.emailAddress) || "";
        const avatar = Clerk.user.imageUrl || "";

        // Header dropdown
        qs("#userName").textContent = name;
        qs("#userEmail").textContent = email;
        qs("#userAvatar").src = avatar || "images/default-avatar.png";

        // Sidebar
        qs("#sideName").textContent = name;
        qs("#sideSub").textContent = email ? email : "Welcome back";
        qs("#sideAvatar").src = avatar || "images/default-avatar.png";

        // Greeting
        updateGreetingUI(name);

        // Profile dropdown + buttons
        wireProfileDropdown();

        const viewProfileBtn = qs("#viewProfileBtn");
        if (viewProfileBtn) viewProfileBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            window.location.href = "dashboard.html";
        });

        const logoutBtn = qs("#logoutBtn");
        if (logoutBtn) logoutBtn.addEventListener("click", async (e) => {
            e.stopPropagation();
            await Clerk.signOut();
            window.location.href = "index.html";
        });

        // Quick actions & stat buttons
        wireQuickActions();

    } catch (err) {
        console.error("Dashboard init failed:", err);
    } finally {
        const loading = qs("#loadingScreen");
        if (loading) {
            loading.style.opacity = "0";
            setTimeout(() => loading.remove(), 250);
        }
    }
}

window.addEventListener("load", initDashboard);