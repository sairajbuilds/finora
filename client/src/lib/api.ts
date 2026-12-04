import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Automatically attach the JWT to protected API requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("finora_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
