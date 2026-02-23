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
