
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
    } catch (error) {
        showMessage(error.message, "error");
        tasksList.replaceChildren();
    }
}


function renderTasks() {
    tasksList.replaceChildren();

    taskCounter.textContent = getTaskCountText(tasks.length);

    if (tasks.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-state";
        emptyMessage.textContent = "Пока нет задач. Добавь свою первую!";
        tasksList.append(emptyMessage);
        return;
    }

    const priorityLabels = {
        low: "Низкий приоритет",
        medium: "Средний приоритет",
        high: "Высокий приоритет",
    };

    for (const task of tasks) {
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

        if (task.due_date) {
            const dueDate = document.createElement("span");
            dueDate.className = "task-date";
            dueDate.textContent = `Срок: ${formatDate(task.due_date)}`;
            metadata.append(dueDate);
        }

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
    } catch (error) {
        showMessage(error.message, "error");
    }
}


taskForm.addEventListener("submit", createOrUpdateTask);

cancelButton.addEventListener("click", () => {
    resetForm();
    showMessage("");
});

loadTasks();
