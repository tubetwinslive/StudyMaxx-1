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
