const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

window.addEventListener("mousemove", (e) => {
    const posX = e.clientX;
    const posY = e.clientY;
    dot.style.left = `${posX}px`;
    dot.style.top = `${posY}px`;
    outline.style.left = `${posX}px`;
    outline.style.top = `${posY}px`;
});

// Delay to ensure React has rendered the elements
setTimeout(() => {
    const interactables = document.querySelectorAll("a, button, .js-3d-card, .how-card, .history-item");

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
}, 500);

window.addEventListener("load", function () {
    const loading = document.getElementById("loadingScreen");
    const content = document.getElementById("appContent") || document.getElementById("ai-chat-root");

    setTimeout(() => {
        if (loading) loading.style.opacity = "0";

        setTimeout(() => {
            if (loading) loading.style.display = "none";
            if (content) content.style.display = "block";
        }, 300);
    }, 500);
});
