import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    // Block double clicks / duplicate requests
    if (submitting.current) return;
    submitting.current = true;

    setError("");
    setLoading(true);

    try {
      // Login with backend
      await login(email, password);

      // Open Dashboard after successful login
      navigate("/dashboard", { replace: true });

    } catch (err) {
      console.error("Login error:", err);

      if (err.response) {
        setError(
          err.response.data?.detail ||
          "Login failed. Please check your email and password."
        );
      } else {
        setError(
          "Cannot reach the server. Make sure the backend is running on port 8000."
        );
      }

    } finally {
      // Stop loading
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h1>Welcome Back</h1>

        <p className="auth-subtitle">
          Login to your Notes account
        </p>

        {/* Error message */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Login form */}
        <form onSubmit={handleLogin}>

          <label>Email</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        {/* Signup link */}
        <div className="auth-footer">
          Don't have an account?{" "}
          <Link to="/signup">Sign Up</Link>
        </div>

      </div>
    </div>
  );
}

export default Login;