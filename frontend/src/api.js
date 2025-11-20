import axios from "axios";
import { ACCESS_TOKEN } from "./constants";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(ACCESS_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- Service untuk Dataset ---
export const datasetService = {
  // GET Dataset dengan filter dan pagination
  getDatasets: (params = {}) => {
    return api.get("/api/dataset/", { params });
  },
  // GET statistik dataset
  getStats: () => api.get("/api/dataset/stats/"),
  // CREATE dataset
  create: (data) => api.post("/api/dataset/create/", data),
  // DELETE dataset berdasarkan ID
  delete: (id) => api.delete(`/api/dataset/${id}/delete/`),
  // Fungsi EDIT
  update: (id, data) => {
    const url = `/api/dataset/${id}/update/`;

    console.log(`datasetService.update: Preparing PUT request to ${url}`, {
      id,
      data,
    });

    return api.put(url, data);
  },
};

// --- Service untuk Logs ---
export const logService = {
  // GET daftar log deteksi
  getLogs: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return api(`/api/logs/?${queryParams}`);
  },

  updateLabel: (id, labelData) => {
    console.log(
      `logService.updateLabel: Updating label for log ID ${id}`,
      labelData
    );
    return api.patch(`/api/logs/${id}/label/`, labelData);
  },
};

// --- Service untuk Metrics ---
export const metricService = {
  // GET metrik evaluasi
  getEvaluation: (minLogs = 10) =>
    api.get(`/api/metrics/evaluation/?min_logs=${minLogs}`),
};

// --- Service untuk Health Check ---
export const healthService = {
  // GET kesehatan API
  check: () => api.get("/api/health/"),
};

export const dashboardService = {
  // GET statistik dashboard
  getStatsDashboard: () => api("/api/dashboard/stats/"),
};

export default api;
