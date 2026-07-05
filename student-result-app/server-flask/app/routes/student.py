from flask import Blueprint, jsonify, request

from app.extensions import cache
from app.models.marks import Marks
from app.models.user import User
from app.utils.auth_middleware import role_required, token_required
from app.utils.serializers import paginate, serialize_marks, serialize_user_profile

student_bp = Blueprint("student", __name__, url_prefix="/api/student")


def _per_student_cache_key():
    return f"student_marks:{request.current_user.id}:{request.query_string.decode()}"


@student_bp.route("/profile", methods=["GET"])
@token_required
@role_required("student")
def profile():
    return jsonify(serialize_user_profile(request.current_user)), 200


@student_bp.route("/marks", methods=["GET"])
@token_required
@role_required("student")
@cache.cached(timeout=30, make_cache_key=_per_student_cache_key)
def my_marks():
    page = request.args.get("page", 1)
    limit = request.args.get("limit", 20)
    exam = (request.args.get("exam") or "").strip()

    query = Marks.query.join(User, Marks.student_id == User.id).filter(
        Marks.student_id == request.current_user.id
    )
    if exam:
        query = query.filter(Marks.exam_name.ilike(f"%{exam}%"))

    query = query.order_by(Marks.id.desc())

    result = paginate(query, page=page, limit=limit, serializer=serialize_marks)
    return jsonify(result), 200
