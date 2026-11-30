(function () {
  const statsEl = document.getElementById("stats");
  const weeksEl = document.getElementById("weeks");
  const rosterEl = document.getElementById("roster");
  const errorEl = document.getElementById("board-error");
  const focusEl = document.getElementById("focus");

  let state = null;
  let focus = localStorage.getItem("c2j-focus") || "all";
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

  function memberName(id) {
    const member = state.members.find((item) => item.id === id);
    if (!member) return "Unassigned";
    return member.name || member.role;
  }

  async function refresh() {
    const response = await fetch("/api/state");
    if (!response.ok) throw new Error("state");
    state = await response.json();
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
    return focus === "all" || task.assigneeId === focus;
  }

  function renderStats() {
    const tasks = state.weeks.flatMap((week) => week.tasks);
    const done = tasks.filter((task) => task.status === "done").length;
    const doing = tasks.filter((task) => task.status === "doing").length;
    const signed = state.weeks.filter((week) => week.signedOff || week.tasks.every((task) => task.status === "done")).length;
    const named = state.members.filter((member) => member.name).length;
    const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    statsEl.innerHTML =
      stat(percent + "%", "Tasks done") +
      stat(done + " / " + tasks.length, "Finished tasks") +
      stat(String(doing), "In progress") +
      stat(named + " / " + state.members.length, "Seats with a name") +
      "";
    statsEl.dataset.signed = String(signed);
  }

  function stat(value, label) {
    return '<div class="stat"><b>' + esc(value) + "</b><span>" + esc(label) + "</span></div>";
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

    weeksEl.innerHTML = months.map((group) => {
      const tasks = group.weeks.flatMap((week) => week.tasks);
      const done = tasks.filter((task) => task.status === "done").length;
      const width = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
      return (
        '<section class="month">' +
          "<h2>Month " + group.month + "</h2>" +
          '<p class="month-kicker">' + esc(group.label) + " · " + done + " of " + tasks.length + " tasks done</p>" +
          '<div class="meter" aria-hidden="true"><span style="width:' + width + '%"></span></div>' +
          group.weeks.map(renderWeek).join("") +
        "</section>"
      );
    }).join("");
  }

  function renderWeek(week) {
    const visible = week.tasks.filter(taskVisible);
    const done = week.tasks.filter((task) => task.status === "done").length;
    const openAttr = openWeeks.has(week.id) ? " open" : "";
    return (
      "<details class=\"week\" data-week=\"" + esc(week.id) + "\"" + openAttr + ">" +
        "<summary>" +
          "<span class=\"wk\">Week " + week.week + "</span>" +
          "<span class=\"wt\">" + esc(week.title) + "</span>" +
          "<span class=\"wd\">" + done + "/" + week.tasks.length + (week.signedOff ? " · signed off" : "") + "</span>" +
        "</summary>" +
        "<p class=\"deliver\">Exit deliverable: " + esc(week.deliverable) + "</p>" +
        '<button type="button" class="text-btn" data-signoff="' + esc(week.id) + '" data-next="' + (week.signedOff ? "0" : "1") + '">' +
          (week.signedOff ? "Reopen week" : "Sign off week") +
        "</button>" +
        (visible.length
          ? visible.map(renderTask).join("")
          : '<p class="hint">No tasks for this seat in this week.</p>') +
      "</details>"
    );
  }

  function renderTask(task) {
    const options = state.members.map((member) => {
      const selected = member.id === task.assigneeId ? " selected" : "";
      return '<option value="' + esc(member.id) + '"' + selected + ">" + esc(member.name || member.role) + "</option>";
    }).join("");
    return (
      '<div class="task" data-status="' + esc(task.status) + '">' +
        '<div class="task-title">' + esc(task.title) + "</div>" +
        '<label>Seat<select data-task="' + esc(task.id) + '" data-field="assigneeId">' + options + "</select></label>" +
        '<label>Status<select data-task="' + esc(task.id) + '" data-field="status">' +
          option("todo", "To do", task.status) +
          option("doing", "In progress", task.status) +
          option("done", "Done", task.status) +
        "</select></label>" +
      "</div>"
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
      '<p class="hint">The lead seat is yours. Invite the other three, or type a name if they are at this machine.</p>' +
      (message ? '<p class="error">' + esc(message) + "</p>" : "") +
      (localhost
        ? '<p class="note">You opened this on localhost. A copied invite link will only open on this computer. For another laptop, browse to this machine’s LAN address and copy the link from there.</p>'
        : "") +
      state.members.map(renderSeat).join("");
  }

  function renderSeat(member) {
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
        '<div class="seat-role">' + esc(member.role) + " " + pill + "</div>" +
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

  function render() {
    const scroll = window.scrollY;
    renderStats();
    renderFocus();
    renderWeeks();
    renderRoster();
    window.scrollTo(0, scroll);
  }

  focusEl.addEventListener("change", () => {
    focus = focusEl.value;
    localStorage.setItem("c2j-focus", focus);
    render();
  });

  weeksEl.addEventListener("toggle", (event) => {
    const week = event.target.closest("details.week");
    if (!week) return;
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
