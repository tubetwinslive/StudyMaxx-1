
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