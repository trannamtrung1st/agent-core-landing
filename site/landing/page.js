(() => {
  const steps = [...document.querySelectorAll(".timeline > li")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const art = document.querySelector(".art");
  const header = document.querySelector("header");
  const links = [...header.querySelectorAll("nav a")];
  const targets = links.map(link => document.querySelector(link.hash));
  const scenarios = document.querySelector(".scenarios");
  const activeCase = () => `[data-case="${scenarios.querySelector(":checked").value}"]`;
  const ideasChoice = scenarios.querySelector('[value="ideas"]');

  function playback(button, playing, name) {
    button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + name);
    button.querySelector("use").setAttribute("href", playing ? "#pause" : "#play");
  }

  function setupMenu() {
    const button = header.querySelector(".menu");
    const nav = header.querySelector("nav");
    const compact = matchMedia("(max-width: 999px)");
    function setOpen(open) {
      if (button.getAttribute("aria-expanded") === String(open)) return;
      button.setAttribute("aria-expanded", String(open));
      button.querySelector("use").setAttribute("href", open ? "#close" : "#menu");
    }
    button.onclick = () => setOpen(button.getAttribute("aria-expanded") !== "true");
    nav.onclick = () => setOpen(false);
    header.addEventListener("keydown", event => {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        button.focus();
      }
    });
    function dismiss(event) {
      if (!nav.contains(event.target) && !button.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    compact.addEventListener("change", () => setOpen(false));
  }

  // The captions and example screens have a single source, even in the timed tour.
  function setupDemo() {
    const slides = [...steps, document.querySelector("#approval")];
    const dialog = document.querySelector(".tour");
    const picker = dialog.querySelector("select");
    const symbol = dialog.querySelector(".picker use");
    const choices = [...scenarios.querySelectorAll("input")];
    for (const choice of choices) {
      picker.add(new Option(choice.labels[0].querySelector("span").textContent, choice.value));
    }
    const [close, previous, toggle, next] = dialog.querySelectorAll("button");
    const slide = dialog.querySelector(".slide");
    const position = dialog.querySelector(".step");
    const progress = dialog.querySelector(".progress");
    const footer = position.closest(".player-bar");
    const gallery = document.querySelector("#story .ideas");
    const launcher = document.querySelector(".play-story");
    const segments = slides.map(() => progress.appendChild(document.createElement("span")));
    let index = 0;
    let timer;

    function syncLauncher() {
      const name = ideasChoice.checked ? "Open gallery" : "Play scenario";
      launcher.setAttribute("aria-label", name);
      launcher.querySelector("span").textContent = name;
      launcher.querySelector("use").setAttribute("href", ideasChoice.checked ? "#expand" : "#play");
    }

    function play(enabled) {
      clearTimeout(timer);
      timer = enabled ? setTimeout(() => show(index + 1, true), 6500) : null;
      playback(toggle, enabled, "demo");
      if (index === slides.length - 1) {
        toggle.setAttribute("aria-label", "Replay demo");
        toggle.querySelector("use").setAttribute("href", "#replay");
      }
    }

    function show(number, autoplay) {
      index = number;
      const label = choices[picker.selectedIndex].labels[0];
      symbol.setAttribute("href", label.querySelector("use").getAttribute("href"));
      progress.hidden = footer.hidden = ideasChoice.checked;
      slide.scrollTop = 0;
      if (ideasChoice.checked) {
        play(false);
        slide.replaceChildren(gallery.cloneNode(true));
        return;
      }
      const step = slides[index];
      const heading = step.querySelector(`h2, .copy ${activeCase()} h3`).cloneNode(true);
      heading.removeAttribute("id");
      heading.classList.add("scene");
      slide.replaceChildren(heading, step.querySelector("figure" + activeCase()).cloneNode(true));
      position.textContent = `Step ${index + 1} of ${slides.length}`;
      segments.forEach((segment, i) => segment.classList.toggle("reached", i <= index));
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      play(autoplay && !next.disabled);
      if (document.activeElement?.disabled) toggle.focus({ preventScroll: true });
    }

    syncLauncher();
    scenarios.addEventListener("change", syncLauncher);
    for (const launch of [document.querySelector(".demo"), launcher]) {
      launch.hidden = false;
      launch.onclick = () => {
        if (launch !== launcher && ideasChoice.checked) {
          choices[0].checked = true;
          syncLauncher();
          requestUpdate();
        }
        picker.value = scenarios.querySelector(":checked").value;
        show(0, !reduced.matches);
        dialog.showModal();
      };
    }
    picker.onpointerdown = () => play(false);
    picker.onchange = () => {
      choices[picker.selectedIndex].checked = true;
      syncLauncher();
      show(0, false);
      requestUpdate();
    };
    previous.onclick = () => show(index - 1, false);
    next.onclick = () => show(index + 1, false);
    toggle.onclick = () => next.disabled ? show(0, true) : play(!timer);
    dialog.onkeydown = event => {
      if (event.target === picker || ideasChoice.checked) return;
      if (event.key === "ArrowLeft") previous.click();
      if (event.key === "ArrowRight") next.click();
    };
    close.onclick = () => dialog.close();
    dialog.onclose = () => play(false);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && dialog.open) play(false);
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches && dialog.open) play(false);
    });
  }

  // Each Admin topic keeps its own position while the full-screen viewer spans the whole tour.
  function setupPreviews() {
    const screenTitle = link => link.getAttribute("aria-label").split(" — ")[1] ?? "Chat";
    const template = document.querySelector("#preview-controls");
    for (const preview of document.querySelectorAll(".gallery .preview")) {
      const screens = [...preview.querySelectorAll(".screen")];
      const controls = template.content.firstElementChild.cloneNode(true);
      const [back, forward] = controls.querySelectorAll("button");
      const position = controls.querySelector(".position");
      const title = controls.querySelector("strong");
      back.hidden = forward.hidden = position.hidden = screens.length === 1;
      let current = 0;
      function move(delta) {
        current = (current + delta + screens.length) % screens.length;
        screens.forEach((screen, index) => { screen.hidden = index !== current; });
        title.textContent = screenTitle(screens[current]);
        position.textContent = `${current + 1} / ${screens.length}`;
      }
      back.onclick = () => move(-1);
      forward.onclick = () => move(1);
      move(0);
      preview.insertBefore(controls, screens[0]);
    }

    // Keep the links usable in new tabs and browsers without dialogs.
    const dialog = document.querySelector(".viewer");
    if (!dialog.showModal) return;
    const viewport = dialog.querySelector(".viewport");
    const title = dialog.querySelector(".screen-info strong");
    const caption = dialog.querySelector(".screen-info p");
    const links = [...document.querySelectorAll(".screen")];
    const [previous, next, zoom, close] = dialog.querySelectorAll("button");
    const position = dialog.querySelector(".position");
    let current;

    function magnify(enabled, x = .5, y = 0) {
      viewport.classList.toggle("magnified", enabled);
      zoom.textContent = enabled ? "Fit to screen" : "Zoom in";
      viewport.scrollLeft = x * viewport.scrollWidth - viewport.clientWidth / 2;
      viewport.scrollTop = y * viewport.scrollHeight - viewport.clientHeight / 2;
    }
    function show(index) {
      current = (index + links.length) % links.length;
      const link = links[current];
      const image = link.querySelector("img").cloneNode();
      image.loading = "eager";
      viewport.replaceChildren(image);
      title.textContent = screenTitle(link);
      caption.textContent = image.alt;
      position.textContent = `${current + 1} / ${links.length}`;
      magnify(false);
    }
    previous.onclick = () => show(current - 1);
    next.onclick = () => show(current + 1);
    zoom.onclick = () => magnify(!viewport.classList.contains("magnified"));
    // Keep the detail the visitor tapped in view when the image expands.
    viewport.onclick = event => {
      if (!event.target.matches("img")) return;
      const { width, height } = event.target.getBoundingClientRect();
      magnify(!viewport.classList.contains("magnified"), event.offsetX / width, event.offsetY / height);
    };
    close.onclick = () => dialog.close();
    dialog.onkeydown = event => {
      if (viewport.classList.contains("magnified")) return;
      if (event.key === "ArrowRight") show(current + 1);
      if (event.key === "ArrowLeft") show(current - 1);
    };
    for (const [index, link] of links.entries()) {
      link.setAttribute("aria-haspopup", "dialog");
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dialog.showModal();
        show(index);
      };
    }
  }

  // Construct a woven sound field once. Only the groups move, never individual paths.
  function drawSignal() {
    const field = art.querySelector(".field");
    const ripples = art.querySelector("#ripples");
    const { sin, cos, PI } = Math;
    const svg = (parent, tag, attributes) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      parent.append(node);
      return node;
    };

    for (let i = 0; i < 32; i++) {
      const t = i / 31;
      svg(ripples, "path", {
        d: `M-580 70 C-375 ${220 * t - 180} -265 ${275 - t * 220} -80 24 S270 ${-210 + 310 * t} 620 -42`,
        "stroke-width": .65, opacity: .33
      });
    }

    // Cross sections of a rippling torus. The denser folds catch more light.
    for (let layer = 0; layer < 2; layer++) {
      const band = svg(field, "g", { stroke: "url(#thread)", "stroke-width": layer ? .8 : 1 });
      for (let i = 0; i < 128; i++) {
        const phase = i / 128 * 2 * PI;
        let path = "";
        for (let j = 0; j < 144; j++) {
          const a = j / 144 * 2 * PI;
          const r = 189 + 63 * cos(phase + 2 * a) + 23 * sin(3 * a - phase) + 10 * cos(5 * a);
          const x = r * cos(a) + 20 * sin(phase - a);
          const y = r * sin(a) * (layer ? .83 : 1) + 48 * sin(phase + 2 * a);
          path += (j ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
        }
        svg(band, "path", { d: path + "Z", opacity: layer ? .49 : .74 });
      }
    }
    const dust = svg(field, "g", { fill: "#b9d5ff" });
    for (let i = 1; i <= 640; i++) {
      const a = i * 2.4;
      const r = 256 + 92 * sin(i * 171.3) * sin(i * 33.9);
      svg(dust, "circle", {
        cx: (r * cos(a)).toFixed(1), cy: (r * sin(a)).toFixed(1),
        r: i % 17 === 0 ? 1.5 : .7, opacity: .5 + .4 * sin(i)
      });
    }
    art.querySelector(".still").remove();
    const motion = art.querySelector(".motion");
    motion.hidden = false;
    motion.onclick = () => playback(motion, !art.classList.toggle("paused"), "animation");
  }

  // Native scroll stays reversible. The nearest paragraph selects the pinned example.
  const copies = steps.map(step => step.querySelector(".copy"));
  const stacked = window.matchMedia("(max-width: 900px), (max-height: 679px)");
  const clamp = value => Math.min(1, Math.max(0, value));
  let activeSection;
  let scheduled = false;
  function update() {
    scheduled = false;
    const section = targets.findLastIndex(target => target.getBoundingClientRect().top <= innerHeight * .36);
    const visible = targets[0].getBoundingClientRect().bottom > 0;
    header.classList.toggle("scrolled", scrollY > 0);
    if (section !== activeSection) {
      activeSection = section;
      links.forEach((link, i) => {
        if (i === section) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    art.classList.toggle("away", !visible);
    if (visible && !reduced.matches) {
      art.style.setProperty("--shift", scrollY * .12 + "px");
      art.style.setProperty("--turn", scrollY * .05 + "deg");
    }
    if (ideasChoice.checked) return;
    // On phones the example is below its heading, so track the entire step.
    const guide = stacked.matches ? Math.min(innerHeight / 2, 380) : innerHeight * .54;
    const distances = (stacked.matches ? steps : copies).map(item => {
      const rect = item.getBoundingClientRect();
      return rect.top + rect.height / 2 - guide;
    });
    const nearest = distances.reduce((best, d, i) => Math.abs(d) < Math.abs(distances[best]) ? i : best, 0);
    const figureSelector = "figure" + activeCase();
    const reveals = stacked.matches && !reduced.matches
      ? steps.map(step => clamp((innerHeight - step.querySelector(figureSelector).getBoundingClientRect().top) / (innerHeight * .36)))
      : [];
    steps.forEach((step, i) => {
      step.classList.toggle("current", i === nearest);
      if (reveals.length) step.style.setProperty("--reveal", reveals[i]);
      if (!stacked.matches && !reduced.matches && i < steps.length - 1) {
        const fraction = -distances[i] / (distances[i + 1] - distances[i]);
        step.style.setProperty("--progress", clamp(fraction) * 100 + "%");
      }
    });
  }
  function requestUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }

  document.body.classList.add("enhanced");
  scenarios.onchange = () => {
    // A new story starts at step one without replaying the intervening steps backwards.
    document.querySelector("#story").scrollIntoView({ block: "start", behavior: "instant" });
    update();
  };
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  reduced.addEventListener("change", requestUpdate);
  document.fonts.ready.then(requestUpdate);
  update();
  setupMenu();
  setupDemo();
  setupPreviews();
  drawSignal();
})();
