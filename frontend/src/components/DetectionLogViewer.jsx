import React, { useState, useEffect } from "react";
import { logService } from "../api";

const DetectionLogViewer = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    pages: 1,
    total: 0,
    current_page: 1,
  });

  // --- STATE UNTUK FILTERS & SEARCH ---
  const [filters, setFilters] = useState({
    search: "",
    is_malicious: "",
    status: "",
  });

  const [selectedLog, setSelectedLog] = useState(null);
  const [labelingLog, setLabelingLog] = useState(null);
  const [labelForm, setLabelForm] = useState({
    ground_truth_is_malicious: null,
    labeling_notes: "",
    labeled_by: "admin",
  });

  // --- FETCH LOGS ---
  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        page: currentPage.toString(),
        per_page: "10",
      };
      console.log("DetectionLogViewer: Fetching logs with params:", params);

      const response = await logService.getLogs(params);
      console.log("DetectionLogViewer: Raw data received from API:", response);

      if (response.data) {
        setLogs(response.data.logs || []);
        setPagination(
          response.data.pagination || { pages: 1, total: 0, current_page: 1 }
        );
      } else if (response.logs) {
        setLogs(response.logs || []);
        setPagination(
          response.pagination || { pages: 1, total: 0, current_page: 1 }
        );
      } else {
        console.warn(
          "DetectionLogViewer: Unexpected API response structure:",
          response
        );
        setLogs([]);
        setPagination({ pages: 1, total: 0, current_page: 1 });
      }
    } catch (err) {
      console.error("DetectionLogViewer: Failed to fetch logs:", err);
      setError(err.message || "Failed to connect to the logs API.");
      setLogs([]);
      setPagination({ pages: 1, total: 0, current_page: 1 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filters, currentPage]);

  // --- HANDLERS FILTERS ---
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    const { value } = e.target;
    setFilters((prev) => ({
      ...prev,
      search: value,
    }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      search: "",
      is_malicious: "",
      status: "",
    });
    setCurrentPage(1);
  };

  // --- HANDLERS ---
  const handleOpenLabelModal = (log) => {
    setLabelingLog(log);
    setLabelForm({
      ground_truth_is_malicious: log.ground_truth_is_malicious ?? null,
      labeling_notes: log.labeling_notes ?? "",
      labeled_by: log.labeled_by ?? "admin",
    });
  };

  // --- HANDLER MENUTUP MODAL LABEL ---
  const handleCloseLabelModal = () => {
    setLabelingLog(null);
    setLabelForm({
      ground_truth_is_malicious: null,
      labeling_notes: "",
      labeled_by: "admin",
    });
  };

  // --- HANDLER PERUBAHAN FORM LABEL ---
  const handleLabelFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === "radio" && name === "ground_truth_is_malicious") {
      // Untuk radio button boolean
      setLabelForm((prev) => ({
        ...prev,
        [name]: value === "true" ? true : value === "false" ? false : null,
      }));
    } else {
      setLabelForm((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  // --- HANDLER SUBMIT FORM LABEL ---
  const handleLabelSubmit = async (e) => {
    e.preventDefault();
    if (!labelingLog) return;

    try {
      const response = await logService.updateLabel(labelingLog.id, labelForm);
      alert("Label updated successfully!");

      setLogs((prevLogs) =>
        prevLogs.map((log) =>
          log.id === labelingLog.id ? { ...log, ...response.data } : log
        )
      );

      if (selectedLog && selectedLog.id === labelingLog.id) {
        setSelectedLog((prevSelected) => ({
          ...prevSelected,
          ...response.data,
        }));
      }

      handleCloseLabelModal();
    } catch (err) {
      console.error("Failed to update label:", err);
      alert("Error updating label: " + (err.message || "Unknown error"));
    }
  };

  // --- HANDLERS PAGINATION ---
  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= pagination.pages) {
      setCurrentPage(newPage);
    }
  };

  // --- HANDLERS MODAL ---
  const handleViewDetails = (log) => {
    setSelectedLog(log);
  };

  const handleCloseDetails = () => {
    setSelectedLog(null);
  };

  // --- RENDERING ---
  const getStatusColor = (isMalicious) => {
    return isMalicious
      ? "bg-red-100 text-red-800"
      : "bg-green-100 text-green-800";
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
        <h3 className="text-lg leading-6 font-medium text-gray-900">
          Detection Logs
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Recent SQLI detection activities.
        </p>
      </div>

      {/* --- FILTERS & SEARCH BAR --- */}
      <div className="px-4 py-4 sm:px-6 border-b border-gray-200 bg-gray-50">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          {/* Search Input */}
          <div className="sm:col-span-5">
            <label
              htmlFor="log-search"
              className="block text-sm font-medium text-gray-700 sr-only"
            >
              Search Logs
            </label>
            <input
              type="text"
              name="search"
              id="log-search"
              placeholder="Search query, IP, user agent..."
              value={filters.search}
              onChange={handleSearchChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
            />
          </div>

          {/* Filter Is Malicious */}
          <div className="sm:col-span-2">
            <label
              htmlFor="filter-is_malicious"
              className="block text-sm font-medium text-gray-700 sr-only"
            >
              Type
            </label>
            <select
              id="filter-is_malicious"
              name="is_malicious"
              value={filters.is_malicious}
              onChange={handleFilterChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
            >
              <option value="">All Types</option>
              <option value="true">Malicious</option>
              <option value="false">Normal</option>
            </select>
          </div>

          {/* Filter Status */}
          <div className="sm:col-span-2">
            <label
              htmlFor="filter-status"
              className="block text-sm font-medium text-gray-700 sr-only"
            >
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
            >
              <option value="">All Statuses</option>
              <option value="detected">Detected</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="sm:col-span-3 flex items-end space-x-2">
            <button
              onClick={handleClearFilters}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading logs...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-500">Error: {error}</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No detection logs found.
          </div>
        ) : (
          <>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Query
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Confidence
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Likelihood
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Detected At
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {(() => {
                  if (loading) {
                    return (
                      <tr>
                        <td colSpan="8" className="px-6 py-4 text-center">
                          <div className="flex justify-center items-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                            <span className="ml-2 text-gray-600">
                              Loading logs...
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  if (error) {
                    return (
                      <tr>
                        <td colSpan="8" className="px-6 py-4 text-center">
                          <div className="text-red-500 bg-red-50 p-3 rounded">
                            <p className="font-medium">Error loading logs:</p>
                            <p className="mt-1">{error}</p>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // Cek apakah `logs` adalah array
                  if (!Array.isArray(logs)) {
                    return (
                      <tr>
                        <td
                          colSpan="8"
                          className="px-6 py-4 text-center text-yellow-600 bg-yellow-50"
                        >
                          <p>
                            Data format error: Expected an array of logs, but
                            received {typeof logs}.
                          </p>
                          <p className="text-sm mt-1">
                            Please check the browser console for details.
                          </p>
                        </td>
                      </tr>
                    );
                  }

                  // Jika array kosong
                  if (logs.length === 0) {
                    return (
                      <tr>
                        <td
                          colSpan="8"
                          className="px-6 py-8 text-center text-gray-500"
                        >
                          <svg
                            className="mx-auto h-12 w-12 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                          <h3 className="mt-2 text-sm font-medium text-gray-900">
                            No logs found
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Get started by performing some detections.
                          </p>
                        </td>
                      </tr>
                    );
                  }

                  // Jika ada data, render baris
                  return logs.map((log) => (
                    <tr
                      key={log.id}
                      className={`hover:bg-gray-50 ${
                        selectedLog?.id === log.id ? "bg-blue-50" : ""
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono max-w-xs truncate text-gray-900">
                        {log.query_text}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                            log.is_malicious
                          )}`}
                        >
                          {log.is_malicious ? "Malicious" : "Normal"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {!isNaN(log.confidence_score) &&
                        log.confidence_score !== null &&
                        log.confidence_score !== undefined
                          ? log.confidence_score.toFixed(2)
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {!isNaN(log.log_likelihood) &&
                        log.log_likelihood !== null &&
                        log.log_likelihood !== undefined
                          ? log.log_likelihood.toFixed(2)
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.detected_at
                          ? new Date(log.detected_at).toLocaleString(
                              undefined,
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleViewDetails(log)}
                          className="text-indigo-600 hover:text-indigo-900 focus:outline-none focus:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>

            {/* Pagination */}
            <nav
              className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6"
              aria-label="Pagination"
            >
              <div className="hidden sm:block">
                <p className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {(pagination.current_page - 1) * 10 + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(pagination.current_page * 10, pagination.total)}
                  </span>{" "}
                  of <span className="font-medium">{pagination.total}</span>{" "}
                  results
                </p>
              </div>
              <div className="flex-1 flex justify-between sm:justify-end">
                <button
                  onClick={() => handlePageChange(pagination.current_page - 1)}
                  disabled={pagination.current_page === 1}
                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md ${
                    pagination.current_page === 1
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white text-gray-700 hover:bg-gray-50 border-gray-300"
                  }`}
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(pagination.current_page + 1)}
                  disabled={pagination.current_page === pagination.pages}
                  className={`ml-3 relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md ${
                    pagination.current_page === pagination.pages
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white text-gray-700 hover:bg-gray-50 border-gray-300"
                  }`}
                >
                  Next
                </button>
              </div>
            </nav>
          </>
        )}
      </div>

      {/* Detail Modal/Drawer */}
      {selectedLog && (
        <div className="fixed inset-0 bg-gray-500/75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Detection Log Details
                </h3>
                <button
                  onClick={handleCloseDetails}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-6 w-6"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="px-4 py-5 sm:px-6">
              <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-gray-500">
                    Query Text
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900 font-mono bg-gray-50 p-3 rounded">
                    {selectedLog.query_text}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd className="mt-1 text-sm">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                        selectedLog.is_malicious
                      )}`}
                    >
                      {selectedLog.is_malicious ? "Malicious" : "Normal"}
                    </span>
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Confidence Score
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.confidence_score !== undefined
                      ? (selectedLog.confidence_score * 100).toFixed(2)
                      : "N/A"}
                    %
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Log Likelihood
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.log_likelihood !== undefined
                      ? selectedLog.log_likelihood.toFixed(4)
                      : "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Threshold
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.threshold !== undefined
                      ? selectedLog.threshold.toFixed(2)
                      : "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Detected At
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.detected_at
                      ? new Date(selectedLog.detected_at).toLocaleString()
                      : "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    IP Address
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.ip_address || "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    User Agent
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900 break-words">
                    {selectedLog.user_agent || "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Ground Truth
                  </dt>
                  <dd className="mt-1 text-sm">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                        selectedLog.ground_truth_is_malicious
                      )}`}
                    >
                      {selectedLog.ground_truth_is_malicious
                        ? "Malicious"
                        : "Normal"}
                    </span>
                  </dd>
                </div>
                <div className="sm:col-span-2 border-t border-gray-200 pt-4">
                  <dt className="text-sm font-medium text-gray-500">
                    Labeling Information
                  </dt>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Ground Truth
                  </dt>
                  <dd className="mt-1 text-sm">
                    {selectedLog.ground_truth_is_malicious === true ? (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                        Malicious
                      </span>
                    ) : selectedLog.ground_truth_is_malicious === false ? (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Normal
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">Not Labeled</span>
                    )}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Labeled By
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.labeled_by || "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-1">
                  <dt className="text-sm font-medium text-gray-500">
                    Labeled At
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {selectedLog.labeled_at
                      ? new Date(selectedLog.labeled_at).toLocaleString()
                      : "N/A"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-gray-500">
                    Labeling Notes
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900 break-words">
                    {selectedLog.labeling_notes || "N/A"}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="px-4 py-3 bg-gray-50 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => handleOpenLabelModal(selectedLog)}
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
              >
                Edit Label
              </button>
              <button
                type="button"
                onClick={handleCloseDetails}
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL LABELING --- */}
      {labelingLog && (
        <div className="fixed inset-0 bg-gray-500/75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleLabelSubmit}>
              <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Label Detection Log
                  </h3>
                  <button
                    type="button"
                    onClick={handleCloseLabelModal}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <span className="sr-only">Close</span>
                    <svg
                      className="h-6 w-6"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
                <p className="mt-1 text-sm text-gray-700 truncate">
                  Query: {labelingLog.query_text.substring(0, 50)}...
                </p>
              </div>
              <div className="px-4 py-5 sm:px-6 space-y-4">
                {/* Ground Truth Selection */}
                <fieldset>
                  <legend className="text-sm font-medium text-gray-700">
                    Ground Truth
                  </legend>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center">
                      <input
                        id="gt-malicious"
                        name="ground_truth_is_malicious"
                        type="radio"
                        value="true"
                        checked={labelForm.ground_truth_is_malicious === true}
                        onChange={handleLabelFormChange}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                      />
                      <label
                        htmlFor="gt-malicious"
                        className="ml-3 block text-sm font-medium text-gray-700"
                      >
                        Malicious
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        id="gt-normal"
                        name="ground_truth_is_malicious"
                        type="radio"
                        value="false"
                        checked={labelForm.ground_truth_is_malicious === false}
                        onChange={handleLabelFormChange}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                      />
                      <label
                        htmlFor="gt-normal"
                        className="ml-3 block text-sm font-medium text-gray-700"
                      >
                        Normal
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        id="gt-unlabeled"
                        name="ground_truth_is_malicious"
                        type="radio"
                        value=""
                        checked={labelForm.ground_truth_is_malicious === null}
                        onChange={handleLabelFormChange}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                      />
                      <label
                        htmlFor="gt-unlabeled"
                        className="ml-3 block text-sm font-medium text-gray-700"
                      >
                        Not Labeled / Reset
                      </label>
                    </div>
                  </div>
                </fieldset>

                {/* Labeled By */}
                <div>
                  <label
                    htmlFor="labeled_by"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Labeled By
                  </label>
                  <input
                    type="text"
                    name="labeled_by"
                    id="labeled_by"
                    value={labelForm.labeled_by}
                    onChange={handleLabelFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                  />
                </div>

                {/* Labeling Notes */}
                <div>
                  <label
                    htmlFor="labeling_notes"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Notes
                  </label>
                  <textarea
                    id="labeling_notes"
                    name="labeling_notes"
                    rows={3}
                    value={labelForm.labeling_notes}
                    onChange={handleLabelFormChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                    placeholder="Add any relevant notes about this label..."
                  />
                </div>
              </div>
              <div className="px-4 py-3 bg-gray-50 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="submit"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Save Label
                </button>
                <button
                  type="button"
                  onClick={handleCloseLabelModal}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetectionLogViewer;