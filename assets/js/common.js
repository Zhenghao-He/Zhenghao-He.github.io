async function updatePublicationStars(root = document) {
  const requests = new Map();
  await Promise.all(
    Array.from(root.querySelectorAll("[data-github-stars]")).map(async (link) => {
      try {
        const url = new URL(link.href);
        const parts = url.pathname.split("/").filter(Boolean);
        if (url.hostname !== "github.com" || parts.length < 2) return;
        const repo = `${parts[0]}/${parts[1].replace(/\.git$/, "")}`;
        const key = `publication-stars:${repo.toLowerCase()}`;
        if (!requests.has(key)) {
          requests.set(
            key,
            (async () => {
              try {
                const cached = JSON.parse(sessionStorage.getItem(key));
                if (cached && Date.now() - cached.time < 3600000 && Number.isInteger(cached.count)) return cached.count;
              } catch (_) {
                // Storage may be disabled; fetching still works.
              }
              const response = await fetch(`https://api.github.com/repos/${repo}`, {
                headers: { Accept: "application/vnd.github+json" },
                signal: AbortSignal.timeout(5000),
              });
              if (!response.ok) return null;
              const { stargazers_count: count } = await response.json();
              if (!Number.isInteger(count) || count < 0) return null;
              try {
                sessionStorage.setItem(key, JSON.stringify({ count, time: Date.now() }));
              } catch (_) {
                // The counter does not depend on storage access.
              }
              return count;
            })()
          );
        }
        const count = await requests.get(key);
        const existingBadge = link.querySelector(".github-star-count");
        if (existingBadge) existingBadge.remove();
        if (count === null || count < 10) return;
        const badge = document.createElement("span");
        badge.className = "github-star-count";
        badge.textContent = `★ ${count.toLocaleString("en-US")}`;
        badge.setAttribute("aria-label", `${count} GitHub stars`);
        link.appendChild(badge);
      } catch (_) {
        // Rate limits, offline visits and unavailable repos keep the plain link.
      }
    })
  );
}

$(document).ready(function () {
  updatePublicationStars();
  // add toggle functionality to abstract and bibtex buttons
  $(".links .abstract, .links .bibtex").click(function () {
    const content = $(this).closest(".publication-content");
    const target = $(this).hasClass("bibtex") ? ".bibtex.hidden" : ".abstract.hidden";
    const opening = !content.find(target).first().hasClass("open");
    content.find(".abstract.hidden, .bibtex.hidden").removeClass("open");
    content.find(".links [aria-expanded]").attr("aria-expanded", "false");
    content.find(target).toggleClass("open", opening);
    $(this).attr("aria-expanded", String(opening));
  });
  $("a").removeClass("waves-effect waves-light");

  // bootstrap-toc
  if ($("#toc-sidebar").length) {
    // remove related publications years from the TOC
    $(".publications h2").each(function () {
      $(this).attr("data-toc-skip", "");
    });
    var navSelector = "#toc-sidebar";
    var $myNav = $(navSelector);
    Toc.init($myNav);
    $("body").scrollspy({
      target: navSelector,
    });
  }

  // add css to jupyter notebooks
  const cssLink = document.createElement("link");
  cssLink.href = "../css/jupyter.css";
  cssLink.rel = "stylesheet";
  cssLink.type = "text/css";

  let theme = determineComputedTheme();

  $(".jupyter-notebook-iframe-container iframe").each(function () {
    $(this).contents().find("head").append(cssLink);

    if (theme == "dark") {
      $(this).bind("load", function () {
        $(this).contents().find("body").attr({
          "data-jp-theme-light": "false",
          "data-jp-theme-name": "JupyterLab Dark",
        });
      });
    }
  });
});
