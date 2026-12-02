"use strict";

(function () {
  var STORAGE_KEY = "job-application-tracker:jobs:v1";
  var THEME_KEY = "job-application-tracker:theme";
  var STATUSES = ["Wishlist", "Applied", "Interview", "Offer", "Rejected"];

  function $(id) { return document.getElementById(id); }

  var els = {
    form: $("job-form"),
    jobId: $("job-id"),
    company: $("company"),
    role: $("role"),
    location: $("location"),
    link: $("link"),
    status: $("status"),
    date: $("date"),
    notes: $("notes"),
    cancelEdit: $("cancel-edit"),
    formTitle: $("form-title"),
    search: $("search"),
    filterStatus: $("filter-status"),
    sort: $("sort"),
    list: $("job-list"),
    emptyState: $("empty-state"),
    count: $("count"),
    stats: $("stats"),
    exportJson: $("export-json"),
    exportCsv: $("export-csv"),
    importJson: $("import-json"),
    themeToggle: $("theme-toggle")
  };

  var jobs = loadJobs();

  /* ---------- Storage ---------- */

  function loadJobs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeJob).filter(function (j) { return j.company && j.role; });
    } catch (e) {
      return [];
    }
  }

  function saveJobs() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "job-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function normalizeJob(input) {
    var status = STATUSES.indexOf(input.status) >= 0 ? input.status : "Wishlist";
    return {
      id: input.id ? String(input.id) : createId(),
      company: String(input.company || "").trim(),
      role: String(input.role || "").trim(),
      location: String(input.location || "").trim(),
      link: String(input.link || "").trim(),
      status: status,
      date: /^\d{4}-\d{2}-\d{2}$/.test(input.date || "") ? input.date : todayISO(),
      notes: String(input.notes || "").trim(),
      createdAt: typeof input.createdAt === "number" ? input.createdAt : Date.now()
    };
  }

  /* ---------- Theme ---------- */

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.classList.toggle("dark", theme === "dark");
    document.body.classList.toggle("light", theme !== "dark");
    if (els.themeToggle) {
      els.themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
      els.themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { saved = null; }
    if (saved !== "dark" && saved !== "light") {
      saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    applyTheme(saved);
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage unavailable */ }
    applyTheme(next);
  }

  /* ---------- Rendering ---------- */

  function formatDate(iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function safeUrl(link) {
    if (!link) return "";
    if (/^https?:\/\//i.test(link)) return link;
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) return "";
    return "https://" + link;
  }

  function renderStats() {
    if (!els.stats) return;
    els.stats.innerHTML = "";
    var items = [{ label: "Total", value: jobs.length }];
    STATUSES.forEach(function (s) {
      items.push({ label: s, value: jobs.filter(function (j) { return j.status === s; }).length });
    });
    items.forEach(function (item) {
      var card = document.createElement("div");
      card.className = "stat-card";
      var count = document.createElement("span");
      count.className = "stat-count";
      count.textContent = item.value;
      var label = document.createElement("span");
      label.className = "stat-label";
      label.textContent = item.label;
      card.appendChild(count);
      card.appendChild(label);
      els.stats.appendChild(card);
    });
  }

  function getVisibleJobs() {
    var query = els.search ? els.search.value.trim().toLowerCase() : "";
    var filter = els.filterStatus ? els.filterStatus.value : "all";
    var sortValue = els.sort ? String(els.sort.value).toLowerCase() : "newest";

    var visible = jobs.filter(function (job) {
      var matchesFilter = !filter || filter.toLowerCase() === "all" || job.status.toLowerCase() === String(filter).toLowerCase();
      if (!matchesFilter) return false;
      if (!query) return true;
      var haystack = [job.company, job.role, job.location, job.status, job.notes].join(" ").toLowerCase();
      return haystack.indexOf(query) >= 0;
    });

    visible.sort(function (a, b) {
      if (sortValue.indexOf("old") >= 0) return String(a.date).localeCompare(String(b.date)) || a.createdAt - b.createdAt;
      if (sortValue.indexOf("company") >= 0 || sortValue.indexOf("a-z") >= 0 || sortValue === "az") {
        return a.company.localeCompare(b.company) || String(b.date).localeCompare(String(a.date));
      }
      return String(b.date).localeCompare(String(a.date)) || b.createdAt - a.createdAt; /* newest */
    });

    return visible;
  }

  function render() {
    renderStats();
    if (!els.list) return;
    var visible = getVisibleJobs();
    els.list.innerHTML = "";

    visible.forEach(function (job) {
      var card = document.createElement("article");
      card.className = "job-card";

      var header = document.createElement("div");
      header.className = "job-card-header";
      var company = document.createElement("h3");
      company.className = "job-company";
      company.textContent = job.company;
      var badge = document.createElement("span");
      badge.className = "status-badge status-" + job.status.toLowerCase();
      badge.textContent = job.status;
      header.appendChild(company);
      header.appendChild(badge);
      card.appendChild(header);

      var role = document.createElement("p");
      role.className = "job-role";
      role.textContent = job.role;
      card.appendChild(role);

      var meta = document.createElement("p");
      meta.className = "job-meta";
      meta.textContent = [job.location, formatDate(job.date)].filter(Boolean).join(" · ");
      card.appendChild(meta);

      var url = safeUrl(job.link);
      if (url) {
        var link = document.createElement("a");
        link.className = "job-link";
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "View listing ↗";
        card.appendChild(link);
      }

      if (job.notes) {
        var notes = document.createElement("p");
        notes.className = "job-notes";
        notes.textContent = job.notes;
        card.appendChild(notes);
      }

      var actions = document.createElement("div");
      actions.className = "job-actions";
      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-edit";
      editBtn.dataset.action = "edit";
      editBtn.dataset.id = job.id;
      editBtn.textContent = "Edit";
      var deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-delete";
      deleteBtn.dataset.action = "delete";
      deleteBtn.dataset.id = job.id;
      deleteBtn.textContent = "Delete";
      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);
      card.appendChild(actions);

      els.list.appendChild(card);
    });

    if (els.emptyState) els.emptyState.hidden = visible.length > 0;
    if (els.count) {
      els.count.textContent = visible.length === jobs.length
        ? jobs.length + (jobs.length === 1 ? " application" : " applications")
        : "Showing " + visible.length + " of " + jobs.length + " applications";
    }
  }

  /* ---------- Form ---------- */

  function resetForm() {
    if (els.form) els.form.reset();
    if (els.jobId) els.jobId.value = "";
    if (els.status) els.status.value = "Wishlist";
    if (els.date) els.date.value = todayISO();
    if (els.formTitle) els.formTitle.textContent = "Add Application";
    if (els.cancelEdit) els.cancelEdit.style.display = "none";
    var submit = els.form ? els.form.querySelector('[type="submit"]') : null;
    if (submit) submit.textContent = "Add Application";
  }

  function startEdit(id) {
    var job = jobs.find(function (j) { return j.id === id; });
    if (!job) return;
    els.jobId.value = job.id;
    els.company.value = job.company;
    els.role.value = job.role;
    els.location.value = job.location;
    els.link.value = job.link;
    els.status.value = job.status;
    els.date.value = job.date;
    els.notes.value = job.notes;
    if (els.formTitle) els.formTitle.textContent = "Edit Application";
    if (els.cancelEdit) els.cancelEdit.style.display = "";
    var submit = els.form.querySelector('[type="submit"]');
    if (submit) submit.textContent = "Save Changes";
    els.company.focus();
    els.form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleSubmit(event) {
    event.preventDefault();
    var company = els.company.value.trim();
    var role = els.role.value.trim();
    if (!company || !role) {
      window.alert("Company and role are required.");
      return;
    }
    var data = {
      company: company,
      role: role,
      location: els.location.value,
      link: els.link.value,
      status: els.status.value,
      date: els.date.value || todayISO(),
      notes: els.notes.value
    };
    var editingId = els.jobId ? els.jobId.value : "";
    if (editingId) {
      var idx = jobs.findIndex(function (j) { return j.id === editingId; });
      if (idx >= 0) jobs[idx] = normalizeJob(Object.assign({}, jobs[idx], data, { id: editingId }));
    } else {
      jobs.unshift(normalizeJob(data));
    }
    saveJobs();
    resetForm();
    render();
  }

  function handleListClick(event) {
    var btn = event.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.dataset.id;
    if (btn.dataset.action === "edit") startEdit(id);
    if (btn.dataset.action === "delete") {
      var job = jobs.find(function (j) { return j.id === id; });
      var label = job ? job.role + " at " + job.company : "this application";
      if (window.confirm("Delete " + label + "?")) {
        jobs = jobs.filter(function (j) { return j.id !== id; });
        saveJobs();
        if (els.jobId && els.jobId.value === id) resetForm();
        render();
      }
    }
  }

  /* ---------- Export / Import ---------- */

  function download(filename, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportJSON() {
    download("job-applications.json", JSON.stringify(jobs, null, 2), "application/json");
  }

  function csvEscape(value) {
    var s = String(value == null ? "" : value);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCSV() {
    var headers = ["id", "company", "role", "location", "link", "status", "date", "notes"];
    var lines = [headers.join(",")];
    jobs.forEach(function (job) {
      lines.push(headers.map(function (h) { return csvEscape(job[h]); }).join(","));
    });
    download("job-applications.csv", lines.join("\r\n"), "text/csv;charset=utf-8");
  }

  function handleImportData(text) {
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      window.alert("Import failed: that file is not valid JSON.");
      return;
    }
    var arr = Array.isArray(parsed) ? parsed : parsed.applications;
    if (!Array.isArray(arr)) {
      window.alert("Import failed: expected a JSON array of applications.");
      return;
    }
    var imported = arr.map(normalizeJob).filter(function (j) { return j.company && j.role; });
    if (!imported.length) {
      window.alert("Import failed: no valid applications found in that file.");
      return;
    }
    var replace = jobs.length === 0 || window.confirm(
      "Import " + imported.length + " application(s)?\n\nOK = replace your current list\nCancel = merge with your current list"
    );
    if (replace) {
      jobs = imported;
    } else {
      var seen = {};
      jobs.forEach(function (j) { seen[j.id] = true; });
      imported.forEach(function (j) {
        if (seen[j.id]) j.id = createId();
        seen[j.id] = true;
        jobs.push(j);
      });
    }
    saveJobs();
    resetForm();
    render();
  }

  function readImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { handleImportData(String(reader.result || "")); };
    reader.onerror = function () { window.alert("Import failed: could not read that file."); };
    reader.readAsText(file);
  }

  function initImport() {
    if (!els.importJson) return;
    if (els.importJson.tagName === "INPUT" && els.importJson.type === "file") {
      els.importJson.addEventListener("change", function () {
        readImportFile(els.importJson.files[0]);
        els.importJson.value = "";
      });
    } else {
      els.importJson.addEventListener("click", function () {
        var picker = document.createElement("input");
        picker.type = "file";
        picker.accept = "application/json,.json";
        picker.addEventListener("change", function () { readImportFile(picker.files[0]); });
        picker.click();
      });
    }
  }

  /* ---------- Wiring ---------- */

  initTheme();
  if (els.themeToggle) els.themeToggle.addEventListener("click", toggleTheme);
  if (els.form) els.form.addEventListener("submit", handleSubmit);
  if (els.cancelEdit) els.cancelEdit.addEventListener("click", resetForm);
  if (els.list) els.list.addEventListener("click", handleListClick);
  if (els.search) els.search.addEventListener("input", render);
  if (els.filterStatus) els.filterStatus.addEventListener("change", render);
  if (els.sort) els.sort.addEventListener("change", render);
  if (els.exportJson) els.exportJson.addEventListener("click", exportJSON);
  if (els.exportCsv) els.exportCsv.addEventListener("click", exportCSV);
  initImport();

  resetForm();
  render();
})();
