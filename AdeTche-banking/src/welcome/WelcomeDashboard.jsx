import { Link } from 'react-router-dom';
import './WelcomeDashboard.css';

function WelcomeDashboard() {
  return (
    <main className="welcome-page">
      <section className="welcome-copy">
        <Link to="/" className="welcome-brand" aria-label="AdeTech Banking home">
          <span className="welcome-brand-mark" aria-hidden="true">A</span>
          <span className="welcome-brand-name">
            <span>AdeTech</span>
            <span>Banking</span>
          </span>
        </Link>

        <div className="welcome-message">
          <p className="welcome-eyebrow">Banking made simple</p>
          <h1>
            Welcome to
            <br />
            AdeTech <span>Banking!</span>
          </h1>
          <div className="welcome-rule" aria-hidden="true" />
          <p className="welcome-promise">
            Your money is safe, secure, and protected with us.
          </p>
          <p className="welcome-description">
            We are delighted to have you as our valued customer. Thank you for
            choosing AdeTech Banking as your trusted financial partner.
          </p>
        </div>

        <div className="welcome-actions">
          <p className="welcome-tagline">
            Your Trust. Our Priority. Your Financial Future.
          </p>
          <Link to="/dashboard/overview" className="welcome-cta">
            Get started
          </Link>
          <p className="welcome-account-links">
            Already a customer? <Link to="/login">Log in</Link>
            <span aria-hidden="true"> · </span>
            New to AdeTech? <Link to="/register">Open your account</Link>
          </p>
        </div>
      </section>

      <div className="welcome-visual">
        <img
          src="/images/adetech-welcome.png"
          alt="AdeTech Banking promotional image featuring Victor Osimhen with an AdeTech card"
          fetchPriority="high"
        />
        <div className="welcome-visual-shade" aria-hidden="true" />
        <p className="welcome-visual-caption">Banking without limits.</p>
      </div>
    </main>
  );
}

export default WelcomeDashboard;
