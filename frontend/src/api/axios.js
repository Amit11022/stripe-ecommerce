import axios from "axios";

const envApiUrl = import.meta.env.VITE_API_URL;
const isRemoteHost =
    typeof window !== "undefined" &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname);

const api = axios.create({
    baseURL:
        isRemoteHost && envApiUrl?.includes("localhost")
            ? "/api"
            : envApiUrl || "/api",
    headers: {
        "Content-Type": "application/json"
    }
});

// Attach JWT to authenticated API requests.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default api;