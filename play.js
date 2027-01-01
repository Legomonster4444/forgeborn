// Starts the browser version of Forgeborn. Nothing of the game is loaded before the button is pressed: a visit that only looks costs no traffic.
(() => {
  const VERSION = "3.4.0", MEGABYTES = 49;
  const FILES = "/game/" + VERSION + "/";
  const $ = (id) => document.getElementById(id);
  const cover = $("cover"), canvas = $("unity-canvas"), bar = document.querySelector(".bar");
  let started = false, ready = false;

  $("size").textContent = MEGABYTES + " MB";

  const part = (name) => { for (const p of ["start", "loading", "problem"]) $(p).hidden = p !== name; };
  function problem(text, canRetry) {
    document.body.className = ""; cover.classList.remove("gone"); cover.hidden = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (document.pointerLockElement) document.exitPointerLock();
    $("why").textContent = text; $("again").hidden = !canRetry; part("problem");
  }
  $("again").onclick = () => location.reload();

  // who can't play: say so before 49 MB are loaded
  const touchOnly = matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;
  if (touchOnly) { problem("This needs a mouse and keyboard, so it doesn't work on a phone or tablet. Open this page on a computer.", false); return; }
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl || typeof WebAssembly !== "object") { problem("This browser can't show the game. Try a current version of Chrome, Edge or Firefox.", false); return; }
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  function progress(p) {
    // the last tenth of Unity's count is unpacking; drawing the first pictures comes after it
    const done = Math.min(100, Math.round(p * 100));
    $("fill").style.width = done + "%"; bar.setAttribute("aria-valuenow", done);
    if (p < 0.9) $("say").textContent = "Loading the castle: " + Math.round((p / 0.9) * MEGABYTES) + " of " + MEGABYTES + " MB";
    else { $("say").textContent = "Lighting the torches. This takes a few seconds."; bar.classList.add("warm"); }
  }

  /**
   * The game's shader programs take the graphics driver about 8 seconds, one after another, before the first picture. Here the browser compiles the same programs side by side while
   * the game is still loading, and remembers them. Only a head start: without the file, or in a browser that doesn't remember, the game compiles them itself.
   */
  let warm = null;
  async function headStart() {
    try {
      const answer = await fetch(FILES + "Web.shaders.json.br"); if (!answer.ok) return;
      const { ext, programs } = await answer.json(), gl = (warm = document.createElement("canvas").getContext("webgl2"));
      for (const name of ext) if (name !== "WEBGL_lose_context") gl.getExtension(name);
      for (const { s, b, t } of programs) {
        const program = gl.createProgram();
        for (const [type, source] of s) { const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); }
        for (const [place, name] of b) gl.bindAttribLocation(program, place, name);
        if (t) gl.transformFeedbackVaryings(program, t[0], t[1]);
        gl.linkProgram(program);
      }
      gl.flush();
    } catch (e) { console.warn("no head start for the shaders: " + e); }
  }

  /** The game calls this when its home screen is there. */
  window.forgebornReady = () => {
    ready = true; warm?.getExtension("WEBGL_lose_context")?.loseContext(); warm = null;
    document.body.className = "playing"; cover.classList.add("gone"); canvas.focus();
    setTimeout(() => (cover.hidden = true), 600);
  };

  function start(full) {
    if (started) return; started = true;
    if (full && document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen({ navigationUI: "hide" }).then(() => navigator.keyboard?.lock?.(["Escape"])).catch(() => {}); // Esc then pauses instead of leaving full screen
    part("loading"); progress(0); document.body.className = "loading"; headStart();
    const script = document.createElement("script");
    script.src = FILES + "Web.loader.js";
    script.onerror = () => problem("The game couldn't be loaded. Check your connection and try again.", true);
    script.onload = () => {
      createUnityInstance(canvas, {
        dataUrl: FILES + "Web.data.br", frameworkUrl: FILES + "Web.framework.js.br", codeUrl: FILES + "Web.wasm.br",
        streamingAssetsUrl: "StreamingAssets", companyName: "Forgeborn", productName: "FORGEBORN", productVersion: VERSION,
        devicePixelRatio: 1, // the picture doesn't get better enough on a very sharp screen to be worth the frames
        cacheControl: () => "immutable", // every version has a folder of its own
        showBanner: (text, type) => { if (type === "error" && !ready) problem("The game couldn't start: " + text, true); else console.warn(text); },
        errorHandler: (text) => {
          if (/pointer ?lock|WrongDocument|exited the lock/i.test(text)) return true; // the browser kept the mouse: the game asks for a click
          console.error(text); problem("Something went wrong and the game stopped. Your progress is saved.", true);
          return true;
        },
      }, progress).catch((e) => problem("The game couldn't be loaded. Check your connection and try again.", console.error(e) || true));
    };
    document.body.append(script);
  }
  $("go").onclick = () => start(false);
  $("full").onclick = () => start(true);
  // keys that scroll or search the page belong to the game
  addEventListener("keydown", (e) => { if (document.body.className === "playing" && ["Space", "Tab", "ArrowUp", "ArrowDown", "Slash", "Quote"].includes(e.code)) e.preventDefault(); });
  addEventListener("contextmenu", (e) => { if (document.body.className === "playing") e.preventDefault(); });
})();
