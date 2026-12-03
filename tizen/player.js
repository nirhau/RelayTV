"use strict";
(() => {
  const url = "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_ts/master.m3u8";
  const av = window.webapis && window.webapis.avplay;
  const get = (id) => document.getElementById(id);
  const surface = get("av");
  const video = get("video");
  const buttons = [get("play"), get("stop")];
  const say = (message) => { get("status").textContent = message; };
  let generation = 0;
  let active = false;

  function position() {
    const box = surface.getBoundingClientRect();
    const x = 1920 / document.documentElement.clientWidth;
    const y = 1080 / document.documentElement.clientHeight;
    av.setDisplayRect(Math.round(box.left * x), Math.round(box.top * y),
      Math.round(box.width * x), Math.round(box.height * y));
  }

  function stop(message = "הניגון נעצר") {
    generation++;
    const wasActive = active;
    active = false;
    if (av && wasActive) {
      try { av.close(); } catch { /* No player is open. */ }
    } else if (!av && wasActive) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    surface.hidden = true;
    video.hidden = true;
    say(message);
  }

  function play() {
    if (active) return;
    const ticket = ++generation;
    active = true;
    const fail = (error) => {
      if (ticket !== generation) return;
      const detail = typeof error === "string" ? error : error && error.name;
      stop(detail ? "הניגון נכשל: " + detail : "הניגון נכשל");
    };
    say("טוען סרטון בדיקה…");
    if (!av) {
      if (!video.canPlayType("application/vnd.apple.mpegurl")) {
        stop("הדפדפן אינו תומך בניגון HLS. בטלוויזיה יש להשתמש בגרסת Tizen.");
        return;
      }
      video.hidden = false;
      video.src = url;
      video.play().then(() => {
        if (ticket === generation) say("מנגן בדפדפן");
      }, fail);
      return;
    }
    try {
      surface.hidden = false;
      av.open(url);
      av.setListener({
        onbufferingstart: () => { if (ticket === generation) say("טוען…"); },
        onstreamcompleted: () => { if (ticket === generation) stop("סרטון הבדיקה הסתיים"); },
        onerror: fail,
      });
      position();
      av.prepareAsync(() => {
        if (ticket !== generation) return;
        try { av.play(); say("מנגן דרך Samsung AVPlay"); } catch (error) { fail(error); }
      }, fail);
    } catch (error) {
      fail(error);
    }
  }

  get("engine").textContent = av ? "מנוע ניגון: Samsung AVPlay" : "מנוע ניגון: דפדפן";
  buttons[0].addEventListener("click", play);
  buttons[1].addEventListener("click", () => stop());
  buttons[0].focus();

  document.addEventListener("keydown", (event) => {
    const current = Math.max(0, buttons.indexOf(document.activeElement));
    if (event.key === "ArrowUp" || event.keyCode === 38 || event.key === "ArrowDown" || event.keyCode === 40) {
      event.preventDefault();
      buttons[1 - current].focus();
    } else if (event.key === "Enter" || event.keyCode === 13) {
      event.preventDefault();
      if (!event.repeat) buttons[current].click();
    } else if (event.key === "Escape" || event.key === "Back" || event.keyCode === 10009) {
      event.preventDefault();
      if (active) {
        stop();
        buttons[0].focus();
      } else if (window.tizen && window.tizen.application) {
        window.tizen.application.getCurrentApplication().exit();
      }
    }
  });
  window.addEventListener("resize", () => {
    if (av && active) {
      try { position(); } catch { /* Playback may be closing. */ }
    }
  });
})();
