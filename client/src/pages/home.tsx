import { Link } from "wouter";

export default function HomePage() {
  return (
    <>
      <header className="nav-header">
        <nav className="nav-container" role="navigation" aria-label="Main navigation">
          <div className="nav-brand">
            <div className="nav-brand-icon" aria-hidden="true">
              CR
            </div>
            <Link href="/" className="nav-brand-text">
              Civic-Resolve
            </Link>
          </div>

          <button className="nav-toggle" aria-label="Toggle navigation menu" aria-expanded="false">
            <span className="nav-toggle-bar" />
            <span className="nav-toggle-bar" />
            <span className="nav-toggle-bar" />
          </button>

          <ul className="nav-menu">
            <li className="nav-menu-item">
              <Link href="/" className="nav-link active">
                Home
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/report" className="nav-link">
                Report Issue
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/map" className="nav-link">
                Issue Map
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/dashboard" className="nav-link">
                Dashboard
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/authority" className="nav-link">
                Authority Portal
              </Link>
            </li>
          </ul>
        </nav>

        <div className="nav-mobile" aria-label="Mobile navigation">
          <ul className="nav-menu">
            <li className="nav-menu-item">
              <Link href="/" className="nav-link active">
                Home
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/report" className="nav-link">
                Report Issue
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/map" className="nav-link">
                Issue Map
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/dashboard" className="nav-link">
                Dashboard
              </Link>
            </li>
            <li className="nav-menu-item">
              <Link href="/authority" className="nav-link">
                Authority Portal
              </Link>
            </li>
          </ul>
        </div>
      </header>

      <section className="hero" data-parallax-bg>
        <div className="hero-bg-pattern" />
        <div className="hero-content">
          <h1 className="hero-title">
            <span className="hero-title-line" data-hero-text>
              Report civic issues.
            </span>
            <span className="hero-title-line" data-hero-text>
              Track resolution.
            </span>
            <span className="hero-title-line hero-title-accent" data-hero-text>
              Build trust.
            </span>
          </h1>
          <p className="hero-subtitle" data-hero-text>
            A unified civic grievance and resolution platform connecting citizens with local government for transparent,
            accountable, and efficient public service delivery.
          </p>
          <div className="hero-cta" data-hero-text>
            <Link href="/report" className="btn btn-primary btn-lg">
              Report an Issue
            </Link>
            <Link href="/dashboard" className="btn btn-outline btn-lg">
              View Public Issues
            </Link>
          </div>
        </div>
        <div className="hero-scroll-indicator" aria-hidden="true">
          <span className="scroll-arrow" />
        </div>
      </section>

      <main className="main-content">
        <section className="section pillars-section">
          <div className="container">
            <div className="section-header" data-scroll-reveal>
              <h2 className="section-title">Our Core Pillars</h2>
              <p className="section-subtitle">
                Three integrated approaches to strengthen civic engagement and public accountability
              </p>
            </div>

            <div className="pillars-grid">
              <article className="pillar-card" data-scroll-reveal data-delay="0">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="pillar-title">Grievance Redressal</h3>
                <p className="pillar-description">
                  A streamlined mechanism for citizens to report civic issues, track their status, and receive timely
                  resolutions from responsible authorities.
                </p>
                <ul className="pillar-features">
                  <li>Multi-channel complaint submission</li>
                  <li>Real-time status tracking</li>
                  <li>Escalation protocols</li>
                </ul>
              </article>

              <article className="pillar-card pillar-card-featured" data-scroll-reveal data-delay="0.1">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                  </svg>
                </div>
                <h3 className="pillar-title">Dispute Resolution</h3>
                <p className="pillar-description">
                  Online Dispute Resolution (ODR) framework enabling fair, accessible, and cost-effective resolution of
                  civic conflicts between stakeholders.
                </p>
                <ul className="pillar-features">
                  <li>Neutral mediation services</li>
                  <li>Secure digital proceedings</li>
                  <li>Binding arbitration options</li>
                </ul>
              </article>

              <article className="pillar-card" data-scroll-reveal data-delay="0.2">
                <div className="pillar-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="pillar-title">Participatory Governance</h3>
                <p className="pillar-description">
                  Empowering citizens to actively participate in local decision-making through public consultations,
                  feedback mechanisms, and community engagement.
                </p>
                <ul className="pillar-features">
                  <li>Public policy consultations</li>
                  <li>Community voting features</li>
                  <li>Transparency dashboards</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="section timeline-section">
          <div className="container">
            <div className="section-header" data-scroll-reveal>
              <h2 className="section-title">How It Works</h2>
              <p className="section-subtitle">A simple, transparent process from issue reporting to resolution</p>
            </div>

            <div className="timeline">
              <div className="timeline-track" aria-hidden="true">
                <div className="timeline-progress" />
              </div>

              <div className="timeline-steps">
                <div className="timeline-step" data-scroll-reveal data-delay="0">
                  <div className="timeline-step-marker">
                    <span className="step-number">1</span>
                  </div>
                  <div className="timeline-step-content">
                    <h3 className="timeline-step-title">Submit</h3>
                    <p className="timeline-step-description">
                      Report your civic issue with details, location, and supporting photos through our easy-to-use
                      form.
                    </p>
                  </div>
                </div>

                <div className="timeline-step" data-scroll-reveal data-delay="0.15">
                  <div className="timeline-step-marker">
                    <span className="step-number">2</span>
                  </div>
                  <div className="timeline-step-content">
                    <h3 className="timeline-step-title">Track</h3>
                    <p className="timeline-step-description">
                      Monitor your issue&apos;s progress in real-time as it moves through review, assignment, and
                      resolution stages.
                    </p>
                  </div>
                </div>

                <div className="timeline-step" data-scroll-reveal data-delay="0.3">
                  <div className="timeline-step-marker">
                    <span className="step-number">3</span>
                  </div>
                  <div className="timeline-step-content">
                    <h3 className="timeline-step-title">Resolve</h3>
                    <p className="timeline-step-description">
                      Receive updates as authorities work on your issue and get notified when it&apos;s successfully
                      resolved.
                    </p>
                  </div>
                </div>

                <div className="timeline-step" data-scroll-reveal data-delay="0.45">
                  <div className="timeline-step-marker">
                    <span className="step-number">4</span>
                  </div>
                  <div className="timeline-step-content">
                    <h3 className="timeline-step-title">Feedback</h3>
                    <p className="timeline-step-description">
                      Rate the resolution quality and provide feedback to help improve civic services for everyone.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section stats-section" data-parallax-bg>
          <div className="container">
            <div className="stats-grid" data-scroll-reveal>
              <div className="stat-item">
                <span className="stat-number" data-count="2500">
                  0
                </span>
                <span className="stat-label">Issues Resolved</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  48<span className="stat-unit">hrs</span>
                </span>
                <span className="stat-label">Avg. Response Time</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  94<span className="stat-unit">%</span>
                </span>
                <span className="stat-label">Citizen Satisfaction</span>
              </div>
              <div className="stat-item">
                <span className="stat-number" data-count="15">
                  0
                </span>
                <span className="stat-label">Departments Connected</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section cta-section" data-scroll-reveal>
          <div className="container">
            <div className="cta-content">
              <h2 className="cta-title">Ready to Make a Difference?</h2>
              <p className="cta-description">
                Join thousands of citizens who are actively improving their communities through civic engagement.
              </p>
              <div className="cta-buttons">
                <Link href="/report" className="btn btn-primary btn-lg">
                  Report an Issue
                </Link>
                <Link href="/dashboard" className="btn btn-secondary btn-lg">
                  View Public Issues
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-container">
          <div className="footer-content">
            <div className="footer-section">
              <h4>About Civic-Resolve</h4>
              <p>
                Civic-Resolve is a community-driven platform designed to bridge the gap between citizens and local
                government, enabling efficient reporting and resolution of civic issues.
              </p>
            </div>
            <div className="footer-section">
              <h4>Quick Links</h4>
              <ul>
                <li>
                  <Link href="/">Home</Link>
                </li>
                <li>
                  <Link href="/report">Report Issue</Link>
                </li>
                <li>
                  <Link href="/map">Issue Map</Link>
                </li>
                <li>
                  <Link href="/dashboard">Dashboard</Link>
                </li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Resources</h4>
              <ul>
                <li>
                  <a href="#">Help Center</a>
                </li>
                <li>
                  <a href="#">FAQs</a>
                </li>
                <li>
                  <a href="#">Contact Support</a>
                </li>
                <li>
                  <a href="#">API Documentation</a>
                </li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Contact</h4>
              <ul>
                <li>Email: support@civic-resolve.gov</li>
                <li>Phone: (555) 123-4567</li>
                <li>Hours: Mon-Fri, 8AM-5PM</li>
              </ul>
            </div>
          </div>

          <div className="footer-legal">
            <p className="footer-legal-text">
              This platform is provided as a public service. All reports are subject to review and verification by
              authorized personnel. Personal information is handled in accordance with applicable privacy laws and
              regulations. By using this service, you agree to the Terms of Service and Privacy Policy.
            </p>
            <p className="footer-legal-text">
              Civic-Resolve is committed to accessibility. If you require accommodations, please contact our
              accessibility coordinator.
            </p>
            <p className="footer-copyright">
              &copy; 2024 Civic-Resolve. All rights reserved. An official government service.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}


