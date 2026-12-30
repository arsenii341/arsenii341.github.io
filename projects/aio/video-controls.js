(() => {
  const videos = [...document.querySelectorAll('.gallery video')];
  const mobile = matchMedia('(max-width: 767px)');

  function resetControls() {
    videos.forEach(video => { video.controls = !mobile.matches; });
  }

  videos.forEach(video => {
    video.addEventListener('click', event => {
      if (!mobile.matches || video.controls) return;
      event.preventDefault();
      videos.forEach(other => { if (other !== video) other.controls = false; });
      video.controls = true;
      if (video.paused) video.play().catch(() => {});
    });
    video.addEventListener('keydown', event => {
      if (!mobile.matches || video.controls || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      video.controls = true;
      if (video.paused) video.play().catch(() => {});
    });
  });
  document.addEventListener('pointerdown', event => {
    if (!mobile.matches || event.target.closest('.gallery video')) return;
    videos.forEach(video => { video.controls = false; });
  });
  mobile.addEventListener('change', resetControls);
  resetControls();
})();
