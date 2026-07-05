from flask import Blueprint, jsonify, request

from app.models.user import User
from app.utils.auth_middleware import generate_token, verify_password
from app.utils.serializers import serialize_user_login

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/login", methods=["POST"])
def login():
    body = request.get_json(silent=True) or {}
    user_id = (body.get("userId") or "").strip().upper()
    password = body.get("password") or ""

    if not user_id or not password:
        return jsonify({"message": "Please provide userId and password"}), 400

    user = User.query.filter_by(user_id=user_id).first()
    if not user or not verify_password(password, user.password):
        return jsonify({"message": "Invalid credentials"}), 401

    token = generate_token(user)
    return (
        jsonify(
            {
                "token": token,
                "user": serialize_user_login(user),
            }
        ),
        200,
    )
