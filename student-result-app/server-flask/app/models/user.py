from sqlalchemy.sql import func

from app.extensions import db


class User(db.Model):
    __tablename__ = "user"
    __table_args__ = (db.Index("ix_user_userid_role", "user_id", "role"),)

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.String(64), unique=True, nullable=False, index=True)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    class_name = db.Column("class", db.String(50), nullable=False, default="")
    name = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, server_default=func.now())
    updated_at = db.Column(db.DateTime, server_default=func.now(), onupdate=func.now())
