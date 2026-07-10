/**
 * Automated tests for shipped game/engine.js puzzle logic (Acts 1–3).
 * Run: node tests/run-tests.js [act1|act2|act3|all]
 */
"use strict";

const path = require("path");
const engine = require(path.join(__dirname, "..", "game", "engine.js"));
const content = require(path.join(__dirname, "..", "game", "content.js"));

let passed = 0;
let failed = 0;
const failures = [];

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log("  PASS: " + msg);
  } else {
    failed++;
    failures.push(msg);
    console.log("  FAIL: " + msg);
  }
}

function skipToAct1() {
  let state = engine.beginGame();
  state = engine.skipCutscene(state);
  assert(state.phase === engine.PHASE.ACT1, "intro leads to Act 1");
  assert(state.scene === "cubeville", "start scene is Cubeville");
  return state;
}

function apply(state, cmd) {
  return engine.apply(state, cmd).state;
}

// --------------- Act 1 ---------------
function testAct1() {
  console.log("\n=== Act 1: Coffee Pot Chaos ===");

  let state = skipToAct1();

  // Starting inventory
  assert(engine.hasItem(state, "thumb_drive"), "starts with Hello Kitty thumb drive");
  assert(engine.hasItem(state, "pencil"), "starts with pencil (broken eraser)");
  assert(
    content.ITEMS.thumb_drive.name.indexOf("Hello Kitty") !== -1,
    "thumb drive is named Hello Kitty"
  );
  assert(
    content.ITEMS.pencil.name.toLowerCase().indexOf("pencil") !== -1,
    "pencil item present in content"
  );

  // Unhelpful NPC talk
  state = apply(state, { type: "talk", target: "npc_bob" });
  assert(
    state.message.toLowerCase().indexOf("print") !== -1,
    "Bob is unhelpful about printers"
  );

  // Exit blocked path: go to break room, try exit without coffee
  state = apply(state, { type: "go", target: "breakroom" });
  assert(state.scene === "breakroom", "can enter Break Room");

  let blocked = engine.tryBuildingExit(state);
  state = blocked.state;
  assert(!blocked.result.ok, "building exit blocked without coffee");
  assert(
    !state.flags.exitUnlocked,
    "exitUnlocked flag false before coffee gift"
  );
  assert(
    state.message.indexOf("coffee") !== -1 ||
      state.message.indexOf("Coffee") !== -1 ||
      state.message.indexOf("Nobody") !== -1,
    "Angry Woman blocks exit with coffee demand"
  );

  // Mug and filter obtainable from Cubeville
  state = apply(state, { type: "go", target: "cubeville" });
  state = apply(state, { type: "pick", target: "monogrammed_mug" });
  assert(engine.hasItem(state, "monogrammed_mug"), "picked monogrammed mug");
  assert(state.flags.hasMug, "hasMug flag set");

  state = apply(state, { type: "pick", target: "filter_basket" });
  assert(engine.hasItem(state, "filter_basket"), "picked coffee pot filter basket");
  assert(state.flags.hasFilter, "hasFilter flag set");

  // Make coffee
  state = apply(state, { type: "go", target: "breakroom" });
  state = apply(state, {
    type: "use",
    item: "filter_basket",
    target: "coffee_pot",
  });
  assert(state.flags.filterInPot, "filter installed in pot");
  state = apply(state, {
    type: "use",
    item: "monogrammed_mug",
    target: "coffee_pot",
  });
  assert(state.flags.coffeeMade, "coffee made after filter + mug");
  assert(engine.hasItem(state, "full_mug"), "full mug in inventory");
  assert(!engine.hasItem(state, "filter_basket"), "filter consumed");
  assert(!engine.hasItem(state, "monogrammed_mug"), "empty mug consumed into full");

  // Still blocked until give coffee
  blocked = engine.tryBuildingExit(state);
  state = blocked.state;
  assert(!blocked.result.ok, "exit still blocked until mug given to Angry Woman");

  state = apply(state, {
    type: "use",
    item: "full_mug",
    target: "angry_woman",
  });
  assert(state.flags.angryWomanHasCoffee, "Angry Woman received coffee");
  assert(state.flags.exitUnlocked, "exit unlocked after coffee delivery");

  const left = engine.tryBuildingExit(state);
  state = left.state;
  assert(left.result.ok, "exit allowed after coffee");
  assert(state.phase === engine.PHASE.ACT2, "leaving building starts Act 2");
  assert(state.scene === "street", "Act 2 scene is street");
}

// --------------- Act 2 ---------------
function testAct2() {
  console.log("\n=== Act 2: Don't be Chicken ===");

  // Build state at Act 2 start via Act 1 chain (shipped path)
  let state = skipToAct1();
  state = apply(state, { type: "pick", target: "monogrammed_mug" });
  state = apply(state, { type: "pick", target: "filter_basket" });
  state = apply(state, { type: "go", target: "breakroom" });
  state = apply(state, {
    type: "use",
    item: "filter_basket",
    target: "coffee_pot",
  });
  state = apply(state, {
    type: "use",
    item: "monogrammed_mug",
    target: "coffee_pot",
  });
  state = apply(state, {
    type: "use",
    item: "full_mug",
    target: "angry_woman",
  });
  state = engine.tryBuildingExit(state).state;
  assert(state.phase === engine.PHASE.ACT2, "reached Act 2 via Act 1 path");

  // Jaywalk warning
  let j = engine.tryJaywalk(state);
  state = j.state;
  assert(!j.result.ok, "jaywalk fails");
  assert(
    j.result.warning === content.JAYWALK_WARNING,
    "jaywalk uses shared warning text"
  );
  assert(!state.flags.crossedStreet, "jaywalk does not cross");

  // Walk sign off = same warning
  state = engine.setWalkSign(state, false).state;
  let c = engine.tryCrosswalk(state);
  state = c.state;
  assert(!c.result.ok, "crosswalk fails when walk sign off");
  assert(
    c.result.warning === content.WALK_SIGN_OFF_WARNING,
    "walk-sign-off uses same warning as jaywalk"
  );
  assert(
    content.JAYWALK_WARNING === content.WALK_SIGN_OFF_WARNING,
    "jaywalk and walk-sign-off warnings are identical"
  );
  assert(!state.flags.crossedStreet, "no cross on red");

  // Walk sign on = success + Dinkdos 2014 cutscene
  state = engine.setWalkSign(state, true).state;
  c = engine.tryCrosswalk(state);
  state = c.state;
  assert(c.result.ok, "crosswalk succeeds when walk sign on");
  assert(state.mode === "cutscene", "Dinkdos cutscene starts");
  assert(
    state.cutsceneLines.some(function (line) {
      return line.indexOf("2014") !== -1;
    }),
    "cutscene mentions closed since 2014"
  );
  assert(
    state.cutsceneLines.some(function (line) {
      return /Dinkdos/i.test(line);
    }),
    "cutscene mentions Dinkdos"
  );

  state = engine.skipCutscene(state);
  assert(state.flags.dinkdosCutsceneDone, "dinkdos cutscene completed");
  assert(state.flags.crossedStreet, "crossed street flag");
  assert(state.phase === engine.PHASE.ACT3, "after Dinkdos cutscene → Act 3");
  assert(state.scene === "street_far", "outside boarded Dinkdos");
}

// --------------- Act 3 ---------------
function testAct3() {
  console.log("\n=== Act 3: An Electric Personality ===");

  // Reach Act 3 via full prior chain
  let state = skipToAct1();
  state = apply(state, { type: "pick", target: "monogrammed_mug" });
  state = apply(state, { type: "pick", target: "filter_basket" });
  state = apply(state, { type: "go", target: "breakroom" });
  state = apply(state, {
    type: "use",
    item: "filter_basket",
    target: "coffee_pot",
  });
  state = apply(state, {
    type: "use",
    item: "monogrammed_mug",
    target: "coffee_pot",
  });
  state = apply(state, {
    type: "use",
    item: "full_mug",
    target: "angry_woman",
  });
  state = engine.tryBuildingExit(state).state;
  state = engine.setWalkSign(state, true).state;
  state = engine.tryCrosswalk(state).state;
  state = engine.skipCutscene(state);

  // Enter alley
  state = apply(state, { type: "go", target: "alley" });
  assert(state.scene === "alley", "entered dim alley");

  // Look at cardboard → house thought
  state = apply(state, { type: "look", target: "cardboard_pile" });
  assert(state.flags.cardboardLooked, "looked at cardboard");
  assert(
    /house/i.test(state.message),
    "look yields house thought"
  );

  // Use cardboard → house cutscene → printer
  state = apply(state, { type: "useBare", target: "cardboard_pile" });
  assert(state.mode === "cutscene", "house construction cutscene");
  assert(
    state.cutsceneLines.some(function (l) {
      return /PRINTER/i.test(l);
    }),
    "cutscene reveals PRINTER"
  );
  state = engine.skipCutscene(state);
  assert(state.flags.houseBuilt, "house built / printer revealed");

  // Pencil carbon powers printer
  state = apply(state, {
    type: "use",
    item: "pencil",
    target: "power_cable",
  });
  assert(state.flags.printerPowered, "pencil carbon powers printer");

  // Thumb drive prints
  state = apply(state, {
    type: "use",
    item: "thumb_drive",
    target: "printer",
  });
  assert(state.flags.reportPrinted, "report printed");
  assert(engine.hasItem(state, "printout"), "printout in inventory");

  // Return and deliver to CEO (Angry Woman)
  state = engine.tryReturnToOffice(state).state;
  assert(state.scene === "cubeville_return", "returned to Cubeville");
  assert(state.flags.returnedToOffice, "returned flag");

  state = apply(state, {
    type: "use",
    item: "printout",
    target: "ceo",
  });
  assert(state.flags.deliveredToCeo, "delivered to CEO");
  assert(state.mode === "cutscene", "ending cutscene starts");
  assert(
    state.cutsceneLines.some(function (l) {
      return /email/i.test(l);
    }),
    "ending asks about email"
  );
  assert(
    state.cutsceneLines.some(function (l) {
      return /HEART/i.test(l);
    }),
    "ending: printer was in his HEART"
  );
  assert(
    state.cutsceneLines.some(function (l) {
      return /CEO/i.test(l);
    }),
    "Angry Woman revealed as CEO"
  );

  state = engine.skipCutscene(state);
  assert(state.flags.endingShown, "ending shown");
  assert(state.phase === engine.PHASE.ENDING, "phase is ending");
}

// --------------- Structural content ---------------
function testContentStructure() {
  console.log("\n=== Structural content (objective names) ===");
  assert(
    content.TITLE.indexOf("Hitch-hiker's Guide to the Office") !== -1,
    "title present"
  );
  assert(
    content.TITLE.indexOf("Quest for the Printer") !== -1,
    "subtitle Quest for the Printer"
  );
  assert(content.PLAYER_NAME === "Stanley Cupps", "player Stanley Cupps");
  assert(content.COMPANY === "Aurorabis Ventures", "company Aurorabis Ventures");
  assert(
    content.INTRO_LINES.some(function (l) {
      return /supervisor/i.test(l);
    }),
    "supervisor intro lines"
  );
  assert(!!content.SCENES.cubeville, "Cubeville scene");
  assert(!!content.SCENES.breakroom, "Break Room scene");
  assert(!!content.SCENES.street, "street scene");
  assert(!!content.SCENES.alley, "alley scene");
  assert(
    content.DINKDOS_CUTSCENE.some(function (l) {
      return /2014/.test(l);
    }),
    "Dinkdos 2014 in content"
  );
  assert(
    content.CARDBOARD_HOUSE_CUTSCENE.some(function (l) {
      return /PRINTER/i.test(l);
    }),
    "cardboard house / printer beat"
  );
  assert(
    content.ENDING_CUTSCENE.some(function (l) {
      return /email/i.test(l);
    }),
    "email punchline in ending"
  );
  assert(
    content.ENDING_CUTSCENE.some(function (l) {
      return /HEART/i.test(l);
    }),
    "heart punchline in ending"
  );
  assert(!!content.ITEMS.thumb_drive, "Hello Kitty drive item");
  assert(!!content.ITEMS.pencil, "pencil item");
  assert(!!content.ITEMS.monogrammed_mug, "monogrammed mug item");
  assert(!!content.ITEMS.filter_basket, "filter basket item");
}

function main() {
  const which = (process.argv[2] || "all").toLowerCase();
  console.log(engine.TITLE);
  console.log("Testing shipped game/engine.js");

  if (which === "all" || which === "content") testContentStructure();
  if (which === "all" || which === "act1") testAct1();
  if (which === "all" || which === "act2") testAct2();
  if (which === "all" || which === "act3") testAct3();

  console.log("\n----------------------------------------");
  console.log("Results: " + passed + " passed, " + failed + " failed");
  if (failures.length) {
    console.log("Failures:");
    failures.forEach(function (f) {
      console.log("  - " + f);
    });
  }
  process.exit(failed > 0 ? 1 : 0);
}

main();
