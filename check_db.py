import sys
from pathlib import Path

from sqlalchemy import text

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from studyflow.database import engine


def check_connection():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("Database connection successful!")
        print(f"Test query result: {result.scalar_one()}")


if __name__ == "__main__":
    check_connection()