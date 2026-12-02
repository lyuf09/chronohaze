(function () {
  "use strict";
  var shared = window.ChronohazeShared = window.ChronohazeShared || {};
  if (shared.initSelectedWorksLyrics) {
    shared.initSelectedWorksLyrics();
    return;
  }
  var states = new WeakMap();
  var dataPromise;
  var dataUrl = new URL("assets/data/selected-works-lyrics.json?v=20261127-lyrics1", document.baseURI).href;
  var copy = {
    en: {
      loading: "Loading lyrics…", error: "Lyrics could not be loaded. Close and reopen this section to try again.",
      pending: "The Japanese translation is being prepared. The Chinese original and English translation are available.",
      zh: "Original Chinese lyrics", en: "English translation of the original Chinese lyrics",
      ja: "中国語原詞の日本語訳", unavailable: "These lyrics are not available yet."
    },
    ja: {
      loading: "歌詞を読み込み中…", error: "歌詞を読み込めませんでした。一度閉じてから、もう一度開いてください。",
      pending: "日本語訳は準備中です。中国語原文・英訳をご覧いただけます。",
      zh: "中国語原文", en: "中国語原詞の英訳", ja: "中国語原詞の日本語訳", unavailable: "歌詞は準備中です。"
    },
    zh: {
      loading: "正在加载歌词…", error: "歌词暂时无法加载，请折叠后重新展开重试。",
      pending: "日文译文准备中，可先阅读中文原词或英文译文。",
      zh: "中文原词", en: "中文原词的英文译文", ja: "中国語原詞の日本語訳", unavailable: "歌词准备中。"
    }
  };

  function pageLanguage() {
    var lang = new URLSearchParams(location.search).get("lang") || document.documentElement.lang;
    return /^ja/.test(lang) ? "ja" : /^zh/.test(lang) ? "zh" : "en";
  }

  function loadData() {
    if (!dataPromise) {
      dataPromise = fetch(dataUrl, { credentials: "same-origin" }).then(function (response) {
        if (!response.ok) throw new Error("Lyrics request failed");
        return response.json();
      }).catch(function (error) {
        dataPromise = null;
        throw error;
      });
    }
    return dataPromise;
  }

  function paragraph(className, text) {
    var node = document.createElement("p");
    node.className = className;
    node.textContent = text;
    return node;
  }

  async function render(details, state) {
    var reading = details.querySelector(".selected-lyrics-reading");
    var status = details.querySelector(".selected-lyrics-status");
    var language = state.language;
    var request = ++state.request;
    details.querySelectorAll("[data-lyrics-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.dataset.lyricsLang === language ? "true" : "false");
    });
    if (!details.open) return;
    var labels = copy[pageLanguage()];
    status.textContent = labels.loading;
    reading.setAttribute("aria-busy", "true");
    try {
      var data = await loadData();
      if (!details.isConnected || request !== state.request || !details.open) return;
      var track = data.tracks[details.dataset.lyricsTrack];
      var audio = details.closest(".selected-work").querySelector("audio");
      if (!track || new URL(track.audio_source, location.href).href !== audio.src) throw new Error("Lyric version mismatch");
      var translation = track.translations[language];
      var fragment = document.createDocumentFragment();
      labels = copy[pageLanguage()];
      reading.lang = language === "zh" ? "zh-CN" : language;
      var caption = paragraph("selected-lyrics-caption", labels[language]);
      caption.lang = language === "ja" ? "ja" : pageLanguage();
      fragment.appendChild(caption);
      if (language === "ja" && translation.credit) {
        var credit = paragraph("selected-lyrics-credit", translation.credit);
        credit.lang = "ja";
        fragment.appendChild(credit);
      }
      if (translation.status === "pending" || (language === "ja" && translation.status !== "confirmed")) {
        var pending = paragraph("selected-lyrics-pending", labels.pending);
        pending.lang = pageLanguage();
        fragment.appendChild(pending);
      } else if (translation.status === "available" || translation.status === "confirmed") {
        translation.sections.forEach(function (part) {
          var section = document.createElement("section");
          var heading = document.createElement("h3");
          heading.textContent = part.heading;
          section.appendChild(heading);
          part.stanzas.forEach(function (lines) {
            section.appendChild(paragraph("selected-lyrics-stanza", lines.join("\n")));
          });
          fragment.appendChild(section);
        });
      } else {
        fragment.appendChild(paragraph("selected-lyrics-pending", labels.unavailable));
      }
      reading.replaceChildren(fragment);
      status.textContent = "";
    } catch (_error) {
      if (details.isConnected && request === state.request && details.open) {
        reading.replaceChildren();
        status.textContent = copy[pageLanguage()].error;
      }
    } finally {
      if (request === state.request) reading.removeAttribute("aria-busy");
    }
  }

  function init() {
    if (!document.body.classList.contains("selected-works-page")) return;
    document.querySelectorAll(".selected-lyrics").forEach(function (details) {
      var state = states.get(details);
      if (!state) {
        state = { language: pageLanguage(), manual: false, request: 0 };
        states.set(details, state);
        details.addEventListener("toggle", function () {
          if (details.open) render(details, state);
          else state.request += 1;
        });
        details.querySelectorAll("[data-lyrics-lang]").forEach(function (button) {
          button.addEventListener("click", function () {
            state.language = button.dataset.lyricsLang;
            state.manual = true;
            render(details, state);
          });
        });
      }
      if (!state.manual) state.language = pageLanguage();
      render(details, state);
    });
  }
  shared.initSelectedWorksLyrics = init;
  document.addEventListener("chronohaze:language-changed", init);
  document.addEventListener("chronohaze:page-swapped", init);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
