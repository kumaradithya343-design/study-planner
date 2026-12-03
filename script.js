(() => {
  "use strict";

  const STORAGE_KEY = "studyPlanner.tasks.v1";
  const COLORS = ["#8c78e9", "#49a99b", "#e99c60", "#df7e89", "#6293d6", "#b08acb"];
  const $ = (selector) => document.querySelector(selector);
  const taskList = $("#taskList");
  const taskDialog = $("#taskDialog");
  const detailDialog = $("#detailDialog");
  const taskForm = $("#taskForm");
  const toast = $("#toast");
  let toastTimer;
  let tasks = loadTasks();
  let activeDetailId = null;

  function localDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function addDays(date, amount) {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    copy.setDate(copy.getDate() + amount);
    return copy;
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "task-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function sampleTasks() {
    const today = new Date();
    return [
      { id: makeId(), title: "Review cell structure notes", subject: "Biology", dueDate: localDateString(addDays(today, 1)), priority: "High", notes: "Focus on organelles and their functions.", completed: false, createdAt: new Date().toISOString() },
      { id: makeId(), title: "Complete integration practice set", subject: "Mathematics", dueDate: localDateString(addDays(today, 2)), priority: "Medium", notes: "Finish questions 1 to 12 and check the worked examples.", completed: false, createdAt: new Date().toISOString() },
      { id: makeId(), title: "Read chapter 6", subject: "History", dueDate: localDateString(addDays(today, 4)), priority: "Low", notes: "Write down three key dates for revision.", completed: false, createdAt: new Date().toISOString() },
      { id: makeId(), title: "Prepare lab questions", subject: "Biology", dueDate: localDateString(addDays(today, 6)), priority: "Medium", notes: "Bring questions to the next study group.", completed: true, createdAt: new Date().toISOString() }
    ];
  }

  function normalizeTask(item) {
    if (!item || typeof item !== "object") return null;
    const title = typeof item.title === "string" ? item.title.trim().slice(0, 100) : "";
    const subject = typeof item.subject === "string" ? item.subject.trim().slice(0, 50) : "";
    const dueDate = typeof item.dueDate === "string" && isValidDate(item.dueDate) ? item.dueDate : "";
    if (!title || !subject || !dueDate) return null;
    return {
      id: typeof item.id === "string" && item.id ? item.id : makeId(),
      title,
      subject,
      dueDate,
      priority: ["High", "Medium", "Low"].includes(item.priority) ? item.priority : "Medium",
      notes: typeof item.notes === "string" ? item.notes.slice(0, 500) : "",
      completed: item.completed === true,
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString()
    };
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T12:00:00");
    return !Number.isNaN(date.getTime()) && localDateString(date) === value;
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const initial = sampleTasks();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Saved task data is not a list");
      const cleaned = parsed.map(normalizeTask).filter(Boolean);
      if (cleaned.length !== parsed.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      return cleaned;
    } catch (error) {
      // Keep the app usable if browser storage is blocked or contains invalid JSON.
      const initial = sampleTasks();
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(initial)); } catch (_) { /* in-memory use still works */ }
      window.setTimeout(() => showToast("Saved data could not be read. Sample tasks loaded for this session."), 300);
      return initial;
    }
  }

  function saveTasks(message) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (_) {
      showToast("Changes are active for now, but this browser could not save them.");
      return;
    }
    if (message) showToast(message);
  }

  function dateAtNoon(value) {
    return new Date(value + "T12:00:00");
  }

  function formatDate(value, options) {
    if (!isValidDate(value)) return "No date";
    return new Intl.DateTimeFormat(undefined, options || { month: "short", day: "numeric" }).format(dateAtNoon(value));
  }

  function dayDifference(value) {
    const target = dateAtNoon(value);
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    return Math.round((target.getTime() - start.getTime()) / 86400000);
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function subjectColor(subject) {
    let hash = 0;
    for (let i = 0; i < subject.length; i += 1) hash = ((hash << 5) - hash + subject.charCodeAt(i)) | 0;
    return COLORS[Math.abs(hash) % COLORS.length];
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function currentFilters() {
    return {
      search: $("#searchInput").value.trim().toLowerCase(),
      subject: $("#subjectFilter").value,
      priority: $("#priorityFilter").value,
      status: $("#statusFilter").value
    };
  }

  function visibleTasks() {
    const filter = currentFilters();
    return tasks.filter((task) => {
      const matchesSearch = !filter.search || [task.title, task.subject, task.notes].some((value) => value.toLowerCase().includes(filter.search));
      const matchesSubject = filter.subject === "all" || task.subject === filter.subject;
      const matchesPriority = filter.priority === "all" || task.priority === filter.priority;
      const matchesStatus = filter.status === "all" || (filter.status === "completed" ? task.completed : !task.completed);
      return matchesSearch && matchesSubject && matchesPriority && matchesStatus;
    }).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
  }

  function updateDateLabels() {
    const now = new Date();
    $("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(now);
    $("#welcomeDate").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now).toUpperCase();
    $("#monthLabel").textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(now);
  }

  function renderStats() {
    const today = localDateString(new Date());
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    const dueToday = tasks.filter((task) => !task.completed && task.dueDate === today).length;
    const rate = total ? Math.round((completed / total) * 100) : 0;
    $("#totalCount").textContent = String(total);
    $("#todayCount").textContent = String(dueToday);
    $("#completedCount").textContent = String(completed);
    $("#completionRate").textContent = String(rate);
    $("#completionBar").style.width = rate + "%";
  }

  function renderSubjects() {
    const counts = new Map();
    tasks.forEach((task) => counts.set(task.subject, (counts.get(task.subject) || 0) + 1));
    const selected = $("#subjectFilter").value;
    const sorted = Array.from(counts.keys()).sort((a, b) => a.localeCompare(b));
    const filter = $("#subjectFilter");
    filter.replaceChildren(new Option("All subjects", "all"));
    sorted.forEach((subject) => filter.add(new Option(subject, subject)));
    filter.value = sorted.includes(selected) ? selected : "all";

    const list = $("#subjectList");
    list.replaceChildren();
    if (!sorted.length) {
      const li = document.createElement("li");
      li.textContent = "No subjects yet";
      li.style.color = "#9a9eaa";
      list.append(li);
      return;
    }
    sorted.slice(0, 7).forEach((subject) => {
      const li = document.createElement("li");
      const dot = document.createElement("span");
      dot.className = "subject-bullet";
      dot.style.backgroundColor = subjectColor(subject);
      const label = document.createElement("span");
      label.textContent = subject;
      const count = document.createElement("span");
      count.className = "subject-count";
      count.textContent = String(counts.get(subject));
      li.append(dot, label, count);
      list.append(li);
    });
  }

  function taskRow(task) {
    const row = document.createElement("div");
    row.className = "task-row" + (task.completed ? " completed" : "");
    row.dataset.id = task.id;
    const diff = dayDifference(task.dueDate);
    const overdue = diff < 0 && !task.completed;
    const dueLabel = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : formatDate(task.dueDate);
    const priorityClass = task.priority.toLowerCase();
    row.innerHTML = '<div class="task-title-cell"><button class="complete-check" type="button" data-action="toggle" aria-pressed="' + String(task.completed) + '" aria-label="' + (task.completed ? "Reopen " : "Complete ") + escapeText(task.title) + '">✓</button><button class="task-name" type="button" data-action="details">' + escapeText(task.title) + '</button></div>' +
      '<span class="subject-label"><i style="background:' + subjectColor(task.subject) + '"></i>' + escapeText(task.subject) + '</span>' +
      '<span class="due-label' + (overdue ? " overdue" : "") + '" title="' + escapeText(formatDate(task.dueDate, { weekday: "long", year: "numeric", month: "long", day: "numeric" })) + '">' + (overdue ? "Overdue · " : "") + escapeText(dueLabel) + '</span>' +
      '<span class="priority-badge priority-' + priorityClass + '">' + escapeText(task.priority) + '</span>' +
      '<span class="status-badge' + (task.completed ? " done" : "") + '">' + (task.completed ? "Done" : "To do") + '</span>' +
      '<span class="row-menu-wrap"><button class="row-menu-button" type="button" data-action="menu" aria-label="More actions for ' + escapeText(task.title) + '" aria-expanded="false">•••</button><span class="row-menu" hidden><button type="button" data-action="details">View details</button><button type="button" data-action="edit">Edit task</button><button type="button" class="danger" data-action="delete">Delete task</button></span></span>';
    return row;
  }

  function renderTasks() {
    const list = visibleTasks();
    taskList.replaceChildren(...list.map(taskRow));
    const empty = $("#emptyState");
    empty.hidden = list.length > 0;
    $("#emptyTitle").textContent = tasks.length ? "No tasks match those filters" : "Your planner is clear";
    $("#emptyMessage").textContent = tasks.length ? "Try another search or clear the filters to see your tasks." : "Add a task to start planning your study time.";
    $("#emptyAddButton").hidden = tasks.length > 0;
    renderUpcoming();
    renderCalendar();
  }

  function renderUpcoming() {
    const host = $("#upcomingList");
    const next = tasks.filter((task) => !task.completed && task.dueDate >= localDateString(new Date())).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 3);
    host.replaceChildren();
    if (!next.length) {
      const p = document.createElement("p");
      p.className = "upcoming-empty";
      p.textContent = "No upcoming deadlines. You’re all caught up!";
      host.append(p);
      return;
    }
    next.forEach((task) => {
      const date = dateAtNoon(task.dueDate);
      const item = document.createElement("div");
      item.className = "upcoming-item";
      const dateBox = document.createElement("div");
      dateBox.className = "upcoming-date";
      const day = document.createElement("strong");
      day.textContent = new Intl.DateTimeFormat(undefined, { day: "numeric" }).format(date);
      const month = document.createElement("span");
      month.textContent = new Intl.DateTimeFormat(undefined, { month: "short" }).format(date).toUpperCase();
      dateBox.append(day, month);
      const copy = document.createElement("div");
      copy.className = "upcoming-copy";
      const title = document.createElement("strong");
      title.textContent = task.title;
      title.title = task.title;
      const subject = document.createElement("span");
      subject.textContent = task.subject + " · " + (dayDifference(task.dueDate) === 0 ? "Due today" : dayDifference(task.dueDate) === 1 ? "Due tomorrow" : "Upcoming");
      copy.append(title, subject);
      item.append(dateBox, copy);
      host.append(item);
    });
  }

  function renderCalendar() {
    const host = $("#calendarDays");
    host.replaceChildren();
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const dueDates = new Set(tasks.filter((task) => !task.completed).map((task) => task.dueDate));
    const slots = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    for (let i = 0; i < slots; i += 1) {
      let dayNumber;
      let dateValue;
      let isMuted = false;
      if (i < firstWeekday) {
        dayNumber = prevMonthDays - firstWeekday + i + 1;
        dateValue = localDateString(new Date(year, month - 1, dayNumber));
        isMuted = true;
      } else if (i >= firstWeekday + daysInMonth) {
        dayNumber = i - firstWeekday - daysInMonth + 1;
        dateValue = localDateString(new Date(year, month + 1, dayNumber));
        isMuted = true;
      } else {
        dayNumber = i - firstWeekday + 1;
        dateValue = localDateString(new Date(year, month, dayNumber));
      }
      const cell = document.createElement("div");
      cell.className = "calendar-day" + (isMuted ? " muted" : "") + (dateValue === localDateString(now) ? " today" : "") + (dueDates.has(dateValue) ? " has-task" : "");
      cell.textContent = String(dayNumber);
      cell.setAttribute("aria-label", formatDate(dateValue, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) + (dueDates.has(dateValue) ? ", task due" : ""));
      host.append(cell);
    }
  }

  function render() {
    renderStats();
    renderSubjects();
    renderTasks();
  }

  function openTaskForm(task) {
    taskForm.reset();
    $("#taskId").value = task ? task.id : "";
    $("#formTitle").textContent = task ? "Edit task" : "Add a task";
    $("#saveTaskButton").innerHTML = task ? 'Save changes <span aria-hidden="true">→</span>' : 'Save task <span aria-hidden="true">→</span>';
    $("#titleError").textContent = "";
    $("#dateError").textContent = "";
    if (task) {
      $("#taskTitle").value = task.title;
      $("#taskSubject").value = task.subject;
      $("#taskDueDate").value = task.dueDate;
      $("#taskPriority").value = task.priority;
      $("#taskNotes").value = task.notes;
    } else {
      $("#taskDueDate").value = localDateString(addDays(new Date(), 1));
      $("#taskPriority").value = "Medium";
    }
    taskDialog.showModal();
    window.setTimeout(() => $("#taskTitle").focus(), 0);
  }

  function openDetails(task) {
    if (!task) return;
    activeDetailId = task.id;
    $("#detailTitle").textContent = task.title;
    const meta = $("#detailMeta");
    meta.replaceChildren();
    [task.subject, formatDate(task.dueDate, { weekday: "long", year: "numeric", month: "long", day: "numeric" }), task.priority + " priority", task.completed ? "Completed" : "To do"].forEach((value) => {
      const chip = document.createElement("span");
      chip.className = "detail-chip";
      chip.textContent = value;
      meta.append(chip);
    });
    $("#detailNotes").textContent = task.notes || "No extra notes for this task.";
    detailDialog.showModal();
  }

  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
  }

  function findTask(id) {
    return tasks.find((task) => task.id === id);
  }

  function actionFrom(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest(".task-row");
    const task = row && findTask(row.dataset.id);
    if (!task) return;
    const action = button.dataset.action;
    if (action === "menu") {
      const menu = row.querySelector(".row-menu");
      const willOpen = menu.hidden;
      document.querySelectorAll(".row-menu").forEach((other) => { other.hidden = true; });
      document.querySelectorAll(".row-menu-button").forEach((other) => other.setAttribute("aria-expanded", "false"));
      menu.hidden = !willOpen;
      button.setAttribute("aria-expanded", String(willOpen));
      return;
    }
    if (action === "toggle") {
      task.completed = !task.completed;
      saveTasks(task.completed ? "Task marked complete." : "Task reopened.");
      render();
      return;
    }
    if (action === "details") { openDetails(task); return; }
    if (action === "edit") { openTaskForm(task); return; }
    if (action === "delete" && window.confirm('Delete "' + task.title + '" from your planner?')) {
      tasks = tasks.filter((item) => item.id !== task.id);
      saveTasks("Task deleted.");
      render();
    }
  }

  $("#addTaskButton").addEventListener("click", () => openTaskForm(null));
  $("#emptyAddButton").addEventListener("click", () => openTaskForm(null));
  $("#navTasks").addEventListener("click", () => $("#tasksPanel").scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#helpButton").addEventListener("click", () => showToast("Your tasks are stored in this browser. No account is required."));
  $("#detailEditButton").addEventListener("click", () => {
    const task = findTask(activeDetailId);
    closeDialog(detailDialog);
    if (task) openTaskForm(task);
  });
  document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
  ["#searchInput", "#subjectFilter", "#priorityFilter", "#statusFilter"].forEach((selector) => {
    $(selector).addEventListener(selector === "#searchInput" ? "input" : "change", renderTasks);
  });
  $("#clearFiltersButton").addEventListener("click", () => {
    $("#searchInput").value = "";
    $("#subjectFilter").value = "all";
    $("#priorityFilter").value = "all";
    $("#statusFilter").value = "all";
    renderTasks();
  });
  taskList.addEventListener("click", actionFrom);
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".row-menu-wrap")) {
      document.querySelectorAll(".row-menu").forEach((menu) => { menu.hidden = true; });
      document.querySelectorAll(".row-menu-button").forEach((button) => button.setAttribute("aria-expanded", "false"));
    }
  });
  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = $("#taskTitle").value.trim();
    const subject = $("#taskSubject").value.trim();
    const dueDate = $("#taskDueDate").value;
    const titleError = $("#titleError");
    const dateError = $("#dateError");
    titleError.textContent = title ? "" : "Please enter a task title.";
    dateError.textContent = isValidDate(dueDate) ? "" : "Please choose a valid due date.";
    if (!title || !subject || !isValidDate(dueDate)) {
      if (!subject) $("#taskSubject").setCustomValidity("Please enter a subject.");
      else $("#taskSubject").setCustomValidity("");
      if (!subject) $("#taskSubject").reportValidity();
      if (!title) $("#taskTitle").focus();
      else if (!subject) $("#taskSubject").focus();
      else $("#taskDueDate").focus();
      return;
    }
    $("#taskSubject").setCustomValidity("");
    const id = $("#taskId").value;
    const existing = id ? findTask(id) : null;
    const record = {
      id: id || makeId(),
      title,
      subject,
      dueDate,
      priority: $("#taskPriority").value,
      notes: $("#taskNotes").value.trim(),
      completed: existing ? existing.completed : false,
      createdAt: existing ? existing.createdAt : new Date().toISOString()
    };
    if (existing) tasks = tasks.map((item) => item.id === id ? record : item);
    else tasks.unshift(record);
    saveTasks(existing ? "Changes saved." : "Task added to your planner.");
    closeDialog(taskDialog);
    render();
  });
  $("#taskSubject").addEventListener("input", () => $("#taskSubject").setCustomValidity(""));

  updateDateLabels();
  render();
})();