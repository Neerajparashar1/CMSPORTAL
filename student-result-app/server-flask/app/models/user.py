from app.extensions import db


class User(db.Model):
    __tablename__ = "user"
    __table_args__ = (
        db.Index("ix_user_userid_role", "user_id", "role"),
        db.Index("ix_user_role", "role"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.String(64), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)  # bcrypt hash
    role = db.Column(db.String(20), nullable=False)  # 'teacher' or 'student'
    name = db.Column(db.String(255), nullable=False)
    class_name = db.Column("class", db.String(100), default="")
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(
        db.DateTime, server_default=db.func.now(), onupdate=db.func.now()
    )
