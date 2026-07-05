import io

import openpyxl
import xlrd


class ExcelParseError(Exception):
    pass


def parse_excel_rows(file_storage):
    """Parse an uploaded .xlsx or .xls file into a list of dict rows keyed by header.

    Returns (headers, rows) where rows is a list of dicts {header: value}.
    Blank rows are skipped.
    """
    filename = (file_storage.filename or "").lower()
    raw = file_storage.read()

    if filename.endswith(".xlsx"):
        rows = _parse_xlsx(raw)
    elif filename.endswith(".xls"):
        rows = _parse_xls(raw)
    else:
        raise ExcelParseError("Only .xlsx or .xls files are supported")

    if not rows:
        raise ExcelParseError("The uploaded file is empty")

    headers = [str(h).strip() if h is not None else "" for h in rows[0]]
    data_rows = []
    for raw_row in rows[1:]:
        if raw_row is None or all(cell in (None, "") for cell in raw_row):
            continue
        row_dict = {}
        for idx, header in enumerate(headers):
            if not header:
                continue
            row_dict[header] = raw_row[idx] if idx < len(raw_row) else None
        data_rows.append(row_dict)

    return headers, data_rows


def _parse_xlsx(raw_bytes):
    workbook = openpyxl.load_workbook(io.BytesIO(raw_bytes), read_only=True, data_only=True)
    sheet = workbook.active
    return [list(row) for row in sheet.iter_rows(values_only=True)]


def _parse_xls(raw_bytes):
    workbook = xlrd.open_workbook(file_contents=raw_bytes)
    sheet = workbook.sheet_by_index(0)
    rows = []
    for row_idx in range(sheet.nrows):
        rows.append(sheet.row_values(row_idx))
    return rows
