import math
from decimal import Decimal


def to_float(value):
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    return value


def iso(dt):
    return dt.isoformat() + "Z" if dt else None


def serialize_user_public(user):
    return {
        "_id": str(user.id),
        "userId": user.user_id,
        "name": user.name,
        "class": user.class_name or "",
        "createdAt": iso(user.created_at),
    }


def serialize_user_profile(user):
    return {
        "_id": str(user.id),
        "userId": user.user_id,
        "name": user.name,
        "class": user.class_name or "",
        "role": user.role,
    }


def serialize_user_login(user):
    return {
        "id": str(user.id),
        "userId": user.user_id,
        "role": user.role,
        "name": user.name,
        "class": user.class_name or "",
    }


def serialize_marks(mark):
    return {
        "_id": str(mark.id),
        "student": {
            "_id": str(mark.student.id),
            "userId": mark.student.user_id,
            "name": mark.student.name,
            "class": mark.student.class_name or "",
        },
        "subject": mark.subject,
        "marks": to_float(mark.marks),
        "totalMarks": to_float(mark.total_marks),
        "examName": mark.exam_name,
        "grade": mark.grade,
        "createdAt": iso(mark.created_at),
    }


def paginate(query, page=1, limit=20, serializer=None):
    limit = min(max(int(limit), 1), 100)
    page = max(int(page), 1)
    total = query.count()
    items = query.offset((page - 1) * limit).limit(limit).all()
    data = [serializer(item) for item in items] if serializer else items
    total_pages = math.ceil(total / limit) if total else 0
    return {
        "data": data,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "totalPages": total_pages,
        },
    }
