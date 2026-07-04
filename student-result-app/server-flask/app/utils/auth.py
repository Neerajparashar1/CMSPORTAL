import jwt
from flask import current_app, g, jsonify, request


def require_token():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return jsonify({"message": "No token provided"}), 401

    token = auth_header.split(" ")[1]
    try:
        decoded = jwt.decode(token, current_app.config["JWT_SECRET"], algorithms=["HS256"])
    except jwt.PyJWTError:
        return jsonify({"message": "Invalid or expired token"}), 401

    g.user = decoded
    return None


def require_teacher():
    if g.user.get("role") != "teacher":
        return jsonify({"message": "Access denied: teachers only"}), 403
    return None


def require_student():
    if g.user.get("role") != "student":
        return jsonify({"message": "Access denied: students only"}), 403
    return None
