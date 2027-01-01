// Live release info from GitHub (version, download size, download count), plus the screenshot lightbox.
(() => {
  const REPO = "Legomonster4444/forgeborn";
  const meta = document.getElementById("dl-meta");

  // The browser version. Every new player loads about 49 MB from Vercel, which gives 100 GB a month: set this to false to take the button away.
  const PLAY_IN_BROWSER = true;
  const touchOnly = matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;
  document.getElementById("play-btn").hidden = !PLAY_IN_BROWSER || touchOnly;

  const fmtSize = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : Math.round(b / 1e6) + " MB");

  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const asset = (rel.assets || []).find((a) => /windows.*\.zip$/i.test(a.name)) || (rel.assets || [])[0];
      if (rel.tag_name) meta.querySelector("[data-ver]").textContent = rel.tag_name.replace(/^v/, "");
      if (asset) {
        meta.querySelector("[data-size]").textContent = fmtSize(asset.size);
        const total = asset.download_count || 0; // only the game itself, not the list the in-game updater reads
        if (total > 0) meta.querySelector("[data-count]").textContent = " · " + total.toLocaleString() + " downloads";
        document.getElementById("dl-btn").href = asset.browser_download_url;
      }
    })
    .catch(() => { /* keep the static fallback text and the /releases/latest/download link */ });

  // ---------------- lightbox ----------------
  const links = [...document.querySelectorAll(".gallery a")];
  const lb = document.getElementById("lightbox");
  const img = lb.querySelector("img");
  const cap = lb.querySelector("figcaption");
  let i = 0;
  const show = (n) => {
    i = (n + links.length) % links.length;
    img.src = links[i].href;
    img.alt = links[i].querySelector("img").alt;
    cap.textContent = links[i].dataset.cap || "";
    lb.hidden = false;
  };
  links.forEach((a, n) => a.addEventListener("click", (e) => { e.preventDefault(); show(n); }));
  lb.querySelector(".lb-close").onclick = () => (lb.hidden = true);
  lb.querySelector(".lb-prev").onclick = () => show(i - 1);
  lb.querySelector(".lb-next").onclick = () => show(i + 1);
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.hidden = true; });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") lb.hidden = true;
    if (e.key === "ArrowLeft") show(i - 1);
    if (e.key === "ArrowRight") show(i + 1);
  });
})();
