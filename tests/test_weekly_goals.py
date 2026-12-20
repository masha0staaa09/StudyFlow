
def test_create_weekly_goal(client):
    response = client.post(
        "/api/weekly-goals",
        json={
            "title": "Изучить Python",
            "description": "Повторить основы и решить задачи",
            "week_start": "2026-12-14",
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["title"] == "Изучить Python"
    assert data["description"] == "Повторить основы и решить задачи"
    assert data["week_start"] == "2026-12-14"
    assert data["is_completed"] is False
    assert "id" in data


def test_get_weekly_goals(client):
    client.post(
        "/api/weekly-goals",
        json={
            "title": "Первая цель",
            "week_start": "2026-12-14",
        },
    )

    response = client.get(
        "/api/weekly-goals",
        params={"week_start": "2026-12-14"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Первая цель"


def test_get_weekly_goals_for_empty_week(client):
    response = client.get(
        "/api/weekly-goals",
        params={"week_start": "2026-12-21"},
    )

    assert response.status_code == 200
    assert response.json() == []


def test_create_second_goal_for_same_week(client):
    client.post(
        "/api/weekly-goals",
        json={
            "title": "Первая цель",
            "week_start": "2026-12-14",
        },
    )

    response = client.post(
        "/api/weekly-goals",
        json={
            "title": "Вторая цель",
            "week_start": "2026-12-14",
        },
    )

    assert response.status_code == 409


def test_create_goal_with_invalid_week_start(client):
    response = client.post(
        "/api/weekly-goals",
        json={
            "title": "Неправильная дата",
            "week_start": "2026-12-15",
        },
    )

    assert response.status_code == 400


def test_update_weekly_goal(client):
    create_response = client.post(
        "/api/weekly-goals",
        json={
            "title": "Старая цель",
            "week_start": "2026-12-14",
        },
    )

    goal_id = create_response.json()["id"]

    response = client.put(
        f"/api/weekly-goals/{goal_id}",
        json={
            "title": "Обновлённая цель",
            "description": "Новое описание",
            "is_completed": True,
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["title"] == "Обновлённая цель"
    assert data["description"] == "Новое описание"
    assert data["is_completed"] is True


def test_update_nonexistent_weekly_goal(client):
    response = client.put(
        "/api/weekly-goals/999",
        json={
            "title": "Несуществующая цель",
            "description": None,
            "is_completed": False,
        },
    )

    assert response.status_code == 404


def test_delete_weekly_goal(client):
    create_response = client.post(
        "/api/weekly-goals",
        json={
            "title": "Цель для удаления",
            "week_start": "2026-12-14",
        },
    )

    goal_id = create_response.json()["id"]

    response = client.delete(f"/api/weekly-goals/{goal_id}")

    assert response.status_code == 204

    get_response = client.get(
        "/api/weekly-goals",
        params={"week_start": "2026-12-14"},
    )

    assert get_response.status_code == 200
    assert get_response.json() == []


def test_delete_nonexistent_weekly_goal(client):
    response = client.delete("/api/weekly-goals/999")

    assert response.status_code == 404


def test_create_weekly_goal_with_empty_title(client):
    response = client.post(
        "/api/weekly-goals",
        json={
            "title": "",
            "week_start": "2026-12-14",
        },
    )

    assert response.status_code == 422
