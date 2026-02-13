// ---------- Cursor logic ----------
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

// ---------- Upload materials logic ----------
const API_BASE = "https://studymaxx-backend-production.up.railway.app";

// Create a hidden file input (since your + button has no input)
const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.multiple = true;
fileInput.accept = ".pdf,.doc,.docx,.txt";
fileInput.style.display = "none";
document.body.appendChild(fileInput);


function getAttachButton() {
    // React renders className -> class in DOM, so this works:
    return document.querySelector(".plus-btn");
}

async function uploadFiles(files) {
    if (!window.Clerk?.session) {
        alert("Please sign in first");
        return;
    }

    const token = await window.Clerk.session.getToken();

    const form = new FormData();
    for (const f of files) form.append("files", f);

    const res = await fetch(`${API_BASE}/api/materials/upload`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
        },
        body: form,
    });

    if (!res.ok) {
        const t = await res.text().catch(() => "");
        console.error("Upload failed:", res.status, t);
        alert("Upload failed. Check console for details.");
        return;
    }

    const data = await res.json();
    const names = (data.uploaded || []).map(x => x.fileName).join(", ");
    alert(`✅ Uploaded: ${names || "files"}. Now ask questions and AI will use them.`);
}

// Wire + button click -> open file picker
window.addEventListener("load", () => {
    const btn = getAttachButton();
    if (!btn) {
        console.warn("Attach button not found (.plus-btn).");
        return;
    }

    btn.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", async () => {
        const files = Array.from(fileInput.files || []);
        if (files.length === 0) return;

        // Limit to 5 to match backend upload.array("files", 5)
        const limited = files.slice(0, 5);
        await uploadFiles(limited);

        // reset so selecting same file again triggers change
        fileInput.value = "";
    });
});
