/**
 * Canvas renderer for scenes, Stanley, hotspots.
 */
(function (root) {
  "use strict";

  const VIEW_W = 800;
  const VIEW_H = 420;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStanley(ctx, x, y, dirty) {
    ctx.save();
    ctx.translate(x, y);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // legs
    ctx.fillStyle = dirty ? "#4a3a2a" : "#2c3e6b";
    ctx.fillRect(-10, -8, 8, 22);
    ctx.fillRect(2, -8, 8, 22);
    // body (shirt)
    ctx.fillStyle = dirty ? "#6b5a40" : "#e8e0d0";
    drawRoundedRect(ctx, -14, -40, 28, 34, 4);
    ctx.fill();
    // tie
    ctx.fillStyle = "#8b1a1a";
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(5, -20);
    ctx.lineTo(0, -8);
    ctx.lineTo(-5, -20);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.fillStyle = "#e0b896";
    ctx.beginPath();
    ctx.arc(0, -52, 14, 0, Math.PI * 2);
    ctx.fill();
    // hair
    ctx.fillStyle = "#3a2a1a";
    ctx.beginPath();
    ctx.arc(0, -58, 12, Math.PI, 0);
    ctx.fill();
    // eyes
    ctx.fillStyle = "#1a1520";
    ctx.fillRect(-6, -54, 3, 3);
    ctx.fillRect(3, -54, 3, 3);
    // intern badge
    ctx.fillStyle = "#d4a84b";
    ctx.fillRect(8, -32, 8, 6);
    ctx.restore();
  }

  function paintBackground(ctx, sceneId, scrollX, sceneW, flags) {
    const w = sceneW || VIEW_W;
    if (sceneId === "cubeville" || sceneId === "cubeville_return") {
      // floor
      ctx.fillStyle = "#3d4555";
      ctx.fillRect(0, 300, w, 180);
      // carpet stripes
      ctx.fillStyle = "#353c4a";
      for (let i = 0; i < w; i += 40) {
        ctx.fillRect(i, 300, 20, 180);
      }
      // wall
      ctx.fillStyle = "#c4b8a0";
      ctx.fillRect(0, 0, w, 300);
      // cubicle walls
      for (let i = 0; i < w; i += 200) {
        ctx.fillStyle = "#6a8a9a";
        ctx.fillRect(i + 20, 120, 160, 160);
        ctx.fillStyle = "#5a7a8a";
        ctx.fillRect(i + 30, 140, 60, 50);
        ctx.fillStyle = "#2a3040";
        ctx.fillRect(i + 100, 200, 50, 40);
      }
      // ceiling lights
      ctx.fillStyle = "#f5f0d0";
      for (let i = 80; i < w; i += 200) {
        ctx.fillRect(i, 20, 60, 8);
      }
      if (sceneId === "cubeville_return") {
        ctx.fillStyle = "rgba(40,20,20,0.15)";
        ctx.fillRect(0, 0, w, VIEW_H);
      }
    } else if (sceneId === "breakroom") {
      ctx.fillStyle = "#4a5560";
      ctx.fillRect(0, 300, w, 180);
      ctx.fillStyle = "#d8cfc0";
      ctx.fillRect(0, 0, w, 300);
      // counter
      ctx.fillStyle = "#8b6914";
      ctx.fillRect(250, 260, 200, 50);
      // coffee pot
      ctx.fillStyle = "#222";
      ctx.fillRect(320, 200, 50, 60);
      ctx.fillStyle = "#88aacc";
      ctx.fillRect(330, 210, 30, 30);
      // exit door
      ctx.fillStyle = "#5a4030";
      ctx.fillRect(680, 140, 80, 180);
      ctx.fillStyle = "#d4a84b";
      ctx.beginPath();
      ctx.arc(740, 230, 5, 0, Math.PI * 2);
      ctx.fill();
      // angry woman placeholder circle if not drawn as hotspot
    } else if (sceneId === "street" || sceneId === "street_far") {
      // sky
      const grd = ctx.createLinearGradient(0, 0, 0, 200);
      grd.addColorStop(0, "#4a6a9a");
      grd.addColorStop(1, "#8ab0d0");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, 200);
      // buildings far
      ctx.fillStyle = "#3a4050";
      for (let i = 0; i < w; i += 120) {
        ctx.fillRect(i + 10, 60, 90, 140);
        ctx.fillStyle = "#e8d080";
        for (let wy = 80; wy < 180; wy += 25) {
          for (let wx = 0; wx < 70; wx += 20) {
            ctx.fillRect(i + 20 + wx, wy, 12, 14);
          }
        }
        ctx.fillStyle = "#3a4050";
      }
      // road
      ctx.fillStyle = "#333840";
      ctx.fillRect(0, 200, w, 100);
      ctx.strokeStyle = "#d4a84b";
      ctx.setLineDash([20, 15]);
      ctx.beginPath();
      ctx.moveTo(0, 250);
      ctx.lineTo(w, 250);
      ctx.stroke();
      ctx.setLineDash([]);
      // sidewalks
      ctx.fillStyle = "#8a8680";
      ctx.fillRect(0, 300, w, 120);
      ctx.fillRect(0, 160, w, 40);
      // cars
      if (sceneId === "street") {
        ctx.fillStyle = "#c45c5c";
        ctx.fillRect(150, 220, 60, 28);
        ctx.fillStyle = "#4a7ab0";
        ctx.fillRect(400, 235, 70, 28);
        ctx.fillStyle = "#5b9e6f";
        ctx.fillRect(700, 215, 55, 28);
        ctx.fillStyle = "#d4a84b";
        ctx.fillRect(1000, 230, 65, 28);
      }
      if (sceneId === "street_far") {
        // boarded dinkdos
        ctx.fillStyle = "#6a5040";
        ctx.fillRect(300, 80, 280, 180);
        ctx.fillStyle = "#3a3020";
        for (let i = 0; i < 5; i++) {
          ctx.fillRect(320 + i * 50, 100, 30, 140);
        }
        ctx.fillStyle = "#f0e6d3";
        ctx.font = "14px sans-serif";
        ctx.fillText("DINKDOS", 390, 70);
        ctx.font = "11px sans-serif";
        ctx.fillText("CLOSED SINCE 2014", 360, 280);
      }
    } else if (sceneId === "alley") {
      ctx.fillStyle = "#1a1520";
      ctx.fillRect(0, 0, w, VIEW_H);
      ctx.fillStyle = "#2a2530";
      ctx.fillRect(0, 0, w, 300);
      ctx.fillStyle = "#3a3540";
      ctx.fillRect(0, 300, w, 180);
      // brick hints
      ctx.strokeStyle = "#1a1018";
      for (let y = 40; y < 300; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      if (!flags.houseBuilt) {
        // cardboard pile
        ctx.fillStyle = "#8b7355";
        ctx.fillRect(300, 200, 200, 140);
        ctx.fillStyle = "#a08060";
        ctx.fillRect(320, 170, 160, 50);
        ctx.fillStyle = "#6b5344";
        ctx.fillRect(340, 240, 80, 60);
      } else {
        // house
        ctx.fillStyle = "#9a8060";
        ctx.fillRect(500, 220, 120, 100);
        ctx.fillStyle = "#6b4030";
        ctx.beginPath();
        ctx.moveTo(490, 220);
        ctx.lineTo(560, 160);
        ctx.lineTo(630, 220);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#2a2030";
        ctx.fillRect(545, 260, 30, 60);
        // printer
        ctx.fillStyle = "#cccccc";
        ctx.fillRect(350, 250, 90, 60);
        ctx.fillStyle = "#333";
        ctx.fillRect(360, 260, 50, 20);
        ctx.fillStyle = flags.printerPowered ? "#5b9e6f" : "#c45c5c";
        ctx.beginPath();
        ctx.arc(420, 270, 6, 0, Math.PI * 2);
        ctx.fill();
        // cable
        ctx.strokeStyle = flags.printerPowered ? "#5b9e6f" : "#d4a84b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(200, 300);
        ctx.lineTo(350, 280);
        ctx.stroke();
        ctx.lineWidth = 1;
        if (!flags.printerPowered) {
          // sparks
          ctx.fillStyle = "#ffff80";
          ctx.fillRect(270, 275, 4, 4);
          ctx.fillRect(280, 268, 3, 3);
        }
      }
    } else {
      ctx.fillStyle = "#1a1520";
      ctx.fillRect(0, 0, w, VIEW_H);
    }
  }

  function drawHotspotDebug(ctx, hs, hover) {
    ctx.save();
    ctx.strokeStyle = hover ? "rgba(212,168,75,0.9)" : "rgba(212,168,75,0.25)";
    ctx.fillStyle = hover
      ? "rgba(212,168,75,0.2)"
      : "rgba(212,168,75,0.05)";
    ctx.lineWidth = 1;
    ctx.fillRect(hs.x, hs.y, hs.w, hs.h);
    ctx.strokeRect(hs.x, hs.y, hs.w, hs.h);
    if (hover) {
      ctx.fillStyle = "#f0e6d3";
      ctx.font = "11px sans-serif";
      ctx.fillText(hs.name, hs.x, hs.y - 4);
    }
    ctx.restore();
  }

  function drawNPC(ctx, hs, kind) {
    const x = hs.x + hs.w / 2;
    const y = hs.y + hs.h - 10;
    ctx.save();
    ctx.translate(x, y);
    if (kind === "angry") {
      ctx.fillStyle = "#4a2040";
      ctx.fillRect(-14, -50, 28, 40);
      ctx.fillStyle = "#e0b896";
      ctx.beginPath();
      ctx.arc(0, -62, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c45c5c";
      ctx.fillRect(-8, -58, 5, 2);
      ctx.fillRect(3, -58, 5, 2);
      // steam
      ctx.strokeStyle = "#aaa";
      ctx.beginPath();
      ctx.moveTo(-10, -80);
      ctx.quadraticCurveTo(-14, -90, -8, -95);
      ctx.stroke();
    } else if (kind === "ceo") {
      ctx.fillStyle = "#1a2030";
      ctx.fillRect(-16, -55, 32, 45);
      ctx.fillStyle = "#e0b896";
      ctx.beginPath();
      ctx.arc(0, -68, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d4a84b";
      ctx.fillRect(-6, -40, 12, 8);
    } else {
      ctx.fillStyle = "#4a6080";
      ctx.fillRect(-12, -45, 24, 36);
      ctx.fillStyle = "#e0b896";
      ctx.beginPath();
      ctx.arc(0, -55, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(ctx, state, engine, hoverId, canvasW, canvasH) {
    const scene = engine.getScene(state);
    const sceneW = scene ? scene.width : VIEW_W;
    const scrollX = state.scrollX || 0;

    ctx.save();
    ctx.clearRect(0, 0, canvasW, canvasH);

    // letterbox scale
    const scale = Math.min(canvasW / VIEW_W, canvasH / VIEW_H);
    const ox = (canvasW - VIEW_W * scale) / 2;
    const oy = (canvasH - VIEW_H * scale) / 2;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // clip view
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.clip();

    ctx.save();
    ctx.translate(-scrollX, 0);

    const sid = state.scene;
    paintBackground(ctx, sid, scrollX, sceneW, state.flags);

    // walk sign visual
    if (sid === "street") {
      ctx.fillStyle = "#222";
      ctx.fillRect(1185, 85, 40, 50);
      ctx.fillStyle = state.flags.walkSignOn ? "#5b9e6f" : "#c45c5c";
      ctx.fillRect(1192, 95, 26, 30);
      ctx.fillStyle = "#fff";
      ctx.font = "10px sans-serif";
      ctx.fillText(state.flags.walkSignOn ? "WALK" : "STOP", 1190, 145);

      // crosswalk stripes
      ctx.fillStyle = "#f0e6d3";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(1210, 170 + i * 16, 80, 8);
      }
    }

    const hotspots = engine.getVisibleHotspots(state);
    hotspots.forEach(function (hs) {
      if (
        hs.id === "npc_bob" ||
        hs.id === "npc_janet" ||
        hs.id === "npc_phil"
      ) {
        drawNPC(ctx, hs, "npc");
      } else if (hs.id === "angry_woman") {
        drawNPC(ctx, hs, "angry");
      } else if (hs.id === "ceo") {
        drawNPC(ctx, hs, "ceo");
      } else if (hs.id === "monogrammed_mug" || hs.id === "filter_basket") {
        ctx.fillStyle = hs.id === "monogrammed_mug" ? "#d4a84b" : "#6b8a6b";
        ctx.fillRect(hs.x, hs.y, hs.w, hs.h);
        ctx.strokeStyle = "#f0e6d3";
        ctx.strokeRect(hs.x, hs.y, hs.w, hs.h);
      }
      drawHotspotDebug(ctx, hs, hoverId === hs.id);
    });

    // Stanley
    const dirty = state.flags.reportPrinted || state.flags.houseBuilt;
    drawStanley(ctx, state.playerX, state.playerY, dirty);

    ctx.restore(); // scroll
    ctx.restore(); // scale

    return { scale: scale, ox: ox, oy: oy, viewW: VIEW_W, viewH: VIEW_H };
  }

  function screenToWorld(mx, my, cam, scrollX) {
    const lx = (mx - cam.ox) / cam.scale;
    const ly = (my - cam.oy) / cam.scale;
    if (lx < 0 || ly < 0 || lx > cam.viewW || ly > cam.viewH) {
      return null;
    }
    return { x: lx + (scrollX || 0), y: ly };
  }

  root.GameRender = {
    render: render,
    screenToWorld: screenToWorld,
    VIEW_W: VIEW_W,
    VIEW_H: VIEW_H,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
