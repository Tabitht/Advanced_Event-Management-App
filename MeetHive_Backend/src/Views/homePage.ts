const homePage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta
    name="description"
    content="MeetHive is an event management and ticketing platform for creating events, managing ticket sales, and handling purchases."
  />
  <meta name="theme-color" content="#090b14" />
  <title>MeetHive | Event Management Platform</title>
  <link rel="stylesheet" href="/assets/styles.css" />
</head>
<body>
  <header>
    <nav class="container nav" aria-label="Main navigation">
      <a class="brand" href="/" aria-label="MeetHive home">
        <span class="brand-mark" aria-hidden="true">M</span>
        MeetHive
      </a>

      <div class="nav-links">
        <a href="#features">Features</a>
        <a href="/api-docs">API Documentation ↗</a>
      </div>
    </nav>
  </header>

  <main>
    <section class="hero">
      <div class="container">
        <div class="eyebrow">
          <span class="status-dot" aria-hidden="true"></span>
          Event management, made simpler
        </div>

        <h1>
          Bring people together.<br />
          <span class="gradient-text">Make every event count.</span>
        </h1>

        <p class="hero-description">
          MeetHive provides the tools to manage events, organize ticket types,
          process purchases, and power seamless ticketing experiences through
          a secure API.
        </p>

        <div class="actions">
          <a class="button button-primary" href="/api-docs">
            Explore API Documentation →
          </a>
          <a class="button button-secondary" href="#features">
            Discover MeetHive
          </a>
        </div>
      </div>
    </section>

    <section class="section" id="features">
      <div class="container">
        <div class="section-heading">
          <h2>Everything needed to power an event</h2>
          <p>
            A backend platform designed to support event organizers and
            reliable ticket purchasing workflows.
          </p>
        </div>

        <div class="features">
          <article class="feature">
            <div class="feature-icon" aria-hidden="true">✦</div>
            <h3>Event Management</h3>
            <p>
              Create and manage events while organizing the information
              attendees need before making a purchase.
            </p>
          </article>

          <article class="feature">
            <div class="feature-icon" aria-hidden="true">◇</div>
            <h3>Flexible Ticketing</h3>
            <p>
              Define ticket types, pricing, and available inventory for
              different event experiences.
            </p>
          </article>

          <article class="feature">
            <div class="feature-icon" aria-hidden="true">↗</div>
            <h3>Orders and Payments</h3>
            <p>
              Support order creation, purchase workflows, payment processing,
              and ticket fulfillment.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="api-panel">
          <div>
            <h2>Ready to explore the API?</h2>
            <p>
              Browse available endpoints, inspect request schemas, and
              experiment with API operations using Swagger UI.
            </p>
          </div>

          <a class="button button-primary" href="/api-docs">
            Open API Docs →
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container footer-content">
      <span>© ${new Date().getFullYear()} MeetHive. All rights reserved.</span>
      <span>Built for better event experiences.</span>
    </div>
  </footer>
</body>
</html>`;

export default homePage;
