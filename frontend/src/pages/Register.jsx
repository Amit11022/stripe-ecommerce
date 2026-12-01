import { useState } from "react";
import { registerUser } from "../services/authService";

function Register({ onRegisterSuccess, onShowLogin }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setMessage("");
        setLoading(true);

        try {
            await registerUser({ name, email, password });

            setMessage("Registration successful! You can now log in.");

            if (onRegisterSuccess) {
                onRegisterSuccess();
            }
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h2>Create Account</h2>
                <p>Join ShopEase today.</p>

                {error && <p className="error">{error}</p>}
                {message && <p className="success-message">{message}</p>}

                <label htmlFor="name">Full Name</label>
                <input
                    id="name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                />

                <label htmlFor="register-email">Email Address</label>
                <input
                    id="register-email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                />

                <label htmlFor="register-password">Password</label>
                <input
                    id="register-password"
                    type="password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    minLength={6}
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Creating account..." : "Register"}
                </button>

                <p className="auth-switch">
                    Already have an account?{" "}
                    <button
                        type="button"
                        className="text-button"
                        onClick={onShowLogin}
                    >
                        Login
                    </button>
                </p>
            </form>
        </div>
    );
}

export default Register;
