(() => {
  "use strict";

  const stage = document.getElementById("deck");
  const allSlides = [...document.querySelectorAll(".slide")];
  const count = document.getElementById("count");
  const previous = document.getElementById("prev");
  const next = document.getElementById("next");
  const params = new URLSearchParams(location.search);
  const mediaReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const staticMode =
    params.get("static") === "1" ||
    params.get("motion") === "off" ||
    mediaReduce.matches;
  const cleanMode = params.get("clean") === "1";
  const fixedAt = params.has("at")
    ? Math.max(0, Number(params.get("at")) || 0)
    : null;
  const globalSpeed = Math.min(
    1.4,
    Math.max(0.65, Number(params.get("speed")) || 1),
  );
  const easeGlide = "cubic-bezier(.22, 1, .36, 1)";
  const easeExpo = "cubic-bezier(.16, 1, .3, 1)";
  const easeLine = "cubic-bezier(.45, 0, .55, 1)";

  const pages = [
    {
      page: "E2-01",
      element: document.querySelector(".s01"),
      duration: 3750,
      timeScale: 0.72,
      play: playCover,
    },
    {
      page: "E2-02",
      element: document.querySelector(".s02"),
      duration: 3800,
      timeScale: 1,
      play: playSystemEntry,
    },
    {
      page: "E2-03",
      element: document.querySelector(".s03"),
      duration: 2900,
      timeScale: 1,
      play: playQuestions,
    },
    {
      page: "E2-04",
      element: document.querySelector(".s04"),
      duration: 3900,
      timeScale: 1,
      play: playLevelMap,
    },
    {
      page: "E2-05",
      element: document.querySelector(".s05"),
      duration: 3000,
      timeScale: 0.9,
      play: playActionTransfer,
    },
    {
      page: "E2-06",
      element: document.querySelector(".s06"),
      duration: 3200,
      timeScale: 0.9,
      play: playSkillPipeline,
    },
    {
      page: "E2-07",
      element: document.querySelector(".s07"),
      duration: 3200,
      timeScale: 0.9,
      play: playExecutionLoop,
    },
    {
      page: "E2-08",
      element: document.querySelector(".s08"),
      duration: 4400,
      timeScale: 0.8,
      play: playResearch,
    },
    {
      page: "E2-09",
      element: document.querySelector(".s09"),
      duration: 3400,
      timeScale: 1,
      play: playContextDeposit,
    },
    {
      page: "E2-10",
      element: document.querySelector(".s10"),
      duration: 3400,
      timeScale: 0.9,
      play: playPermissions,
    },
    {
      page: "E2-11",
      element: document.querySelector(".s11"),
      duration: 2500,
      timeScale: 0.86,
      play: playAlphaQuestion,
    },
    {
      page: "E2-12",
      element: document.querySelector(".s12"),
      duration: 3500,
      timeScale: 0.9,
      play: playAlphaMigration,
    },
    {
      page: "E2-13",
      element: document.querySelector(".s13"),
      duration: 3000,
      timeScale: 0.9,
      play: playDifferenceField,
    },
    {
      page: "E2-14",
      element: document.querySelector(".s14"),
      duration: 3300,
      timeScale: 0.9,
      play: playCompressionFront,
    },
    {
      page: "E2-15",
      element: document.querySelector(".s15"),
      duration: 3800,
      timeScale: 1,
      play: playCapabilities,
    },
    {
      page: "E2-16",
      element: document.querySelector(".s16"),
      duration: 4000,
      timeScale: 1,
      play: playContextBridge,
    },
    {
      page: "E2-17",
      element: document.querySelector(".s17"),
      duration: 4110,
      timeScale: 0.79,
      play: playFinal,
    },
  ];

  let pageIndex = Math.min(
    pages.length - 1,
    Math.max(0, Number(params.get("page") || 1) - 1),
  );
  let currentPage = pages[pageIndex];
  let currentSlide = null;
  let animations = [];
  let timers = [];
  let transitionAnimations = [];
  let heroRenderer = null;
  let playToken = 0;

  if (cleanMode) document.body.classList.add("clean");
  if (staticMode) document.body.classList.add("motion-off");
  if (fixedAt !== null) document.body.classList.add("fixed-time");

  function fit() {
    const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${scale})`;
    stage.style.left = `${(innerWidth - 1920 * scale) / 2}px`;
    stage.style.top = `${(innerHeight - 1080 * scale) / 2}px`;
  }

  function clearContentRuntime() {
    playToken += 1;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    timers.forEach((timer) => clearTimeout(timer));
    timers = [];
    if (heroRenderer) {
      heroRenderer.destroy();
      heroRenderer = null;
    }
  }

  function clearTransitionRuntime() {
    transitionAnimations.forEach((animation) => animation.cancel());
    transitionAnimations = [];
    allSlides.forEach((slide) => {
      slide.classList.remove("stage-arrival");
      slide.style.opacity = "";
      slide.style.zIndex = "";
      if (slide !== currentSlide) slide.classList.remove("active");
    });
  }

  function schedule(callback, delay) {
    const timer = setTimeout(callback, delay);
    timers.push(timer);
    return timer;
  }

  function motion(element, keyframes, timing) {
    if (!element || staticMode) return null;
    const timeScale = (currentPage?.timeScale || 1) * globalSpeed;
    const animation = element.animate(keyframes, {
      fill: "both",
      ...timing,
      duration:
        typeof timing.duration === "number"
          ? timing.duration * timeScale
          : timing.duration,
      delay:
        typeof timing.delay === "number"
          ? timing.delay * timeScale
          : timing.delay,
    });
    animations.push(animation);
    if (fixedAt === null) {
      animation.addEventListener(
        "finish",
        () => {
          animation.cancel();
          animations = animations.filter((item) => item !== animation);
        },
        { once: true },
      );
    }
    return animation;
  }

  function stagger(root, selector, keyframes, timing, gap) {
    return [...root.querySelectorAll(selector)].map((element, index) =>
      motion(element, keyframes, {
        ...timing,
        delay: (timing.delay || 0) + index * gap,
      }),
    );
  }

  function seekIfRequested() {
    if (fixedAt === null || staticMode) return;
    animations.forEach((animation) => {
      animation.pause();
      animation.currentTime = fixedAt;
    });
  }

  function titleEntrance(root, selector, delay = 90) {
    return motion(
      root.querySelector(selector),
      [
        {
          opacity: 0.84,
          transform: "translate3d(0, 28px, 0)",
          clipPath: "inset(0 0 10% 0)",
          filter: "blur(1.5px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 920, delay, easing: easeExpo },
    );
  }

  function transientSweep(element, delay, duration = 1900) {
    return motion(
      element,
      [
        {
          opacity: 0,
          transform: "translate3d(-44%, 0, 0)",
          offset: 0,
        },
        {
          opacity: 0.72,
          transform: "translate3d(-8%, 0, 0)",
          offset: 0.44,
        },
        {
          opacity: 0,
          transform: "translate3d(44%, 0, 0)",
          offset: 1,
        },
      ],
      { duration, delay, easing: easeLine },
    );
  }

  function playCover(root) {
    motion(
      root.querySelector(".hero-image"),
      [
        { transform: "scale(1.515) translate3d(18px, 0, 0)" },
        { transform: "scale(1.46) translate3d(0, 0, 0)" },
      ],
      { duration: 2800, easing: easeExpo },
    );

    motion(
      root.querySelector(".hero-scan"),
      [
        { transform: "scale(1.515) translate3d(18px, 0, 0)" },
        { transform: "scale(1.46) translate3d(0, 0, 0)" },
      ],
      { duration: 2800, easing: easeExpo },
    );

    motion(
      root.querySelector(".hero-depth-glow"),
      [
        { opacity: 0, transform: "translate3d(8%, 0, 0) scale(.96)" },
        { opacity: 0.34, transform: "translate3d(0, 0, 0) scale(1)" },
        {
          opacity: 0.08,
          transform: "translate3d(-2%, 0, 0) scale(1.03)",
        },
      ],
      { duration: 2700, delay: 420, easing: easeGlide },
    );

    motion(
      root.querySelector(".cover-kicker"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 38px, 0)",
          clipPath: "inset(0 0 100% 0)",
          filter: "blur(9px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 1080, delay: 420, easing: easeExpo },
    );

    motion(
      root.querySelector(".cover-main"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 48px, 0) scale(.985)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 1420, delay: 960, easing: easeExpo },
    );

    motion(
      root.querySelector(".thought"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 34px, 0)",
          filter: "blur(7px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 1040, delay: 1880, easing: easeExpo },
    );

    motion(
      root.querySelector(".cover-identity"),
      [
        { opacity: 0, transform: "translate3d(-28px, 0, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 880, delay: 2480, easing: easeGlide },
    );

    const canvas = root.querySelector(".hero-scan");
    if (canvas && staticMode) {
      canvas.dataset.heroState = "motion-off";
    } else if (canvas) {
      const embeddedTextures = window.__O30_HERO_TEXTURES__;
      heroRenderer = createHeroRenderer(
        canvas,
        embeddedTextures?.source || root.querySelector(".hero-image"),
        embeddedTextures?.depth || root.querySelector(".hero-depth-source"),
        fixedAt,
        currentPage.timeScale * globalSpeed,
      );
    }
  }

  function playSystemEntry(root) {
    titleEntrance(root, ".s02-title", 70);

    motion(
      root.querySelector(".system-surface"),
      [
        {
          opacity: 0.92,
          transform: "translate3d(0, 18px, 0) scale(.994)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
        },
      ],
      { duration: 820, delay: 100, easing: easeExpo },
    );

    motion(
      root.querySelector(".system-content"),
      [
        {
          opacity: 0.84,
          transform: "translate3d(0, 16px, 0)",
          filter: "blur(1.5px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 680, delay: 260, easing: easeGlide },
    );

    motion(
      root.querySelector(".state-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 0, 0) skewX(-7deg)",
          offset: 0,
        },
        {
          opacity: 0.86,
          transform: "translate3d(520px, 0, 0) skewX(-7deg)",
          offset: 0.22,
        },
        {
          opacity: 0.62,
          transform: "translate3d(1810px, 0, 0) skewX(-7deg)",
          offset: 0.82,
        },
        {
          opacity: 0,
          transform: "translate3d(2240px, 0, 0) skewX(-7deg)",
          offset: 1,
        },
      ],
      { duration: 1260, delay: 720, easing: easeLine },
    );

    motion(
      root.querySelector(".system-material"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          filter: "brightness(1)",
        },
        {
          opacity: 0.94,
          transform: "translate3d(-8px, 0, 0) scale(1.008)",
          filter: "brightness(.985)",
          offset: 0.46,
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          filter: "brightness(1)",
        },
      ],
      { duration: 980, delay: 1570, easing: easeGlide },
    );

    motion(
      root.querySelector(".return-end"),
      [
        { opacity: 0, transform: "scale(.58)" },
        { opacity: 0.78, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.45)" },
      ],
      { duration: 620, delay: 1560, easing: easeGlide },
    );

    motion(
      root.querySelector(".return-research"),
      [
        { opacity: 0, transform: "scale(.58)" },
        { opacity: 0.72, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.45)" },
      ],
      { duration: 660, delay: 2020, easing: easeGlide },
    );

    motion(
      root.querySelector(".system-surface"),
      [
        {
          boxShadow: "0 26px 74px rgba(0, 0, 0, .22)",
          transform: "scale(1)",
        },
        {
          boxShadow: "0 30px 88px rgba(0, 0, 0, .28)",
          transform: "scale(.998)",
          offset: 0.48,
        },
        {
          boxShadow: "0 26px 74px rgba(0, 0, 0, .22)",
          transform: "scale(1)",
        },
      ],
      { duration: 1060, delay: 1500, easing: easeGlide },
    );
  }

  function playQuestions(root) {
    titleEntrance(root, ".s03-title", 70);

    stagger(
      root,
      ".question-field .question",
      [
        {
          opacity: 1,
          transform: "translate3d(0, 24px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 760, delay: 460, easing: easeExpo },
      130,
    );
  }

  function playLevelMap(root) {
    titleEntrance(root, ".s04-title", 70);

    motion(
      root.querySelector(".stage-axis"),
      [
        { opacity: 0.58, transform: "translate3d(0, 18px, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 920, delay: 360, easing: easeGlide },
    );

    motion(
      root.querySelector(".axis-tracer"),
      [
        {
          opacity: 0,
          transform: "translate3d(-30%, 0, 0) scaleX(.22)",
          offset: 0,
        },
        {
          opacity: 0.7,
          transform: "translate3d(0, 0, 0) scaleX(.62)",
          offset: 0.54,
        },
        {
          opacity: 0,
          transform: "translate3d(30%, 0, 0) scaleX(.2)",
          offset: 1,
        },
      ],
      { duration: 1900, delay: 430, easing: easeLine },
    );

    [...root.querySelectorAll(".stage-grid .stage")].forEach(
      (stageItem, index) => {
        const stageDelay = 560 + index * 230;
        motion(
          stageItem.querySelector(".code"),
          [
            {
              opacity: 1,
              transform: "translate3d(0, 10px, 0)",
              clipPath: "inset(0 0 100% 0)",
            },
            {
              opacity: 1,
              transform: "translate3d(0, 0, 0)",
              clipPath: "inset(0 0 0 0)",
            },
          ],
          { duration: 520, delay: stageDelay, easing: easeGlide },
        );
        [stageItem.querySelector("h3"), stageItem.querySelector("p")].forEach(
          (element, textIndex) =>
            motion(
              element,
              [
                {
                  opacity: 1,
                  transform: "translate3d(0, 16px, 0)",
                  clipPath: "inset(0 0 100% 0)",
                },
                {
                  opacity: 1,
                  transform: "translate3d(0, 0, 0)",
                  clipPath: "inset(0 0 0 0)",
                },
              ],
              {
                duration: 600,
                delay: stageDelay + 70 + textIndex * 80,
                easing: easeGlide,
              },
            ),
        );
      },
    );

    motion(
      root.querySelector(".coordinate-strip"),
      [
        {
          opacity: 0.4,
          transform: "translate3d(0, 20px, 0)",
          clipPath: "inset(0 50% 0 50% round 47px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0 round 47px)",
        },
      ],
      { duration: 920, delay: 2100, easing: easeExpo },
    );

    stagger(
      root,
      ".coordinate-strip span",
      [
        { opacity: 0, transform: "translate3d(0, 12px, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 500, delay: 2420, easing: easeGlide },
      120,
    );
  }

  function playActionTransfer(root) {
    titleEntrance(root, ".s05-title", 60);

    motion(
      root.querySelector(".l0-field"),
      [
        {
          opacity: 0.74,
          transform: "translate3d(-18px, 16px, 0)",
          filter: "blur(1.5px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 760, delay: 180, easing: easeGlide },
    );

    motion(
      root.querySelector(".l1-action"),
      [
        {
          opacity: 0.94,
          transform: "translate3d(28px, 0, 0)",
          clipPath: "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "polygon(10% 0, 100% 0, 100% 100%, 0 100%)",
        },
      ],
      { duration: 980, delay: 260, easing: easeExpo },
    );

    motion(
      root.querySelector(".action-flow .human"),
      [
        {
          opacity: 0.42,
          transform: "translate3d(-14px, 0, 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
        },
      ],
      { duration: 620, delay: 620, easing: easeGlide },
    );

    motion(
      root.querySelector(".action-flow .arrow"),
      [
        {
          opacity: 0,
          transform: "translate3d(-18px, 0, 0) scaleX(.55)",
          filter: "drop-shadow(0 0 0 rgba(245,244,239,0))",
        },
        {
          opacity: 1,
          transform: "translate3d(5px, 0, 0) scaleX(1.18)",
          filter: "drop-shadow(0 0 12px rgba(245,244,239,.56))",
          offset: 0.68,
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scaleX(1)",
          filter: "drop-shadow(0 0 0 rgba(245,244,239,0))",
        },
      ],
      { duration: 720, delay: 850, easing: easeGlide },
    );

    motion(
      root.querySelector(".action-flow .ai"),
      [
        {
          opacity: 0.34,
          transform: "translate3d(18px, 0, 0)",
          filter: "blur(3px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 820, delay: 960, easing: easeExpo },
    );

    motion(
      root.querySelector(".action-glow"),
      [
        {
          opacity: 0,
          transform: "translate3d(-48%, 0, 0) skewX(-8deg)",
          offset: 0,
        },
        {
          opacity: 0.82,
          transform: "translate3d(2%, 0, 0) skewX(-8deg)",
          offset: 0.5,
        },
        {
          opacity: 0,
          transform: "translate3d(48%, 0, 0) skewX(-8deg)",
          offset: 1,
        },
      ],
      { duration: 1180, delay: 760, easing: easeLine },
    );

    motion(
      root.querySelector(".action-boundary"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 16px, 0)",
          clipPath: "inset(0 50% 0 50%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 780, delay: 1680, easing: easeExpo },
    );
  }

  function playSkillPipeline(root) {
    titleEntrance(root, ".s06-title", 60);

    motion(
      root.querySelector(".skill-pipeline"),
      [
        {
          opacity: 0.82,
          transform: "translate3d(0, 18px, 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
        },
      ],
      { duration: 720, delay: 220, easing: easeGlide },
    );

    motion(
      root.querySelector(".pipeline-flow"),
      [
        {
          opacity: 0.56,
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 1160, delay: 430, easing: easeLine },
    );

    motion(
      root.querySelector(".pipeline-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(-280px, 0, 0)",
          offset: 0,
        },
        {
          opacity: 0.94,
          transform: "translate3d(520px, 0, 0)",
          offset: 0.48,
        },
        {
          opacity: 0,
          transform: "translate3d(1510px, 0, 0)",
          offset: 1,
        },
      ],
      { duration: 1180, delay: 470, easing: easeLine },
    );

    motion(
      root.querySelector(".skills-meaning"),
      [
        {
          opacity: 0.92,
          transform: "translate3d(0, 28px, 0)",
          clipPath: "inset(100% 0 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 840, delay: 1380, easing: easeExpo },
    );

    motion(
      root.querySelector(".role-boundary"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 760, delay: 2040, easing: easeGlide },
    );
  }

  function playExecutionLoop(root) {
    titleEntrance(root, ".s07-title", 60);

    motion(
      root.querySelector(".executor-field"),
      [
        {
          opacity: 0.86,
          transform: "translate3d(-18px, 16px, 0) scale(.94)",
          filter: "brightness(.92)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          filter: "brightness(1)",
        },
      ],
      { duration: 820, delay: 260, easing: easeExpo },
    );

    motion(
      root.querySelector(".executor-loop"),
      [
        {
          opacity: 0.32,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 720, delay: 660, easing: easeGlide },
    );

    motion(
      root.querySelector(".executor-orbit"),
      [
        {
          opacity: 0,
          transform: "rotate(-52deg) scale(.98)",
          offset: 0,
        },
        {
          opacity: 0.92,
          transform: "rotate(188deg) scale(1)",
          offset: 0.64,
        },
        {
          opacity: 0,
          transform: "rotate(332deg) scale(1.01)",
          offset: 1,
        },
      ],
      { duration: 1540, delay: 500, easing: easeLine },
    );

    motion(
      root.querySelector(".human-field"),
      [
        {
          opacity: 0.72,
          transform: "translate3d(24px, 0, 0)",
          clipPath: "inset(0 0 0 14%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 880, delay: 560, easing: easeExpo },
    );

    motion(
      root.querySelector(".human-tasks"),
      [
        {
          opacity: 0.48,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 760, delay: 940, easing: easeGlide },
    );

    motion(
      root.querySelector(".execution-conclusion"),
      [
        {
          opacity: 0,
          transform: "translate3d(-20px, 0, 0)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 840, delay: 1700, easing: easeExpo },
    );
  }

  function playResearch(root) {
    titleEntrance(root, ".s08-statement", 120);

    motion(
      root.querySelector(".research-continuum"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scaleY(.985)",
          clipPath: "inset(0 0 99.2% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scaleY(1)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 1320, delay: 720, easing: easeExpo },
    );

    motion(
      root.querySelector(".continuum-trace"),
      [
        { strokeDashoffset: 1, opacity: 0.12, offset: 0 },
        { strokeDashoffset: 0, opacity: 1, offset: 0.76 },
        { strokeDashoffset: 0, opacity: 0, offset: 1 },
      ],
      { duration: 2600, delay: 1240, easing: easeGlide },
    );

    motion(
      root.querySelector(".continuum-dash"),
      [{ opacity: 0 }, { opacity: 0.36 }],
      { duration: 720, delay: 3280, easing: "ease" },
    );

    motion(
      root.querySelector(".continuum-marker"),
      [
        {
          opacity: 0,
          offsetDistance: "0%",
          transform: "translate(-50%, -50%) scale(.72)",
          offset: 0,
        },
        {
          opacity: 1,
          offsetDistance: "8%",
          transform: "translate(-50%, -50%) scale(1)",
          offset: 0.12,
        },
        {
          opacity: 1,
          offsetDistance: "88%",
          transform: "translate(-50%, -50%) scale(1)",
          offset: 0.84,
        },
        {
          opacity: 0,
          offsetDistance: "100%",
          transform: "translate(-50%, -50%) scale(.78)",
          offset: 1,
        },
      ],
      { duration: 2680, delay: 1260, easing: "linear" },
    );

    stagger(
      root,
      ".research-cycle .cycle-agent",
      [
        {
          opacity: 0,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(5px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 820, delay: 1680, easing: easeGlide },
      210,
    );

    stagger(
      root,
      ".memory-rail > *",
      [
        {
          opacity: 0,
          transform: "translate3d(0, 24px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 860, delay: 3480, easing: easeGlide },
      160,
    );

    motion(
      root.querySelector(".human-boundary"),
      [
        {
          opacity: 0,
          transform: "translate3d(-30px, 0, 0)",
          filter: "blur(4px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 920, delay: 4140, easing: easeGlide },
    );
  }

  function playContextDeposit(root) {
    titleEntrance(root, ".s09-title", 70);

    motion(
      root.querySelector(".context-handoff"),
      [
        {
          opacity: 1,
          clipPath: "inset(410px 0 232px 0)",
          offset: 0,
        },
        {
          opacity: 1,
          clipPath: "inset(330px 0 0 1254px round 360px 0 0 0)",
          offset: 0.78,
        },
        {
          opacity: 0,
          clipPath: "inset(330px 0 0 1254px round 360px 0 0 0)",
          offset: 1,
        },
      ],
      { duration: 1320, delay: 0, easing: "linear" },
    );

    motion(
      root.querySelector(".context-bank"),
      [
        {
          opacity: 1,
          transform: "translate3d(28px, 0, 0)",
          clipPath: "inset(0 0 0 100% round 360px 0 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0 round 360px 0 0 0)",
        },
      ],
      { duration: 760, delay: 620, easing: easeExpo },
    );

    stagger(
      root,
      ".evidence-source",
      [
        {
          opacity: 1,
          transform: "translate3d(-20px, 0, 0)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 660, delay: 760, easing: easeGlide },
      180,
    );

    motion(
      root.querySelector(".context-bank h3"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 18px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 700, delay: 980, easing: easeGlide },
    );

    motion(
      root.querySelector(".context-bank p"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 14px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 720, delay: 1600, easing: easeGlide },
    );
  }

  function playPermissions(root) {
    titleEntrance(root, ".s10-title", 60);

    motion(
      root.querySelector(".agent-permission"),
      [
        {
          opacity: 0.9,
          transform: "translate3d(-26px, 0, 0)",
          clipPath: "polygon(0 0, 0 0, 8% 50%, 0 100%, 0 100%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "polygon(0 0, 90% 0, 100% 50%, 90% 100%, 0 100%)",
        },
      ],
      { duration: 980, delay: 220, easing: easeExpo },
    );

    motion(
      root.querySelector(".human-permission"),
      [
        {
          opacity: 0.68,
          transform: "translate3d(28px, 0, 0)",
          clipPath: "inset(0 0 0 18%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 900, delay: 340, easing: easeExpo },
    );

    motion(
      root.querySelector(".l4-state"),
      [
        {
          opacity: 0.28,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(3px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 720, delay: 600, easing: easeGlide },
    );

    motion(
      root.querySelector(".permission-items"),
      [
        {
          opacity: 0.38,
          transform: "translate3d(0, 18px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 760, delay: 860, easing: easeGlide },
    );

    motion(
      root.querySelector(".permission-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, -70%, 0) skewX(9deg)",
          offset: 0,
        },
        {
          opacity: 0.78,
          transform: "translate3d(0, -4%, 0) skewX(9deg)",
          offset: 0.52,
        },
        {
          opacity: 0,
          transform: "translate3d(0, 62%, 0) skewX(9deg)",
          offset: 1,
        },
      ],
      { duration: 1240, delay: 720, easing: easeLine },
    );

    motion(
      root.querySelector(".permission-gate"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 16px, 0)",
          clipPath: "inset(0 50% 0 50%)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 820, delay: 1620, easing: easeExpo },
    );

    motion(
      root.querySelector(".permission-lock-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(-320px, 0, 0)",
          offset: 0,
        },
        {
          opacity: 0.86,
          transform: "translate3d(680px, 0, 0)",
          offset: 0.48,
        },
        {
          opacity: 0,
          transform: "translate3d(1740px, 0, 0)",
          offset: 1,
        },
      ],
      { duration: 1180, delay: 1680, easing: easeLine },
    );
  }

  function playAlphaQuestion(root) {
    motion(
      root.querySelector(".s11-question"),
      [
        {
          opacity: 0.24,
          transform: "translate3d(0, 24px, 0)",
          clipPath: "inset(0 100% 0 0)",
          filter: "blur(3px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 1040, delay: 120, easing: easeExpo },
    );

    motion(
      root.querySelector(".alpha-question-mark"),
      [
        {
          opacity: 0,
          transform: "translate3d(18px, 0, 0) scale(.82)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
        },
      ],
      { duration: 1160, delay: 520, easing: easeGlide },
    );

    motion(
      root.querySelector(".alpha-breath"),
      [
        {
          opacity: 0,
          transform: "scale(.78)",
          offset: 0,
        },
        {
          opacity: 0.72,
          transform: "scale(1)",
          offset: 0.56,
        },
        {
          opacity: 0,
          transform: "scale(1.12)",
          offset: 1,
        },
      ],
      { duration: 1500, delay: 440, easing: easeGlide },
    );

    motion(
      root.querySelector(".alpha-mark"),
      [
        {
          opacity: 0,
          transform: "translate3d(24px, 0, 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
        },
      ],
      { duration: 900, delay: 980, easing: easeGlide },
    );
  }

  function playAlphaMigration(root) {
    titleEntrance(root, ".s12-title", 60);

    motion(
      root.querySelector(".migration-axis .term:first-child"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          offset: 0,
        },
        {
          opacity: 0.56,
          transform: "translate3d(22px, 0, 0) scale(.94)",
          offset: 0.66,
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          offset: 1,
        },
      ],
      { duration: 1040, delay: 260, easing: easeGlide },
    );

    motion(
      root.querySelector(".migration-axis .arrow"),
      [
        {
          opacity: 0,
          transform: "translate3d(-24px, 0, 0) scaleX(.5)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scaleX(1)",
        },
      ],
      { duration: 680, delay: 560, easing: easeExpo },
    );

    motion(
      root.querySelector(".migration-axis .term:last-child"),
      [
        {
          opacity: 0.18,
          transform: "translate3d(26px, 0, 0)",
          filter: "blur(4px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 900, delay: 720, easing: easeExpo },
    );

    motion(
      root.querySelector(".research-compression"),
      [
        {
          opacity: 0.94,
          transform: "translate3d(0, 28px, 0)",
          clipPath: "inset(100% 0 0 0 round 50px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0 round 50px)",
        },
      ],
      { duration: 980, delay: 1160, easing: easeExpo },
    );

    motion(
      root.querySelector(".compression-chain"),
      [
        {
          opacity: 0.48,
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 920, delay: 1460, easing: easeLine },
    );

    motion(
      root.querySelector(".migration-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(-320px, 0, 0)",
          offset: 0,
        },
        {
          opacity: 0.94,
          transform: "translate3d(620px, 0, 0)",
          offset: 0.52,
        },
        {
          opacity: 0,
          transform: "translate3d(1510px, 0, 0)",
          offset: 1,
        },
      ],
      { duration: 1120, delay: 1500, easing: easeLine },
    );

    motion(
      root.querySelector(".compression-consequences"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 820, delay: 2200, easing: easeGlide },
    );
  }

  function playDifferenceField(root) {
    titleEntrance(root, ".s13-title", 60);

    motion(
      root.querySelector(".difference-grid"),
      [
        {
          opacity: 0.68,
          transform: "translate3d(0, 18px, 0)",
          clipPath: "inset(0 0 88% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 980, delay: 300, easing: easeExpo },
    );

    stagger(
      root,
      ".difference",
      [
        {
          opacity: 0.44,
          transform: "translate3d(0, 18px, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 760, delay: 560, easing: easeGlide },
      110,
    );

    motion(
      root.querySelector(".difference-pulse"),
      [
        {
          opacity: 0,
          transform: "translate3d(-300px, 0, 0)",
          offset: 0,
        },
        {
          opacity: 0.88,
          transform: "translate3d(720px, 0, 0)",
          offset: 0.5,
        },
        {
          opacity: 0,
          transform: "translate3d(1510px, 0, 0)",
          offset: 1,
        },
      ],
      { duration: 1180, delay: 620, easing: easeLine },
    );
  }

  function playCompressionFront(root) {
    titleEntrance(root, ".s14-title", 60);

    motion(
      root.querySelector(".compression-paths"),
      [
        {
          opacity: 0.72,
          transform: "translate3d(-18px, 16px, 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
        },
      ],
      { duration: 760, delay: 260, easing: easeGlide },
    );

    motion(
      root.querySelector(".agent-range"),
      [
        {
          opacity: 0.86,
          transform: "translate3d(30px, 0, 0)",
          clipPath: "inset(0 0 0 100% round 248px 0 0 248px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0 round 248px 0 0 248px)",
        },
      ],
      { duration: 980, delay: 420, easing: easeExpo },
    );

    stagger(
      root,
      ".compression-row",
      [
        {
          opacity: 0.54,
          transform: "translate3d(-22px, 0, 0)",
          clipPath: "inset(0 16% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 780, delay: 520, easing: easeGlide },
      120,
    );

    [".compression-beam-one", ".compression-beam-two"].forEach(
      (selector, index) =>
        motion(
          root.querySelector(selector),
          [
            {
              opacity: 0,
              transform: "translate3d(-110px, 0, 0) scaleX(.42)",
              offset: 0,
            },
            {
              opacity: 0.92,
              transform: "translate3d(80px, 0, 0) scaleX(1)",
              offset: 0.55,
            },
            {
              opacity: 0,
              transform: "translate3d(390px, 0, 0) scaleX(.28)",
              offset: 1,
            },
          ],
          {
            duration: 980,
            delay: 980 + index * 150,
            easing: easeLine,
          },
        ),
    );

    motion(
      root.querySelector(".range-front"),
      [
        {
          opacity: 0,
          transform: "translate3d(-26%, 0, 0) scale(.92)",
          offset: 0,
        },
        {
          opacity: 0.82,
          transform: "translate3d(-4%, 0, 0) scale(1)",
          offset: 0.54,
        },
        {
          opacity: 0,
          transform: "translate3d(18%, 0, 0) scale(1.06)",
          offset: 1,
        },
      ],
      { duration: 1260, delay: 940, easing: easeGlide },
    );

    motion(
      root.querySelector(".compression-outlook"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 18px, 0)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 820, delay: 1840, easing: easeExpo },
    );
  }

  function playCapabilities(root) {
    titleEntrance(root, ".s15-title", 70);

    motion(
      root.querySelector(".l2-intro"),
      [
        {
          opacity: 1,
          transform: "translate3d(-20px, 0, 0)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 820, delay: 300, easing: easeGlide },
    );

    motion(
      root.querySelector(".capability-system"),
      [
        {
          opacity: 1,
          transform: "translate3d(18px, 0, 0) scale(.994)",
          clipPath: "inset(8% 0 34% 80% round 220px 0 0 220px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          clipPath: "inset(0 0 0 0 round 70px 0 0 0)",
        },
      ],
      { duration: 1400, delay: 360, easing: easeExpo },
    );

    transientSweep(root.querySelector(".capability-sheen"), 650, 2000);

    stagger(
      root,
      ".capability-layer",
      [
        {
          opacity: 1,
          transform: "translate3d(18px, 0, 0)",
          clipPath: "inset(0 100% 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 680, delay: 700, easing: easeGlide },
      260,
    );
  }

  function playContextBridge(root) {
    titleEntrance(root, ".s16-title", 70);

    motion(
      root.querySelector('.evolution-level[aria-label="L2"]'),
      [
        {
          opacity: 0.62,
          transform: "translate3d(-20px, 0, 0)",
          filter: "blur(2px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 820, delay: 520, easing: easeGlide },
    );

    motion(
      root.querySelector(".level-bridge"),
      [
        {
          opacity: 0,
          transform: "translate3d(-24px, 0, 0) scaleX(.45)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scaleX(1)",
        },
      ],
      { duration: 760, delay: 900, easing: easeExpo },
    );

    motion(
      root.querySelector('.evolution-level[aria-label="L3"]'),
      [
        {
          opacity: 0,
          transform: "translate3d(-28px, 0, 0)",
          filter: "blur(4px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 920, delay: 1120, easing: easeGlide },
    );

    motion(
      root.querySelector(".context-platform"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 58px, 0) scale(.99)",
          clipPath: "inset(84% 0 0 0 round 50px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          clipPath: "inset(0 0 0 0 round 50px)",
        },
      ],
      { duration: 1320, delay: 1080, easing: easeExpo },
    );

    transientSweep(root.querySelector(".context-sheen"), 1320, 1900);

    motion(
      root.querySelector(".platform-heading"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 24px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 760, delay: 1320, easing: easeGlide },
    );

    stagger(
      root,
      ".platform-relations p",
      [
        { opacity: 0, transform: "translate3d(0, 18px, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 680, delay: 1860, easing: easeGlide },
      180,
    );

    motion(
      root.querySelector(".context-position"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 22px, 0)",
          filter: "blur(3px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 860, delay: 2580, easing: easeExpo },
    );
  }

  function playFinal(root) {
    titleEntrance(root, ".final-title", 100);

    motion(
      root.querySelector(".final-conclusion"),
      [
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          clipPath: "inset(0 0 0 99% round 196px 0 0 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0) scale(1)",
          clipPath: "inset(0 0 0 0 round 196px 0 0 0)",
        },
      ],
      { duration: 1540, delay: 620, easing: easeExpo },
    );

    motion(
      root.querySelector(".conclusion-glow"),
      [
        { opacity: 0, transform: "scale(.72)" },
        { opacity: 0.64, transform: "scale(1)" },
        { opacity: 0.22, transform: "scale(1.08)" },
      ],
      { duration: 2500, delay: 780, easing: easeGlide },
    );

    motion(
      root.querySelector(".final-evidence"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 26px, 0)",
          filter: "blur(4px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 920, delay: 1320, easing: easeGlide },
    );

    motion(
      root.querySelector(".final-context"),
      [
        {
          opacity: 0,
          transform: "translate3d(0, 26px, 0)",
          clipPath: "inset(0 0 100% 0)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
        },
      ],
      { duration: 980, delay: 1880, easing: easeGlide },
    );

    motion(
      root.querySelector(".final-divider"),
      [
        { opacity: 0.25, transform: "scaleX(0)" },
        { opacity: 1, transform: "scaleX(1)" },
      ],
      { duration: 960, delay: 2520, easing: easeExpo },
    );

    stagger(
      root,
      ".final-thesis span",
      [
        {
          opacity: 0,
          transform: "translate3d(0, 34px, 0)",
          clipPath: "inset(0 0 100% 0)",
          filter: "blur(5px)",
        },
        {
          opacity: 1,
          transform: "translate3d(0, 0, 0)",
          clipPath: "inset(0 0 0 0)",
          filter: "blur(0)",
        },
      ],
      { duration: 920, delay: 2940, easing: easeExpo },
      260,
    );
  }

  function startPageMotion(page) {
    currentPage = page;
    if (staticMode || !page.play) return;
    page.play(page.element);
    seekIfRequested();
  }

  function transitionTo(incoming, outgoing) {
    if (
      !outgoing ||
      incoming === outgoing ||
      staticMode ||
      fixedAt !== null
    ) {
      allSlides.forEach((slide) =>
        slide.classList.toggle("active", slide === incoming),
      );
      incoming.style.opacity = "";
      incoming.style.zIndex = "";
      return 0;
    }

    incoming.classList.add("active", "stage-arrival");
    outgoing.classList.add("active");
    incoming.style.zIndex = "1";
    outgoing.style.zIndex = "2";

    const outgoingAnimation = outgoing.animate(
      [
        { opacity: 1, offset: 0 },
        { opacity: 0.96, offset: 0.35 },
        { opacity: 0, offset: 1 },
      ],
      {
        duration: 180 * globalSpeed,
        easing: "cubic-bezier(.32, 0, .67, 0)",
        fill: "both",
      },
    );
    transitionAnimations.push(outgoingAnimation);

    outgoingAnimation.addEventListener(
      "finish",
      () => {
        outgoingAnimation.cancel();
        transitionAnimations = [];
        incoming.classList.remove("stage-arrival");
        outgoing.classList.remove("active");
        incoming.style.opacity = "";
        incoming.style.zIndex = "";
        outgoing.style.opacity = "";
        outgoing.style.zIndex = "";
      },
      { once: true },
    );

    return 140 * globalSpeed;
  }

  function playPage(index, initial = false) {
    clearContentRuntime();
    clearTransitionRuntime();
    pageIndex = Math.min(pages.length - 1, Math.max(0, index));
    const page = pages[pageIndex];
    const outgoing = currentSlide;
    currentPage = page;
    currentSlide = page.element;

    const transitionDelay = transitionTo(
      page.element,
      initial ? null : outgoing,
    );
    const startDelay =
      transitionDelay && page.page !== "E2-09" ? transitionDelay : 0;
    if (startDelay) {
      schedule(() => startPageMotion(page), startDelay);
    } else {
      startPageMotion(page);
    }

    if (staticMode) {
      count.value = `${page.page} · STATIC`;
    } else if (!page.play) {
      count.value = `${page.page} · STATIC BASE`;
    } else if (fixedAt !== null) {
      count.value = `${page.page} · ${fixedAt}ms`;
    } else {
      count.value = `${page.page} · AUTO`;
      const token = playToken;
      schedule(() => {
        if (token === playToken) count.value = `${page.page} · HOLD`;
      }, page.duration * globalSpeed + transitionDelay);
    }

    document.title = `T022 · O30 · ${page.page}`;
    const url = new URL(location.href);
    url.searchParams.set("page", String(pageIndex + 1));
    history.replaceState(null, "", url);
  }

  function nextPage() {
    if (pageIndex < pages.length - 1) playPage(pageIndex + 1);
  }

  function previousPage() {
    if (pageIndex > 0) playPage(pageIndex - 1);
  }

  previous.addEventListener("click", (event) => {
    event.stopPropagation();
    previousPage();
  });
  next.addEventListener("click", (event) => {
    event.stopPropagation();
    nextPage();
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".nav")) return;
    nextPage();
  });
  addEventListener("keydown", (event) => {
    if (["ArrowRight", "ArrowDown", " ", "PageDown"].includes(event.key)) {
      event.preventDefault();
      nextPage();
    } else if (
      ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(event.key)
    ) {
      event.preventDefault();
      previousPage();
    } else if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      playPage(pageIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      playPage(0);
    } else if (event.key === "End") {
      event.preventDefault();
      playPage(pages.length - 1);
    }
  });
  addEventListener("resize", fit);
  mediaReduce.addEventListener?.("change", () => location.reload());

  function createHeroRenderer(
    canvas,
    sourceImage,
    depthImage,
    fixedTime,
    playbackSpeed,
  ) {
    canvas.dataset.heroState = "loading";
    const gl =
      canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
      }) || canvas.getContext("experimental-webgl");
    if (!gl) {
      canvas.dataset.heroState = "webgl-unavailable";
      console.warn("[O30 Hero] WebGL 不可用，保留静态主视觉。");
      return { destroy() {} };
    }

    const vertexSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = a_position * .5 + .5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision highp float;
      uniform sampler2D u_source;
      uniform sampler2D u_depth;
      uniform vec2 u_pointer;
      uniform float u_scan;
      uniform float u_time;
      varying vec2 v_uv;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 345.45));
        p += dot(p, p + 34.345);
        return fract(p.x * p.y);
      }

      float contourAt(vec2 uv, float threshold) {
        float depth = texture2D(u_depth, uv).r;
        return 1.0 - smoothstep(.004, .026, abs(depth - threshold));
      }

      void main() {
        float depth = texture2D(u_depth, v_uv).r;
        vec2 drift = u_pointer * (depth - .48) * .010;
        drift += vec2(sin(u_time * .23), cos(u_time * .19)) * (depth - .5) * .0018;
        vec2 uv = clamp(v_uv + drift, vec2(.001), vec2(.999));
        vec3 source = texture2D(u_source, uv).rgb;
        float sourceLight = dot(source, vec3(.2126, .7152, .0722));
        vec2 grid = vec2(180.0, 101.25);
        vec2 cell = floor(v_uv * grid);
        vec2 cellUv = fract(v_uv * grid) - .5;
        float grain = hash(cell);
        float contour = contourAt(uv, u_scan);
        float halo =
          contourAt(uv + vec2(.0035, 0.0), u_scan) +
          contourAt(uv - vec2(.0035, 0.0), u_scan) +
          contourAt(uv + vec2(0.0, .0062), u_scan) +
          contourAt(uv - vec2(0.0, .0062), u_scan);
        halo *= .25;
        float wideHalo =
          contourAt(uv + vec2(.0080, 0.0), u_scan) +
          contourAt(uv - vec2(.0080, 0.0), u_scan) +
          contourAt(uv + vec2(0.0, .0142), u_scan) +
          contourAt(uv - vec2(0.0, .0142), u_scan);
        wideHalo *= .25;
        float cellShape = 1.0 - smoothstep(.10, .47, length(cellUv));
        float cellCore = contour * cellShape * smoothstep(.10, .95, grain);
        float sparkle = contour * cellShape * step(.985, grain) *
          (0.6 + .4 * sin(u_time * 7.0 + grain * 20.0));

        float scanActive = step(-.06, u_scan) * (1.0 - step(1.06, u_scan));
        float sourceLift = scanActive * contour * smoothstep(.035, .72, sourceLight);
        float scanLight = min(
          1.0,
          cellCore * 1.12 +
          contour * .22 +
          halo * .24 +
          wideHalo * .12 +
          sparkle * 1.1 +
          sourceLift * .34
        );

        float focus = smoothstep(.40, .68, v_uv.x);
        float depthPresence = smoothstep(.075, .72, depth);
        float ambientSeed = cellShape * smoothstep(.93, .995, grain);
        float twinkle = .56 + .44 * sin(
          u_time * (1.15 + grain * 1.8) + grain * 31.0
        );
        float ambientDust = ambientSeed * twinkle * focus *
          (.40 + .60 * depthPresence);
        float ambientThreshold = .29 + .13 * sin(u_time * .23);
        float ambientShell = contourAt(uv, ambientThreshold) *
          focus * (.35 + .65 * smoothstep(.08, .82, depth));

        vec3 cool = vec3(.72, .82, 1.0);
        vec3 warm = vec3(1.0, .975, .88);
        vec3 scanTint = mix(cool, warm, smoothstep(.08, .78, sourceLight));
        vec3 ambientTint = mix(vec3(.58, .70, .96), warm, depthPresence);
        vec3 color =
          scanTint * (
            cellCore * 1.18 +
            contour * .20 +
            halo * .28 +
            wideHalo * .18 +
            sparkle * 1.30
          ) +
          source * sourceLift * .58 +
          ambientTint * (ambientDust * .52 + ambientShell * .18);

        float alpha = clamp(
          scanLight * .80 + ambientDust * .18 + ambientShell * .075,
          0.0,
          .84
        );
        gl_FragColor = vec4(color, alpha);
      }
    `;

    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || "Shader compile failed");
      }
      return shader;
    }

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "Program link failed");
      }
    } catch (error) {
      canvas.dataset.heroState = "webgl-error";
      console.warn("[O30 Hero] WebGL 初始化失败，保留静态主视觉。", error);
      return { destroy() {} };
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const sourceLocation = gl.getUniformLocation(program, "u_source");
    const depthLocation = gl.getUniformLocation(program, "u_depth");
    const pointerLocation = gl.getUniformLocation(program, "u_pointer");
    const scanLocation = gl.getUniformLocation(program, "u_scan");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    gl.uniform1i(depthLocation, 0);
    gl.uniform1i(sourceLocation, 1);

    let destroyed = false;
    let frame = 0;
    let startedAt = performance.now();
    let textures = [];
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    function onPointerMove(event) {
      const rect = canvas.getBoundingClientRect();
      pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerTarget.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    }
    addEventListener("pointermove", onPointerMove, { passive: true });

    function waitForImage(input) {
      return new Promise((resolve, reject) => {
        const image = typeof input === "string" ? new Image() : input;
        if (!image) {
          reject(new Error("Hero texture element is missing"));
          return;
        }
        if (image.complete && image.naturalWidth) {
          resolve(image);
          return;
        }
        image.addEventListener("load", () => resolve(image), { once: true });
        image.addEventListener("error", reject, { once: true });
        if (typeof input === "string") image.src = input;
      });
    }

    function texture(unit, image) {
      const tex = gl.createTexture();
      gl.activeTexture(unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      return tex;
    }

    Promise.all([waitForImage(sourceImage), waitForImage(depthImage)])
      .then(([source, depth]) => {
        if (destroyed) return;
        const loadedTextures = [];
        try {
          loadedTextures.push(texture(gl.TEXTURE0, depth));
          loadedTextures.push(texture(gl.TEXTURE1, source));
        } catch (error) {
          loadedTextures.forEach((tex) => gl.deleteTexture(tex));
          throw error;
        }
        textures = loadedTextures;
        canvas.classList.add("is-ready");
        canvas.dataset.heroState = "ready";
        startedAt = performance.now();
        render(startedAt);
      })
      .catch((error) => {
        canvas.dataset.heroState = "texture-error";
        console.warn("[O30 Hero] 纹理加载失败，保留静态主视觉。", error);
      });

    function easeInOut(value) {
      return value < .5
        ? 2 * value * value
        : 1 - Math.pow(-2 * value + 2, 2) / 2;
    }

    function render(now) {
      if (destroyed || !textures.length) return;
      const elapsed =
        fixedTime === null
          ? (now - startedAt) / playbackSpeed
          : fixedTime / playbackSpeed;
      const seconds = elapsed / 1000;
      const phase = ((seconds % 10) + 10) % 10;
      const scanStart = 0;
      const scanDuration = 3.2;
      const progress =
        phase >= scanStart && phase <= scanStart + scanDuration
          ? easeInOut((phase - scanStart) / scanDuration)
          : phase > scanStart + scanDuration
            ? 1
            : 0;
      const scan =
        phase >= scanStart && phase <= scanStart + scanDuration
          ? -.05 + progress * 1.1
          : 1.2;

      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * .12;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * .12;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(pointerLocation, pointerCurrent.x, pointerCurrent.y);
      gl.uniform1f(scanLocation, scan);
      gl.uniform1f(timeLocation, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (fixedTime === null) frame = requestAnimationFrame(render);
    }

    return {
      destroy() {
        destroyed = true;
        cancelAnimationFrame(frame);
        removeEventListener("pointermove", onPointerMove);
        canvas.classList.remove("is-ready");
        canvas.dataset.heroState = "destroyed";
        textures.forEach((tex) => gl.deleteTexture(tex));
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      },
    };
  }

  fit();
  playPage(pageIndex, true);
})();
