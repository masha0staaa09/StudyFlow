
def test_create_reflection(client):
    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "achievements": "Завершила проект",
            "difficulties": "Было сложно с тестами",
            "improvements": "Лучше планировать время",
            "next_week_plan": "Изучить SQLAlchemy",
            "impressions": "Продуктивная неделя",
            "productivity_rating": 4,
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["reflection_date"] == "2026-12-14"
    assert data["achievements"] == "Завершила проект"
    assert data["difficulties"] == "Было сложно с тестами"
    assert data["improvements"] == "Лучше планировать время"
    assert data["next_week_plan"] == "Изучить SQLAlchemy"
    assert data["impressions"] == "Продуктивная неделя"
    assert data["productivity_rating"] == 4
    assert "id" in data


def test_get_reflection(client):
    client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "achievements": "Выполнила задачи",
            "productivity_rating": 5,
        },
    )

    response = client.get("/api/reflections/2026-12-14")

    assert response.status_code == 200
    assert response.json()["achievements"] == "Выполнила задачи"
    assert response.json()["productivity_rating"] == 5


def test_get_nonexistent_reflection(client):
    response = client.get("/api/reflections/2026-12-14")

    assert response.status_code == 404


def test_update_reflection(client):
    client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "achievements": "Старые достижения",
            "productivity_rating": 3,
        },
    )

    response = client.put(
        "/api/reflections/2026-12-14",
        json={
            "achievements": "Новые достижения",
            "difficulties": "Новые трудности",
            "improvements": "Новые улучшения",
            "next_week_plan": "Новый план",
            "impressions": "Хорошая неделя",
            "productivity_rating": 5,
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["achievements"] == "Новые достижения"
    assert data["difficulties"] == "Новые трудности"
    assert data["improvements"] == "Новые улучшения"
    assert data["next_week_plan"] == "Новый план"
    assert data["impressions"] == "Хорошая неделя"
    assert data["productivity_rating"] == 5


def test_update_nonexistent_reflection(client):
    response = client.put(
        "/api/reflections/2026-12-14",
        json={
            "achievements": "Новые достижения",
            "productivity_rating": 4,
        },
    )

    assert response.status_code == 404


def test_create_reflection_with_invalid_weekday(client):
    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-15",
            "achievements": "Достижения",
        },
    )

    assert response.status_code == 400


def test_get_reflection_with_invalid_weekday(client):
    response = client.get("/api/reflections/2026-12-15")

    assert response.status_code == 400


def test_create_reflection_with_invalid_rating(client):
    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "productivity_rating": 6,
        },
    )

    assert response.status_code == 422


def test_create_reflection_with_minimum_rating(client):
    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "productivity_rating": 1,
        },
    )

    assert response.status_code == 200
    assert response.json()["productivity_rating"] == 1


def test_create_reflection_with_maximum_rating(client):
    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "productivity_rating": 5,
        },
    )

    assert response.status_code == 200
    assert response.json()["productivity_rating"] == 5


def test_create_reflection_twice_updates_existing(client):
    client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "achievements": "Первоначальный текст",
        },
    )

    response = client.post(
        "/api/reflections",
        json={
            "reflection_date": "2026-12-14",
            "achievements": "Обновлённый текст",
        },
    )

    assert response.status_code == 200
    assert response.json()["achievements"] == "Обновлённый текст"
