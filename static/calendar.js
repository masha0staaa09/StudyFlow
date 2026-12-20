
const calendarGrid = document.querySelector("#calendar-grid");
const weekLabel = document.querySelector("#calendar-week-label");

const previousWeekButton = document.querySelector("#calendar-prev");
const nextWeekButton = document.querySelector("#calendar-next");
const todayButton = document.querySelector("#calendar-today");

const addEventButton = document.querySelector("#add-event-button");
const eventForm = document.querySelector("#event-form");
const eventFormTitle = document.querySelector("#event-form-title");
const eventTitleInput = document.querySelector("#event-title");
const eventDescriptionInput = document.querySelector("#event-description");
const eventDateInput = document.querySelector("#event-date");
const eventStartInput = document.querySelector("#event-start");
const eventEndInput = document.querySelector("#event-end");
const eventSubmitButton = document.querySelector("#event-submit");
const eventCancelButton = document.querySelector("#event-cancel");
const eventMessage = document.querySelector("#event-message");

let calendarEvents = [];
let calendarTasks = [];
let editingEventId = null;
let calendarLoadRequestId = 0;

// Начинаем с недели, в которую входит сегодняшний день.
let currentWeekStart = getMonday(new Date());
let lastNotifiedWeek = null;

const HOUR_HEIGHT = 60;


// Получаем понедельник текущей недели.
function getMonday(date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);

    const day = result.getDay();
    const difference = day === 0 ? -6 : 1 - day;

    result.setDate(result.getDate() + difference);
    return result;
}


// Прибавляем или отнимаем дни.
function addDays(date, amount) {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}


// Преобразуем дату в формат YYYY-MM-DD.
function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Форматируем дату для заголовка недели.
function formatWeekDate(date) {
    return date.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
    });
}


// Получаем сообщение об ошибке от API.
async function getCalendarError(response) {
    try {
        const data = await response.json();

        if (data.detail) {
            return typeof data.detail === "string"
                ? data.detail
                : JSON.stringify(data.detail);
        }
    } catch {
        // Если ответ не JSON, используем стандартное сообщение.
    }

    return `Ошибка сервера: ${response.status}`;
}


// Показываем сообщение пользователю.
function showEventMessage(message, type = "") {
    if (!eventMessage) {
        return;
    }

    eventMessage.textContent = message;
    eventMessage.className = `message ${type}`;
}


// Загружаем события и задачи выбранной недели.
async function loadCalendarEvents() {
    const requestId = ++calendarLoadRequestId;
    const weekEnd = addDays(currentWeekStart, 6);

    const startDate = toISODate(currentWeekStart);
    const endDate = toISODate(weekEnd);

    weekLabel.textContent =
        `${formatWeekDate(currentWeekStart)} — ${formatWeekDate(weekEnd)}`;

    // Сообщаем разделу рефлексии, какая неделя выбрана.
    if (lastNotifiedWeek !== startDate) {
        lastNotifiedWeek = startDate;

        window.dispatchEvent(
            new CustomEvent("studyflow:week-changed", {
                detail: {
                    weekStart: startDate,
                },
            })
        );
    }

    calendarEvents = [];
    calendarTasks = [];
    renderCalendar();

    try {
        const query = new URLSearchParams({
            start_date: startDate,
            end_date: endDate,
        });

        const [eventsResponse, tasksResponse] = await Promise.all([
            fetch(`/api/events?${query}`),
            fetch("/api/tasks"),
        ]);
        if (requestId !== calendarLoadRequestId) {
            return;
        }

        if (!eventsResponse.ok) {
            throw new Error(await getCalendarError(eventsResponse));
        }

        if (!tasksResponse.ok) {
            throw new Error(await getCalendarError(tasksResponse));
        }

        calendarEvents = await eventsResponse.json();

        const allTasks = await tasksResponse.json();

        calendarTasks = allTasks.filter(task =>
            task.due_date &&
            task.due_date >= startDate &&
            task.due_date <= endDate
        );

        renderCalendar();
        showEventMessage("");

    } catch (error) {
    if (requestId !== calendarLoadRequestId) {
        return;
    }

    renderCalendar();
    showEventMessage(
        `Не удалось загрузить данные: ${error.message}`,
        "error"
    );
}
}


// Создаём календарь на семь дней.
function renderCalendar() {
    calendarGrid.replaceChildren();

    const today = toISODate(new Date());

    // Уголок над шкалой времени.
    const corner = document.createElement("div");
    corner.className = "calendar-corner";
    calendarGrid.append(corner);

    // Заголовки дней недели.
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const currentDate = addDays(currentWeekStart, dayIndex);
        const dateString = toISODate(currentDate);

        const header = document.createElement("div");
        header.className = "calendar-day-header";
        header.style.gridColumn = String(dayIndex + 2);

        if (dateString === today) {
            header.classList.add("today");
        }

        const dayName = document.createElement("h3");
        dayName.textContent = currentDate.toLocaleDateString("ru-RU", {
            weekday: "long",
        });

        const dayDate = document.createElement("span");
        dayDate.textContent = currentDate.toLocaleDateString("ru-RU", {
            day: "numeric",
            month: "long",
        });

        header.append(dayName, dayDate);
        calendarGrid.append(header);
    }

    // Подпись над блоками задач.
    const tasksLabel = document.createElement("div");
    tasksLabel.className = "calendar-tasks-label";
    tasksLabel.textContent = "Задачи";
    calendarGrid.append(tasksLabel);

    // Отдельная область задач для каждого дня.
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const currentDate = addDays(currentWeekStart, dayIndex);
        const dateString = toISODate(currentDate);

        const dayTasks = calendarTasks.filter(
            task => task.due_date === dateString
        );

        const taskSection = document.createElement("div");
        taskSection.className = "calendar-day-tasks";
        taskSection.style.gridColumn = String(dayIndex + 2);

        const heading = document.createElement("h4");
        heading.textContent = `Задачи дня (${dayTasks.length})`;

        const taskList = document.createElement("div");
        taskList.className = "calendar-task-list";

        if (dayTasks.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "calendar-empty";
            emptyMessage.textContent = "Нет задач";
            taskList.append(emptyMessage);
        }

        for (const task of dayTasks) {
            taskList.append(createCalendarTaskCard(task));
        }

        taskSection.append(heading, taskList);
        calendarGrid.append(taskSection);
    }

    // Шкала времени слева.
    const timeAxis = document.createElement("div");
    timeAxis.className = "calendar-time-axis";

    for (let hour = 0; hour < 24; hour++) {
        const label = document.createElement("div");
        label.className = "calendar-hour-label";
        label.textContent = `${String(hour).padStart(2, "0")}:00`;
        timeAxis.append(label);
    }

    calendarGrid.append(timeAxis);

    // Семь почасовых колонок.
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const currentDate = addDays(currentWeekStart, dayIndex);
        const dateString = toISODate(currentDate);

        const timeline = document.createElement("div");
        timeline.className = "calendar-day-timeline";
        timeline.style.gridColumn = String(dayIndex + 2);

        const dayEvents = calendarEvents.filter(
            event => event.event_date === dateString
        );

        for (const event of dayEvents) {
            timeline.append(createEventCard(event));
        }

        calendarGrid.append(timeline);
    }
}


// Создаём карточку задачи.
function createCalendarTaskCard(task) {
    const card = document.createElement("div");
    card.className = "calendar-task-card";

    if (task.is_completed) {
        card.classList.add("completed");
    }

    const row = document.createElement("div");
    row.className = "calendar-task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.is_completed;
    checkbox.className = "calendar-task-checkbox";
    checkbox.setAttribute(
        "aria-label",
        "Отметить выполнение задачи"
    );

    const title = document.createElement("span");
    title.className = "calendar-task-title";
    title.textContent = task.title;

    row.append(checkbox, title);
    card.append(row);

    const priority = document.createElement("span");
    priority.className = `priority priority-${task.priority}`;

    const priorityLabels = {
        low: "Низкий",
        medium: "Средний",
        high: "Высокий",
    };

    priority.textContent =
        priorityLabels[task.priority] || task.priority;

    card.append(priority);

    checkbox.addEventListener("change", async () => {
        await updateCalendarTaskStatus(task, checkbox.checked);
    });

    return card;
}


// Изменяем статус задачи.
async function updateCalendarTaskStatus(task, isCompleted) {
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
            throw new Error(await getCalendarError(response));
        }

        showEventMessage("Статус задачи обновлён!", "success");

        window.dispatchEvent(new Event("studyflow:tasks-updated"));

    } catch (error) {
        showEventMessage(error.message, "error");
        await loadCalendarEvents();
    }
}


// Создаём карточку события с размещением по времени.
function createEventCard(event) {
    const card = document.createElement("article");
    card.className = "calendar-event";

    const [startHour, startMinute] = event.start_time
        .slice(0, 5).split(":").map(Number);

    const [endHour, endMinute] = event.end_time
        .slice(0, 5).split(":").map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;
    const duration = endMinutes - startMinutes;

    card.style.top = `${startMinutes}px`;
    card.style.height = `${Math.max(duration, 25)}px`;

    const time = document.createElement("div");
    time.className = "calendar-event-time";
    time.textContent =
        `${event.start_time.slice(0, 5)} — ${event.end_time.slice(0, 5)}`;

    const title = document.createElement("h4");
    title.textContent = event.title;

    card.append(time, title);

    if (event.description) {
        const description = document.createElement("p");
        description.textContent = event.description;
        card.append(description);
    }

    const actions = document.createElement("div");
    actions.className = "calendar-event-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Изменить";
    editButton.addEventListener("click", () => editEvent(event));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete";
    deleteButton.textContent = "Удалить";
    deleteButton.addEventListener("click", () => deleteEvent(event.id));

    actions.append(editButton, deleteButton);
    card.append(actions);

    return card;
}


// Открываем форму создания или редактирования события.
function openEventForm(event = null) {
    eventForm.reset();
    editingEventId = event ? event.id : null;

    if (event) {
        eventFormTitle.textContent = "Редактирование события";
        eventTitleInput.value = event.title;
        eventDescriptionInput.value = event.description || "";
        eventDateInput.value = event.event_date;
        eventStartInput.value = event.start_time.slice(0, 5);
        eventEndInput.value = event.end_time.slice(0, 5);
        eventSubmitButton.textContent = "Сохранить изменения";
    } else {
        eventFormTitle.textContent = "Новое событие";

        const today = toISODate(new Date());
        const weekEnd = toISODate(addDays(currentWeekStart, 6));

        if (
            today >= toISODate(currentWeekStart) &&
            today <= weekEnd
        ) {
            eventDateInput.value = today;
        } else {
            eventDateInput.value = toISODate(currentWeekStart);
        }

        eventSubmitButton.textContent = "Сохранить событие";
    }

    eventForm.hidden = false;
    eventForm.scrollIntoView({
        behavior: "smooth",
        block: "center",
    });
}


// Закрываем форму события.
function closeEventForm() {
    eventForm.reset();
    eventForm.hidden = true;
    editingEventId = null;
    eventSubmitButton.textContent = "Сохранить событие";
}


// Сохраняем новое событие или изменения.
async function saveEvent(event) {
    event.preventDefault();

    const payload = {
        title: eventTitleInput.value.trim(),
        description: eventDescriptionInput.value.trim() || null,
        event_date: eventDateInput.value,
        start_time: eventStartInput.value,
        end_time: eventEndInput.value,
    };

    const isEditing = editingEventId !== null;

    const url = isEditing
        ? `/api/events/${editingEventId}`
        : "/api/events";

    try {
        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await getCalendarError(response));
        }

        closeEventForm();

        showEventMessage(
            isEditing
                ? "Событие успешно обновлено!"
                : "Событие успешно добавлено!",
            "success"
        );

        await loadCalendarEvents();

    } catch (error) {
        showEventMessage(error.message, "error");
    }
}


// Переходим к редактированию события.
function editEvent(event) {
    openEventForm(event);
}


// Удаляем событие.
async function deleteEvent(eventId) {
    const confirmed = confirm(
        "Ты действительно хочешь удалить это событие?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/api/events/${eventId}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            throw new Error(await getCalendarError(response));
        }

        showEventMessage("Событие удалено.", "success");
        await loadCalendarEvents();

    } catch (error) {
        showEventMessage(error.message, "error");
    }
}


// Навигация по неделям.
previousWeekButton.addEventListener("click", () => {
    currentWeekStart = addDays(currentWeekStart, -7);
    closeEventForm();
    loadCalendarEvents();
});

nextWeekButton.addEventListener("click", () => {
    currentWeekStart = addDays(currentWeekStart, 7);
    closeEventForm();
    loadCalendarEvents();
});

todayButton.addEventListener("click", () => {
    currentWeekStart = getMonday(new Date());
    closeEventForm();
    loadCalendarEvents();
});


// Кнопки формы события.
addEventButton.addEventListener("click", () => {
    openEventForm();
});

eventCancelButton.addEventListener("click", () => {
    closeEventForm();
    showEventMessage("");
});

eventForm.addEventListener("submit", saveEvent);


// Обновляем календарь, если задачи изменились в другом месте приложения.
window.addEventListener("studyflow:tasks-updated", loadCalendarEvents);


// Первоначальная загрузка.
window.addEventListener("studyflow:tasks-changed", () => {
    loadCalendarEvents();
});
loadCalendarEvents();
