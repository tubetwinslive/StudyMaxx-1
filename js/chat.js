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
