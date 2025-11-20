import React, { useState, useEffect, useRef } from "react";
import { datasetService } from "../api";
import api from "../api";
import Papa from "papaparse";

const Manager = () => {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    type: "",
    source: "",
    search: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newDataset, setNewDataset] = useState({
    query_text: "",
    query_type: "normal",
    source: "manual",
    confidence_score: 1.0,
    tags: "",
    notes: "",
  });

  const [editingDataset, setEditingDataset] = useState(null);
  const [editForm, setEditForm] = useState({
    query_text: "",
    query_type: "normal",
    source: "manual",
    confidence_score: 1.0,
    is_active: true,
    tags: "",
    notes: "",
  });

  // --- STATE IMPORT CSV ---
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({
    current: 0,
    total: 0,
    message: "",
  });
  const [importResults, setImportResults] = useState({
    success: 0,
    failed: 0,
    errors: [],
  });
  const fileInputRef = useRef(null);

  // --- FETCH DATASETS ---
  const fetchDatasets = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        page: currentPage.toString(),
        per_page: "10",
      };
      const response = await datasetService.getDatasets(params);

      console.log("Raw API response for datasets:", response);

      // --- CEK DATA YANG DITERIMA ---
      let dataToSet = [];

      if (response && Array.isArray(response.data)) {
        dataToSet = response.data;
      } else if (
        response &&
        response.data &&
        Array.isArray(response.data.data)
      ) {
        dataToSet = response.data.data;
      } else if (
        response &&
        typeof response === "object" &&
        !Array.isArray(response)
      ) {
        if (response.error) {
          throw new Error(response.error);
        } else {
          console.warn("Unexpected data structure from dataset API:", response);
        }
      } else if (Array.isArray(response)) {
        dataToSet = response;
      } else {
        console.warn(
          "Dataset API returned unexpected type:",
          typeof response,
          response
        );
      }

      // --- SIMPAN KE STATE ---
      setDatasets(dataToSet);

      // --- UPDATE PAGINATION ---
      if (response && typeof response === "object") {
        setPagination({
          pages: response.pages || response.data?.pages || 1,
          total: response.total || response.data?.total || 0,
          current_page:
            response.current_page || response.data?.current_page || 1,
        });
      } else {
        setPagination({ pages: 1, total: 0, current_page: 1 });
      }
    } catch (err) {
      console.error("Failed to fetch datasets:", err);
      setError(err.message);
      setDatasets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, [filters, currentPage]);

  // --- HANDLERS ---
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= pagination.pages) {
      setCurrentPage(newPage);
    }
  };

  const handleAddDatasetChange = (e) => {
    const { name, value } = e.target;
    setNewDataset({
      ...newDataset,
      [name]: name === "confidence_score" ? parseFloat(value) : value,
    });
  };

  const handleEditClick = (dataset) => {
    setEditingDataset(dataset.id);
    setEditForm({
      query_text: dataset.query_text || "",
      query_type: dataset.query_type || "normal",
      source: dataset.source || "manual",
      confidence_score:
        dataset.confidence_score !== undefined ? dataset.confidence_score : 1.0,
      is_active: dataset.is_active !== undefined ? dataset.is_active : true,
      tags: Array.isArray(dataset.tags)
        ? dataset.tags.join(", ")
        : dataset.tags || "",
      notes: dataset.notes || "",
    });
  };

  // Handler perubahan di form edit
  const handleEditFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleAddDatasetSubmit = async (e) => {
    e.preventDefault();

    if (!newDataset.query_text.trim()) {
      alert("Please enter a query text");
      return;
    }

    try {
      setLoading(true);

      const dataToSend = {
        query_text: newDataset.query_text,
        query_type: newDataset.query_type,
        source: newDataset.source,
        confidence_score: parseFloat(newDataset.confidence_score),
        tags: newDataset.tags,
        notes: newDataset.notes,
      };

      console.log("Sending data:", dataToSend);

      const response = await api.post("/api/dataset/create/", dataToSend);

      if (response.status === 200) {
        alert("Dataset created successfully!");

        // Reset form
        setNewDataset({
          query_text: "",
          query_type: "normal",
          source: "manual",
          confidence_score: 1.0,
          tags: "",
          notes: "",
        });

        // Refresh data
        setShowAddForm(false);
        fetchDatasets();
      }
    } catch (err) {
      console.error("Error creating dataset:", err);

      if (err.response && err.response.data) {
        alert("Error creating dataset: " + JSON.stringify(err.response.data));
      } else {
        alert("Error creating dataset: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDataset = async (id) => {
    if (window.confirm("Are you sure you want to delete this dataset?")) {
      try {
        await datasetService.delete(id);
        alert("Dataset deleted successfully!");
        fetchDatasets();
      } catch (err) {
        console.error("Failed to delete dataset:", err);
        alert("Error deleting dataset: " + err.message);
      }
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingDataset) {
      console.error("No dataset ID for editing");
      return;
    }

    try {
      const response = await datasetService.update(editingDataset, editForm);
      console.log("handleEditSubmit: Update response", response);
      alert("Dataset updated successfully!");
      setEditingDataset(null);
      setEditForm({
        query_text: "",
        query_type: "normal",
        source: "manual",
        confidence_score: 1.0,
        is_active: true,
        tags: "",
        notes: "",
      });
      fetchDatasets();
    } catch (err) {
      console.error("Failed to update dataset:", err);
      const errorMessage = err.message || "Unknown error occurred";
      alert("Error updating dataset: " + errorMessage);
    }
  };

  // Handler cancel edit
  const handleCancelEdit = () => {
    setEditingDataset(null);
    setEditForm({
      query_text: "",
      query_type: "normal",
      source: "manual",
      confidence_score: 1.0,
      is_active: true,
      tags: "",
      notes: "",
    });
  };

  // --- HANDLER IMPORT CSV ---
  const handleImportCSV = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
      alert("Please select a valid CSV file.");
      return;
    }

    setIsImporting(true);
    setImportProgress({ current: 0, total: 0, message: "Reading file..." });
    setImportResults({ success: 0, failed: 0, errors: [] });

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const dataRows = results.data.filter((row) =>
            Object.values(row).some((v) => v !== "")
          ); 
          if (dataRows.length === 0) {
            throw new Error("CSV file is empty or contains only headers.");
          }

          console.log("=== RAW PARSED CSV DATA (FIRST ROW) ===");
          console.log("Headers (from PapaParse):", results.meta.fields);
          console.log("First data row (from PapaParse):", dataRows[0]);
          console.log("========================================");

          setImportProgress((prev) => ({
            ...prev,
            total: dataRows.length,
            message: "Starting import...",
          }));

          let successCount = 0;
          let failCount = 0;
          const errors = [];

          for (let i = 0; i < dataRows.length; i++) {
            const originalRow = { ...dataRows[i] };
            let processedRow = {};

            try {
              setImportProgress((prev) => ({
                ...prev,
                current: i + 1,
                message: `Processing row ${i + 1}/${dataRows.length}...`,
              }));

              // query_text
              processedRow["query_text"] = originalRow["query_text"] || "";

              // query_type
              const rawQueryType = originalRow["query_type"];
              if (
                rawQueryType &&
                ["normal", "malicious"].includes(rawQueryType)
              ) {
                processedRow["query_type"] = rawQueryType;
              } else {
                processedRow["query_type"] = "normal";
                console.warn(
                  `Row ${
                    i + 2
                  }: Invalid or missing 'query_type'. Defaulting to 'normal'.`
                );
              }

              // source
              processedRow["source"] = originalRow["source"] || "import";

              // confidence_score
              const rawConfScore = originalRow["confidence_score"];
              let confScore = 1.0; // Default
              if (
                rawConfScore !== undefined &&
                rawConfScore !== null &&
                rawConfScore !== ""
              ) {
                try {
                  const parsedScore = parseFloat(rawConfScore);
                  if (!isNaN(parsedScore)) {
                    confScore = Math.max(0.0, Math.min(1.0, parsedScore));
                  } else {
                    console.warn(
                      `Row ${
                        i + 2
                      }: 'confidence_score' is not a number ('${rawConfScore}'). Using default 1.0.`
                    );
                  }
                } catch (e) {
                  console.warn(
                    `Row ${
                      i + 2
                    }: Error parsing 'confidence_score' ('${rawConfScore}'). Using default 1.0.`,
                    e
                  );
                }
              }
              processedRow["confidence_score"] = confScore;

              // is_active
              const rawIsActive = originalRow["is_active"];
              if (
                rawIsActive !== undefined &&
                rawIsActive !== null &&
                rawIsActive !== ""
              ) {
                const lowerVal = rawIsActive.toString().toLowerCase();
                processedRow["is_active"] =
                  lowerVal === "true" || lowerVal === "1" || lowerVal === "yes";
              } else {
                processedRow["is_active"] = true;
              }

              // tags
              processedRow["tags"] = originalRow["tags"] || "";

              // notes
              processedRow["notes"] = originalRow["notes"] || "";

              console.log(`--- PROCESSED ROW ${i + 2} FOR API ---`);
              console.log("Original Row:", originalRow);
              console.log("Processed Row (to be sent to API):", processedRow);
              console.log("--------------------------------------");

              // --- KIRIM DATA YANG SUDAH DIPROSES KE API ---
              setImportProgress((prev) => ({
                ...prev,
                message: `Importing row ${i + 1}/${dataRows.length}...`,
              }));
              const apiResponse = await datasetService.create(processedRow);
              console.log(`Row ${i + 2} API Response:`, apiResponse);
              successCount++;
            } catch (rowError) {
              console.error(
                `Error processing/importing row ${i + 2}:`,
                rowError
              );
              failCount++;
              const errorPreview = JSON.stringify(originalRow).substring(
                0,
                100
              );
              errors.push(
                `Row ${i + 2} (${errorPreview}...): ${rowError.message}`
              );
            }
          }

          setImportResults({
            success: successCount,
            failed: failCount,
            errors,
          });
          setImportProgress((prev) => ({
            ...prev,
            message: "Import completed!",
          }));

          if (failCount > 0) {
            alert(
              `Import finished with ${failCount} errors. Check the summary below for details.`
            );
          } else {
            alert(`Successfully imported ${successCount} datasets.`);
          }

          fetchDatasets();
        } catch (err) {
          console.error("CSV Processing Error:", err);
          alert("Error processing CSV data: " + err.message);
          setImportProgress({
            current: 0,
            total: 0,
            message: "Import failed.",
          });
        } finally {
          setIsImporting(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }
      },
      error: (error) => {
        console.error("PapaParse Error:", error);
        alert("Error parsing CSV file: " + error.message);
        setIsImporting(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      },
    });
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleClearFilters = () => {
    setFilters({
      type: "",
      source: "",
      search: "",
    });
    setCurrentPage(1);
  };

  // --- RENDERING ---
  const getTypeColor = (type) => {
    return type === "malicious"
      ? "bg-red-100 text-red-800"
      : "bg-green-100 text-green-800";
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Dataset Management
          </h3>
          <div className="flex items-center space-x-2">
            {/* --- INPUT FILE TERSEMBUNYI --- */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportCSV}
              accept=".csv,text/csv"
              className="hidden"
              disabled={isImporting}
            />
            {/* --- BUTTON IMPORT CSV --- */}
            <button
              onClick={triggerFileInput}
              disabled={isImporting || showAddForm}
              className={`inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${
                isImporting || showAddForm
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {isImporting ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Importing...
                </>
              ) : (
                "Import CSV"
              )}
            </button>

            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {showAddForm ? "Cancel" : "Add Dataset"}
            </button>
          </div>
        </div>
      </div>

      {/* --- PROGRESS BAR IMPORT CSV --- */}
      {isImporting && (
        <div className="px-4 py-3 bg-blue-50 border-b border-blue-200">
          <div className="flex items-center justify-between text-sm text-blue-700">
            <span>{importProgress.message}</span>
            <span>
              {importProgress.current} / {importProgress.total}
            </span>
          </div>
          <div className="mt-1 w-full bg-blue-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full"
              style={{
                width: `${
                  importProgress.total > 0
                    ? (importProgress.current / importProgress.total) * 100
                    : 0
                }%`,
              }}
            ></div>
          </div>
        </div>
      )}

      {/* --- RESULTS SUMMARY IMPORT CSV --- */}
      {importResults.success > 0 || importResults.failed > 0 ? (
        <div
          className={`px-4 py-3 border-b ${
            importResults.failed > 0
              ? "bg-yellow-50 border-yellow-200"
              : "bg-green-50 border-green-200"
          }`}
        >
          <p
            className={`text-sm ${
              importResults.failed > 0 ? "text-yellow-800" : "text-green-800"
            }`}
          >
            <span className="font-medium">Import Summary:</span>{" "}
            {importResults.success} succeeded, {importResults.failed} failed.
          </p>
          {importResults.errors.length > 0 && (
            <details className="mt-1">
              <summary className="text-xs text-gray-500 cursor-pointer">
                Show Errors
              </summary>
              <ul className="mt-1 text-xs text-red-600 list-disc pl-5 space-y-1">
                {importResults.errors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
                {importResults.errors.length > 5 && (
                  <li>
                    ... and {importResults.errors.length - 5} more errors.
                  </li>
                )}
              </ul>
            </details>
          )}
        </div>
      ) : null}

      {/* Add Dataset Form */}
      {showAddForm && (
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 bg-gray-50">
          <h4 className="text-md font-medium text-gray-800 mb-3">
            Add New Dataset
          </h4>
          <form onSubmit={handleAddDatasetSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Query Text *
              </label>
              <textarea
                name="query_text"
                value={newDataset.query_text}
                onChange={handleAddDatasetChange}
                required
                rows="3"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
              />
            </div>
            <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Type
                </label>
                <select
                  name="query_type"
                  value={newDataset.query_type}
                  onChange={handleAddDatasetChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
                >
                  <option value="normal">Normal</option>
                  <option value="malicious">Malicious</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Source
                </label>
                <select
                  name="source"
                  value={newDataset.source}
                  onChange={handleAddDatasetChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
                >
                  <option value="manual">Manual</option>
                  <option value="simulation">Simulation</option>
                  <option value="public">Public Dataset</option>
                  <option value="production">Production Logs</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Confidence Score
                </label>
                <input
                  type="number"
                  name="confidence_score"
                  value={newDataset.confidence_score}
                  onChange={handleAddDatasetChange}
                  min="0"
                  max="1"
                  step="0.01"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  name="tags"
                  value={newDataset.tags}
                  onChange={handleAddDatasetChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <input
                  type="text"
                  name="notes"
                  value={newDataset.notes}
                  onChange={handleAddDatasetChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-700"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Add Dataset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="px-4 py-4 sm:px-6 border-b border-gray-200 bg-gray-50">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          {/* Filter Type */}
          <div className="sm:col-span-2">
            <label
              htmlFor="filter-type"
              className="block text-sm font-medium text-gray-700"
            >
              Type
            </label>
            <select
              id="filter-type"
              name="type"
              value={filters.type}
              onChange={handleFilterChange}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
            >
              <option value="">All Types</option>
              <option value="malicious">Malicious</option>
              <option value="normal">Normal</option>
            </select>
          </div>

          {/* Filter Source */}
          <div className="sm:col-span-2">
            <label
              htmlFor="filter-source"
              className="block text-sm font-medium text-gray-700"
            >
              Source
            </label>
            <select
              id="filter-source"
              name="source"
              value={filters.source}
              onChange={handleFilterChange}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
            >
              <option value="">All Sources</option>
              <option value="manual">Manual</option>
              <option value="simulation">Simulation</option>
              <option value="public">Public Dataset</option>
              <option value="production">Production Logs</option>
            </select>
          </div>

          {/* Search and Clear Button */}
          <div className="sm:col-span-8 flex items-end space-x-2">
            <div className="flex-grow">
              <label
                htmlFor="filter-search"
                className="block text-sm font-medium text-gray-700"
              >
                Search Query
              </label>
              <input
                type="text"
                name="search"
                id="filter-search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Search..."
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
              />
            </div>
            <div className="pb-1">
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 h-full" // Tambahkan h-full
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dataset Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading datasets...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-500">Error: {error}</div>
        ) : datasets.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No datasets found.
          </div>
        ) : (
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
                  Type
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Source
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
                  Tags
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Notes
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Created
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
              {datasets.map((dataset) => (
                <tr key={dataset.id}>
                  {editingDataset === dataset.id ? (
                    // Edit Form Row
                    <td colSpan="7" className="px-6 py-4">
                      <form
                        onSubmit={handleEditSubmit}
                        className="space-y-4 bg-gray-50 p-4 rounded-lg"
                      >
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Query Text *
                          </label>
                          <textarea
                            name="query_text"
                            value={editForm.query_text}
                            onChange={handleEditFormChange}
                            required
                            rows="3"
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Type
                            </label>
                            <select
                              name="query_type"
                              value={editForm.query_type}
                              onChange={handleEditFormChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                            >
                              <option value="normal">Normal</option>
                              <option value="malicious">Malicious</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Source
                            </label>
                            <select
                              name="source"
                              value={editForm.source}
                              onChange={handleEditFormChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                            >
                              <option value="manual">Manual</option>
                              <option value="simulation">Simulation</option>
                              <option value="public">Public Dataset</option>
                              <option value="production">
                                Production Logs
                              </option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Confidence Score
                            </label>
                            <input
                              type="number"
                              name="confidence_score"
                              value={editForm.confidence_score}
                              onChange={handleEditFormChange}
                              min="0"
                              max="1"
                              step="0.01"
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                            />
                          </div>
                          <div className="flex items-center pt-5">
                            <input
                              type="checkbox"
                              name="is_active"
                              checked={editForm.is_active}
                              onChange={handleEditFormChange}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                            />
                            <label className="ml-2 block text-sm text-gray-800">
                              Active
                            </label>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Tags (comma-separated)
                            </label>
                            <input
                              type="text"
                              name="tags"
                              value={editForm.tags}
                              onChange={handleEditFormChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Notes
                            </label>
                            <input
                              type="text"
                              name="notes"
                              value={editForm.notes}
                              onChange={handleEditFormChange}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end space-x-3">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                          >
                            Update Dataset
                          </button>
                        </div>
                      </form>
                    </td>
                  ) : (
                    // View Row
                    <>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono max-w-xs truncate text-gray-900">
                        {dataset.query_text}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getTypeColor(
                            dataset.query_type
                          )}`}
                        >
                          {dataset.query_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dataset.source}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {!isNaN(dataset.confidence_score) &&
                        dataset.confidence_score !== null &&
                        dataset.confidence_score !== undefined
                          ? (dataset.confidence_score * 100).toFixed(0) + "%"
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        <div className="flex flex-wrap gap-1">
                          {dataset.tags && typeof dataset.tags === "string" ? (
                            dataset.tags.split(",").map((tag, i) => (
                              <span
                                key={i}
                                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                              >
                                {tag.trim()}
                              </span>
                            ))
                          ) : dataset.tags && Array.isArray(dataset.tags) ? (
                            dataset.tags.map((tag, i) => (
                              <span
                                key={i}
                                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                              >
                                {tag}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dataset.notes}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dataset.created_at
                          ? new Date(dataset.created_at).toLocaleDateString()
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEditClick(dataset)}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteDataset(dataset.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Delete
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <nav
        className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6"
        aria-label="Pagination"
      >
        <div className="hidden sm:block">
          <p className="text-sm text-gray-700">
            Showing
            <span className="font-medium">
              {(() => {
                const start = ((pagination.current_page || 1) - 1) * 10 + 1;
                return isNaN(start) ? 1 : start;
              })()}{" "}
            </span>
            to{" "}
            <span className="font-medium">
              {(() => {
                const end = Math.min(
                  (pagination.current_page || 1) * 10,
                  pagination.total || 0
                );
                return isNaN(end) ? 0 : end;
              })()}{" "}
            </span>
            of{" "}
            <span className="font-medium">
              {(() => {
                const total = pagination.total || 0;
                return isNaN(total) ? 0 : total;
              })()}{" "}
            </span>
            results
          </p>
        </div>
        <div className="flex-1 flex justify-between sm:justify-end">
          <button
            onClick={() => handlePageChange(pagination.current_page - 1)}
            disabled={!pagination.current_page || pagination.current_page <= 1}
            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md ${
              !pagination.current_page || pagination.current_page <= 1
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-700 hover:bg-gray-50 border-gray-300"
            }`}
          >
            Previous
          </button>
          <button
            onClick={() => handlePageChange(pagination.current_page + 1)}
            disabled={
              !pagination.current_page ||
              pagination.current_page >= (pagination.pages || 1)
            }
            className={`ml-3 relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md ${
              !pagination.current_page ||
              pagination.current_page >= (pagination.pages || 1)
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-700 hover:bg-gray-50 border-gray-300"
            }`}
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  );
};

export default Manager;