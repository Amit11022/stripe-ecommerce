import api from "../api/axios";

// Register a new user
export const registerUser = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

// Login an existing user
export const loginUser = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    // Save the token after successful login
    if (response.data.token) {
        localStorage.setItem("token", response.data.token);
    }

    return response.data;
};

// Get current authenticated user profile
export const getMe = async () => {
    const token = localStorage.getItem("token");
    if (!token) return null;

    try {
        const response = await api.get("/auth/me");
        return response.data.user;
    } catch (error) {
        // If token is expired or invalid, purge it
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
        }
        return null;
    }
};

// Logout the current user
export const logoutUser = () => {
    localStorage.removeItem("token");
};
