import React, { useState, useEffect } from "react";
import { datasetService } from "../api";

const DashboardStats = () => {
  const [stats, setStats] = useState({
    total_samples: 0,
    malicious_count: 0,
    normal_count: 0,
    active_samples: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log("DashboardStats: useEffect triggered");
    const fetchStats = async () => {
      console.log("DashboardStats: fetchStats function started");
      try {
        setLoading(true);
        setError(null);

        console.log("DashboardStats: Calling datasetService.getStats()");
        const apiResponse = await datasetService.getStats();
        console.log("DashboardStats: Raw data received from API:", apiResponse);

        const statsData = apiResponse?.data;
        console.log("DashboardStats: Extracted statsData:", statsData);

        if (
          statsData &&
          typeof statsData === "object" &&
          !Array.isArray(statsData)
        ) {
          const processedStats = {
            total_samples: statsData.total_samples ?? 0,
            malicious_count: statsData.malicious_count ?? 0,
            normal_count: statsData.normal_count ?? 0,
            active_samples: statsData.active_samples ?? 0,
          };
          console.log("DashboardStats: Processed stats data:", processedStats);
          setStats(processedStats);
        } else {
          console.warn(
            "DashboardStats: Unexpected API response structure for stats data:",
            statsData
          );
          setStats({
            total_samples: 0,
            malicious_count: 0,
            normal_count: 0,
            active_samples: 0,
          });
        }
      } catch (err) {
        console.error("DashboardStats: Error caught in fetchStats:", err);
        setError(err.message || "Failed to load statistics");
        setStats({
          total_samples: 0,
          malicious_count: 0,
          normal_count: 0,
          active_samples: 0,
        });
      } finally {
        console.log("DashboardStats: fetchStats function finished");
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  console.log("DashboardStats: Rendering with stats:", stats);

  if (loading)
    return <div className="text-center py-4">Loading statistics...</div>;
  if (error)
    return (
      <div className="text-center py-4 text-red-500">
        Error loading stats: {error}
      </div>
    );

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="text-sm text-gray-500">Total Samples</div>
        <div className="text-2xl font-bold text-gray-800">
          {stats.total_samples || 0}
        </div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="text-sm text-red-500">Malicious</div>
        <div className="text-2xl font-bold text-red-600">
          {stats.malicious_count || 0}
        </div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="text-sm text-green-500">Normal</div>
        <div className="text-2xl font-bold text-green-600">
          {stats.normal_count || 0}
        </div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="text-sm text-blue-500">Active</div>
        <div className="text-2xl font-bold text-blue-700">
          {stats.active_samples || 0}
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;