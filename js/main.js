/**
 * Browser UI loop — wires input to GameEngine pure logic.
 */
(function () {
  "use strict";

  const engine = window.GameEngine;
  const renderMod = window.GameRender;
  const content = window.GameContent;

  let state = engine.beginGame();
  let verb = "walk"; // walk | look | pick | use | talk
  let hoverId = null;
  let cam = null;
  let animT = 0;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const messageEl = document.getElementById("message-bar");
  const invEl = document.getElementById("inventory");
  const sceneLabel = document.getElementById("scene-label");
  const cutsceneOverlay = document.getElementById("cutscene-overlay");
  const cutsceneText = document.getElementById("cutscene-text");
  const titleEl = document.getElementById("game-title");
  const phaseEl = document.getElementById("phase-label");

  titleEl.textContent = content.TITLE;

  function resize() {
    const wrap = document.getElementById("stage-wrap");
    const r = wrap.getBoundingClientRect();
    canvas.width = Math.floor(r.width);
    canvas.height = Math.floor(r.height);
  }
  window.addEventListener("resize", resize);
  resize();

  function setState(next) {
    state = next;
    syncUI();
  }

  function syncUI() {
    // message
    messageEl.innerHTML =
      '<span class="prompt">&gt;</span>' + escapeHtml(state.message || "");

    // scene / phase
    const scene = engine.getScene(state);
    sceneLabel.textContent = scene
      ? scene.name
      : state.phase === "intro"
        ? "Introduction"
        : state.phase === "ending"
          ? "The End"
          : "—";
    phaseEl.textContent = phaseLabel(state.phase);

    // act2 UI mode (no inventory management)
    document.body.classList.toggle("act2-mode", state.phase === "act2");

    // inventory
    invEl.innerHTML = "";
    if (state.phase !== "act2") {
      engine.getInventoryDetails(state).forEach(function (item) {
        const btn = document.createElement("button");
        btn.className =
          "inv-item" + (state.selectedItem === item.id ? " selected" : "");
        btn.textContent = item.name;
        btn.title = item.description;
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          if (verb === "look") {
            const r = engine.examineItem(state, item.id);
            setState(r.state);
          } else {
            const r = engine.selectItem(state, item.id);
            setState(r.state);
            verb = "use";
            syncVerbs();
          }
        });
        invEl.appendChild(btn);
      });
    }

    // cutscene overlay
    if (state.mode === "cutscene") {
      cutsceneOverlay.classList.add("visible");
      cutsceneText.textContent = state.message || "";
    } else {
      cutsceneOverlay.classList.remove("visible");
    }

    // return button visibility via message when printed
    const returnBtn = document.getElementById("btn-return");
    if (returnBtn) {
      returnBtn.style.display =
        state.flags.reportPrinted &&
        !state.flags.deliveredToCeo &&
        state.scene !== "cubeville_return"
          ? "inline-block"
          : "none";
    }
  }

  function phaseLabel(p) {
    switch (p) {
      case "intro":
        return "Intro";
      case "act1":
        return "Act 1: Coffee Pot Chaos";
      case "act2":
        return "Act 2: Don't be Chicken";
      case "act3":
        return "Act 3: An Electric Personality";
      case "ending":
        return "The End";
      default:
        return p;
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function syncVerbs() {
    document.querySelectorAll(".verb-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-verb") === verb);
    });
  }

  document.querySelectorAll(".verb-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      verb = b.getAttribute("data-verb");
      if (verb !== "use") {
        // keep selection for use; clear for others optional
      }
      syncVerbs();
    });
  });

  cutsceneOverlay.addEventListener("click", function () {
    if (state.mode === "cutscene") {
      const r2 = engine.apply(state, { type: "advance" });
      setState(r2.state);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.code === "Space" || e.key === "Enter") {
      if (state.mode === "cutscene") {
        e.preventDefault();
        const r2 = engine.apply(state, { type: "advance" });
        setState(r2.state);
      }
    }
  });

  const returnBtn = document.getElementById("btn-return");
  if (returnBtn) {
    returnBtn.addEventListener("click", function () {
      const r = engine.tryReturnToOffice(state);
      setState(r.state);
    });
  }

  function hotspotAt(worldX, worldY) {
    const list = engine.getVisibleHotspots(state);
    // topmost last-drawn preference: reverse
    for (let i = list.length - 1; i >= 0; i--) {
      const hs = list[i];
      if (
        worldX >= hs.x &&
        worldX <= hs.x + hs.w &&
        worldY >= hs.y &&
        worldY <= hs.y + hs.h
      ) {
        return hs;
      }
    }
    return null;
  }

  canvas.addEventListener("mousemove", function (e) {
    if (!cam || state.mode === "cutscene") {
      hoverId = null;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const world = renderMod.screenToWorld(mx, my, cam, state.scrollX);
    if (!world) {
      hoverId = null;
      return;
    }
    const hs = hotspotAt(world.x, world.y);
    hoverId = hs ? hs.id : null;
    canvas.title = hs ? hs.name : "";
  });

  canvas.addEventListener("click", function (e) {
    if (state.mode === "cutscene") {
      const r2 = engine.apply(state, { type: "advance" });
      setState(r2.state);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const world = renderMod.screenToWorld(mx, my, cam, state.scrollX);
    if (!world) return;

    const hs = hotspotAt(world.x, world.y);

    // Walk / scroll toward click
    if (!hs || verb === "walk") {
      walkToward(world.x, world.y, hs);
      if (hs && verb === "walk") {
        // also try default interact for exits
        if (hs.exit || hs.id === "building_exit" || hs.id === "crosswalk" || hs.id === "road" || hs.id === "alley_entrance") {
          interact(hs);
        }
      }
      return;
    }

    if (hs) interact(hs);
  });

  function walkToward(wx, wy, hs) {
    const scene = engine.getScene(state);
    if (!scene) return;
    let s = engine.cloneState(state);
    s.playerX = Math.max(40, Math.min(scene.width - 40, wx));
    s.playerY = Math.max(200, Math.min(400, wy));
    if (scene.scrollable) {
      const targetScroll = s.playerX - renderMod.VIEW_W / 2;
      s.scrollX = Math.max(
        0,
        Math.min(scene.width - renderMod.VIEW_W, targetScroll)
      );
    }
    if (!hs) {
      s.message = "Stanley walks.";
    }
    setState(s);
  }

  function interact(hs) {
    let r;
    if (verb === "look") {
      r = engine.look(state, hs.id);
    } else if (verb === "pick") {
      r = engine.pickUp(state, hs.id);
    } else if (verb === "talk") {
      r = engine.talk(state, hs.id);
    } else if (verb === "use") {
      r = engine.useOn(state, hs.id);
    } else {
      // walk default already handled
      r = engine.useOn(
        (function () {
          const s = engine.cloneState(state);
          s.selectedItem = null;
          return s;
        })(),
        hs.id
      );
    }
    // keep player near hotspot
    let s = r.state;
    s.playerX = hs.x + hs.w / 2;
    s.playerY = Math.min(400, hs.y + hs.h + 20);
    const scene = engine.getScene(s);
    if (scene && scene.scrollable) {
      const targetScroll = s.playerX - renderMod.VIEW_W / 2;
      s.scrollX = Math.max(
        0,
        Math.min(scene.width - renderMod.VIEW_W, targetScroll)
      );
    }
    setState(s);
  }

  // Auto-toggle walk sign on street for Act 2
  setInterval(function () {
    if (state.phase === "act2" && state.scene === "street" && state.mode === "game") {
      // gentle auto flip every ~4s unless player just toggled — always flip for life
      animT++;
      if (animT % 8 === 0) {
        const r = engine.setWalkSign(state, !state.flags.walkSignOn);
        // preserve message if important
        const msg = state.message;
        r.state.message = msg;
        state = r.state;
      }
    }
  }, 500);

  function frame() {
    cam = renderMod.render(
      ctx,
      state,
      engine,
      hoverId,
      canvas.width,
      canvas.height
    );
    requestAnimationFrame(frame);
  }

  syncVerbs();
  syncUI();
  requestAnimationFrame(frame);
})();
