/**
 * Pure deterministic game engine — inventory, hotspots, act progression.
 * No DOM. Safe for Node tests and browser UI.
 */
(function (root) {
  "use strict";

  let content;
  if (typeof require !== "undefined") {
    try {
      content = require("./content.js");
    } catch (e) {
      content = root.GameContent;
    }
  } else {
    content = root.GameContent;
  }

  const PHASE = {
    INTRO: "intro",
    ACT1: "act1",
    ACT2: "act2",
    ACT3: "act3",
    ENDING: "ending",
  };

  function createInitialState() {
    return {
      phase: PHASE.INTRO,
      scene: "intro",
      inventory: ["thumb_drive", "pencil"],
      selectedItem: null,
      flags: {
        hasMug: false,
        hasFilter: false,
        coffeeMade: false,
        angryWomanHasCoffee: false,
        exitUnlocked: false,
        walkSignOn: false,
        crossedStreet: false,
        dinkdosCutsceneDone: false,
        cardboardLooked: false,
        houseBuilt: false,
        printerPowered: false,
        reportPrinted: false,
        deliveredToCeo: false,
        endingShown: false,
        returnedToOffice: false,
      },
      message: "",
      cutscene: null,
      cutsceneLines: null,
      cutsceneIndex: 0,
      playerX: 120,
      playerY: 340,
      scrollX: 0,
      mode: "game", // game | cutscene | intro
      lastAction: null,
      history: [],
    };
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function hasItem(state, id) {
    return state.inventory.indexOf(id) !== -1;
  }

  function addItem(state, id) {
    if (!hasItem(state, id)) state.inventory.push(id);
  }

  function removeItem(state, id) {
    state.inventory = state.inventory.filter(function (x) {
      return x !== id;
    });
    if (state.selectedItem === id) state.selectedItem = null;
  }

  function setMessage(state, msg) {
    state.message = msg || "";
  }

  function pushHistory(state, action, detail) {
    state.history.push({ action: action, detail: detail || null });
    state.lastAction = action;
  }

  function getScene(state) {
    return content.SCENES[state.scene] || null;
  }

  function findHotspot(state, hotspotId) {
    const scene = getScene(state);
    if (!scene) return null;
    for (let i = 0; i < scene.hotspots.length; i++) {
      if (scene.hotspots[i].id === hotspotId) return scene.hotspots[i];
    }
    return null;
  }

  function isHotspotVisible(state, hs) {
    if (!hs) return false;
    if (hs.requiresFlag && !state.flags[hs.requiresFlag]) return false;
    if (hs.id === "monogrammed_mug" && state.flags.hasMug) return false;
    if (hs.id === "filter_basket" && state.flags.hasFilter) return false;
    if (hs.id === "cardboard_pile" && state.flags.houseBuilt) return false;
    if (hs.id === "printer" && !state.flags.houseBuilt) return false;
    if (hs.id === "power_cable" && !state.flags.houseBuilt) return false;
    if (hs.id === "cardboard_house" && !state.flags.houseBuilt) return false;
    return true;
  }

  function startCutscene(state, lines, afterFlag) {
    state.mode = "cutscene";
    state.cutsceneLines = lines.slice();
    state.cutsceneIndex = 0;
    state.cutscene = afterFlag || "generic";
    setMessage(state, lines[0] || "");
  }

  function advanceCutscene(state) {
    if (state.mode !== "cutscene" || !state.cutsceneLines) {
      return { ok: false, reason: "no_cutscene" };
    }
    state.cutsceneIndex += 1;
    if (state.cutsceneIndex >= state.cutsceneLines.length) {
      const which = state.cutscene;
      state.mode = "game";
      state.cutsceneLines = null;
      state.cutsceneIndex = 0;
      state.cutscene = null;
      setMessage(state, "");
      if (which === "dinkdos") {
        state.flags.dinkdosCutsceneDone = true;
        state.phase = PHASE.ACT3;
        state.scene = "street_far";
        state.playerX = 200;
        state.playerY = 340;
        state.scrollX = 0;
        setMessage(
          state,
          "Outside the defunct Dinkdos. A dim alley catches your eye..."
        );
      } else if (which === "cardboard_house") {
        state.flags.houseBuilt = true;
        setMessage(
          state,
          "A PRINTER! It was under the cardboard the whole time. But it has no power..."
        );
      } else if (which === "ending") {
        state.flags.endingShown = true;
        state.phase = PHASE.ENDING;
        setMessage(
          state,
          "The printer was in his HEART the whole time. — THE END —"
        );
      } else if (which === "intro") {
        state.phase = PHASE.ACT1;
        state.scene = "cubeville";
        state.playerX = 120;
        state.playerY = 340;
        state.scrollX = 0;
        setMessage(
          state,
          "Cubeville. A sea of cubicles. Somewhere, a printer... probably not."
        );
      }
      pushHistory(state, "cutscene_end", which);
      return { ok: true, ended: true, which: which };
    }
    setMessage(state, state.cutsceneLines[state.cutsceneIndex]);
    return { ok: true, ended: false };
  }

  function dismissIntro(state) {
    if (state.phase !== PHASE.INTRO) {
      return { ok: false, reason: "not_intro" };
    }
    startCutscene(state, content.INTRO_LINES, "intro");
    // Intro is already the cutscene content; jump to playing intro as cutscene
    // Actually start from intro lines — user advances through them
    state.mode = "cutscene";
    state.cutscene = "intro";
    state.cutsceneLines = content.INTRO_LINES.slice();
    state.cutsceneIndex = 0;
    setMessage(state, state.cutsceneLines[0]);
    pushHistory(state, "intro_start");
    return { ok: true };
  }

  /** Begin game at intro ready to show lines */
  function beginGame() {
    const state = createInitialState();
    state.mode = "cutscene";
    state.cutscene = "intro";
    state.cutsceneLines = content.INTRO_LINES.slice();
    state.cutsceneIndex = 0;
    setMessage(state, state.cutsceneLines[0]);
    return state;
  }

  function look(state, hotspotId) {
    state = cloneState(state);
    if (state.mode === "cutscene") {
      return { state: state, result: advanceCutscene(state) };
    }
    const hs = findHotspot(state, hotspotId);
    if (!hs || !isHotspotVisible(state, hs)) {
      setMessage(state, "You see nothing special.");
      pushHistory(state, "look", hotspotId);
      return { state: state, result: { ok: false, reason: "no_hotspot" } };
    }
    let text = hs.look || "You see nothing special.";
    if (hotspotId === "cardboard_pile") {
      state.flags.cardboardLooked = true;
      text =
        "An enormous pile of cardboard stacked against the wall of the shop. Maybe I can make a house with this.";
    }
    if (hotspotId === "walk_sign") {
      text = state.flags.walkSignOn
        ? "The walk sign is ON. White figure walking. Destiny smiles."
        : "The walk sign is OFF. An angry orange hand. The universe says wait.";
    }
    if (hotspotId === "printer") {
      if (state.flags.printerPowered) {
        text =
          "The printer hums with stolen electricity. Ready for a Hello Kitty payload.";
      } else {
        text =
          "A printer! No power. A broken sparking lead almost reaches it from the wall.";
      }
    }
    setMessage(state, text);
    pushHistory(state, "look", hotspotId);
    return { state: state, result: { ok: true, text: text } };
  }

  function pickUp(state, hotspotId) {
    state = cloneState(state);
    if (state.mode === "cutscene") {
      return {
        state: state,
        result: { ok: false, reason: "in_cutscene" },
      };
    }
    const hs = findHotspot(state, hotspotId);
    if (!hs || !isHotspotVisible(state, hs)) {
      setMessage(state, "You can't pick that up.");
      return { state: state, result: { ok: false, reason: "no_hotspot" } };
    }
    if (!hs.pickable || !hs.itemId) {
      setMessage(state, "That doesn't seem portable. Even for an intern.");
      pushHistory(state, "pick_fail", hotspotId);
      return { state: state, result: { ok: false, reason: "not_pickable" } };
    }
    if (hs.itemId === "monogrammed_mug") {
      if (state.flags.hasMug) {
        setMessage(state, "You already have the mug.");
        return { state: state, result: { ok: false, reason: "already" } };
      }
      state.flags.hasMug = true;
      addItem(state, "monogrammed_mug");
      setMessage(state, hs.pick || "Taken.");
      pushHistory(state, "pick", "monogrammed_mug");
      return { state: state, result: { ok: true, item: "monogrammed_mug" } };
    }
    if (hs.itemId === "filter_basket") {
      if (state.flags.hasFilter) {
        setMessage(state, "You already have the filter basket.");
        return { state: state, result: { ok: false, reason: "already" } };
      }
      state.flags.hasFilter = true;
      addItem(state, "filter_basket");
      setMessage(state, hs.pick || "Taken.");
      pushHistory(state, "pick", "filter_basket");
      return { state: state, result: { ok: true, item: "filter_basket" } };
    }
    setMessage(state, "You can't pick that up.");
    return { state: state, result: { ok: false, reason: "unknown" } };
  }

  function talk(state, hotspotId) {
    state = cloneState(state);
    if (state.mode === "cutscene") {
      return { state: state, result: { ok: false, reason: "in_cutscene" } };
    }
    const hs = findHotspot(state, hotspotId);
    if (!hs || !isHotspotVisible(state, hs)) {
      setMessage(state, "Nobody to talk to.");
      return { state: state, result: { ok: false, reason: "no_hotspot" } };
    }
    if (hotspotId === "angry_woman" && state.flags.angryWomanHasCoffee) {
      setMessage(
        state,
        "Angry Woman: \"Mmm. Adequate. You may leave. Don't make me regret this.\""
      );
      pushHistory(state, "talk", hotspotId);
      return { state: state, result: { ok: true } };
    }
    if (hotspotId === "ceo") {
      if (state.flags.reportPrinted && hasItem(state, "printout")) {
        return deliverToCeo(state);
      }
      setMessage(
        state,
        hs.talk || "CEO: \"Well? Do you have something for me, intern?\""
      );
      pushHistory(state, "talk", hotspotId);
      return { state: state, result: { ok: true } };
    }
    if (hs.talk) {
      setMessage(state, hs.talk);
      pushHistory(state, "talk", hotspotId);
      return { state: state, result: { ok: true, text: hs.talk } };
    }
    setMessage(state, "They have nothing to say. Or nothing you're cleared to hear.");
    pushHistory(state, "talk", hotspotId);
    return { state: state, result: { ok: false, reason: "no_talk" } };
  }

  function selectItem(state, itemId) {
    state = cloneState(state);
    if (!hasItem(state, itemId)) {
      setMessage(state, "You don't have that.");
      return { state: state, result: { ok: false } };
    }
    if (state.selectedItem === itemId) {
      state.selectedItem = null;
      setMessage(state, "Deselected.");
    } else {
      state.selectedItem = itemId;
      const item = content.ITEMS[itemId];
      setMessage(
        state,
        "Selected: " + (item ? item.name : itemId) + ". Click a target to use it."
      );
    }
    pushHistory(state, "select", itemId);
    return { state: state, result: { ok: true, selected: state.selectedItem } };
  }

  function useOn(state, targetId) {
    state = cloneState(state);
    if (state.mode === "cutscene") {
      return { state: state, result: { ok: false, reason: "in_cutscene" } };
    }

    const itemId = state.selectedItem;

    // Use without item = interact / activate hotspot
    if (!itemId) {
      return useBare(state, targetId);
    }

    // --- Item on target ---
    // Filter basket + mug on coffee pot
    if (targetId === "coffee_pot") {
      if (itemId === "filter_basket" || itemId === "monogrammed_mug") {
        if (itemId === "filter_basket" && hasItem(state, "filter_basket")) {
          removeItem(state, "filter_basket");
          state.flags.filterInPot = true;
          setMessage(
            state,
            "You seat the filter basket in the coffee pot. It clicks home like a long-lost friend."
          );
          if (state.flags.filterInPot && state.flags.mugOnPot) {
            return finishCoffee(state);
          }
          // also need mug — if mug already on pot (we track mugOnPot)
          pushHistory(state, "use", "filter_basket->coffee_pot");
          return { state: state, result: { ok: true, partial: true } };
        }
        if (itemId === "monogrammed_mug" && hasItem(state, "monogrammed_mug")) {
          removeItem(state, "monogrammed_mug");
          state.flags.mugOnPot = true;
          setMessage(
            state,
            "You place the monogrammed mug under the spout. Ready for greatness."
          );
          if (state.flags.filterInPot && state.flags.mugOnPot) {
            return finishCoffee(state);
          }
          pushHistory(state, "use", "monogrammed_mug->coffee_pot");
          return { state: state, result: { ok: true, partial: true } };
        }
      }
      // Using both in one conceptual "make coffee" if player still has both
      if (
        (itemId === "filter_basket" || itemId === "monogrammed_mug") &&
        hasItem(state, "filter_basket") &&
        hasItem(state, "monogrammed_mug")
      ) {
        // handled above one at a time
      }
      setMessage(
        state,
        "The coffee pot stares blankly. It needs its filter basket and a mug."
      );
      return { state: state, result: { ok: false } };
    }

    // Full mug on angry woman
    if (
      (targetId === "angry_woman" || targetId === "ceo") &&
      itemId === "full_mug"
    ) {
      if (!hasItem(state, "full_mug")) {
        setMessage(state, "You don't have coffee.");
        return { state: state, result: { ok: false } };
      }
      removeItem(state, "full_mug");
      state.flags.angryWomanHasCoffee = true;
      state.flags.exitUnlocked = true;
      state.selectedItem = null;
      setMessage(
        state,
        "Angry Woman: \"...Coffee. Monogrammed. Acceptable.\" She sips. \"You may leave the building.\""
      );
      pushHistory(state, "use", "full_mug->angry_woman");
      return { state: state, result: { ok: true, exitUnlocked: true } };
    }

    // Pencil (carbon core) on power cable or printer
    if (
      (targetId === "power_cable" || targetId === "printer") &&
      itemId === "pencil"
    ) {
      if (!state.flags.houseBuilt) {
        setMessage(state, "There's nothing to power yet.");
        return { state: state, result: { ok: false } };
      }
      if (state.flags.printerPowered) {
        setMessage(state, "Already bridged. The printer lives.");
        return { state: state, result: { ok: false, reason: "already" } };
      }
      state.flags.printerPowered = true;
      // Pencil carbon core used but pencil remains as spent conductor in story; keep item for inventory consistency or remove — keep and note
      setMessage(
        state,
        "You jam the carbon core of the broken pencil across the sparking gap. Sparks! Lights! The printer powers on with a heroic beep."
      );
      pushHistory(state, "use", "pencil->power");
      return { state: state, result: { ok: true, printerPowered: true } };
    }

    // Thumb drive on printer
    if (targetId === "printer" && itemId === "thumb_drive") {
      if (!state.flags.houseBuilt) {
        setMessage(state, "No printer visible yet.");
        return { state: state, result: { ok: false } };
      }
      if (!state.flags.printerPowered) {
        setMessage(
          state,
          "The printer has no power. The sparking cable mocks you."
        );
        return { state: state, result: { ok: false, reason: "no_power" } };
      }
      if (state.flags.reportPrinted) {
        setMessage(state, "You already have the printout.");
        return { state: state, result: { ok: false, reason: "already" } };
      }
      state.flags.reportPrinted = true;
      addItem(state, "printout");
      state.selectedItem = null;
      setMessage(
        state,
        "The Hello Kitty drive blinks. The printer shrieks to life and births a warm quarterly report. Success!"
      );
      pushHistory(state, "use", "thumb_drive->printer");
      return { state: state, result: { ok: true, printed: true } };
    }

    // Printout on CEO
    if (
      (targetId === "ceo" || targetId === "angry_woman") &&
      itemId === "printout"
    ) {
      return deliverToCeo(state);
    }

    // Examine item on self / useless combos
    if (targetId === itemId || targetId === "self") {
      const item = content.ITEMS[itemId];
      setMessage(state, item ? item.description : "A mysterious object.");
      return { state: state, result: { ok: true } };
    }

    setMessage(
      state,
      "That doesn't work. Stanley frowns in a way that suggests an MBA would not help."
    );
    pushHistory(state, "use_fail", itemId + "->" + targetId);
    return { state: state, result: { ok: false, reason: "invalid_combo" } };
  }

  function finishCoffee(state) {
    state.flags.coffeeMade = true;
    state.flags.filterInPot = true;
    state.flags.mugOnPot = true;
    if (hasItem(state, "filter_basket")) removeItem(state, "filter_basket");
    if (hasItem(state, "monogrammed_mug")) removeItem(state, "monogrammed_mug");
    addItem(state, "full_mug");
    state.selectedItem = null;
    setMessage(
      state,
      "The coffee pot gurgles triumphantly. You now hold a Full Mug of Coffee — monogrammed, steaming, mission-critical."
    );
    pushHistory(state, "coffee_made");
    return { state: state, result: { ok: true, coffeeMade: true } };
  }

  /**
   * Convenience: use filter and mug on pot in sequence (for tests / smart UI).
   * If player uses either piece when both are available, complete coffee once both installed.
   */
  function makeCoffeeIfReady(state) {
    if (
      state.flags.filterInPot &&
      state.flags.mugOnPot &&
      !state.flags.coffeeMade
    ) {
      return finishCoffee(state);
    }
    return null;
  }

  function useBare(state, targetId) {
    // Cardboard pile: use builds house
    if (targetId === "cardboard_pile") {
      if (state.flags.houseBuilt) {
        setMessage(state, "You've already built the house of your dreams (budget edition).");
        return { state: state, result: { ok: false } };
      }
      pushHistory(state, "use", "cardboard_pile");
      startCutscene(state, content.CARDBOARD_HOUSE_CUTSCENE, "cardboard_house");
      return { state: state, result: { ok: true, cutscene: "cardboard_house" } };
    }

    // Building exit
    if (targetId === "building_exit") {
      return tryBuildingExit(state);
    }

    // Crosswalk
    if (targetId === "crosswalk") {
      return tryCrosswalk(state);
    }

    // Road / jaywalk
    if (targetId === "road") {
      return tryJaywalk(state);
    }

    // Walk sign toggle look handled in look; use toggles for player agency
    if (targetId === "walk_sign") {
      state.flags.walkSignOn = !state.flags.walkSignOn;
      setMessage(
        state,
        state.flags.walkSignOn
          ? "You wait. The walk sign turns ON."
          : "The walk sign turns OFF. The orange hand of fate."
      );
      // Actually for game design, walk sign auto-toggles; "use" can force toggle for tests/player
      pushHistory(state, "toggle_walk_sign", state.flags.walkSignOn);
      return { state: state, result: { ok: true, walkSignOn: state.flags.walkSignOn } };
    }

    // Scene exits
    const hs = findHotspot(state, targetId);
    if (hs && hs.exit) {
      return goToScene(state, hs.exit);
    }

    // Alley entrance auto-attention
    if (targetId === "alley_entrance") {
      return goToScene(state, "alley");
    }

    // Return to office with printout
    if (targetId === "dinkdos_boarded" && state.flags.reportPrinted) {
      return returnToOffice(state);
    }

    // Default: look
    return look(state, targetId);
  }

  function tryBuildingExit(state) {
    if (!state.flags.exitUnlocked) {
      setMessage(state, content.EXIT_BLOCKED);
      pushHistory(state, "exit_blocked");
      return { state: state, result: { ok: false, reason: "blocked" } };
    }
    // Leave building → Act 2
    state.phase = PHASE.ACT2;
    state.scene = "street";
    state.playerX = 100;
    state.playerY = 360;
    state.scrollX = 0;
    state.selectedItem = null;
    setMessage(
      state,
      "ACT 2: Don't be Chicken — You step outside. Across the street: Dinkdos. Between you: traffic."
    );
    pushHistory(state, "exit_building");
    return { state: state, result: { ok: true, phase: PHASE.ACT2 } };
  }

  function tryJaywalk(state) {
    setMessage(state, content.JAYWALK_WARNING);
    pushHistory(state, "jaywalk_fail");
    return { state: state, result: { ok: false, reason: "traffic", warning: content.JAYWALK_WARNING } };
  }

  function tryCrosswalk(state) {
    if (!state.flags.walkSignOn) {
      setMessage(state, content.WALK_SIGN_OFF_WARNING);
      pushHistory(state, "crosswalk_fail_sign");
      return {
        state: state,
        result: {
          ok: false,
          reason: "walk_sign_off",
          warning: content.WALK_SIGN_OFF_WARNING,
        },
      };
    }
    // Success
    state.flags.crossedStreet = true;
    pushHistory(state, "crosswalk_success");
    startCutscene(state, content.DINKDOS_CUTSCENE, "dinkdos");
    return { state: state, result: { ok: true, cutscene: "dinkdos" } };
  }

  function setWalkSign(state, on) {
    state = cloneState(state);
    state.flags.walkSignOn = !!on;
    pushHistory(state, "set_walk_sign", state.flags.walkSignOn);
    return { state: state, result: { ok: true, walkSignOn: state.flags.walkSignOn } };
  }

  function goToScene(state, sceneId) {
    if (!content.SCENES[sceneId] && sceneId !== "intro") {
      setMessage(state, "You can't go that way.");
      return { state: state, result: { ok: false } };
    }
    // Act 3: entering alley from street_far
    if (sceneId === "alley") {
      state.phase = PHASE.ACT3;
      state.scene = "alley";
      state.playerX = 100;
      state.playerY = 340;
      setMessage(
        state,
        "A dim alley. An enormous pile of cardboard leans against the shop wall."
      );
      pushHistory(state, "enter_alley");
      return { state: state, result: { ok: true, scene: "alley" } };
    }
    if (sceneId === "street_far") {
      state.scene = "street_far";
      state.playerX = 200;
      state.playerY = 340;
      setMessage(state, "Outside the boarded Dinkdos.");
      pushHistory(state, "enter_street_far");
      return { state: state, result: { ok: true, scene: "street_far" } };
    }
    if (sceneId === "breakroom") {
      state.scene = "breakroom";
      state.playerX = 100;
      state.playerY = 340;
      state.scrollX = 0;
      setMessage(
        state,
        "The break room. A broken coffee pot. An Angry Woman. A building exit that feels very far away."
      );
      pushHistory(state, "enter_breakroom");
      return { state: state, result: { ok: true, scene: "breakroom" } };
    }
    if (sceneId === "cubeville") {
      state.scene = "cubeville";
      state.playerX = 1400;
      state.playerY = 340;
      state.scrollX = 800;
      setMessage(state, "Back in Cubeville.");
      pushHistory(state, "enter_cubeville");
      return { state: state, result: { ok: true, scene: "cubeville" } };
    }
    state.scene = sceneId;
    pushHistory(state, "goto", sceneId);
    return { state: state, result: { ok: true, scene: sceneId } };
  }

  function deliverToCeo(state) {
    if (!hasItem(state, "printout") && !state.flags.reportPrinted) {
      setMessage(state, "You have nothing printed to deliver.");
      return { state: state, result: { ok: false } };
    }
    if (hasItem(state, "printout")) removeItem(state, "printout");
    state.flags.deliveredToCeo = true;
    state.selectedItem = null;
    pushHistory(state, "deliver_ceo");
    startCutscene(state, content.ENDING_CUTSCENE, "ending");
    return { state: state, result: { ok: true, ending: true } };
  }

  function returnToOffice(state) {
    state = cloneState(state);
    if (!state.flags.reportPrinted) {
      setMessage(state, "You should print the report first.");
      return { state: state, result: { ok: false } };
    }
    state.flags.returnedToOffice = true;
    state.scene = "cubeville_return";
    state.phase = PHASE.ACT3;
    state.playerX = 200;
    state.playerY = 340;
    setMessage(
      state,
      "You return dirty and disheveled. The Angry Woman stands in Cubeville. Something's different..."
    );
    pushHistory(state, "return_office");
    return { state: state, result: { ok: true, scene: "cubeville_return" } };
  }

  /** Explicit action for returning when printout ready (from alley or street) */
  function tryReturnToOffice(state) {
    state = cloneState(state);
    return returnToOffice(state);
  }

  function examineItem(state, itemId) {
    state = cloneState(state);
    if (!hasItem(state, itemId)) {
      setMessage(state, "You don't have that.");
      return { state: state, result: { ok: false } };
    }
    const item = content.ITEMS[itemId];
    setMessage(state, item ? item.description : "Mysterious.");
    pushHistory(state, "examine_item", itemId);
    return { state: state, result: { ok: true } };
  }

  /**
   * Apply a high-level command for tests / scripting.
   * cmd: { type, target?, item? }
   */
  function apply(state, cmd) {
    switch (cmd.type) {
      case "look":
        return look(state, cmd.target);
      case "pick":
      case "pickUp":
        return pickUp(state, cmd.target);
      case "talk":
        return talk(state, cmd.target);
      case "select":
        return selectItem(state, cmd.item || cmd.target);
      case "use":
        if (cmd.item) {
          let s = cloneState(state);
          s.selectedItem = cmd.item;
          return useOn(s, cmd.target);
        }
        return useOn(state, cmd.target);
      case "useBare":
        return useOn(
          (function () {
            const s = cloneState(state);
            s.selectedItem = null;
            return s;
          })(),
          cmd.target
        );
      case "advance":
      case "advanceCutscene":
        state = cloneState(state);
        return { state: state, result: advanceCutscene(state) };
      case "setWalkSign":
        return setWalkSign(state, cmd.on);
      case "go":
        state = cloneState(state);
        return goToScene(state, cmd.target);
      case "returnToOffice":
        return tryReturnToOffice(state);
      case "examineItem":
        return examineItem(state, cmd.item || cmd.target);
      case "exit":
        state = cloneState(state);
        return tryBuildingExit(state);
      case "crosswalk":
        state = cloneState(state);
        return tryCrosswalk(state);
      case "jaywalk":
        state = cloneState(state);
        return tryJaywalk(state);
      default:
        return {
          state: cloneState(state),
          result: { ok: false, reason: "unknown_cmd" },
        };
    }
  }

  /** Drain cutscene to completion */
  function skipCutscene(state) {
    state = cloneState(state);
    let guard = 0;
    while (state.mode === "cutscene" && guard < 200) {
      const r = advanceCutscene(state);
      guard++;
      if (r.ended) break;
    }
    return state;
  }

  function getVisibleHotspots(state) {
    const scene = getScene(state);
    if (!scene) return [];
    return scene.hotspots.filter(function (hs) {
      return isHotspotVisible(state, hs);
    });
  }

  function getInventoryDetails(state) {
    return state.inventory.map(function (id) {
      return content.ITEMS[id] || { id: id, name: id, description: "" };
    });
  }

  const engine = {
    PHASE: PHASE,
    content: content,
    createInitialState: createInitialState,
    beginGame: beginGame,
    cloneState: cloneState,
    hasItem: hasItem,
    look: look,
    pickUp: pickUp,
    talk: talk,
    selectItem: selectItem,
    useOn: useOn,
    advanceCutscene: advanceCutscene,
    setWalkSign: setWalkSign,
    tryBuildingExit: tryBuildingExit,
    tryCrosswalk: tryCrosswalk,
    tryJaywalk: tryJaywalk,
    goToScene: goToScene,
    tryReturnToOffice: tryReturnToOffice,
    deliverToCeo: deliverToCeo,
    examineItem: examineItem,
    apply: apply,
    skipCutscene: skipCutscene,
    getScene: getScene,
    getVisibleHotspots: getVisibleHotspots,
    getInventoryDetails: getInventoryDetails,
    findHotspot: findHotspot,
    isHotspotVisible: isHotspotVisible,
    TITLE: content.TITLE,
    PLAYER_NAME: content.PLAYER_NAME,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = engine;
  } else {
    root.GameEngine = engine;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
