import io

import openpyxl
import xlrd


def _parse_with_openpyxl(data):
    wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True, read_only=True)
    ws = wb.worksheets[0]
    rows_iter = ws.iter_rows(values_only=True)
    try:
        headers = next(rows_iter)
    except StopIteration:
        return []

    headers = [str(h) if h is not None else "" for h in headers]
    result = []
    for row in rows_iter:
        entry = {}
        for header, value in zip(headers, row):
            entry[header] = value if value is not None else ""
        result.append(entry)
    return result


def _parse_with_xlrd(data):
    wb = xlrd.open_workbook(file_contents=data)
    sheet = wb.sheet_by_index(0)
    if sheet.nrows == 0:
        return []

    headers = [str(h) if h != "" else "" for h in sheet.row_values(0)]
    result = []
    for r in range(1, sheet.nrows):
        row_values = sheet.row_values(r)
        entry = {}
        for header, value in zip(headers, row_values):
            entry[header] = value if value is not None else ""
        result.append(entry)
    return result


def parse_first_sheet(file_storage):
    data = file_storage.read()
    filename = (file_storage.filename or "").lower()

    if filename.endswith(".xls") and not filename.endswith(".xlsx"):
        return _parse_with_xlrd(data)

    try:
        return _parse_with_openpyxl(data)
    except Exception:
        return _parse_with_xlrd(data)
