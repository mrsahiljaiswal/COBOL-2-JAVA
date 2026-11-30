(function () {
  const KIND_LABEL = {
    paper: "Paper",
    article: "Article",
    model: "Model",
    bench: "Benchmark",
    spec: "Spec",
    repo: "Repository",
    build: "Build",
  };

  const phasesEl = document.getElementById("phases");
  const statsEl = document.getElementById("stats");
  const weeksEl = document.getElementById("weeks");
  const rosterEl = document.getElementById("roster");
  const errorEl = document.getElementById("board-error");
  const focusEl = document.getElementById("focus");
  const tracksEl = document.getElementById("tracks");

  let state = null;
  let focus = localStorage.getItem("c2j-focus") || "all";
  let track = localStorage.getItem("c2j-track") || "all";
  let openWeeks = new Set(JSON.parse(localStorage.getItem("c2j-open-weeks") || "[\"w1\"]"));
  let message = "";

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function allTasks() {
    return state.weeks.flatMap((week) => week.tasks);
  }

  async function refresh() {
    const response = await fetch("/api/state");
    if (!response.ok) throw new Error("state");
    state = await response.json();
    const firstOpen = state.weeks.find((week) => !week.tasks.every((task) => task.status === "done"));
    if (firstOpen && openWeeks.size === 1 && openWeeks.has("w1") && firstOpen.id !== "w1") {
      openWeeks = new Set([firstOpen.id]);
    }
    render();
  }

  let queue = Promise.resolve();

  function post(url, body) {
    queue = queue.then(async () => {
      message = "";
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        message = payload.error || "Could not save that change.";
        render();
        return;
      }
      state = payload;
      render();
    }).catch(() => {
      message = "Could not save that change.";
      render();
    });
  }

  function taskVisible(task) {
    if (focus !== "all" && task.assigneeId !== focus) return false;
    if (track !== "all" && task.kind !== track) return false;
    return true;
  }

  function countKind(kinds, status) {
    return allTasks().filter((task) => kinds.includes(task.kind) && (!status || task.status === status)).length;
  }

  function renderStats() {
    const reading = ["paper", "article", "spec"];
    const building = ["build", "repo"];
    statsEl.innerHTML =
      stat(countKind(reading, "done") + " / " + countKind(reading), "Papers, articles, specs read") +
      stat(countKind(["model"], "done") + " / " + countKind(["model"]), "Models run") +
      stat(countKind(["bench"], "done") + " / " + countKind(["bench"]), "Benchmark rows logged") +
      stat(countKind(building, "done") + " / " + countKind(building), "Build steps done");
  }

  function stat(value, label) {
    return '<div class="stat"><b>' + esc(value) + "</b><span>" + esc(label) + "</span></div>";
  }

  function renderPhases() {
    const phases = state.phases || [];
    const current = phases.find((phase) => {
      const weeks = state.weeks.filter((week) => week.month === phase.month);
      return weeks.some((week) => week.tasks.some((task) => task.status !== "done"));
    });
    phasesEl.innerHTML = phases.map((phase) => {
      const tasks = state.weeks.filter((week) => week.month === phase.month).flatMap((week) => week.tasks);
      const done = tasks.filter((task) => task.status === "done").length;
      const width = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
      const stateName = done === tasks.length && tasks.length ? "done" : (current && current.month === phase.month ? "current" : "later");
      return (
        '<button type="button" class="phase" data-month="' + phase.month + '" data-state="' + stateName + '">' +
          '<span class="phase-kicker">Weeks ' + esc(phase.weeks) + "</span>" +
          "<b>" + esc(phase.name) + "</b>" +
          "<span>" + esc(phase.summary) + "</span>" +
          '<span class="phase-count">' + done + " / " + tasks.length + "</span>" +
          '<span class="meter" aria-hidden="true"><span style="width:' + width + '%"></span></span>' +
        "</button>"
      );
    }).join("");
  }

  function renderWeeks() {
    const months = [];
    state.weeks.forEach((week) => {
      let group = months.find((item) => item.month === week.month);
      if (!group) {
        group = { month: week.month, label: week.monthLabel, weeks: [] };
        months.push(group);
      }
      group.weeks.push(week);
    });

    const html = months.map((group) => {
      const visibleWeeks = group.weeks.filter((week) => week.tasks.some(taskVisible));
      if (!visibleWeeks.length) return "";
      const phase = (state.phases || []).find((item) => item.month === group.month);
      return (
        '<section class="month" id="month-' + group.month + '">' +
          "<h2>" + esc(group.label) + "</h2>" +
          (phase ? '<p class="month-kicker">' + esc(phase.summary) + "</p>" : "") +
          '<div class="month-weeks">' + visibleWeeks.map(renderWeek).join("") + "</div>" +
        "</section>"
      );
    }).join("");

    weeksEl.innerHTML = html || '<p class="empty">No steps match this seat and this kind of work.</p>';
  }

  function renderWeek(week) {
    const visible = week.tasks.filter(taskVisible);
    const done = week.tasks.filter((task) => task.status === "done").length;
    const forced = track !== "all" || focus !== "all";
    const openAttr = forced || openWeeks.has(week.id) ? " open" : "";
    return (
      '<details class="week" data-week="' + esc(week.id) + '"' + openAttr + ">" +
        "<summary>" +
          '<span class="wk-num">' + String(week.week).padStart(2, "0") + "</span>" +
          '<span class="wk-copy">' +
            '<span class="wt">' + esc(week.title) + "</span>" +
            '<span class="wq">' + esc(week.question || "") + "</span>" +
          "</span>" +
          '<span class="wd">' + done + "/" + week.tasks.length + (week.signedOff ? " · signed off" : "") + "</span>" +
        "</summary>" +
        '<div class="week-body">' +
          '<p class="deliver"><b>Done when.</b> ' + esc(week.deliverable) + "</p>" +
          visible.map(renderTask).join("") +
          '<button type="button" class="text-btn" data-signoff="' + esc(week.id) + '" data-next="' + (week.signedOff ? "0" : "1") + '">' +
            (week.signedOff ? "Reopen week" : "Sign off week") +
          "</button>" +
        "</div>" +
      "</details>"
    );
  }

  function renderTask(task) {
    const kind = KIND_LABEL[task.kind] ? task.kind : "build";
    const options = state.members.map((member) => {
      const selected = member.id === task.assigneeId ? " selected" : "";
      return '<option value="' + esc(member.id) + '"' + selected + ">" + esc(member.name || member.role) + "</option>";
    }).join("");
    const library = task.ref
      ? '<a class="task-link" href="/?item=' + encodeURIComponent(task.ref) + '">Open in the library</a>'
      : "";
    return (
      '<article class="task" data-status="' + esc(task.status) + '" data-kind="' + esc(kind) + '">' +
        '<div class="task-main">' +
          '<p class="kind kind-' + esc(kind) + '">' + esc(KIND_LABEL[kind] || "Step") + "</p>" +
          '<div class="task-title">' + esc(task.title) + "</div>" +
          (task.detail ? '<p class="task-detail">' + esc(task.detail) + "</p>" : "") +
          library +
        "</div>" +
        '<label>Seat<select data-task="' + esc(task.id) + '" data-field="assigneeId" aria-label="Seat for ' + esc(task.title) + '">' + options + "</select></label>" +
        '<label>Status<select data-task="' + esc(task.id) + '" data-field="status" aria-label="Status for ' + esc(task.title) + '">' +
          option("todo", "To do", task.status) +
          option("doing", "In progress", task.status) +
          option("done", "Done", task.status) +
        "</select></label>" +
      "</article>"
    );
  }

  function option(value, label, current) {
    return '<option value="' + value + '"' + (value === current ? " selected" : "") + ">" + label + "</option>";
  }

  function inviteHref(member) {
    return location.origin + "/join.html?code=" + encodeURIComponent(member.inviteCode);
  }

  function renderRoster() {
    const localhost = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    rosterEl.innerHTML =
      "<h2>Seats</h2>" +
      '<p class="hint">Four seats, already loaded. The lead seat is yours. Name the other three, or send an invite.</p>' +
      (message ? '<p class="error">' + esc(message) + "</p>" : "") +
      (localhost
        ? '<p class="note">You opened this on localhost. A copied invite link will only open on this computer. For another laptop, browse to this machine’s LAN address and copy the link from there.</p>'
        : "") +
      state.members.map(renderSeat).join("");
  }

  function renderSeat(member) {
    const tasks = allTasks().filter((task) => task.assigneeId === member.id);
    const done = tasks.filter((task) => task.status === "done").length;
    const pill = '<span class="status-pill ' + esc(member.status) + '">' + esc(member.status === "open" ? "Open" : member.status) + "</span>";
    const name = '<label>Name<input data-member="' + esc(member.id) + '" data-field="name" value="' + esc(member.name) + '" placeholder="' + esc(member.role) + '" /></label>';
    let extra = "";
    if (member.id !== "lead") {
      extra =
        '<label>Email<input data-member="' + esc(member.id) + '" data-field="email" type="email" value="' + esc(member.email) + '" placeholder="name@college.edu" /></label>' +
        '<div class="seat-row">' +
          '<button type="button" class="btn primary" data-invite="' + esc(member.id) + '">Create invite link</button>' +
          (member.status !== "open" ? '<button type="button" class="btn" data-clear="' + esc(member.id) + '">Clear seat</button>' : "") +
        "</div>";
      if (member.inviteCode) {
        extra += '<a class="invite-link" href="' + esc(inviteHref(member)) + '">' + esc(inviteHref(member)) + "</a>";
      }
    }
    return (
      '<div class="seat">' +
        '<div class="seat-role">' + esc(member.name || member.role) + " " + pill + "</div>" +
        '<p class="seat-role-name">' + esc(member.role) + " · " + done + " / " + tasks.length + " steps</p>" +
        '<p class="seat-focus">' + esc(member.focus) + "</p>" +
        name +
        extra +
      "</div>"
    );
  }

  function renderFocus() {
    const current = focus;
    focusEl.innerHTML =
      '<option value="all">All seats</option>' +
      state.members.map((member) => {
        return '<option value="' + esc(member.id) + '"' + (member.id === current ? " selected" : "") + ">" + esc(member.name || member.role) + "</option>";
      }).join("");
    if (![...state.members.map((member) => member.id), "all"].includes(current)) focus = "all";
    focusEl.value = focus;
  }

  function renderTracks() {
    tracksEl.querySelectorAll("[data-track]").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.track === track ? "true" : "false");
    });
  }

  function render() {
    const scroll = window.scrollY;
    renderPhases();
    renderStats();
    renderFocus();
    renderTracks();
    renderWeeks();
    renderRoster();
    window.scrollTo(0, scroll);
  }

  focusEl.addEventListener("change", () => {
    focus = focusEl.value;
    localStorage.setItem("c2j-focus", focus);
    render();
  });

  tracksEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-track]");
    if (!button) return;
    track = button.dataset.track;
    localStorage.setItem("c2j-track", track);
    render();
  });

  phasesEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-month]");
    if (!button) return;
    const month = document.getElementById("month-" + button.dataset.month);
    if (month) month.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  weeksEl.addEventListener("toggle", (event) => {
    const week = event.target.closest("details.week");
    if (!week || track !== "all" || focus !== "all") return;
    if (week.open) openWeeks.add(week.dataset.week);
    else openWeeks.delete(week.dataset.week);
    localStorage.setItem("c2j-open-weeks", JSON.stringify(Array.from(openWeeks)));
  }, true);

  weeksEl.addEventListener("change", (event) => {
    const select = event.target.closest("select[data-task]");
    if (!select) return;
    const body = { id: select.dataset.task };
    body[select.dataset.field] = select.value;
    post("/api/task", body);
  });

  weeksEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-signoff]");
    if (!button) return;
    post("/api/week", { id: button.dataset.signoff, signedOff: button.dataset.next === "1" });
  });

  rosterEl.addEventListener("focusout", (event) => {
    const input = event.target.closest("input[data-member]");
    if (!input) return;
    const member = state.members.find((item) => item.id === input.dataset.member);
    if (!member || member[input.dataset.field] === input.value.trim()) return;
    const body = { id: member.id };
    body[input.dataset.field] = input.value;
    post("/api/member", body);
  });

  rosterEl.addEventListener("click", (event) => {
    const invite = event.target.closest("[data-invite]");
    const clear = event.target.closest("[data-clear]");
    if (invite) {
      const emailInput = rosterEl.querySelector('input[data-member="' + invite.dataset.invite + '"][data-field="email"]');
      post("/api/invite", { memberId: invite.dataset.invite, email: emailInput ? emailInput.value : "" });
    }
    if (clear) post("/api/clear-seat", { id: clear.dataset.clear });
  });

  refresh().catch(() => {
    errorEl.innerHTML = '<p class="error">The progress board needs the lab server. From the site folder, run <code>node server.js</code> and open the localhost address it prints.</p>';
  });
})();
