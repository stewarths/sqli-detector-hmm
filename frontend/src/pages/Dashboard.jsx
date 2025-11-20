import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import DashboardStats from "../components/DashboardStats";
import Manager from "../components/Manager"; 
import DetectionLogViewer from "../components/DetectionLogViewer"; 
import EvaluationMetrics from "../components/EvaluationMetrics";

import { datasetService, healthService, dashboardService } from "../api";
import api from "../api";

import { useNavigate } from "react-router-dom";

function Dashboard() {
  // --- STATE UNTUK NAVIGASI & UI ---
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();

  // --- STATE UNTUK STATISTIK DASHBOARD ---
  const [stats, setStats] = useState({
    total_samples: 0,
    malicious_count: 0,
    normal_count: 0,
    active_samples: 0,
  });

  // --- STATE UNTUK DASHBOARD STATS ---
  const [dashboardStats, setDashboardStats] = useState({
    dataset_stats: {
      total_samples: 0,
      malicious_count: 0,
      normal_count: 0,
      active_samples: 0,
    },
    detection_stats: {
      total_detections: 0,
      malicious_detections: 0,
      normal_detections: 0,
      malicious_this_week: 0,
      normal_this_week: 0,
    },
    line_chart_data: [],
    pie_chart_data: [],
    source_distribution: [],
    top_tags: [],
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState(null);

  // --- NAVIGATION ITEMS  ---
  const navigationItems = [
    {
      name: "Dashboard",
      href: "/",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
          />
        </svg>
      ),
    },
    {
      name: "Users",
      href: "/users",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
          />
        </svg>
      ),
    },
  ];

  // --- FETCH DASHBOARD STATS ---
  useEffect(() => {
    const fetchStats = async () => {
      setLoadingStats(true);
      setStatsError(null);
      try {
        const data = await datasetService.getStats();
        setStats(data);
      } catch (err) {
        console.error("Failed to fetch dashboard stats:", err);
        setStatsError(err.message);
      } finally {
        setLoadingStats(false);
      }
    };

    fetchStats();
  }, []);

  const fetchDashboardStats = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const response = await dashboardService.getStatsDashboard();
      console.log("Dashboard stats fetched:", response.data);
      setDashboardStats(response.data);
    } catch (err) {
      console.error("Failed to fetch dashboard stats:", err);
      setStatsError(err.message);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
    
    const interval = setInterval(() => {
      fetchDashboardStats();
    }, 3600000); // 1 jam
    
    return () => clearInterval(interval);
  }, []);

  const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

  // --- HELPER FUNCTIONS UNTUK CHARTS ---
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-bold text-gray-800">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // --- RENDERING ---
  return (
    <div
      className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100 overflow-hidden relative"
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Background blur elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-10 left-10 w-80 h-80 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-15 animate-blob animation-delay-4000"></div>
      </div>

      <div className="flex relative z-10">
        {/* Sidebar */}
        <div
          className={`${
            sidebarOpen ? "w-64" : "w-16"
          } transition-all duration-300 ease-in-out fixed left-0 top-0 h-full z-40`}
        >
          <div className="h-full bg-white/80 backdrop-blur-xl border-r border-white/20 shadow-xl shadow-green-500/10">
            <div className="flex flex-col h-full">
              {/* Logo */}
              <div
                className={`flex items-center ${
                  sidebarOpen ? "justify-between p-6" : "justify-center p-4"
                }`}
              >
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/25">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    </svg>
                  </div>
                  {sidebarOpen && (
                    <span className="ml-3 text-xl font-semibold text-gray-900 transition-opacity duration-300">
                      Admin
                    </span>
                  )}
                </div>
                {sidebarOpen && (
                  <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="p-2 rounded-lg hover:bg-green-100 transition-colors duration-200"
                  >
                    <svg
                      className="w-5 h-5 text-gray-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 19l-7-7 7-7M18 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                )}
              </div>

              {/* Menu toggle button ketika collapsed */}
              {!sidebarOpen && (
                <div className="px-2 mb-4">
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="w-12 h-12 rounded-xl transition-all duration-200 group text-gray-700 hover:bg-green-100 hover:text-green-600 flex items-center justify-center"
                    title="Buka Sidebar"
                  >
                    <svg
                      className="w-5 h-5 group-hover:text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    </svg>
                  </button>
                </div>
              )}

              {/* Navigation */}
              <nav className="flex-1 px-2">
                <ul className="space-y-2">
                  {navigationItems.map((item) => {
                    const isActive = item.name === "Dashboard";
                    return (
                      <li key={item.name}>
                        <button
                          className={`
                            flex items-center rounded-xl transition-all duration-200 group w-full
                            ${
                              sidebarOpen
                                ? "px-4 py-3"
                                : "w-12 h-12 justify-center"
                            }
                            ${
                              isActive
                                ? "bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/25"
                                : "text-gray-700 hover:bg-green-100 hover:text-green-600"
                            }
                          `}
                          title={!sidebarOpen ? item.name : undefined}
                          onClick={() => navigate(item.href)}
                        >
                          <span
                            className={`transition-colors duration-200 ${
                              isActive
                                ? "text-white"
                                : "group-hover:text-green-600"
                            }`}
                          >
                            {item.icon}
                          </span>
                          {sidebarOpen && (
                            <span className="ml-3 font-medium transition-opacity duration-300 text-left">
                              {item.name}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div
          className={`flex-1 transition-all duration-300 ${
            sidebarOpen ? "ml-64" : "ml-16"
          }`}
        >
          {/* Header */}
          <header className="bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm sticky top-0 z-50">
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <img
                    src="pemkot_ambon.png"
                    alt="Pemerintah Kota Ambon"
                    className="w-16 h-20 text-white"
                    width="200"
                  />
                  <div>
                    <h1 className="text-2xl font-semibold text-gray-900">
                      Dashboard SQL Injection Detector Website Negeri Urimessing
                    </h1>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-lg shadow-red-500/25 transform hover:scale-105"
                    onClick={() => navigate("/logout")}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* Dashboard Content */}
          <main className="p-6">
            {/* Charts Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[
                {
                  title: "Total Samples",
                  value: dashboardStats.dataset_stats.total_samples.toString(),
                  change: "+0%", 
                  color: "green",
                  icon: "📊",
                },
                {
                  title: "Malicious Samples",
                  value: dashboardStats.dataset_stats.malicious_count.toString(),
                  change: "+0%",
                  color: "red",
                  icon: "⚠️",
                },
                {
                  title: "Total Detections",
                  value: dashboardStats.detection_stats.total_detections.toString(),
                  change: "+0%",
                  color: "blue",
                  icon: "🔍",
                },
                {
                  title: "Malicious This Week",
                  value: dashboardStats.detection_stats.malicious_this_week.toString(),
                  change: "+0%",
                  color: "orange",
                  icon: "📅",
                },
              ].map((stat, index) => (
                <div
                  key={index}
                  className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-green-500/10 border border-white/20 hover:shadow-green-500/20 transition-all duration-300 transform hover:scale-105 animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold text-gray-900 mt-2">
                        {stat.value}
                      </p>
                    </div>
                    <div className="text-3xl">{stat.icon}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Line Chart - DIPERBARUII */}
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-green-500/10 border border-green/20">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Detection Trends (Last 7 Days)
                </h3>
                <div className="h-64">
                  {loadingStats ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                      <span className="ml-2 text-gray-600">Loading trends...</span>
                    </div>
                  ) : statsError ? (
                    <div className="flex items-center justify-center h-full text-red-500">
                      Error loading trends: {statsError}
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={dashboardStats.line_chart_data}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="date" 
                          stroke="#6b7280" 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => {
                            const date = new Date(value);
                            return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
                          }}
                        />
                        <YAxis stroke="#6b7280" />
                        <Tooltip content={<CustomTooltip />} />
                        <Line
                          type="monotone"
                          dataKey="malicious"
                          name="Malicious"
                          stroke="#EF4444"
                          strokeWidth={3}
                          dot={{ fill: "#EF4444", strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6, fill: "#EF4444" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="normal"
                          name="Normal"
                          stroke="#10B981"
                          strokeWidth={3}
                          dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6, fill: "#10B981" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="total"
                          name="Total"
                          stroke="#3B82F6"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={{ fill: "#3B82F6", strokeWidth: 2, r: 3 }}
                          activeDot={{ r: 5, fill: "#3B82F6" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Pie Chart */}
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-green-500/10 border border-green/20">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Detection Distribution
                </h3>
                <div className="h-64">
                  {loadingStats ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                      <span className="ml-2 text-gray-600">Loading distribution...</span>
                    </div>
                  ) : statsError ? (
                    <div className="flex items-center justify-center h-full text-red-500">
                      Error loading distribution: {statsError}
                    </div>
                  ) : dashboardStats.pie_chart_data.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-500">
                      No data available
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardStats.pie_chart_data}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          nameKey="name"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {dashboardStats.pie_chart_data.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={COLORS[index % COLORS.length]} 
                            />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value, name, props) => [value, name]}
                          contentStyle={{
                            backgroundColor: "rgba(255, 255, 255, 0.9)",
                            backdropFilter: "blur(10px)",
                            border: "none",
                            borderRadius: "12px",
                            boxShadow: "0 5px 5px rgba(0, 0, 0, 0.1)",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="flex justify-center space-x-4 mt-4 flex-wrap">
                  {dashboardStats.pie_chart_data.map((entry, index) => (
                    <div key={entry.name} className="flex items-center mb-2">
                      <div
                        className="w-3 h-3 rounded-full mr-2"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      ></div>
                      <span className="text-sm text-gray-600">
                        {entry.name} ({entry.value})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* --- INTEGRASI COMPONENTS SYSTEM --- */}
            {/* Dashboard Stats */}
            <div className="mb-8">
              <DashboardStats />
            </div>

            {/* Evaluation Metrics */}
            <div className="mb-8">
              <EvaluationMetrics />
            </div>

            {/* Dataset Manager */}
            <div className="mb-8">
              <Manager />
            </div>

            {/* Detection Logs */}
            <div className="mb-8">
              <DetectionLogViewer />
            </div>

          </main>
        </div>
      </div>
      <style>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(15px, -25px) scale(1.05);
          }
          66% {
            transform: translate(-10px, 10px) scale(0.95);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fade-in {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
        
        @keyframes scale-in {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .animate-blob {
          animation: blob 8s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 0.6s ease-out forwards;
          opacity: 0;
        }
        
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        
        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

export default Dashboard;
