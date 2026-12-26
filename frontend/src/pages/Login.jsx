
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-modern">
      <div className="auth-shell">

        <section className="auth-showcase">
          <Link to="/login" className="auth-brand">
            <span className="auth-brand-icon">S</span>
            <span>StudySync</span>
          </Link>

          <div className="auth-showcase-content">
            <span className="auth-eyebrow">LEARN BETTER TOGETHER</span>
            <h1>Great things happen when students collaborate.</h1>
            <p>
              Your shared space for focused learning, real-time
              collaboration, and productive study sessions.
            </p>

            <div className="auth-feature-list">
              <div><span>✓</span> Real-time collaborative notes</div>
              <div><span>✓</span> Live group conversations</div>
              <div><span>✓</span> Shared Pomodoro timer</div>
            </div>
          </div>

          <div className="auth-showcase-decoration">
            <div className="auth-decoration-card card-one">📚</div>
            <div className="auth-decoration-card card-two">💡</div>
            <div className="auth-decoration-card card-three">⏱️</div>
          </div>

          <small className="auth-copyright">
            © 2026 StudySync. Learn together. Grow together.
          </small>
        </section>

        <section className="auth-form-section">
          <form className="auth-modern-card" onSubmit={handleSubmit}>
            <div className="auth-mobile-brand">
              <span className="auth-brand-icon">S</span>
              StudySync
            </div>

            <span className="auth-form-eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p className="auth-form-description">
              Continue your learning journey with your study group.
            </p>

            {error && <div className="error" role="alert">{error}</div>}

            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <div className="auth-password-heading">
              <label htmlFor="login-password">Password</label>
            </div>

            <div className="auth-password-field">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>

            <div className="auth-switch">
              Don't have an account?
              <Link to="/register"> Create one</Link>
            </div>
          </form>
        </section>

      </div>
    </div>
  );
}

export default Login;
