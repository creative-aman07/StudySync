
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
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
      await register(name, email, password);
      navigate("/login");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page auth-modern">
      <div className="auth-shell">

        <section className="auth-showcase">
          <Link to="/register" className="auth-brand">
            <span className="auth-brand-icon">S</span>
            <span>StudySync</span>
          </Link>

          <div className="auth-showcase-content">
            <span className="auth-eyebrow">YOUR LEARNING COMMUNITY</span>
            <h1>Make learning a team achievement.</h1>
            <p>
              Create your account and bring your study sessions
              to life with friends and fellow learners.
            </p>

            <div className="auth-feature-list">
              <div><span>✓</span> Create and join study rooms</div>
              <div><span>✓</span> Share notes and ideas instantly</div>
              <div><span>✓</span> Stay focused with Pomodoro</div>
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

            <span className="auth-form-eyebrow">GET STARTED</span>
            <h2>Create your account</h2>
            <p className="auth-form-description">
              Join your learning community and start collaborating.
            </p>

            {error && <div className="error" role="alert">{error}</div>}

            <label htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />

            <label htmlFor="register-email">Email Address</label>
            <input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <label htmlFor="register-password">Password</label>
            <div className="auth-password-field">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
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

            <small className="auth-input-hint">
              Use at least 6 characters.
            </small>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create Account →"}
            </button>

            <div className="auth-switch">
              Already have an account?
              <Link to="/login"> Sign in</Link>
            </div>
          </form>
        </section>

      </div>
    </div>
  );
}

export default Register;
