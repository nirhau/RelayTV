const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const code = fs.readFileSync(require("node:path").join(__dirname, "..", "player.js"), "utf8");

function setup({ samsung = true, nativeHls = false } = {}) {
  const calls = [];
  const listeners = {};
  const elements = new Map();
  const document = {
    documentElement: { clientWidth: 1280, clientHeight: 720 },
    getElementById: (id) => elements.get(id),
    addEventListener: (name, fn) => { listeners[name] = fn; },
  };
  for (const id of ["av", "video", "play", "stop", "status", "engine"]) {
    elements.set(id, {
      id, hidden: id === "av" || id === "video",
      addEventListener(name, fn) { this[name] = fn; },
      focus() { document.activeElement = this; },
      getBoundingClientRect: () => ({ left: 20, top: 40, width: 800, height: 450 }),
    });
  }
  const avplay = {
    open(url) { calls.push(["open", url]); },
    close() { calls.push(["close"]); },
    play() { calls.push(["play"]); },
    setListener(value) { listeners.av = value; },
    prepareAsync(ok, fail) { listeners.ready = ok; listeners.error = fail; },
    setDisplayRect(...rect) { calls.push(["rect", ...rect]); },
  };
  const video = elements.get("video");
  video.canPlayType = () => nativeHls ? "maybe" : "";
  video.play = () => Promise.resolve();
  video.pause = () => calls.push(["pause"]);
  video.removeAttribute = () => { delete video.src; };
  video.load = () => {};
  const window = {
    ...(samsung && { webapis: { avplay }, tizen: { application: {
      getCurrentApplication: () => ({ exit: () => calls.push(["exit"]) }),
    } } }),
    addEventListener(name, fn) { listeners[name] = fn; },
  };
  vm.runInNewContext(code, { window, document });
  const key = (text, keyCode) => listeners.keydown({ key: text, keyCode, preventDefault() {} });
  return { key, calls, listeners, elements, document };
}

test("remote navigates, starts the public HLS stream, and stops before exiting", () => {
  const { key, calls, listeners, elements, document } = setup();
  assert.equal(document.activeElement.id, "play");
  key("ArrowDown");
  assert.equal(document.activeElement.id, "stop");
  key("ArrowUp");
  key("Enter");
  assert.match(calls[0][1], /^https:\/\/devstreaming-cdn\.apple\.com\/.+\.m3u8$/);
  assert.deepEqual(calls[1], ["rect", 30, 60, 1200, 675]);
  listeners.ready();
  assert.deepEqual(calls[2], ["play"]);
  assert.match(elements.get("status").textContent, /AVPlay/);
  key(undefined, 10009);
  assert.deepEqual(calls[3], ["close"]);
  assert.equal(elements.get("av").hidden, true);
  key(undefined, 10009);
  assert.deepEqual(calls[4], ["exit"]);
});

test("stopping during startup prevents a late callback from playing", () => {
  const { key, calls, listeners } = setup();
  key("Enter");
  const stale = listeners.ready;
  key("Back");
  key("Enter");
  stale();
  assert.equal(calls.filter(([action]) => action === "play").length, 0);
  listeners.ready();
  assert.equal(calls.filter(([action]) => action === "play").length, 1);
});

test("processing a player error releases the surface", () => {
  const { key, calls, listeners, elements } = setup();
  key("Enter");
  listeners.error("PLAYER_ERROR_CONNECTION_FAILED");
  assert.deepEqual(calls.at(-1), ["close"]);
  assert.match(elements.get("status").textContent, /PLAYER_ERROR_CONNECTION_FAILED/);
  assert.equal(elements.get("av").hidden, true);
});

test("browser reports unsupported HLS instead of claiming playback", () => {
  const { key, elements } = setup({ samsung: false });
  key("Enter");
  assert.match(elements.get("status").textContent, /HLS/);
  assert.equal(elements.get("video").hidden, true);
});

test("browser connects the video to the sample when native HLS is available", async () => {
  const { key, elements, calls } = setup({ samsung: false, nativeHls: true });
  key("Enter");
  await Promise.resolve();
  assert.match(elements.get("video").src, /master\.m3u8$/);
  assert.equal(elements.get("video").hidden, false);
  key("Escape");
  assert.deepEqual(calls.at(-1), ["pause"]);
  assert.equal(elements.get("video").src, undefined);
});
