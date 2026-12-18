
def test_create_event(client):
    response = client.post(
        "/api/events",
        json={
            "title": "Занятие Python",
            "description": "Изучение FastAPI",
            "event_date": "2026-12-21",
            "start_time": "10:00:00",
            "end_time": "11:30:00",
        },
    )

    assert response.status_code == 201

    data = response.json()
    assert data["title"] == "Занятие Python"
    assert data["description"] == "Изучение FastAPI"
    assert data["event_date"] == "2026-12-21"
    assert data["start_time"] == "10:00:00"
    assert data["end_time"] == "11:30:00"
    assert "id" in data



def test_get_events(client):
    client.post(
        "/api/events",
        json={
            "title": "Первое событие",
            "event_date": "2026-12-21",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    client.post(
        "/api/events",
        json={
            "title": "Второе событие",
            "event_date": "2026-12-22",
            "start_time": "12:00:00",
            "end_time": "13:00:00",
        },
    )

    response = client.get(
        "/api/events",
        params={
            "start_date": "2026-12-21",
            "end_date": "2026-12-27",
        },
    )

    assert response.status_code == 200
    assert len(response.json()) == 2



def test_filter_events_by_date(client):
    client.post(
        "/api/events",
        json={
            "title": "Событие первой недели",
            "event_date": "2026-12-21",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    client.post(
        "/api/events",
        json={
            "title": "Событие второй недели",
            "event_date": "2026-12-28",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    response = client.get(
        "/api/events",
        params={
            "start_date": "2026-12-21",
            "end_date": "2026-12-24",
        },
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Событие первой недели"


def test_get_events_with_invalid_date_range(client):
    response = client.get(
        "/api/events",
        params={
            "start_date": "2026-12-25",
            "end_date": "2026-12-21",
        },
    )

    assert response.status_code == 400


def test_update_event(client):
    create_response = client.post(
        "/api/events",
        json={
            "title": "Старое событие",
            "event_date": "2026-12-21",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    event_id = create_response.json()["id"]

    response = client.put(
        f"/api/events/{event_id}",
        json={
            "title": "Обновлённое событие",
            "description": "Новое описание",
            "event_date": "2026-12-22",
            "start_time": "11:00:00",
            "end_time": "12:30:00",
        },
    )

    assert response.status_code == 200

    data = response.json()
    assert data["title"] == "Обновлённое событие"
    assert data["description"] == "Новое описание"
    assert data["event_date"] == "2026-12-22"
    assert data["start_time"] == "11:00:00"
    assert data["end_time"] == "12:30:00"


def test_update_nonexistent_event(client):
    response = client.put(
        "/api/events/999",
        json={
            "title": "Несуществующее событие",
            "description": None,
            "event_date": "2026-12-21",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    assert response.status_code == 404



def test_delete_event(client):
    create_response = client.post(
        "/api/events",
        json={
            "title": "Событие для удаления",
            "event_date": "2026-12-21",
            "start_time": "09:00:00",
            "end_time": "10:00:00",
        },
    )

    event_id = create_response.json()["id"]

    response = client.delete(f"/api/events/{event_id}")

    assert response.status_code == 204

    get_response = client.get(
        "/api/events",
        params={
            "start_date": "2026-12-21",
            "end_date": "2026-12-27",
        },
    )

    assert get_response.status_code == 200
    assert len(get_response.json()) == 0



def test_delete_nonexistent_event(client):
    response = client.delete("/api/events/999")

    assert response.status_code == 404


def test_create_event_with_invalid_time(client):
    response = client.post(
        "/api/events",
        json={
            "title": "Некорректное событие",
            "event_date": "2026-12-21",
            "start_time": "12:00:00",
            "end_time": "11:00:00",
        },
    )

    assert response.status_code == 422


def test_create_event_with_equal_times(client):
    response = client.post(
        "/api/events",
        json={
            "title": "Событие без продолжительности",
            "event_date": "2026-12-21",
            "start_time": "12:00:00",
            "end_time": "12:00:00",
        },
    )

    assert response.status_code == 422
