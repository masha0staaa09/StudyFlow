
def test_create_task(client):
    response = client.post(
        "/api/tasks",
        json={
            "title": "Изучить FastAPI",
            "description": "Пройти основы создания API",
            "due_date": "2026-12-21",
            "priority": "high",
        },
    )

    assert response.status_code == 201

    data = response.json()
    assert data["title"] == "Изучить FastAPI"
    assert data["description"] == "Пройти основы создания API"
    assert data["due_date"] == "2026-12-21"
    assert data["priority"] == "high"
    assert data["is_completed"] is False
    assert "id" in data


def test_get_tasks(client):
    client.post(
        "/api/tasks",
        json={"title": "Первая задача"},
    )

    client.post(
        "/api/tasks",
        json={"title": "Вторая задача"},
    )

    response = client.get("/api/tasks")

    assert response.status_code == 200
    assert len(response.json()) == 2
    assert response.json()[0]["title"] == "Первая задача"
    assert response.json()[1]["title"] == "Вторая задача"


def test_get_task_by_id(client):
    create_response = client.post(
        "/api/tasks",
        json={"title": "Моя задача"},
    )

    task_id = create_response.json()["id"]

    response = client.get(f"/api/tasks/{task_id}")

    assert response.status_code == 200
    assert response.json()["id"] == task_id
    assert response.json()["title"] == "Моя задача"


def test_get_nonexistent_task(client):
    response = client.get("/api/tasks/999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Task not found"


def test_update_task(client):
    create_response = client.post(
        "/api/tasks",
        json={"title": "Старая задача"},
    )

    task_id = create_response.json()["id"]

    response = client.put(
        f"/api/tasks/{task_id}",
        json={
            "title": "Обновлённая задача",
            "description": "Новое описание",
            "due_date": "2026-12-22",
            "priority": "high",
            "is_completed": True,
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["title"] == "Обновлённая задача"
    assert data["description"] == "Новое описание"
    assert data["priority"] == "high"
    assert data["is_completed"] is True


def test_update_nonexistent_task(client):
    response = client.put(
        "/api/tasks/999",
        json={
            "title": "Несуществующая задача",
            "description": None,
            "due_date": None,
            "priority": "medium",
            "is_completed": False,
        },
    )

    assert response.status_code == 404


def test_delete_task(client):
    create_response = client.post(
        "/api/tasks",
        json={"title": "Задача для удаления"},
    )

    task_id = create_response.json()["id"]

    response = client.delete(f"/api/tasks/{task_id}")

    assert response.status_code == 204

    get_response = client.get(f"/api/tasks/{task_id}")
    assert get_response.status_code == 404


def test_delete_nonexistent_task(client):
    response = client.delete("/api/tasks/999")

    assert response.status_code == 404


def test_create_task_with_invalid_priority(client):
    response = client.post(
        "/api/tasks",
        json={
            "title": "Некорректная задача",
            "priority": "urgent",
        },
    )

    assert response.status_code == 422


def test_create_task_with_empty_title(client):
    response = client.post(
        "/api/tasks",
        json={"title": ""},
    )

    assert response.status_code == 422
