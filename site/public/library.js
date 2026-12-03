(function () {
  const KIND_LABEL = {
    paper: "Paper",
    repo: "Repository",
    model: "Model",
    spec: "Specification",
    article: "Article",
  };

  const catalog = document.getElementById("catalog");
  const count = document.getElementById("count");
  const search = document.getElementById("q");
  const chips = Array.from(document.querySelectorAll(".chip"));
  const form = document.getElementById("add-form");
  const toggle = document.getElementById("toggle-add");
  const addError = document.getElementById("add-error");
  const savedKey = "c2j-saved";
  const openKey = "c2j-open";
  const notesKey = "c2j-notes";
  const localAddedKey = "c2j-added";

  const requested = new URLSearchParams(location.search).get("item");
  let libraryRevealed = false;
  let kind = "all";
  let query = "";
  let custom = [];
  let serverUp = false;
  let saved = new Set(JSON.parse(localStorage.getItem(savedKey) || "[]"));
  let open = new Set(JSON.parse(localStorage.getItem(openKey) || "[]"));
  let notes = JSON.parse(localStorage.getItem(notesKey) || "{}");
  if (requested) open.add(requested);

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function persistLocal() {
    localStorage.setItem(savedKey, JSON.stringify(Array.from(saved)));
    localStorage.setItem(openKey, JSON.stringify(Array.from(open)));
    localStorage.setItem(notesKey, JSON.stringify(notes));
  }

  function items() {
    return custom.concat(window.LIBRARY);
  }

  function themeFor(id) {
    return (window.PAPER_THEMES || []).find((theme) => theme.ids.includes(id));
  }

  function matches(item) {
    if (kind === "saved" && !saved.has(item.id)) return false;
    if (kind !== "all" && kind !== "saved" && item.kind !== kind) return false;
    if (!query) return true;
    const theme = themeFor(item.id);
    const hay = [
      item.title,
      item.source,
      item.summary,
      item.problem,
      item.approach,
      item.limit,
      item.year,
      notes[item.id],
      theme && theme.title,
      theme && theme.text,
    ].join(" ").toLowerCase();
    return hay.includes(query);
  }

  function writeUp(item) {
    if (!open.has(item.id)) return "";
    const cell = (label, text) =>
      "<div><h3>" + label + "</h3><p>" + esc(text || "Not filled in.") + "</p></div>";
    return (
      '<div class="detail">' +
        cell("Problem", item.problem) +
        cell("Approach", item.approach) +
        cell("Limit", item.limit) +
      "</div>"
    );
  }

  function entryHtml(item) {
    const isOpen = open.has(item.id);
    const note = notes[item.id] || "";
    return (
      '<article class="entry" id="item-' + esc(item.id) + '">' +
        '<div class="entry-meta"><b>' + esc(item.year) + "</b>" + esc(item.source) +
          (item.custom ? "<br>Added by the team" : "") +
        "</div>" +
        "<div>" +
          '<p class="kind">' + esc(KIND_LABEL[item.kind] || "Resource") + "</p>" +
          '<h2><a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.title) + "</a></h2>" +
          '<p class="summary">' + esc(item.summary) + "</p>" +
          '<div class="entry-actions">' +
            '<button type="button" class="text-btn" data-open="' + esc(item.id) + '">' +
              (isOpen ? "Hide write-up" : "Problem, approach, limit") +
            "</button>" +
            '<button type="button" class="text-btn" data-save="' + esc(item.id) + '" aria-pressed="' +
              (saved.has(item.id) ? "true" : "false") + '">' +
              (saved.has(item.id) ? "Saved" : "Save") +
            "</button>" +
            (item.custom
              ? '<button type="button" class="text-btn" data-remove="' + esc(item.id) + '">Remove</button>'
              : "") +
          "</div>" +
          '<label class="note-box"><span>Your note</span>' +
            '<textarea data-note="' + esc(item.id) + '" rows="2" maxlength="2000" placeholder="Why this matters for your part of the project">' +
              esc(note) +
            "</textarea>" +
          "</label>" +
        "</div>" +
        writeUp(item) +
      "</article>"
    );
  }

  function themeBlock(theme, group) {
    const label = group.length + (group.length === 1 ? " paper" : " papers");
    return (
      '<section class="theme-block" id="theme-' + esc(theme.id) + '">' +
        '<header class="theme-head">' +
          '<p class="theme-kicker">' + esc(label) + "</p>" +
          "<h2>" + esc(theme.title) + "</h2>" +
          '<p class="theme-text">' + esc(theme.text) + "</p>" +
        "</header>" +
        group.map(entryHtml).join("") +
      "</section>"
    );
  }

  function render() {
    const visible = items().filter(matches);
    count.textContent = visible.length + (visible.length === 1 ? " entry" : " entries");
    if (!visible.length) {
      catalog.innerHTML = '<p class="empty">Nothing in the library matches that filter.</p>';
      return;
    }
    const grouped = (kind === "all" || kind === "paper" || kind === "saved") && window.PAPER_THEMES;
    if (!grouped) {
      catalog.innerHTML = visible.map(entryHtml).join("");
    } else {
      const byId = new Map(visible.map((item) => [item.id, item]));
      const used = new Set();
      const themes = window.PAPER_THEMES.map((theme) => {
        const group = theme.ids.map((id) => byId.get(id)).filter(Boolean);
        group.forEach((item) => used.add(item.id));
        return group.length ? themeBlock(theme, group) : "";
      }).join("");
      const rest = visible.filter((item) => !used.has(item.id));
      const added = rest.filter((item) => item.custom);
      const others = rest.filter((item) => !item.custom);
      catalog.innerHTML =
        added.map(entryHtml).join("") +
        themes +
        others.map(entryHtml).join("");
    }
    if (requested && !libraryRevealed) {
      const node = document.getElementById("item-" + requested);
      if (node) {
        libraryRevealed = true;
        node.scrollIntoView({ block: "start" });
      }
    }
  }

  function showAddError(message) {
    addError.hidden = !message;
    addError.textContent = message || "";
  }

  async function post(url, body) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not save that resource.");
    return payload;
  }

  toggle.addEventListener("click", () => {
    const next = form.hidden;
    form.hidden = !next;
    toggle.setAttribute("aria-expanded", next ? "true" : "false");
    toggle.textContent = next ? "Close form" : "Add a resource";
    if (next) form.querySelector("input, select, textarea").focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAddError("");
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      if (serverUp) {
        const state = await post("/api/resource", data);
        custom = state.resources || [];
      } else {
        custom.unshift({
          id: "local-" + Date.now().toString(36),
          kind: data.kind,
          year: data.year || "Added",
          source: data.source || "This browser",
          title: data.title,
          url: data.url,
          summary: data.summary,
          problem: data.problem || "",
          approach: data.approach || "",
          limit: data.limit || "",
          custom: true,
        });
        localStorage.setItem(localAddedKey, JSON.stringify(custom));
        showAddError("The lab server is not running, so this resource stays in this browser.");
      }
      form.reset();
      kind = "all";
      chips.forEach((chip) => chip.setAttribute("aria-pressed", chip.dataset.kind === "all" ? "true" : "false"));
      render();
    } catch (error) {
      showAddError(error.message);
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      kind = chip.dataset.kind;
      chips.forEach((other) => other.setAttribute("aria-pressed", other === chip ? "true" : "false"));
      render();
    });
  });

  search.addEventListener("input", () => {
    query = search.value.trim().toLowerCase();
    render();
  });

  catalog.addEventListener("input", (event) => {
    const box = event.target.closest("textarea[data-note]");
    if (!box) return;
    const text = box.value;
    if (text) notes[box.dataset.note] = text;
    else delete notes[box.dataset.note];
    persistLocal();
  });

  catalog.addEventListener("click", async (event) => {
    const openButton = event.target.closest("[data-open]");
    const saveButton = event.target.closest("[data-save]");
    const removeButton = event.target.closest("[data-remove]");
    if (openButton) {
      const id = openButton.dataset.open;
      if (open.has(id)) open.delete(id);
      else open.add(id);
      persistLocal();
      render();
    }
    if (saveButton) {
      const id = saveButton.dataset.save;
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      persistLocal();
      render();
    }
    if (removeButton) {
      const id = removeButton.dataset.remove;
      try {
        if (serverUp && id.startsWith("custom-")) {
          const state = await post("/api/resource/remove", { id });
          custom = state.resources || [];
        } else {
          custom = custom.filter((item) => item.id !== id);
          localStorage.setItem(localAddedKey, JSON.stringify(custom.filter((item) => String(item.id).startsWith("local-"))));
        }
        render();
      } catch (error) {
        showAddError(error.message);
      }
    }
  });

  fetch("/api/state")
    .then((response) => {
      if (!response.ok) throw new Error("offline");
      return response.json();
    })
    .then((state) => {
      serverUp = true;
      custom = Array.isArray(state.resources) ? state.resources : [];
      render();
    })
    .catch(() => {
      serverUp = false;
      custom = JSON.parse(localStorage.getItem(localAddedKey) || "[]");
      render();
    });
})();
