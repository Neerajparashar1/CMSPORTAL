import { useCallback, useRef, useState } from "react";

const ACCEPTED_EXTENSIONS = [".xlsx", ".xls"];

export default function BulkUpload({ onUpload, children }) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [message, setMessage] = useState("");
  const inputRef = useRef(null);

  const validateFile = (candidate) => {
    const name = candidate.name.toLowerCase();
    const isValidExt = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
    if (!isValidExt) {
      setStatus("error");
      setMessage("Only .xlsx or .xls files are allowed");
      return false;
    }
    if (candidate.size > 5 * 1024 * 1024) {
      setStatus("error");
      setMessage("File size exceeds 5MB limit");
      return false;
    }
    return true;
  };

  const handleFile = useCallback((candidate) => {
    if (!candidate) return;
    if (!validateFile(candidate)) return;
    setFile(candidate);
    setStatus("idle");
    setMessage("");
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragActive(false);
      const dropped = e.dataTransfer.files?.[0];
      handleFile(dropped);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
  }, []);

  const handleInputChange = useCallback(
    (e) => {
      handleFile(e.target.files?.[0]);
    },
    [handleFile]
  );

  const handleSubmit = useCallback(async () => {
    if (!file) return;
    setStatus("uploading");
    setProgress(0);
    setMessage("");
    try {
      const result = await onUpload(file, (percent) => setProgress(percent));
      setStatus("success");
      setMessage(result?.message || "Upload completed successfully");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setStatus("error");
      setMessage(err?.response?.data?.message || "Upload failed. Please try again.");
    }
  }, [file, onUpload]);

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          dragActive ? "border-brand-500 bg-brand-50" : "border-gray-300 hover:border-brand-400"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={handleInputChange}
        />
        <p className="text-gray-600 text-sm">
          {file ? file.name : "Drag & drop an Excel file here, or click to browse"}
        </p>
        <p className="text-gray-400 text-xs mt-1">.xlsx or .xls, max 5MB</p>
      </div>

      {children}

      {status === "uploading" && (
        <div className="mt-3">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-brand-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">Uploading... {progress}%</p>
        </div>
      )}

      {status === "success" && (
        <p className="mt-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          {message}
        </p>
      )}

      {status === "error" && (
        <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          {message}
        </p>
      )}

      <button
        onClick={handleSubmit}
        disabled={!file || status === "uploading"}
        className="mt-3 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Upload
      </button>
    </div>
  );
}
