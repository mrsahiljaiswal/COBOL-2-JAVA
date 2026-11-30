"use strict";

const crypto = require("crypto");

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function inviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) code += alphabet[bytes[i] % alphabet.length];
  return code;
}

function findMember(state, id) {
  return state.members.find((member) => member.id === id);
}

function findTask(state, id) {
  for (const week of state.weeks) {
    const task = week.tasks.find((item) => item.id === id);
    if (task) return { week, task };
  }
  return null;
}

function applyMutation(state, url, body) {
  if (url === "/api/task") {
    const found = findTask(state, body.id);
    if (!found) return { error: "Unknown task", status: 404 };
    if (body.status !== undefined) {
      if (!["todo", "doing", "done"].includes(body.status)) {
        return { error: "Unknown status", status: 400 };
      }
      found.task.status = body.status;
    }
    if (body.assigneeId !== undefined) {
      if (!findMember(state, body.assigneeId)) {
        return { error: "Unknown seat", status: 400 };
      }
      found.task.assigneeId = body.assigneeId;
    }
    if (found.task.status !== "done") found.week.signedOff = false;
  } else if (url === "/api/week") {
    const week = state.weeks.find((item) => item.id === body.id);
    if (!week) return { error: "Unknown week", status: 404 };
    week.signedOff = Boolean(body.signedOff);
  } else if (url === "/api/member") {
    const member = findMember(state, body.id);
    if (!member) return { error: "Unknown seat", status: 404 };
    if (body.name !== undefined) member.name = clip(body.name, 80);
    if (body.email !== undefined) member.email = clip(body.email, 120);
    if (member.id !== "lead" && member.name && member.status === "open") {
      member.status = "active";
    }
  } else if (url === "/api/invite") {
    const member = findMember(state, body.memberId);
    if (!member) return { error: "Unknown seat", status: 404 };
    if (member.id === "lead") return { error: "The lead seat is not invited", status: 400 };
    const email = clip(body.email, 120);
    if (!email || !email.includes("@")) return { error: "Enter a real email address", status: 400 };
    member.email = email;
    member.inviteCode = inviteCode();
    member.status = member.name ? "active" : "invited";
  } else if (url === "/api/join") {
    const code = clip(body.code, 12).toUpperCase();
    const name = clip(body.name, 80);
    if (!name) return { error: "Enter the name you want on the board", status: 400 };
    const member = state.members.find((item) => item.inviteCode && item.inviteCode.toUpperCase() === code);
    if (!member) return { error: "That invite code is not active", status: 404 };
    member.name = name;
    member.status = "active";
  } else if (url === "/api/resource") {
    const kinds = ["paper", "repo", "model", "spec", "article"];
    if (!kinds.includes(body.kind)) return { error: "Choose what kind of resource this is", status: 400 };
    const title = clip(body.title, 200);
    const link = clip(body.url, 500);
    const summary = clip(body.summary, 800);
    if (!title) return { error: "Enter a title", status: 400 };
    if (!/^https?:\/\//i.test(link)) return { error: "Enter a full http or https link", status: 400 };
    if (!summary) return { error: "Enter a short summary", status: 400 };
    state.resources.unshift({
      id: "custom-" + inviteCode().toLowerCase(),
      kind: body.kind,
      year: clip(body.year, 20) || "Added",
      source: clip(body.source, 80) || "Team",
      title,
      url: link,
      summary,
      problem: clip(body.problem, 800),
      approach: clip(body.approach, 800),
      limit: clip(body.limit, 800),
      custom: true,
    });
  } else if (url === "/api/resource/remove") {
    const before = state.resources.length;
    state.resources = state.resources.filter((item) => !(item.custom && item.id === body.id));
    if (state.resources.length === before) return { error: "Only a resource added by the team can be removed", status: 404 };
  } else if (url === "/api/clear-seat") {
    const member = findMember(state, body.id);
    if (!member) return { error: "Unknown seat", status: 404 };
    if (member.id === "lead") return { error: "The lead seat stays on the project", status: 400 };
    member.name = "";
    member.email = "";
    member.inviteCode = null;
    member.status = "open";
  } else {
    return { error: "Unknown route", status: 404 };
  }

  return null;
}

module.exports = { applyMutation };
