from app.extensions import db


class Marks(db.Model):
    __tablename__ = "marks"
    __table_args__ = (
        db.Index("ix_marks_student_exam", "student_id", "exam_name"),
        db.Index("ix_marks_exam", "exam_name"),
        db.Index("ix_marks_subject", "subject"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    marks = db.Column(db.Numeric(6, 2), nullable=False)
    total_marks = db.Column(db.Numeric(6, 2), nullable=False, default=100.00)
    exam_name = db.Column(db.String(255), nullable=False)
    grade = db.Column(db.String(5), nullable=True)
    uploaded_by = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(
        db.DateTime, server_default=db.func.now(), onupdate=db.func.now()
    )

    student = db.relationship("User", foreign_keys=[student_id], lazy="joined")
