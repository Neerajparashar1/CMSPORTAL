from app.extensions import db
from app.models.marks import Marks
from app.models.user import User
from app.utils.auth_middleware import hash_password


def run_seed():
    if User.query.filter_by(role="teacher").first():
        return

    teacher = User(
        user_id="T001",
        password=hash_password("teacher123"),
        role="teacher",
        name="Admin Teacher",
        class_name="",
    )
    db.session.add(teacher)
    db.session.flush()

    sample_students = [
        {"user_id": "1001", "name": "Rahul Sharma", "class_name": "10A"},
        {"user_id": "1002", "name": "Priya Singh", "class_name": "10A"},
        {"user_id": "1003", "name": "Amit Kumar", "class_name": "10B"},
        {"user_id": "1004", "name": "Sneha Patel", "class_name": "10B"},
        {"user_id": "1005", "name": "Vikram Rao", "class_name": "10A"},
    ]

    students = []
    for entry in sample_students:
        student = User(
            user_id=entry["user_id"],
            password=hash_password("student123"),
            role="student",
            name=entry["name"],
            class_name=entry["class_name"],
        )
        db.session.add(student)
        students.append(student)
    db.session.flush()

    subjects = [("Math", 85), ("Science", 78), ("English", 90)]
    for student in students:
        for subject, marks in subjects:
            db.session.add(
                Marks(
                    student_id=student.id,
                    subject=subject,
                    marks=marks,
                    total_marks=100,
                    exam_name="Mid Term",
                    uploaded_by=teacher.id,
                )
            )

    db.session.commit()
