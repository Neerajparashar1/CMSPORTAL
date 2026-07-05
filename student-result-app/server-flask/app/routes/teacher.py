from flask import Blueprint, jsonify, request

from app.extensions import cache, db
from app.models.marks import Marks
from app.models.user import User
from app.utils.auth_middleware import hash_password, role_required, token_required
from app.utils.excel_parser import ExcelParseError, parse_excel_rows
from app.utils.internal_sheet_parser import InternalSheetParseError, parse_internal_sheet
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


@teacher_bp.route("/marks/bulk-internal", methods=["POST"])
@token_required
@role_required("teacher")
def bulk_add_internal_marks():
    """Accepts the college's official internal-marks Excel export as-is.

    Unlike /marks/bulk (a plain studentUserId+marks sheet the teacher builds
    themselves), this endpoint understands the multi-header format the
    institute's own template produces: Enroll No + Name plus Internal/
    Practical/Total-out-of-N and Grade columns. Students who don't have an
    account yet are auto-created (userId = enrollment number, password =
    enrollment number) so the sheet can double as onboarding.
    """
    if "file" not in request.files or request.files["file"].filename == "":
        return jsonify({"message": "No file uploaded"}), 400

    try:
        sheet = parse_internal_sheet(request.files["file"])
    except InternalSheetParseError as exc:
        return jsonify({"message": str(exc)}), 400

    subject_label = f"{sheet['subject_code']} {sheet['subject_name']}".strip()
    exam_name = f"{sheet['subject_code']} - {sheet['exam_label']}" if sheet["exam_label"] else sheet["subject_code"]
    class_name = "-".join(part for part in [sheet["branch"], sheet["semester"], sheet["batch"]] if part)

    enroll_nos = [row["enroll_no"] for row in sheet["rows"]]
    existing_students = {u.user_id: u.id for u in User.query.filter(User.user_id.in_(enroll_nos)).all()}

    new_students_batch = []
    seen_new = set()
    for row in sheet["rows"]:
        enroll_no = row["enroll_no"]
        if enroll_no in existing_students or enroll_no in seen_new:
            continue
        seen_new.add(enroll_no)
        new_students_batch.append(
            {
                "user_id": enroll_no,
                "password": hash_password(enroll_no),
                "role": "student",
                "name": row["name"],
                "class_name": class_name,
            }
        )

    if new_students_batch:
        db.session.bulk_insert_mappings(User, new_students_batch)
        db.session.commit()
        existing_students.update(
            {u.user_id: u.id for u in User.query.filter(User.user_id.in_(enroll_nos)).all()}
        )

    uploaded_by = request.current_user.id
    marks_batch = []
    errors = list(sheet["errors"])
    students_processed = 0

    for row in sheet["rows"]:
        student_pk = existing_students.get(row["enroll_no"])
        if not student_pk:
            errors.append({"enrollNo": row["enroll_no"], "reason": "Could not resolve student record"})
            continue

        row_entries = [
            ("Internal", row["internal"], row["internal_max"], None),
            ("Practical", row["practical"], row["practical_max"], None),
            ("Total", row["total"], row["total_max"], row["grade"]),
        ]
        row_had_marks = False
        for label, value, max_value, grade in row_entries:
            if value is None or max_value is None:
                continue
            row_had_marks = True
            marks_batch.append(
                {
                    "student_id": student_pk,
                    "subject": f"{subject_label} - {label}",
                    "marks": value,
                    "total_marks": max_value,
                    "exam_name": exam_name,
                    "grade": grade,
                    "uploaded_by": uploaded_by,
                }
            )

        if row_had_marks:
            students_processed += 1
        else:
            errors.append({"enrollNo": row["enroll_no"], "reason": "No marks recorded in the sheet for this student"})

        if len(marks_batch) >= BULK_BATCH_SIZE:
            db.session.bulk_insert_mappings(Marks, marks_batch)
            db.session.commit()
            marks_batch = []

    if marks_batch:
        db.session.bulk_insert_mappings(Marks, marks_batch)
        db.session.commit()

    cache.clear()

    return (
        jsonify(
            {
                "message": (
                    f"Processed {students_processed} students for {subject_label} "
                    f"({len(new_students_batch)} new student accounts created)"
                ),
                "subject": subject_label,
                "examName": exam_name,
                "studentsProcessed": students_processed,
                "newStudentsCreated": len(new_students_batch),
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
