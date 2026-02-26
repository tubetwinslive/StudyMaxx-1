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

