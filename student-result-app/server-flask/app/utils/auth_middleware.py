import datetime
from functools import wraps

import bcrypt
import jwt
from flask import current_app, jsonify, request

from app.models.user import User


def hash_password(plain_password):
    rounds = current_app.config.get("BCRYPT_ROUNDS", 10)
    salt = bcrypt.gensalt(rounds=rounds)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password, hashed_password):
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"), hashed_password.encode("utf-8")
        )
    except (ValueError, TypeError):
        return False


def generate_token(user):
    expires_hours = current_app.config.get("JWT_EXPIRES_HOURS", 24)
    payload = {
        "sub": str(user.id),
        "userId": user.user_id,
        "role": user.role,
        "exp": datetime.datetime.utcnow()
        + datetime.timedelta(hours=expires_hours),
        "iat": datetime.datetime.utcnow(),
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm="HS256")


def decode_token(token):
    return jwt.decode(
        token, current_app.config["JWT_SECRET"], algorithms=["HS256"]
    )


def _extract_token():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    return auth_header.split(" ", 1)[1].strip()


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = _extract_token()
        if not token:
            return jsonify({"message": "Authentication token is required"}), 401
        try:
            payload = decode_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Invalid token"}), 401

        user = User.query.get(int(payload["sub"]))
        if not user:
            return jsonify({"message": "User no longer exists"}), 401

        request.current_user = user
        return f(*args, **kwargs)

    return decorated


def role_required(*roles):
    def wrapper(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            user = getattr(request, "current_user", None)
            if not user or user.role not in roles:
                return jsonify({"message": "You do not have permission to perform this action"}), 403
            return f(*args, **kwargs)

        return decorated

    return wrapper
