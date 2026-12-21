import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_URL}/health`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Health check failed with status ${response.status}`);
        }
        const data = await response.json();
        setHealth(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to reach the Krikbuzz Live API.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    checkHealth();
    return () => controller.abort();
  }, []);

  return (
    <main style={{ maxWidth: '480px', margin: '2rem auto', padding: '1rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem' }}>
        Krikbuzz Live
      </h1>

      <section
        style={{
          padding: '1rem',
          borderRadius: '0.5rem',
          border: '1px solid #e5e7eb',
          backgroundColor: '#ffffff',
        }}
      >
        {loading && <p>Checking backend health...</p>}

        {!loading && error && (
          <div role="alert" style={{ color: '#b91c1c' }}>
            <strong>Backend unreachable:</strong> {error}
          </div>
        )}

        {!loading && !error && health && (
          <div style={{ color: '#065f46' }}>
            <p>
              <strong>Connected:</strong> {health.service}
            </p>
            <p>
              <strong>Status:</strong> {health.status}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
