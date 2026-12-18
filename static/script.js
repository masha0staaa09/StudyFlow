
const taskForm = document.querySelector("#task-form");
const taskIdInput = document.querySelector("#task-id");
const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const dueDateInput = document.querySelector("#due-date");
const priorityInput = document.querySelector("#priority");

const submitButton = document.querySelector("#submit-button");
const cancelButton = document.querySelector("#cancel-button");
const tasksList = document.querySelector("#tasks-list");
const taskCounter = document.querySelector("#task-counter");
const message = document.querySelector("#message");

let tasks = [];
// Элементы целей недели
const weeklyGoalForm = document.querySelector("#weekly-goal-form");
const weeklyGoalIdInput = document.querySelector("#weekly-goal-id");
const weeklyGoalTitleInput = document.querySelector("#weekly-goal-title");
const weeklyGoalDescriptionInput = document.querySelector("#weekly-goal-description");
const weeklyGoalSubmitButton = document.querySelector("#weekly-goal-submit");
const weeklyGoalCancelButton = document.querySelector("#weekly-goal-cancel");
const weeklyGoalMessage = document.querySelector("#weekly-goal-message");


const primaryGoalCard = document.querySelector("#primary-goal-card");
const primaryGoalTitle = document.querySelector("#primary-goal-title");
const primaryGoalDescription = document.querySelector("#primary-goal-description");
const primaryGoalStatusText = document.querySelector("#primary-goal-status-text");

let weeklyGoals = [];
let weeklyGoalsRequestId = 0;

// Элементы рефлексии
const reflectionSuccess = document.querySelector("#reflection-success");
const reflectionDifficulties = document.querySelector("#reflection-difficulties");
const reflectionImprovements = document.querySelector("#reflection-improvements");
const reflectionNextWeek = document.querySelector("#reflection-next-week");
const reflectionImpressions = document.querySelector("#reflection-impressions");
const saveReflectionButton = document.querySelector("#save-reflection-button");

let selectedWeekStart = getCurrentMondayISO();


// ==============================
// РАБОТА С ЗАДАЧАМИ
// ==============================

function showMessage(text, type = "") {
    message.textContent = text;
    message.className = `message ${type}`;
}


function getTaskCountText(count) {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        return `${count} задач`;
    }

    if (lastDigit === 1) {
        return `${count} задача`;
    }

    if (lastDigit >= 2 && lastDigit <= 4) {
        return `${count} задачи`;
    }

    return `${count} задач`;
}


function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("ru-RU");
}


async function getErrorMessage(response) {
    try {
        const data = await response.json();

        if (typeof data.detail === "string") {
            return data.detail;
        }

        return `Ошибка запроса: ${response.status}`;
    } catch {
        return `Ошибка запроса: ${response.status}`;
    }
}


async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        tasks = await response.json();
        renderTasks();
        updateWeeklyStatistics();

    } catch (error) {
        showMessage(error.message, "error");
        tasksList.replaceChildren();
    }
}


function notifyCalendarTasksChanged() {
    window.dispatchEvent(
        new CustomEvent("studyflow:tasks-changed")
    );
}


function renderTasks() {
    tasksList.replaceChildren();

    const weekStart = new Date(`${selectedWeekStart}T00:00:00`);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const weekTasks = tasks.filter(task => {
        if (!task.due_date) {
            return false;
        }

        const taskDate = new Date(`${task.due_date}T00:00:00`);

        return taskDate >= weekStart && taskDate <= weekEnd;
    });

    taskCounter.textContent = getTaskCountText(weekTasks.length);

    if (weekTasks.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-state";
        emptyMessage.textContent = "На этой неделе пока нет задач.";
        tasksList.append(emptyMessage);
        return;
    }

    const priorityLabels = {
        low: "Низкий приоритет",
        medium: "Средний приоритет",
        high: "Высокий приоритет",
    };

    for (const task of weekTasks) {
        const taskItem = document.createElement("article");
        taskItem.className = "task-item";

        if (task.is_completed) {
            taskItem.classList.add("completed");
        }

        const taskMain = document.createElement("div");
        taskMain.className = "task-main";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-checkbox";
        checkbox.checked = task.is_completed;
        checkbox.setAttribute("aria-label", "Отметить выполнение задачи");

        const content = document.createElement("div");
        content.className = "task-content";

        const taskTitle = document.createElement("h4");
        taskTitle.textContent = task.title;
        content.append(taskTitle);

        if (task.description) {
            const description = document.createElement("p");
            description.textContent = task.description;
            content.append(description);
        }

        const metadata = document.createElement("div");
        metadata.className = "task-meta";

        const priority = document.createElement("span");
        priority.className = `priority priority-${task.priority}`;
        priority.textContent = priorityLabels[task.priority];
        metadata.append(priority);

        const dueDate = document.createElement("span");
        dueDate.className = "task-date";
        dueDate.textContent = `Срок: ${formatDate(task.due_date)}`;
        metadata.append(dueDate);

        content.append(metadata);
        taskMain.append(checkbox, content);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "task-action";
        editButton.textContent = "Изменить";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "task-action delete";
        deleteButton.textContent = "Удалить";

        actions.append(editButton, deleteButton);
        taskItem.append(taskMain, actions);
        tasksList.append(taskItem);

        checkbox.addEventListener("change", async () => {
            await updateTask(task, checkbox.checked);
        });

        editButton.addEventListener("click", () => {
            editTask(task);
        });

        deleteButton.addEventListener("click", async () => {
            await deleteTask(task.id);
        });
    }
}


async function createOrUpdateTask(event) {
    event.preventDefault();

    const taskId = taskIdInput.value;

    const payload = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim() || null,
        due_date: dueDateInput.value || null,
        priority: priorityInput.value,
    };

    let url = "/api/tasks";
    let method = "POST";

    if (taskId) {
        const existingTask = tasks.find(
            task => task.id === Number(taskId)
        );

        if (!existingTask) {
            showMessage("Не удалось найти задачу.", "error");
            return;
        }

        url = `/api/tasks/${taskId}`;
        method = "PUT";

        payload.is_completed = existingTask.is_completed;
    }

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        showMessage(
            taskId ? "Задача успешно обновлена!" : "Задача успешно добавлена!",
            "success"
        );

        resetForm();
        await loadTasks();
        notifyCalendarTasksChanged();

    } catch (error) {
        showMessage(error.message, "error");
    }
}


function editTask(task) {
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description || "";
    dueDateInput.value = task.due_date || "";
    priorityInput.value = task.priority;

    submitButton.textContent = "Сохранить изменения";
    cancelButton.hidden = false;

    taskForm.scrollIntoView({
        behavior: "smooth",
        block: "center",
    });
}


function resetForm() {
    taskForm.reset();
    taskIdInput.value = "";

    submitButton.textContent = "Добавить задачу";
    cancelButton.hidden = true;
}


async function updateTask(task, isCompleted) {
    const payload = {
        title: task.title,
        description: task.description,
        due_date: task.due_date,
        priority: task.priority,
        is_completed: isCompleted,
    };

    try {
        const response = await fetch(`/api/tasks/${task.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        await loadTasks();
        notifyCalendarTasksChanged();

    } catch (error) {
        showMessage(error.message, "error");
        await loadTasks();
    }
}


async function deleteTask(taskId) {
    const confirmed = confirm("Ты действительно хочешь удалить эту задачу?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        showMessage("Задача удалена.", "success");
        await loadTasks();
        notifyCalendarTasksChanged();

    } catch (error) {
        showMessage(error.message, "error");
    }
}


taskForm.addEventListener("submit", createOrUpdateTask);

cancelButton.addEventListener("click", () => {
    resetForm();
    showMessage("");
});


// ==============================
// ЦЕЛИ НЕДЕЛИ
// ==============================

function showWeeklyGoalMessage(text, type = "") {
    weeklyGoalMessage.textContent = text;
    weeklyGoalMessage.className = `message ${type}`;
}

function resetWeeklyGoalForm() {
    weeklyGoalForm.reset();
    weeklyGoalIdInput.value = "";

    weeklyGoalSubmitButton.textContent = "Добавить цель";
    weeklyGoalCancelButton.hidden = true;
}

function renderPrimaryGoal() {
    const goal = weeklyGoals[0];

    if (!goal) {
        primaryGoalCard.hidden = true;
        return;
    }

    primaryGoalCard.hidden = false;

    primaryGoalTitle.textContent = goal.title;

    primaryGoalDescription.textContent =
        goal.description || "Твой главный ориентир на эту неделю.";

    primaryGoalStatusText.textContent = "Главная цель этой недели";

    let actions = primaryGoalCard.querySelector(".primary-goal-actions");

    if (!actions) {
        actions = document.createElement("div");
        actions.className = "primary-goal-actions";
        primaryGoalCard.querySelector(".primary-goal-content").append(actions);
    }

    actions.replaceChildren();

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "task-action";
    editButton.textContent = "Изменить";

    editButton.addEventListener("click", () => {
        editWeeklyGoal(goal);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "task-action delete";
    deleteButton.textContent = "Удалить";

    deleteButton.addEventListener("click", () => {
        deleteWeeklyGoal(goal.id);
    });

    actions.append(editButton, deleteButton);
}


async function loadWeeklyGoals() {
    const requestId = ++weeklyGoalsRequestId;

    try {
        const response = await fetch(
            `/api/weekly-goals?week_start=${selectedWeekStart}`
        );

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        const data = await response.json();

        if (requestId !== weeklyGoalsRequestId) {
            return;
        }

        weeklyGoals = data;
        renderPrimaryGoal();

    } catch (error) {
        if (requestId !== weeklyGoalsRequestId) {
            return;
        }

        showWeeklyGoalMessage(error.message, "error");
        weeklyGoals = [];
        renderPrimaryGoal();
    }
}


async function saveWeeklyGoal(event) {
    event.preventDefault();

    const goalId = weeklyGoalIdInput.value;
    const existingGoal = weeklyGoals[0];

    const goalToUpdate = goalId
        ? weeklyGoals.find(goal => goal.id === Number(goalId))
        : existingGoal;

    const payload = {
        title: weeklyGoalTitleInput.value.trim(),
        description: weeklyGoalDescriptionInput.value.trim() || null,
    };

    let url = "/api/weekly-goals";
    let method = "POST";

    if (goalToUpdate) {
        url = `/api/weekly-goals/${goalToUpdate.id}`;
        method = "PUT";

        payload.is_completed = goalToUpdate.is_completed;
    } else {
        payload.week_start = selectedWeekStart;
    }

    weeklyGoalSubmitButton.disabled = true;

    try {
        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        showWeeklyGoalMessage(
            goalToUpdate
                ? "Цель недели обновлена!"
                : "Цель недели добавлена!",
            "success"
        );

        resetWeeklyGoalForm();
        await loadWeeklyGoals();

    } catch (error) {
        showWeeklyGoalMessage(error.message, "error");

    } finally {
        weeklyGoalSubmitButton.disabled = false;
    }
}


function editWeeklyGoal(goal) {
    weeklyGoalIdInput.value = goal.id;
    weeklyGoalTitleInput.value = goal.title;
    weeklyGoalDescriptionInput.value = goal.description || "";


    weeklyGoalSubmitButton.textContent = "Сохранить изменения";
    weeklyGoalCancelButton.hidden = false;

    weeklyGoalForm.scrollIntoView({
        behavior: "smooth",
        block: "center",
    });
}


async function deleteWeeklyGoal(goalId) {
    const confirmed = confirm(
        "Ты действительно хочешь удалить эту цель?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            `/api/weekly-goals/${goalId}`,
            {
                method: "DELETE",
            }
        );

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        showWeeklyGoalMessage("Цель удалена.", "success");
        await loadWeeklyGoals();

    } catch (error) {
        showWeeklyGoalMessage(error.message, "error");
    }
}


weeklyGoalForm.addEventListener("submit", saveWeeklyGoal);

weeklyGoalCancelButton.addEventListener("click", () => {
    resetWeeklyGoalForm();
    showWeeklyGoalMessage("");
});


// ==============================
// РЕФЛЕКСИЯ НЕДЕЛИ
// ==============================

function getCurrentMondayISO() {
    const today = new Date();
    const day = today.getDay();

    const difference = day === 0 ? -6 : 1 - day;

    today.setDate(today.getDate() + difference);

    return toISODate(today);
}


function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function getProductivityRating() {
    const selected = document.querySelector(
        'input[name="productivity-rating"]:checked'
    );

    return selected ? Number(selected.value) : null;
}


function setProductivityRating(rating) {
    const inputs = document.querySelectorAll(
        'input[name="productivity-rating"]'
    );

    inputs.forEach(input => {
        input.checked = Number(input.value) === rating;
    });
}


function showReflectionMessage(text, type = "") {
    let messageElement = document.querySelector("#reflection-message");

    if (!messageElement) {
        messageElement = document.createElement("p");
        messageElement.id = "reflection-message";
        saveReflectionButton.insertAdjacentElement(
            "afterend",
            messageElement
        );
    }

    messageElement.textContent = text;
    messageElement.className = type;
}


function clearReflectionForm() {
    reflectionSuccess.value = "";
    reflectionDifficulties.value = "";
    reflectionImprovements.value = "";
    reflectionNextWeek.value = "";
    reflectionImpressions.value = "";

    setProductivityRating(null);
}


async function loadReflection() {
    try {
        const response = await fetch(
            `/api/reflections/${selectedWeekStart}`
        );

        if (response.status === 404) {
            clearReflectionForm();
            return;
        }

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        const reflection = await response.json();

        reflectionSuccess.value = reflection.achievements || "";
        reflectionDifficulties.value = reflection.difficulties || "";
        reflectionImprovements.value = reflection.improvements || "";
        reflectionNextWeek.value = reflection.next_week_plan || "";
        reflectionImpressions.value = reflection.impressions || "";

        setProductivityRating(reflection.productivity_rating);

    } catch (error) {
        showReflectionMessage(error.message, "error");
    }
}


async function saveReflection() {
    const payload = {
        reflection_date: selectedWeekStart,
        achievements: reflectionSuccess.value.trim() || null,
        difficulties: reflectionDifficulties.value.trim() || null,
        improvements: reflectionImprovements.value.trim() || null,
        next_week_plan: reflectionNextWeek.value.trim() || null,
        impressions: reflectionImpressions.value.trim() || null,
        productivity_rating: getProductivityRating(),
    };

    saveReflectionButton.disabled = true;

    try {
        const response = await fetch("/api/reflections", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getErrorMessage(response));
        }

        showReflectionMessage("Рефлексия успешно сохранена!", "success");

    } catch (error) {
        showReflectionMessage(error.message, "error");

    } finally {
        saveReflectionButton.disabled = false;
    }
}


saveReflectionButton.addEventListener("click", saveReflection);


// ==============================
// СТАТИСТИКА НЕДЕЛИ
// ==============================

function updateWeeklyStatistics() {
    const weekStart = new Date(`${selectedWeekStart}T00:00:00`);
    const weekEnd = new Date(weekStart);

    weekEnd.setDate(weekEnd.getDate() + 6);

    const weekTasks = tasks.filter(task => {
        if (!task.due_date) {
            return false;
        }

        const taskDate = new Date(`${task.due_date}T00:00:00`);

        return taskDate >= weekStart && taskDate <= weekEnd;
    });

    const completed = weekTasks.filter(
        task => task.is_completed
    ).length;

    const remaining = weekTasks.length - completed;

    const percentage = weekTasks.length === 0
        ? 0
        : Math.round((completed / weekTasks.length) * 100);

    document.querySelector("#weekly-completion").textContent =
        `${percentage}%`;

    document.querySelector("#weekly-progress-bar").style.width =
        `${percentage}%`;

    document.querySelector("#weekly-completed").textContent =
        completed;

    document.querySelector("#weekly-remaining").textContent =
        remaining;
}


// ==============================
// СМЕНА НЕДЕЛЫ
// ==============================

window.addEventListener("studyflow:week-changed", event => {
    selectedWeekStart = event.detail.weekStart;

    resetWeeklyGoalForm();
    renderTasks();
    loadReflection();
    loadWeeklyGoals();
    updateWeeklyStatistics();
});


// ==============================
// ЗАПУСК
// ==============================

window.addEventListener("studyflow:tasks-updated", () => {
    loadTasks();
});

loadTasks();
loadReflection();
loadWeeklyGoals();
