import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type CalibrationResponse = Record<string, Record<string, number>>;

function DifficultyCalibrationPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<CalibrationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCalibration = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<CalibrationResponse>("jee/difficulty-calibration/");
        setData(response.data);
      } catch (requestError: any) {
        if (requestError?.response?.status === 403) {
          setError("You are not allowed to view difficulty calibration.");
        } else {
          setError("Unable to load difficulty calibration.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchCalibration();
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-slate-700">Loading calibration data...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  const subjectCodes = data ? Object.keys(data).sort() : [];

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Difficulty Calibration</h1>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Easy (1)</th>
              <th className="px-4 py-3">Medium (2)</th>
              <th className="px-4 py-3">Hard (3)</th>
            </tr>
          </thead>
          <tbody>
            {subjectCodes.length ? (
              subjectCodes.map((subjectCode) => (
                <tr key={subjectCode}>
                  <td className="border-t px-4 py-3 font-medium">{subjectCode}</td>
                  <td className="border-t px-4 py-3">{data?.[subjectCode]?.["1"] ?? 0}%</td>
                  <td className="border-t px-4 py-3">{data?.[subjectCode]?.["2"] ?? 0}%</td>
                  <td className="border-t px-4 py-3">{data?.[subjectCode]?.["3"] ?? 0}%</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border-t px-4 py-4 text-slate-600" colSpan={4}>
                  No calibration data available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export default DifficultyCalibrationPage;
