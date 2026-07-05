from flask import Blueprint, jsonify, request

from app.extensions import cache, db
from app.models.marks import Marks
from app.models.user import User
from app.utils.auth_middleware import hash_password, role_required, token_required
from app.utils.excel_parser import ExcelParseError, parse_excel_rows
from app.utils.serializers import paginate, serialize_marks, serialize_user_public

teacher_bp = Blueprint("teacher", __name__, url_prefix="/api/teacher")

BULK_BATCH_SIZE = 100


def _require_fields(body, fields):
    missing = [f for f in fields if not body.get(f)]
    return missing


@teacher_bp.route("/students", methods=["POST"])
@token_required
@role_required("teacher")
def add_student():
    body = request.get_json(silent=True) or {}
    user_id = (body.get("userId") or "").strip().upper()
    password = body.get("password") or ""
    name = (body.get("name") or "").strip()
    class_name = (body.get("class") or "").strip()

    if not user_id or not password or not name:
        return jsonify({"message": "Please provide userId, password, and name"}), 400

    if User.query.filter_by(user_id=user_id).first():
        return jsonify({"message": f"Student with userId {user_id} already exists"}), 409

    student = User(
        user_id=user_id,
        password=hash_password(password),
        role="student",
        name=name,
        class_name=class_name,
    )
    db.session.add(student)
    db.session.commit()
    cache.clear()

    return (
        jsonify(
            {
                "message": "Student created successfully",
                "student": {"userId": student.user_id, "name": student.name, "class": student.class_name or ""},
            }
        ),
        201,
    )


@teacher_bp.route("/students/bulk", methods=["POST"])
@token_required
@role_required("teacher")
def bulk_add_students():
    if "file" not in request.files or request.files["file"].filename == "":
        return jsonify({"message": "No file uploaded"}), 400

    file = request.files["file"]

    try:
        _, rows = parse_excel_rows(file)
    except ExcelParseError as exc:
        return jsonify({"message": str(exc)}), 400

    added = 0
    skipped = 0
    errors = []
    existing_ids = {uid for (uid,) in db.session.query(User.user_id).all()}
    seen_in_file = set()
    batch = []

    for idx, row in enumerate(rows, start=2):  # row 1 is header
        user_id = str(row.get("userId") or "").strip().upper()
        password = str(row.get("password") or "").strip()
        name = str(row.get("name") or "").strip()
        class_name = str(row.get("class") or "").strip()

        if not user_id or not password or not name:
            skipped += 1
            errors.append({"row": idx, "userId": user_id, "reason": "Missing required fields"})
            continue

        if user_id in existing_ids or user_id in seen_in_file:
            skipped += 1
            errors.append({"row": idx, "userId": user_id, "reason": "Duplicate userId"})
            continue

        seen_in_file.add(user_id)
        batch.append(
            {
                "user_id": user_id,
                "password": hash_password(password),
                "role": "student",
                "name": name,
                "class_name": class_name,
            }
        )
        added += 1

        if len(batch) >= BULK_BATCH_SIZE:
            db.session.bulk_insert_mappings(User, batch)
            db.session.commit()
            batch = []

    if batch:
        db.session.bulk_insert_mappings(User, batch)
        db.session.commit()

    cache.clear()

    return (
        jsonify(
            {
                "message": f"{added} students added, {skipped} skipped",
                "added": added,
                "skipped": skipped,
                "errors": errors,
            }
        ),
        201,
    )


@teacher_bp.route("/students", methods=["GET"])
@token_required
@role_required("teacher")
@cache.cached(timeout=300, query_string=True)
def list_students():
    page = request.args.get("page", 1)
    limit = request.args.get("limit", 20)
    search = (request.args.get("search") or "").strip()

    query = User.query.filter_by(role="student")
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(User.name.ilike(like), User.user_id.ilike(like)))
    query = query.order_by(User.id.asc())

    result = paginate(query, page=page, limit=limit, serializer=serialize_user_public)
    return jsonify(result), 200


@teacher_bp.route("/marks", methods=["POST"])
@token_required
@role_required("teacher")
def add_marks():
    body = request.get_json(silent=True) or {}
    missing = _require_fields(body, ["studentUserId", "subject", "marks", "examName"])
    if missing:
        return jsonify({"message": f"Please provide {', '.join(missing)}"}), 400

    student_user_id = str(body.get("studentUserId")).strip().upper()
    student = User.query.filter_by(user_id=student_user_id, role="student").first()
    if not student:
        return jsonify({"message": f"Student with userId {student_user_id} not found"}), 404

    mark = Marks(
        student_id=student.id,
        subject=str(body.get("subject")).strip(),
        marks=body.get("marks"),
        total_marks=body.get("totalMarks", 100),
        exam_name=str(body.get("examName")).strip(),
        uploaded_by=request.current_user.id,
    )
    db.session.add(mark)
    db.session.commit()

    return jsonify({"message": "Marks added successfully", "marks": serialize_marks(mark)}), 201


@teacher_bp.route("/marks/bulk", methods=["POST"])
@token_required
@role_required("teacher")
def bulk_add_marks():
    if "file" not in request.files or request.files["file"].filename == "":
        return jsonify({"message": "No file uploaded"}), 400

    subject = (request.form.get("subject") or "").strip()
    exam_name = (request.form.get("examName") or "").strip()
    total_marks = request.form.get("totalMarks", 100)

    if not subject or not exam_name:
        return jsonify({"message": "Please provide subject and examName"}), 400

    file = request.files["file"]
    try:
        _, rows = parse_excel_rows(file)
    except ExcelParseError as exc:
        return jsonify({"message": str(exc)}), 400

    students_by_id = {u.user_id: u.id for u in User.query.filter_by(role="student").all()}

    inserted = 0
    skipped = 0
    errors = []
    batch = []
    uploaded_by = request.current_user.id

    for idx, row in enumerate(rows, start=2):
        student_user_id = str(row.get("studentUserId") or "").strip().upper()
        raw_marks = row.get("marks")

        if not student_user_id or raw_marks in (None, ""):
            skipped += 1
            errors.append({"row": idx, "studentUserId": student_user_id, "reason": "Missing required fields"})
            continue

        student_pk = students_by_id.get(student_user_id)
        if not student_pk:
            skipped += 1
            errors.append({"row": idx, "studentUserId": student_user_id, "reason": "Student not found"})
            continue

        try:
            marks_value = float(raw_marks)
        except (TypeError, ValueError):
            skipped += 1
            errors.append({"row": idx, "studentUserId": student_user_id, "reason": "Invalid marks value"})
            continue

        batch.append(
            {
                "student_id": student_pk,
                "subject": subject,
                "marks": marks_value,
                "total_marks": float(total_marks),
                "exam_name": exam_name,
                "uploaded_by": uploaded_by,
            }
        )
        inserted += 1

        if len(batch) >= BULK_BATCH_SIZE:
            db.session.bulk_insert_mappings(Marks, batch)
            db.session.commit()
            batch = []

    if batch:
        db.session.bulk_insert_mappings(Marks, batch)
        db.session.commit()

    return (
        jsonify(
            {
                "message": f"{inserted} entries added, {skipped} skipped",
                "insertedCount": inserted,
                "skipped": skipped,
                "errors": errors,
            }
        ),
        201,
    )


@teacher_bp.route("/marks", methods=["GET"])
@token_required
@role_required("teacher")
def list_marks():
    page = request.args.get("page", 1)
    limit = request.args.get("limit", 20)
    exam = (request.args.get("exam") or "").strip()
    class_filter = (request.args.get("class") or "").strip()
    subject = (request.args.get("subject") or "").strip()

    query = Marks.query.join(User, Marks.student_id == User.id)

    if exam:
        query = query.filter(Marks.exam_name.ilike(f"%{exam}%"))
    if subject:
        query = query.filter(Marks.subject.ilike(f"%{subject}%"))
    if class_filter:
        query = query.filter(User.class_name == class_filter)

    query = query.order_by(Marks.id.desc())

    result = paginate(query, page=page, limit=limit, serializer=serialize_marks)
    return jsonify(result), 200
