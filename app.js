const STORAGE_KEY = "personal-study-planner-tasks";

const taskForm = document.getElementById("task-form");
const subjectInput = document.getElementById("subject");
const topicInput = document.getElementById("topic");
const dueDateInput = document.getElementById("due-date");
const minutesInput = document.getElementById("minutes");

const totalCountEl = document.getElementById("total-count");
const completedCountEl = document.getElementById("completed-count");
const totalMinutesEl = document.getElementById("total-minutes");

const filterButtons = document.querySelectorAll(".filter-btn");
const overdueBannerEl = document.getElementById("overdue-banner");
const emptyStateEl = document.getElementById("empty-state");
const taskListEl = document.getElementById("task-list");

let tasks = loadTasks();
let activeFilter = "all";

/**
 * Returns today's local date as YYYY-MM-DD for the date input default.
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Loads saved tasks from the browser's localStorage.
 */
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Saves the current tasks array to localStorage.
 */
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or privacy-mode restrictions.
  }
}

/**
 * Returns true when an uncompleted task's due date is strictly before today.
 */
function isTaskOverdue(task) {
  return Boolean(!task.completed && task.dueDate && task.dueDate < getTodayDateString());
}

/**
 * Formats a YYYY-MM-DD date string into a readable short date.
 */
function formatDueDate(dateString) {
  if (!dateString) return "No date";
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return dateString;
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Updates the three summary stat counters at the top of the page.
 */
function renderStats() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const totalMinutes = tasks.reduce((sum, task) => sum + Number(task.minutes || 0), 0);

  totalCountEl.textContent = String(total);
  completedCountEl.textContent = String(completed);
  totalMinutesEl.textContent = `${totalMinutes} min`;
}

/**
 * Returns tasks matching the currently selected filter ("all", "todo", or "done").
 */
function getFilteredTasks() {
  if (activeFilter === "todo") {
    return tasks.filter((task) => !task.completed);
  }
  if (activeFilter === "done") {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

/**
 * Builds one <li> element for a single study task.
 */
function createTaskElement(task) {
  const overdue = isTaskOverdue(task);
  const item = document.createElement("li");
  item.className = task.completed
    ? "task-item completed"
    : overdue
      ? "task-item overdue"
      : "task-item";

  const main = document.createElement("div");
  main.className = "task-main";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.topic}" as completed`);
  checkbox.addEventListener("change", () => toggleTask(task.id));

  const content = document.createElement("div");
  content.className = "task-content";

  const titleRow = document.createElement("div");
  titleRow.className = "task-title-row";

  const subjectBadge = document.createElement("span");
  subjectBadge.className = "task-subject";
  subjectBadge.textContent = task.subject;

  const topicText = document.createElement("span");
  topicText.className = "task-topic";
  topicText.textContent = task.topic;

  titleRow.append(subjectBadge, topicText);

  const meta = document.createElement("span");
  meta.className = "task-meta";
  meta.textContent = `Due ${formatDueDate(task.dueDate)} • ${task.minutes} min`;

  content.append(titleRow, meta);

  if (overdue) {
    const overdueMsg = document.createElement("span");
    overdueMsg.className = "task-overdue-msg";
    overdueMsg.textContent = "You haven't done this yet — due date has passed.";
    content.appendChild(overdueMsg);
  }

  main.append(checkbox, content);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "btn-delete";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => deleteTask(task.id));

  item.append(main, deleteButton);
  return item;
}

/**
 * Re-renders the summary stats, empty state message, and visible task list.
 */
function render() {
  renderStats();

  const overdueCount = tasks.filter(isTaskOverdue).length;
  if (overdueBannerEl) {
    if (overdueCount > 0) {
      overdueBannerEl.hidden = false;
      overdueBannerEl.textContent =
        overdueCount === 1
          ? "1 task hasn't been done yet and its due date has passed."
          : `${overdueCount} tasks haven't been done yet and their due date has passed.`;
    } else {
      overdueBannerEl.hidden = true;
      overdueBannerEl.textContent = "";
    }
  }

  const visibleTasks = getFilteredTasks();
  taskListEl.textContent = "";

  if (visibleTasks.length === 0) {
    emptyStateEl.hidden = false;
    emptyStateEl.textContent =
      tasks.length === 0
        ? "No study tasks yet. Add your first topic above!"
        : "No tasks match this filter.";
    return;
  }

  emptyStateEl.hidden = true;
  for (const task of visibleTasks) {
    taskListEl.appendChild(createTaskElement(task));
  }
}

/**
 * Adds a new study task from the form inputs.
 */
function handleFormSubmit(event) {
  event.preventDefault();

  const subject = subjectInput.value.trim();
  const topic = topicInput.value.trim();
  const dueDate = dueDateInput.value;
  const minutes = Number(minutesInput.value);

  if (!subject || !topic || !dueDate || !Number.isFinite(minutes) || minutes < 1) {
    return;
  }

  const newTask = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subject,
    topic,
    dueDate,
    minutes,
    completed: false,
  };

  tasks.unshift(newTask);
  saveTasks();
  render();

  taskForm.reset();
  dueDateInput.value = getTodayDateString();
  minutesInput.value = "30";
  subjectInput.focus();
}

/**
 * Toggles a task's completed state by ID.
 */
function toggleTask(taskId) {
  tasks = tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  render();
}

/**
 * Removes a task by ID.
 */
function deleteTask(taskId) {
  tasks = tasks.filter((task) => task.id !== taskId);
  saveTasks();
  render();
}

/**
 * Updates the active filter and refreshes the task list.
 */
function handleFilterClick(button) {
  activeFilter = button.dataset.filter || "all";

  for (const btn of filterButtons) {
    const isActive = btn === button;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  }

  render();
}

// Initialize form defaults, event listeners, and initial screen render.
dueDateInput.value = getTodayDateString();
taskForm.addEventListener("submit", handleFormSubmit);

for (const button of filterButtons) {
  button.addEventListener("click", () => handleFilterClick(button));
}

render();
