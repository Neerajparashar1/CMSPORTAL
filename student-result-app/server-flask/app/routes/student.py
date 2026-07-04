from flask import Blueprint, current_app, g, jsonify, request

from app.models import Marks, User
from app.utils.auth import require_student, require_token
from app.utils.pagination import pagination_meta, parse_pagination
from app.utils.serializers import serialize_marks_student_view, serialize_user_profile

student_bp = Blueprint("student", __name__)
student_bp.before_request(require_token)
student_bp.before_request(require_student)


@student_bp.route("/profile", methods=["GET"])
def profile():
    try:
        user = User.query.get(int(g.user["id"]))
        if not user:
            return jsonify({"message": "Student not found"}), 404

        return jsonify({"student": serialize_user_profile(user)}), 200
    except Exception as err:
        current_app.logger.error(f"[Student] Profile error: {err}")
        return jsonify({"message": "Server error while fetching profile"}), 500


@student_bp.route("/marks", methods=["GET"])
def marks():
    try:
        page, limit = parse_pagination(request.args)
        exam = request.args.get("exam")

        query = Marks.query.filter_by(student_id=int(g.user["id"]))
        if exam:
            query = query.filter(Marks.exam_name.ilike(f"%{exam}%"))

        total = query.count()
        marks_list = (
            query.order_by(Marks.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )

        return jsonify(
            {
                "marks": [serialize_marks_student_view(m) for m in marks_list],
                "pagination": pagination_meta(page, limit, total),
            }
        ), 200
    except Exception as err:
        current_app.logger.error(f"[Student] Marks error: {err}")
        return jsonify({"message": "Server error while fetching marks"}), 500
