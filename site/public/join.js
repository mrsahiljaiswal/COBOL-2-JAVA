(function () {
  const params = new URLSearchParams(location.search);
  const code = (params.get("code") || "").trim().toUpperCase();
  const copy = document.getElementById("join-copy");
  const form = document.getElementById("join-form");
  const error = document.getElementById("join-error");
  const nameInput = document.getElementById("join-name");

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  if (!code) {
    copy.textContent = "This page needs an invite link from the progress board.";
    return;
  }

  fetch("/api/state")
    .then((response) => {
      if (!response.ok) throw new Error("offline");
      return response.json();
    })
    .then((state) => {
      const member = state.members.find((item) => item.inviteCode && item.inviteCode.toUpperCase() === code);
      if (!member) {
        copy.textContent = "This invite is no longer active. Ask the lead for a new link.";
        return;
      }
      copy.innerHTML = "You are joining as <strong>" + esc(member.role) + "</strong>. " + esc(member.focus) + ".";
      form.hidden = false;
      if (member.name) nameInput.value = member.name;
      nameInput.focus();
    })
    .catch(() => {
      copy.textContent = "The lab server is not running, so this invite cannot be accepted.";
    });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.hidden = true;
    const response = await fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, name: nameInput.value }),
    });
    const payload = await response.json();
    if (!response.ok) {
      error.hidden = false;
      error.textContent = payload.error || "Could not join.";
      return;
    }
    location.href = "/progress.html";
  });
})();
