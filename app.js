(() => {
  const projects = window.PORTFOLIO_PROJECTS || [];
  const hasGSAP = typeof window.gsap !== "undefined";
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (hasGSAP && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  const gridEl = document.getElementById("project-grid");
  const featuredCardEl = document.getElementById("featured-thesis-card");
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));

  const modalEl = document.getElementById("monograph-modal");
  const modalSheetEl = modalEl.querySelector(".monograph-sheet");
  const modalBodyEl = document.getElementById("monograph-body");
  const modalNumberEl = document.getElementById("monograph-number");
  const modalTopTitleEl = document.getElementById("monograph-topbar-title");
  const prevProjBtn = document.getElementById("monograph-prev");
  const nextProjBtn = document.getElementById("monograph-next");

  const lightboxEl = document.getElementById("lightbox");
  const lightboxStageEl = document.getElementById("lightbox-stage");
  const lightboxImgEl = document.getElementById("lightbox-img");
  const lightboxTitleEl = document.getElementById("lightbox-title");
  const lightboxDescEl = document.getElementById("lightbox-desc");
  const lightboxCounterEl = document.getElementById("lightbox-counter");
  const lightboxZoomBtn = document.getElementById("lightbox-zoom");
  const lightboxPrevBtn = document.getElementById("lightbox-prev");
  const lightboxNextBtn = document.getElementById("lightbox-next");
  const lightboxCloseBtn = document.getElementById("lightbox-close");

  const menuToggleBtn = document.getElementById("menu-toggle");
  const mobileDrawerEl = document.getElementById("mobile-drawer");

  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeToggleMobileBtn = document.getElementById("theme-toggle-mobile");
  const themeToggleLabel = document.getElementById("theme-toggle-label");

  let activeFilter = "all";
  let currentProjectIndex = -1;
  let currentZoneId = null;
  let currentLightboxPlates = [];
  let currentLightboxIndex = 0;
  let lastFocusedElement = null;

  /* --------------------------------------------------------------------------
     1. High-Visibility Custom Architectural Drafting Cursor
     -------------------------------------------------------------------------- */
  function initArchitecturalCursor() {
    const isFinePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const cursorRoot = document.getElementById("arch-cursor");
    const reticle = document.getElementById("cursor-reticle");
    const pin = document.getElementById("cursor-pin");
    const guideH = document.getElementById("cursor-guide-h");
    const guideV = document.getElementById("cursor-guide-v");
    const badge = document.getElementById("cursor-badge");

    if (!isFinePointer || !cursorRoot || !reticle || !pin) return;

    document.body.classList.add("has-custom-cursor");

    let activeHoverLabel = null;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;

    const setReticleX = hasGSAP
      ? gsap.quickTo(reticle, "x", { duration: 0.22, ease: "power3.out" })
      : (v) => (reticle.style.transform = `translate3d(${v}px, ${pointerY}px, 0)`);
    const setReticleY = hasGSAP
      ? gsap.quickTo(reticle, "y", { duration: 0.22, ease: "power3.out" })
      : (v) => (reticle.style.transform = `translate3d(${pointerX}px, ${v}px, 0)`);

    function updatePosition(x, y) {
      pointerX = x;
      pointerY = y;

      // Instant pinpoint crosshair center & drafting guides
      pin.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      guideH.style.transform = `translate3d(0, ${y}px, 0)`;
      guideV.style.transform = `translate3d(${x}px, 0, 0)`;

      // Smooth trailing architectural reticle
      setReticleX(x);
      setReticleY(y);

      // Flip coordinate/action badge to the left near the right viewport edge
      cursorRoot.classList.toggle("is-flip-x", x > window.innerWidth - 140);

      // Update live drafting coordinates when not showing an action label
      if (!activeHoverLabel) {
        const px = String(Math.round(x)).padStart(4, "0");
        const py = String(Math.round(y)).padStart(4, "0");
        badge.textContent = `X:${px} Y:${py}`;
      }
    }

    document.addEventListener(
      "pointermove",
      (e) => {
        if (!cursorRoot.classList.contains("is-visible")) {
          cursorRoot.classList.add("is-visible");
        }
        updatePosition(e.clientX, e.clientY);

        const target = e.target.closest(
          "[data-cursor], a, button, [role='tab'], .featured-media, .lightbox-img"
        );
        if (target) {
          const customLabel =
            target.getAttribute("data-cursor") ||
            (target.tagName === "A" ? "LINK ↗" : "SELECT");
          activeHoverLabel = customLabel;
          badge.textContent = customLabel;
          cursorRoot.classList.add("is-hover");
        } else {
          activeHoverLabel = null;
          cursorRoot.classList.remove("is-hover");
        }
      },
      { passive: true }
    );

    document.addEventListener("pointerdown", () => {
      cursorRoot.classList.add("is-down");
    });

    document.addEventListener("pointerup", () => {
      cursorRoot.classList.remove("is-down");
    });

    document.addEventListener("mouseleave", () => {
      cursorRoot.classList.remove("is-visible");
    });
  }

  /* --------------------------------------------------------------------------
     2. Paper / Cyanotype Blueprint Theme Toggle
     -------------------------------------------------------------------------- */
  function setTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    const isBlueprint = mode === "blueprint";
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isBlueprint));
      themeToggleBtn.setAttribute(
        "aria-label",
        isBlueprint
          ? "Switch to Paper gallery mode"
          : "Switch to Blueprint dark drafting mode"
      );
    }
    if (themeToggleMobileBtn) {
      themeToggleMobileBtn.setAttribute("aria-pressed", String(isBlueprint));
    }
    if (themeToggleLabel) {
      themeToggleLabel.textContent = isBlueprint ? "Paper" : "Blueprint";
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "paper";
    setTheme(current === "paper" ? "blueprint" : "paper");
  }

  if (themeToggleBtn) themeToggleBtn.addEventListener("click", toggleTheme);
  if (themeToggleMobileBtn) themeToggleMobileBtn.addEventListener("click", toggleTheme);

  /* --------------------------------------------------------------------------
     3. Right-Edge Architectural Elevation Scroll Ruler
     -------------------------------------------------------------------------- */
  function initElevationRuler() {
    const fillEl = document.getElementById("ruler-fill");
    const markerEl = document.getElementById("ruler-marker");
    const labelEl = document.getElementById("ruler-elevation");
    if (!fillEl || !markerEl || !labelEl) return;

    function updateRuler() {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      const elevMeters = (pct * 21.0).toFixed(1).padStart(4, "0");
      fillEl.style.height = `${pct * 100}%`;
      markerEl.style.top = `${pct * 100}%`;
      labelEl.textContent = `EL. +${elevMeters}m`;
    }

    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler, { passive: true });
    updateRuler();
  }

  /* --------------------------------------------------------------------------
     4. GSAP 3 + ScrollTrigger Architectural Motion System
     -------------------------------------------------------------------------- */
  function initMotionSystem() {
    if (!hasGSAP || prefersReducedMotion) return;

    // A. Orchestrated Hero Title Sheet Entrance
    const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
    heroTl
      .from(".title-line-inner", {
        yPercent: 110,
        duration: 0.95,
        stagger: 0.12
      })
      .from(
        ".js-hero-fade",
        {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08
        },
        "-=0.55"
      )
      .from(
        "#hero-wireframe",
        {
          scale: 1.06,
          opacity: 0,
          duration: 1.15,
          ease: "power2.out"
        },
        0.1
      );

    // B. Animated Architectural Counters (06 Projects, 57,833 SQM)
    document.querySelectorAll(".js-counter").forEach((el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      const pad = parseInt(el.dataset.pad, 10) || 0;
      const useComma = el.dataset.comma === "true";
      const obj = { val: 0 };

      gsap.to(obj, {
        val: target,
        duration: 1.35,
        delay: 0.35,
        ease: "power3.out",
        onUpdate: () => {
          const rounded = Math.round(obj.val);
          let out = useComma ? rounded.toLocaleString("en-US") : String(rounded);
          if (pad > 0) out = out.padStart(pad, "0");
          el.textContent = out;
        }
      });
    });

    // C. Scroll Parallax on Hero & Closing CAD Wireframes
    if (window.ScrollTrigger) {
      const heroWireframe = document.getElementById("hero-wireframe");
      if (heroWireframe) {
        gsap.to(heroWireframe, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.6
          }
        });
      }

      const closingWireframe = document.getElementById("closing-wireframe");
      if (closingWireframe) {
        gsap.fromTo(
          closingWireframe,
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: ".contact-section",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6
            }
          }
        );
      }

      // D. Scroll-Triggered Editorial Section Reveals
      document.querySelectorAll(".js-reveal").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.72,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true
          }
        });
      });
    }

    // E. Subtle Magnetic Pull on Primary CTAs (using gsap.quickTo per motion.csv)
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll(".js-magnetic").forEach((btn) => {
        const xTo = gsap.quickTo(btn, "x", {
          duration: 0.35,
          ease: "power3.out"
        });
        const yTo = gsap.quickTo(btn, "y", {
          duration: 0.35,
          ease: "power3.out"
        });

        btn.addEventListener("pointermove", (e) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - rect.left - rect.width / 2) * 0.22;
          const dy = (e.clientY - rect.top - rect.height / 2) * 0.22;
          xTo(dx);
          yTo(dy);
        });

        btn.addEventListener("pointerleave", () => {
          xTo(0);
          yTo(0);
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     5. Render Project Index Grid
     -------------------------------------------------------------------------- */
  function renderGrid(filter, animateEntrance = false) {
    const showFeatured = filter === "all" || filter === "mixed-use";
    if (featuredCardEl) {
      featuredCardEl.hidden = !showFeatured;
    }

    const filtered =
      filter === "all"
        ? projects
        : filter === "mixed-use"
        ? []
        : projects.filter((p) => p.category === filter);

    gridEl.hidden = filtered.length === 0;

    gridEl.innerHTML = filtered
      .map(
        (p) => `
      <article class="project-card" data-category="${p.category}">
        <button type="button" class="project-card-btn" data-open-project="${p.id}" data-cursor="OPEN ↗" aria-label="Open Project ${p.number}: ${p.title}">
          <div class="project-thumb">
            <img src="${p.cover}" alt="${p.title} — ${p.typology}" loading="lazy" />
          </div>
          <div class="project-card-body">
            <div class="project-card-head">
              <span class="project-num">${p.number}</span>
              <span class="project-typology">${p.typology}</span>
            </div>
            <h3 class="project-name">${p.title}</h3>
            <p class="project-summary">${p.summary}</p>
            <div class="project-card-footer">
              <span>Inspect Monograph</span>
              <span class="arrow" aria-hidden="true">→</span>
            </div>
          </div>
        </button>
      </article>
    `
      )
      .join("");

    if (hasGSAP && !prefersReducedMotion && filtered.length) {
      const cards = gridEl.querySelectorAll(".project-card");
      if (animateEntrance) {
        gsap.fromTo(
          cards,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform"
          }
        );
      } else if (window.ScrollTrigger) {
        gsap.from(cards, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: gridEl,
            start: "top 86%",
            once: true
          }
        });
      }
    }
  }

  /* --------------------------------------------------------------------------
     6. Filter Tabs
     -------------------------------------------------------------------------- */
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderGrid(activeFilter, true);
    });
  });

  /* --------------------------------------------------------------------------
     7. Monograph Modal (Case Study View)
     -------------------------------------------------------------------------- */
  function getActivePlatesForProject(project, zoneId) {
    const heroPlate = {
      src: project.cover,
      title: `${project.title} — Key Perspective`,
      caption: project.summary
    };
    if (project.zones && project.zones.length > 0) {
      const zone =
        project.zones.find((z) => z.id === zoneId) || project.zones[0];
      return [heroPlate, ...zone.plates];
    }
    return [heroPlate, ...(project.plates || [])];
  }

  function renderMonographContent(project, zoneId) {
    modalNumberEl.textContent = `PROJECT — ${project.number}`;
    modalTopTitleEl.textContent = project.title;

    const specsHtml = (project.specs || [])
      .map(
        (s) => `
      <div>
        <span class="mono-label">${s.label}</span>
        <span class="mono-spec-val">${s.value}</span>
      </div>
    `
      )
      .join("");

    const paragraphsHtml = (project.overview || [])
      .map((para) => `<p>${para}</p>`)
      .join("");

    let conceptsHtml = "";
    if (project.concepts && project.concepts.length) {
      conceptsHtml = `
        <h3 class="plates-section-heading">Material Concept</h3>
        <div class="concept-grid">
          ${project.concepts
            .map(
              (c) => `
            <div class="concept-card">
              <h4>${c.title}</h4>
              <p>${c.body}</p>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }

    let zonesTabsHtml = "";
    let platesToRender = project.plates || [];
    let zoneIntroHtml = "";

    if (project.zones && project.zones.length) {
      const activeZone =
        project.zones.find((z) => z.id === zoneId) || project.zones[0];
      currentZoneId = activeZone.id;
      platesToRender = activeZone.plates;

      zonesTabsHtml = `
        <div class="zone-tabs" role="tablist" aria-label="${project.title} building zones">
          ${project.zones
            .map(
              (z) => `
            <button
              type="button"
              class="zone-tab ${z.id === activeZone.id ? "is-active" : ""}"
              role="tab"
              aria-selected="${z.id === activeZone.id}"
              data-zone-id="${z.id}"
              data-cursor="ZONE"
            >
              ${z.label}
            </button>
          `
            )
            .join("")}
        </div>
      `;
      zoneIntroHtml = `<p class="zone-intro">${activeZone.intro}</p>`;
    } else {
      currentZoneId = null;
    }

    const platesHtml = platesToRender
      .map((plate, idx) => {
        const plateIndexInLightbox = idx + 1;
        const classes = [
          "plate-card",
          plate.wide ? "is-wide" : "",
          plate.cad ? "is-cad" : ""
        ]
          .filter(Boolean)
          .join(" ");

        return `
        <figure class="${classes}">
          <button type="button" class="plate-img-btn" data-open-plate="${plateIndexInLightbox}" data-cursor="${plate.cad ? "CAD +" : "ZOOM +"}" aria-label="Inspect ${plate.title}">
            <div class="plate-img-wrap">
              <img src="${plate.src}" alt="${plate.title}" loading="lazy" />
              ${plate.cad ? "" : '<span class="plate-zoom-hint">Expand ↗</span>'}
            </div>
          </button>
          <figcaption class="plate-meta">
            <div class="plate-meta-head">
              <h4 class="plate-title">${plate.title}</h4>
              ${plate.cad ? '<span class="plate-cad-tag">Click drawing to zoom ↗</span>' : ""}
            </div>
            <p class="plate-caption">${plate.caption}</p>
          </figcaption>
        </figure>
      `;
      })
      .join("");

    modalBodyEl.innerHTML = `
      <div class="mono-hero-grid">
        <button type="button" class="mono-hero-img-btn" data-open-plate="0" data-cursor="ZOOM +" aria-label="Expand ${project.title} primary render">
          <img src="${project.cover}" alt="${project.title} — ${project.typology}" />
          <span class="plate-zoom-hint">Expand Plate ↗</span>
        </button>

        <div>
          <span class="mono-kicker">Project ${project.number} · ${project.typology}</span>
          <h2 class="mono-project-title" id="monograph-title">${project.title}</h2>
          <p class="mono-project-subtitle">${project.location}</p>
          <div class="mono-paragraphs">${paragraphsHtml}</div>
          <div class="mono-specs">${specsHtml}</div>
        </div>
      </div>

      ${conceptsHtml}
      ${zonesTabsHtml}
      ${zoneIntroHtml}

      <h3 class="plates-section-heading">${project.zones ? "Architectural Renders & Technical Plates" : "Architectural Renders & Views"}</h3>
      <div class="plates-grid">
        ${platesHtml}
      </div>
    `;

    modalBodyEl.scrollTop = 0;

    if (hasGSAP && !prefersReducedMotion) {
      gsap.from(modalBodyEl.querySelectorAll(".plate-card"), {
        y: 20,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform"
      });
    }

    modalBodyEl.querySelectorAll("[data-zone-id]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        renderMonographContent(project, tabBtn.dataset.zoneId);
      });
    });

    const activePlates = getActivePlatesForProject(project, currentZoneId);
    modalBodyEl.querySelectorAll("[data-open-plate]").forEach((plateBtn) => {
      plateBtn.addEventListener("click", () => {
        const idx = parseInt(plateBtn.dataset.openPlate, 10) || 0;
        openLightbox(activePlates, idx);
      });
    });
  }

  function openProjectById(id, updateHash = true) {
    const idx = projects.findIndex((p) => p.id === id);
    if (idx === -1) return;

    const wasHidden = modalEl.hidden;
    if (wasHidden) {
      lastFocusedElement = document.activeElement;
    }

    currentProjectIndex = idx;
    const project = projects[idx];
    const initialZone = project.zones ? project.zones[0].id : null;
    renderMonographContent(project, initialZone);

    modalEl.hidden = false;
    document.body.classList.add("modal-open");

    if (wasHidden && hasGSAP && !prefersReducedMotion) {
      gsap.fromTo(
        modalSheetEl,
        { xPercent: 8, opacity: 0 },
        {
          xPercent: 0,
          opacity: 1,
          duration: 0.42,
          ease: "power3.out",
          clearProps: "transform"
        }
      );
    }

    modalSheetEl.focus();

    if (updateHash && window.location.hash !== `#project-${project.id}`) {
      history.pushState(null, "", `#project-${project.id}`);
    }
  }

  function closeMonograph(updateHash = true) {
    if (modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove("modal-open");
    currentProjectIndex = -1;

    if (updateHash && window.location.hash.startsWith("#project-")) {
      history.pushState(null, "", "#works");
    }

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  prevProjBtn.addEventListener("click", () => {
    if (currentProjectIndex < 0) return;
    const prevIdx = (currentProjectIndex - 1 + projects.length) % projects.length;
    openProjectById(projects[prevIdx].id);
  });

  nextProjBtn.addEventListener("click", () => {
    if (currentProjectIndex < 0) return;
    const nextIdx = (currentProjectIndex + 1) % projects.length;
    openProjectById(projects[nextIdx].id);
  });

  document.querySelectorAll("[data-close-monograph]").forEach((el) => {
    el.addEventListener("click", () => closeMonograph());
  });

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-project]");
    if (!trigger) return;
    openProjectById(trigger.dataset.openProject);
  });

  /* --------------------------------------------------------------------------
     8. Zoomable Plate Lightbox
     -------------------------------------------------------------------------- */
  function updateLightboxView() {
    const plate = currentLightboxPlates[currentLightboxIndex];
    if (!plate) return;

    lightboxImgEl.src = plate.src;
    lightboxImgEl.alt = plate.title;
    lightboxTitleEl.textContent = plate.title;
    lightboxDescEl.textContent = plate.caption || "";
    lightboxCounterEl.textContent = `${String(currentLightboxIndex + 1).padStart(
      2,
      "0"
    )} / ${String(currentLightboxPlates.length).padStart(2, "0")}`;

    setLightboxZoom(false);
  }

  function setLightboxZoom(zoomed) {
    lightboxStageEl.classList.toggle("is-zoomed", zoomed);
    lightboxZoomBtn.setAttribute("aria-pressed", String(zoomed));
    lightboxZoomBtn.textContent = zoomed ? "Fit Screen" : "Zoom 2×";
    lightboxImgEl.setAttribute("data-cursor", zoomed ? "FIT −" : "ZOOM +");
  }

  function openLightbox(plates, startIndex) {
    currentLightboxPlates = plates;
    currentLightboxIndex = startIndex;
    updateLightboxView();
    lightboxEl.hidden = false;
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    if (lightboxEl.hidden) return;
    lightboxEl.hidden = true;
    setLightboxZoom(false);
  }

  lightboxZoomBtn.addEventListener("click", () => {
    setLightboxZoom(!lightboxStageEl.classList.contains("is-zoomed"));
  });

  lightboxImgEl.addEventListener("click", () => {
    setLightboxZoom(!lightboxStageEl.classList.contains("is-zoomed"));
  });

  lightboxPrevBtn.addEventListener("click", () => {
    if (!currentLightboxPlates.length) return;
    currentLightboxIndex =
      (currentLightboxIndex - 1 + currentLightboxPlates.length) %
      currentLightboxPlates.length;
    updateLightboxView();
  });

  lightboxNextBtn.addEventListener("click", () => {
    if (!currentLightboxPlates.length) return;
    currentLightboxIndex =
      (currentLightboxIndex + 1) % currentLightboxPlates.length;
    updateLightboxView();
  });

  lightboxCloseBtn.addEventListener("click", closeLightbox);

  /* --------------------------------------------------------------------------
     9. Keyboard Shortcuts & Hash Deep-Linking
     -------------------------------------------------------------------------- */
  document.addEventListener("keydown", (e) => {
    if (!lightboxEl.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") lightboxPrevBtn.click();
      if (e.key === "ArrowRight") lightboxNextBtn.click();
      return;
    }

    if (!modalEl.hidden && e.key === "Escape") {
      closeMonograph();
    }
  });

  function syncFromHash() {
    const hash = window.location.hash;
    if (hash.startsWith("#project-")) {
      const id = hash.replace("#project-", "");
      openProjectById(id, false);
    } else if (!modalEl.hidden) {
      closeMonograph(false);
    }
  }

  window.addEventListener("hashchange", syncFromHash);

  /* --------------------------------------------------------------------------
     10. Mobile Drawer & Copy Buttons
     -------------------------------------------------------------------------- */
  if (menuToggleBtn && mobileDrawerEl) {
    menuToggleBtn.addEventListener("click", () => {
      const isOpen = !mobileDrawerEl.hidden;
      mobileDrawerEl.hidden = isOpen;
      menuToggleBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileDrawerEl.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawerEl.hidden = true;
        menuToggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "Copied";
      } catch {
        const ta = document.createElement("textarea");
        ta.value = value;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        btn.textContent = "Copied";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1800);
    });
  });

  /* --------------------------------------------------------------------------
     Initialize All Systems
     -------------------------------------------------------------------------- */
  renderGrid("all", false);
  initArchitecturalCursor();
  initElevationRuler();
  initMotionSystem();
  syncFromHash();
})();
