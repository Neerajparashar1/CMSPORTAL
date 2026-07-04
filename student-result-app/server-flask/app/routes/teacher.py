import math
from decimal import Decimal

import bcrypt
from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy import or_
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import Marks, User
from app.utils.auth import require_teacher, require_token
from app.utils.excel import parse_first_sheet
from app.utils.pagination import pagination_meta, parse_pagination
from app.utils.serializers import (
    serialize_marks_full,
    serialize_marks_populated,
    serialize_user_created,
    serialize_user_listing,
)

teacher_bp = Blueprint("teacher", __name__)
teacher_bp.before_request(require_token)
teacher_bp.before_request(require_teacher)

MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def _to_number(value):
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if math.isnan(num):
        return None
    return num


@teacher_bp.route("/students", methods=["POST"])
def add_student():
    body = request.get_json(silent=True) or {}
    user_id = body.get("userId")
    password = body.get("password")
    name = body.get("name")
    student_class = body.get("class")

    if not user_id or not password or not name:
        return jsonify({"message": "userId, password and name are required"}), 400

    try:
        normalized_id = user_id.strip().upper()
        if User.query.filter_by(user_id=normalized_id).first():
            return jsonify({"message": f"Student with userId {normalized_id} already exists"}), 409

        hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")
        student = User(
            user_id=normalized_id,
            password=hashed,
            role="student",
            class_name=student_class.strip() if student_class else "",
            name=name.strip(),
        )
        db.session.add(student)
        db.session.commit()

        return jsonify({"message": "Student added successfully", "student": serialize_user_created(student)}), 201
    except Exception as err:
        db.session.rollback()
        current_app.logger.error(f"[Teacher] Add student error: {err}")
        return jsonify({"message": "Server error while adding student"}), 500


@teacher_bp.route("/students/bulk", methods=["POST"])
def add_students_bulk():
    file = request.files.get("file")
    if not file:
        return jsonify({"message": "No file uploaded"}), 400
    if request.content_length and request.content_length > MAX_UPLOAD_BYTES:
        return jsonify({"message": "File too large"}), 413

    try:
        rows = parse_first_sheet(file)
        if not rows:
            return jsonify({"message": "Excel file is empty"}), 400

        existing_ids = {u for (u,) in User.query.with_entities(User.user_id).all()}
        seen_in_file = set()
        to_insert = []
        skipped = []

        for i, row in enumerate(rows):
            row_num = i + 2
            user_id = str(row.get("userId", "") or "").strip().upper()
            password = str(row.get("password", "") or "").strip()
            name = str(row.get("name", "") or "").strip()
            class_val = str(row.get("class", "") or "").strip()

            if not user_id or not password or not name:
                skipped.append({"row": row_num, "reason": "Missing required field(s)"})
                continue

            if user_id in existing_ids or user_id in seen_in_file:
                skipped.append({"row": row_num, "userId": user_id, "reason": "Duplicate userId"})
                continue

            seen_in_file.add(user_id)
            hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")
            to_insert.append(
                User(user_id=user_id, password=hashed, role="student", class_name=class_val, name=name)
            )

        if to_insert:
            db.session.add_all(to_insert)
            db.session.commit()

        return (
            jsonify(
                {
                    "message": f"{len(to_insert)} student(s) added, {len(skipped)} skipped",
                    "insertedCount": len(to_insert),
                    "skipped": skipped,
                }
            ),
            201,
        )
    except Exception as err:
        db.session.rollback()
        current_app.logger.error(f"[Teacher] Bulk students error: {err}")
        return jsonify({"message": "Server error while processing Excel file"}), 500


@teacher_bp.route("/students", methods=["GET"])
def list_students():
    try:
        page, limit = parse_pagination(request.args)
        search = (request.args.get("search") or "").strip()

        query = User.query.filter_by(role="student")
        if search:
            like = f"%{search}%"
            query = query.filter(or_(User.user_id.ilike(like), User.name.ilike(like)))

        total = query.count()
        students = (
            query.order_by(User.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )

        return jsonify(
            {
                "students": [serialize_user_listing(s) for s in students],
                "pagination": pagination_meta(page, limit, total),
            }
        ), 200
    except Exception as err:
        current_app.logger.error(f"[Teacher] List students error: {err}")
        return jsonify({"message": "Server error while fetching students"}), 500


@teacher_bp.route("/marks", methods=["POST"])
def add_marks():
    body = request.get_json(silent=True) or {}
    student_user_id = body.get("studentUserId")
    subject = body.get("subject")
    marks = body.get("marks")
    total_marks = body.get("totalMarks")
    exam_name = body.get("examName")

    if not student_user_id or not subject or marks is None or not total_marks or not exam_name:
        return jsonify({"message": "All fields are required"}), 400

    try:
        student = User.query.filter_by(user_id=student_user_id.strip().upper(), role="student").first()
        if not student:
            return jsonify({"message": f"Student {student_user_id} not found"}), 404

        entry = Marks(
            student_id=student.id,
            subject=subject.strip(),
            marks=Decimal(str(marks)),
            total_marks=Decimal(str(total_marks)),
            exam_name=exam_name.strip(),
            uploaded_by=int(g.user["id"]),
        )
        db.session.add(entry)
        db.session.commit()

        return jsonify({"message": "Marks added successfully", "marksEntry": serialize_marks_full(entry)}), 201
    except Exception as err:
        db.session.rollback()
        current_app.logger.error(f"[Teacher] Add marks error: {err}")
        return jsonify({"message": "Server error while adding marks"}), 500


@teacher_bp.route("/marks/bulk", methods=["POST"])
def add_marks_bulk():
    file = request.files.get("file")
    if not file:
        return jsonify({"message": "No file uploaded"}), 400
    if request.content_length and request.content_length > MAX_UPLOAD_BYTES:
        return jsonify({"message": "File too large"}), 413

    try:
        rows = parse_first_sheet(file)
        if not rows:
            return jsonify({"message": "Excel file is empty"}), 400

        students_map = {u.user_id: u.id for u in User.query.filter_by(role="student").all()}
        to_insert = []
        skipped = []

        for i, row in enumerate(rows):
            row_num = i + 2
            student_user_id = str(row.get("studentUserId", "") or "").strip().upper()
            subject = str(row.get("subject", "") or "").strip()
            exam_name = str(row.get("examName", "") or "").strip()
            marks_val = _to_number(row.get("marks", ""))
            total_val = _to_number(row.get("totalMarks", ""))

            if not student_user_id or not subject or not exam_name or marks_val is None or total_val is None:
                skipped.append({"row": row_num, "reason": "Missing or invalid field(s)"})
                continue

            student_id = students_map.get(student_user_id)
            if not student_id:
                skipped.append({"row": row_num, "studentUserId": student_user_id, "reason": "Student not found"})
                continue

            to_insert.append(
                Marks(
                    student_id=student_id,
                    subject=subject,
                    marks=Decimal(str(marks_val)),
                    total_marks=Decimal(str(total_val)),
                    exam_name=exam_name,
                    uploaded_by=int(g.user["id"]),
                )
            )

        if to_insert:
            db.session.add_all(to_insert)
            db.session.commit()

        return (
            jsonify(
                {
                    "message": f"{len(to_insert)} marks record(s) added, {len(skipped)} skipped",
                    "insertedCount": len(to_insert),
                    "skipped": skipped,
                }
            ),
            201,
        )
    except Exception as err:
        db.session.rollback()
        current_app.logger.error(f"[Teacher] Bulk marks error: {err}")
        return jsonify({"message": "Server error while processing Excel file"}), 500


@teacher_bp.route("/marks", methods=["GET"])
def list_marks():
    try:
        page, limit = parse_pagination(request.args)
        exam = request.args.get("exam")
        subject = request.args.get("subject")
        student_class = request.args.get("class")

        query = Marks.query
        if exam:
            query = query.filter(Marks.exam_name.ilike(f"%{exam}%"))
        if subject:
            query = query.filter(Marks.subject.ilike(f"%{subject}%"))
        if student_class:
            student_ids = [
                u.id
                for u in User.query.filter(User.role == "student", User.class_name.ilike(student_class)).all()
            ]
            query = query.filter(Marks.student_id.in_(student_ids))

        total = query.count()
        marks_list = (
            query.options(joinedload(Marks.student))
            .order_by(Marks.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )

        return jsonify(
            {
                "marks": [serialize_marks_populated(m) for m in marks_list],
                "pagination": pagination_meta(page, limit, total),
            }
        ), 200
    except Exception as err:
        current_app.logger.error(f"[Teacher] List marks error: {err}")
        return jsonify({"message": "Server error while fetching marks"}), 500
