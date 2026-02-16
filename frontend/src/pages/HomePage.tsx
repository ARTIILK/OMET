import { useEffect, useState } from "react";

import api from "../utils/api";

type HealthResponse = {
  status: string;
};

function HomePage() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    let isMounted = true;

    const fetchHealth = async () => {
      try {
        const response = await api.get<HealthResponse>("health/");
        if (isMounted) {
          setStatus(response.data.status);
        }
      } catch {
        if (isMounted) {
          setStatus("unreachable");
        }
      }
    };

    fetchHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">OMET Home</h1>
      <p className="mt-4 text-slate-700">Health API status: {status}</p>
    </main>
  );
}

export default HomePage;
