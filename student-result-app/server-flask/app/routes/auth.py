from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from flask import Blueprint, current_app, jsonify, request

from app.models import User
from app.utils.serializers import serialize_user_login

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/login", methods=["POST"])
def login():
    body = request.get_json(silent=True) or {}
    user_id = body.get("userId")
    password = body.get("password")
    role = body.get("role")

    if not user_id or not password or not role:
        return jsonify({"message": "userId, password and role are required"}), 400

    try:
        user = User.query.filter_by(user_id=user_id.strip().upper(), role=role).first()
        if not user:
            return jsonify({"message": "Invalid credentials"}), 401

        if not bcrypt.checkpw(password.encode("utf-8"), user.password.encode("utf-8")):
            return jsonify({"message": "Invalid credentials"}), 401

        payload = {
            "id": str(user.id),
            "userId": user.user_id,
            "role": user.role,
            "name": user.name,
            "exp": datetime.now(timezone.utc) + timedelta(days=7),
        }
        token = jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm="HS256")

        return jsonify({"token": token, "user": serialize_user_login(user)}), 200
    except Exception as err:
        current_app.logger.error(f"[Auth] Login error: {err}")
        return jsonify({"message": "Server error during login"}), 500
