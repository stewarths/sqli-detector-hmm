import React, { useState, useEffect } from "react";
import { metricService, logService } from "../api";

const EvaluationMetrics = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [minLogs, setMinLogs] = useState(10);
  const [maxLogs, setMaxLogs] = useState(null);

  // --- EFFECT TOTAL JUMLAH LOG ---
  useEffect(() => {
    const fetchTotalLogs = async () => {
      try {
        const logInfoResponse = await logService.getLogs({
          page: 1,
          per_page: 1,
        });

        if (logInfoResponse?.data?.pagination?.total !== undefined) {
          setMaxLogs(logInfoResponse.data.pagination.total);
        } else if (logInfoResponse?.pagination?.total !== undefined) {
          setMaxLogs(logInfoResponse.pagination.total);
        } else {
          console.warn(
            "Could not determine total log count from response:",
            logInfoResponse
          );
          setMaxLogs(null);
        }
      } catch (err) {
        console.error("Failed to fetch total log count:", err);
        setMaxLogs(null);
      }
    };

    fetchTotalLogs();
  }, []);

  // --- EFFECT MENGHITUNG METRIK ---
  useEffect(() => {
    const fetchMetrics = async () => {
      if (maxLogs !== null && minLogs > maxLogs) {
        setError(
          `Minimum logs cannot exceed total available logs (${maxLogs}).`
        );
        setMetrics(null);
        return;
      }
      if (minLogs < 1) {
        setError("Minimum logs must be at least 1.");
        setMetrics(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await metricService.getEvaluation(minLogs);

        if (data && data.error) {
          setError(data.error);
          setMetrics(null);
        } else if (
          data &&
          data.data &&
          data.data.metrics &&
          data.data.confusion_matrix
        ) {
          setMetrics(data.data);
        } else {
          setError("Received unexpected data format from API.");
          setMetrics(null);
        }
      } catch (err) {
        console.error("Failed to fetch metrics:", err);
        if (err.response && err.response.status === 400) {
          setError(
            `Bad Request: ${
              err.message ||
              "Invalid parameters. Please check the minimum logs value."
            }`
          );
        } else {
          setError(err.message || "Failed to connect to the metrics API.");
        }
        setMetrics(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [minLogs, maxLogs]);

  // --- HANDLER PERUBAHAN INPUT ---
  const handleMinLogsChange = (e) => {
    let value = Number(e.target.value);

    if (maxLogs !== null) {
      if (value > maxLogs) {
        value = maxLogs;
      }
    }

    setMinLogs(value);
  };

  // --- RENDERING ---
  if (loading && !metrics) {
    return (
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-800 mb-2">
          Evaluation Metrics
        </h3>
        <p className="text-gray-500">Calculating metrics...</p>
        <div className="mt-2">
          <label className="block text-sm font-medium text-gray-700">
            Min Logs for Evaluation:
          </label>
          <input
            type="number"
            min="1"
            max={maxLogs || undefined}
            value={minLogs}
            onChange={handleMinLogsChange}
            className="mt-1 block w-24 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
            disabled={loading}
          />
          {maxLogs !== null && (
            <p className="mt-1 text-xs text-gray-500">Max: {maxLogs}</p>
          )}
        </div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-800 mb-2">
          Evaluation Metrics
        </h3>
        <p className="text-red-500">Error: {error}</p>
        <div className="mt-2">
          <label className="block text-sm font-medium text-gray-700">
            Min Logs for Evaluation:
          </label>
          <input
            type="number"
            min="1"
            max={maxLogs || undefined}
            value={minLogs}
            onChange={handleMinLogsChange}
            className="mt-1 block w-24 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
          />
          {maxLogs !== null && (
            <p className="mt-1 text-xs text-gray-500">Max: {maxLogs}</p>
          )}
        </div>
      </div>
    );
  }

  const m = metrics?.metrics || {};
  const cm = metrics?.confusion_matrix || {};

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
        <h3 className="text-lg leading-6 font-medium text-gray-900">
          Evaluation Metrics
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Based on labeled ground truth data.
        </p>
        <div className="mt-2 flex items-center">
          <label className="block text-sm font-medium text-gray-700 mr-2">
            Min Logs for Evaluation:
          </label>
          <input
            type="number"
            min="1"
            max={maxLogs || undefined}
            value={minLogs}
            onChange={handleMinLogsChange}
            className="block w-24 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-800"
          />
          {maxLogs !== null && (
            <span className="ml-2 text-sm text-gray-500">(Max: {maxLogs})</span>
          )}
        </div>
      </div>
      <div className="px-4 py-5 sm:px-6">
        {/* Tampilkan metrik jika ada */}
        {metrics ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-blue-50 p-3 rounded text-center">
                <div className="text-sm text-gray-600">Accuracy</div>
                <div className="text-xl font-bold text-blue-700">
                  {m.accuracy !== undefined ? m.accuracy.toFixed(4) : "N/A"}
                </div>
              </div>
              <div className="bg-purple-50 p-3 rounded text-center">
                <div className="text-sm text-gray-600">Precision</div>
                <div className="text-xl font-bold text-purple-700">
                  {m.precision !== undefined ? m.precision.toFixed(4) : "N/A"}
                </div>
              </div>
              <div className="bg-yellow-50 p-3 rounded text-center">
                <div className="text-sm text-gray-600">Recall</div>
                <div className="text-xl font-bold text-yellow-700">
                  {m.recall !== undefined ? m.recall.toFixed(4) : "N/A"}
                </div>
              </div>
              <div className="bg-green-50 p-3 rounded text-center">
                <div className="text-sm text-gray-600">F1-Score</div>
                <div className="text-xl font-bold text-green-700">
                  {m.f1_score !== undefined ? m.f1_score.toFixed(4) : "N/A"}
                </div>
              </div>
            </div>

            <h4 className="text-md font-medium text-gray-800 mb-2">
              Confusion Matrix
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-800">
              <div>
                True Positives (TP):{" "}
                <span className="font-medium">
                  {cm.true_positives !== undefined ? cm.true_positives : "N/A"}
                </span>
              </div>
              <div>
                False Positives (FP):{" "}
                <span className="font-medium">
                  {cm.false_positives !== undefined
                    ? cm.false_positives
                    : "N/A"}
                </span>
              </div>
              <div>
                True Negatives (TN):{" "}
                <span className="font-medium">
                  {cm.true_negatives !== undefined ? cm.true_negatives : "N/A"}
                </span>
              </div>
              <div>
                False Negatives (FN):{" "}
                <span className="font-medium">
                  {cm.false_negatives !== undefined
                    ? cm.false_negatives
                    : "N/A"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-gray-500 text-center py-4">
            No metrics data to display.
          </p>
        )}
      </div>
    </div>
  );
};

export default EvaluationMetrics;