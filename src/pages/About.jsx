import { SERVICE_CATEGORIES, SERVICE_ESTIMATED_MINUTES, SHOP_INFO } from '../data/sampleQueue';

export default function About() {
  return (
    <div className="page-section">
      <div className="page-header">
        <h1>About {SHOP_INFO.name}</h1>
        <p className="page-subtitle">
          How our campus digital token queue works.
        </p>
      </div>

      <section className="card">
        <h2>Problem Statement</h2>
        <p>
          Students often wait in long queues at campus stationery shops to
          purchase notebooks, printing materials, stationery items, and other
          supplies without a simple way to check their queue position or current
          token status.
        </p>
      </section>

      <section className="card">
        <h2>Available Services &amp; Typical Duration</h2>
        <ul>
          {SERVICE_CATEGORIES.map((service) => (
            <li key={service}>
              {service} (~{SERVICE_ESTIMATED_MINUTES[service]} mins typical)
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Queue Business Rules</h2>
        <ul>
          <li>Each successful token request receives a unique token number.</li>
          <li>New regular tokens are added to the waiting queue.</li>
          <li>The queue operates on a first-come, first-served basis.</li>
          <li>Only one token is currently served at a time.</li>
          <li>Completed and cancelled tokens are removed from the active queue.</li>
          <li>Queue data persists locally in browser LocalStorage.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Shop Details</h2>
        <p>
          <strong>Location:</strong> {SHOP_INFO.location}
        </p>
        <p>
          <strong>Hours:</strong> {SHOP_INFO.hours}
        </p>
      </section>
    </div>
  );
}
