def iso(dt):
    if dt is None:
        return None
    return dt.strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt.microsecond // 1000:03d}Z"


def to_num(value):
    return float(value) if value is not None else None


def serialize_user_login(user):
    return {
        "id": str(user.id),
        "userId": user.user_id,
        "role": user.role,
        "name": user.name,
        "class": user.class_name,
    }


def serialize_user_created(user):
    return {
        "id": str(user.id),
        "userId": user.user_id,
        "name": user.name,
        "class": user.class_name,
    }


def serialize_user_listing(user):
    return {
        "_id": str(user.id),
        "userId": user.user_id,
        "name": user.name,
        "class": user.class_name,
        "createdAt": iso(user.created_at),
    }


def serialize_user_profile(user):
    return {
        "_id": str(user.id),
        "userId": user.user_id,
        "name": user.name,
        "class": user.class_name,
        "role": user.role,
    }


def serialize_marks_full(m):
    return {
        "_id": str(m.id),
        "student": str(m.student_id),
        "subject": m.subject,
        "marks": to_num(m.marks),
        "totalMarks": to_num(m.total_marks),
        "examName": m.exam_name,
        "uploadedBy": str(m.uploaded_by),
        "createdAt": iso(m.created_at),
        "updatedAt": iso(m.updated_at),
    }


def serialize_marks_populated(m):
    return {
        "_id": str(m.id),
        "student": {
            "_id": str(m.student.id),
            "userId": m.student.user_id,
            "name": m.student.name,
            "class": m.student.class_name,
        },
        "subject": m.subject,
        "marks": to_num(m.marks),
        "totalMarks": to_num(m.total_marks),
        "examName": m.exam_name,
        "uploadedBy": str(m.uploaded_by),
        "createdAt": iso(m.created_at),
        "updatedAt": iso(m.updated_at),
    }


def serialize_marks_student_view(m):
    return {
        "_id": str(m.id),
        "subject": m.subject,
        "marks": to_num(m.marks),
        "totalMarks": to_num(m.total_marks),
        "examName": m.exam_name,
        "createdAt": iso(m.created_at),
    }
