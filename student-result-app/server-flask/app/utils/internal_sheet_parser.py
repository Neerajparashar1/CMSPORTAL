import io
import re

import openpyxl
import xlrd


class InternalSheetParseError(Exception):
    pass


def _norm(value):
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def _extract_field(line, label, next_label=None):
    if next_label:
        pattern = rf"{label}\s*:\s*(.*?)\s{{2,}}{next_label}"
    else:
        pattern = rf"{label}\s*:\s*(.*)$"
    match = re.search(pattern, line)
    return match.group(1).strip() if match else ""


def _read_rows(file_storage):
    filename = (file_storage.filename or "").lower()
    raw = file_storage.read()

    if filename.endswith(".xlsx"):
        workbook = openpyxl.load_workbook(io.BytesIO(raw), data_only=True)
        sheet = workbook[workbook.sheetnames[0]]
        return [list(row) for row in sheet.iter_rows(values_only=True)]
    if filename.endswith(".xls"):
        workbook = xlrd.open_workbook(file_contents=raw)
        sheet = workbook.sheet_by_index(0)
        return [sheet.row_values(r) for r in range(sheet.nrows)]

    raise InternalSheetParseError("Only .xlsx or .xls files are supported")


def _parse_header_block(rows):
    subject_name = subject_code = branch = semester = batch = ""
    exam_label = ""

    for row in rows[:15]:
        for cell in row:
            if not isinstance(cell, str):
                continue
            if "Subject Name" in cell and "Subject Code" in cell:
                subject_name = _extract_field(cell, "Subject Name", "Subject Code")
                subject_code = _extract_field(cell, "Subject Code", "Branch")
                branch = _extract_field(cell, "Branch", "Semester")
                semester = _extract_field(cell, "Semester", "Batch")
                batch = _extract_field(cell, "Batch")
            elif "Marks List" in cell and not exam_label:
                exam_label = _norm(cell)

    if not subject_code:
        raise InternalSheetParseError(
            "Could not find Subject Name/Subject Code in the sheet header. "
            "Make sure you're uploading the official internal marks sheet format."
        )

    return {
        "subject_name": subject_name,
        "subject_code": subject_code,
        "branch": branch,
        "semester": semester,
        "batch": batch,
        "exam_label": exam_label,
    }


def _find_id_columns(rows):
    for idx, row in enumerate(rows):
        enroll_col = name_col = None
        for col_idx, cell in enumerate(row):
            label = _norm(cell).lower()
            if label == "enroll no":
                enroll_col = col_idx
            elif label == "name of the student":
                name_col = col_idx
        if enroll_col is not None:
            return idx, enroll_col, name_col if name_col is not None else enroll_col + 1

    raise InternalSheetParseError(
        "Could not find an 'Enroll No' column. Make sure you're uploading the official internal marks sheet format."
    )


def _find_summary_columns(rows, header_row_idx):
    cols = {
        "internal_col": None, "internal_max": None,
        "practical_col": None, "practical_max": None,
        "total_col": None, "total_max": None,
        "grade_col": None, "tw_col": None,
    }

    for row in rows[header_row_idx:header_row_idx + 6]:
        for col_idx, cell in enumerate(row):
            text = _norm(cell)
            low = text.lower()
            number_match = re.search(r"(\d+)", text)

            if low.startswith("internal marks out of"):
                cols["internal_col"] = col_idx
                cols["internal_max"] = float(number_match.group(1)) if number_match else None
            elif low.startswith("practical marks out of"):
                cols["practical_col"] = col_idx
                cols["practical_max"] = float(number_match.group(1)) if number_match else None
            elif low.startswith("total marks out of"):
                cols["total_col"] = col_idx
                cols["total_max"] = float(number_match.group(1)) if number_match else None
            elif low == "grade":
                cols["grade_col"] = col_idx
            elif low == "tw":
                cols["tw_col"] = col_idx

    return cols


def _to_number(row, col):
    if col is None or col >= len(row):
        return None
    value = row[col]
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def parse_internal_sheet(file_storage):
    """Parse the college's official internal-marks Excel format.

    The sheet has a multi-row header (faculty/subject info line, then several
    rows of merged sub-headers) followed by one data row per student. Rather
    than hardcoding row/column offsets - which shift depending on how many
    theory/lab assessment columns a given subject has - this locates the
    'Enroll No' column and the 'Internal/Practical/Total Marks Out of N',
    'Grade' and 'TW' columns by header text, then reads student rows until
    the Enroll No column goes blank again.
    """
    rows = _read_rows(file_storage)
    if not rows:
        raise InternalSheetParseError("The uploaded file is empty")

    header_info = _parse_header_block(rows)
    header_row_idx, enroll_col, name_col = _find_id_columns(rows)
    summary_cols = _find_summary_columns(rows, header_row_idx)

    data_rows = []
    errors = []
    started = False

    for row_num, row in enumerate(rows[header_row_idx + 1:], start=header_row_idx + 2):
        enroll_text = _norm(row[enroll_col]) if enroll_col < len(row) else ""
        if not enroll_text:
            if started:
                break
            continue
        started = True

        name_text = _norm(row[name_col]) if name_col < len(row) else ""
        if not name_text:
            errors.append({"row": row_num, "enrollNo": enroll_text, "reason": "Missing student name"})
            continue

        data_rows.append(
            {
                "enroll_no": enroll_text.upper(),
                "name": name_text.title(),
                "internal": _to_number(row, summary_cols["internal_col"]),
                "internal_max": summary_cols["internal_max"],
                "practical": _to_number(row, summary_cols["practical_col"]),
                "practical_max": summary_cols["practical_max"],
                "total": _to_number(row, summary_cols["total_col"]),
                "total_max": summary_cols["total_max"],
                "grade": _norm(row[summary_cols["grade_col"]]) or None
                if summary_cols["grade_col"] is not None and summary_cols["grade_col"] < len(row)
                else None,
                "tw": _to_number(row, summary_cols["tw_col"]),
            }
        )

    if not data_rows:
        raise InternalSheetParseError("No student rows found under the Enroll No column")

    return {**header_info, "rows": data_rows, "errors": errors}
