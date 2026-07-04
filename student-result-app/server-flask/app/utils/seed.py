import bcrypt

from app.extensions import db
from app.models import User


def seed_teacher():
    existing = User.query.filter_by(user_id="T001", role="teacher").first()
    if existing:
        print("[Seed] Teacher T001 already exists, skipping seed")
        return

    try:
        hashed = bcrypt.hashpw("teacher123".encode("utf-8"), bcrypt.gensalt(rounds=10))
        teacher = User(
            user_id="T001",
            password=hashed.decode("utf-8"),
            role="teacher",
            name="Default Teacher",
            class_name="",
        )
        db.session.add(teacher)
        db.session.commit()
        print("[Seed] Teacher T001 created (userId: T001, password: teacher123)")
    except Exception as err:
        db.session.rollback()
        print(f"[Seed] Failed to seed teacher: {err}")
