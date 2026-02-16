import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type AttemptQuestion = {
  question_id: number;
  order: number;
  subject: string;
  question_type: "MCQ" | "NUM";
  question_text: string;
  options: unknown;
  marks: number;
  negative_marks: number;
  selected_answer: string | null;
};

type StartAttemptResponse = {
  attempt_id: number;
  attempt_number: number;
  mockset_id: number;
  mockset_name: string;
  is_adaptive: boolean;
  duration: number;
  max_attempts: number | null;
  time_remaining_seconds: number;
  started_at: string;
  questions: AttemptQuestion[];
};

type SubmitResult = {
  attempt_id: number;
  total_score: number;
  total_questions: number;
  max_score?: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  is_submitted: boolean;
  submitted_at: string;
};

function AttemptPage() {
  const user = useAuthStore((state) => state.user);
  const { mocksetId } = useParams<{ mocksetId: string }>();
  const navigate = useNavigate();

  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [attemptNumber, setAttemptNumber] = useState<number | null>(null);
  const [mocksetName, setMocksetName] = useState<string>("");
  const [isAdaptive, setIsAdaptive] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [questions, setQuestions] = useState<AttemptQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [error, setError] = useState("");

  const saveTimeoutsRef = useRef<Record<number, number>>({});

  const clearSaveTimeouts = () => {
    for (const timeoutId of Object.values(saveTimeoutsRef.current)) {
      window.clearTimeout(timeoutId);
    }
    saveTimeoutsRef.current = {};
  };

  useEffect(() => {
    return () => {
      clearSaveTimeouts();
    };
  }, []);

  useEffect(() => {
    const initAttempt = async () => {
      if (!mocksetId) {
        setError("Invalid mockset ID.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.post<StartAttemptResponse>(`jee/mocksets/${mocksetId}/start/`);
        const data = response.data;

        setAttemptId(data.attempt_id);
        setAttemptNumber(data.attempt_number);
        setMocksetName(data.mockset_name);
        setIsAdaptive(Boolean(data.is_adaptive));
        setDurationSeconds(data.duration);
        setTimeRemaining(data.time_remaining_seconds);
        setQuestions(data.questions);
        setCurrentIndex(0);

        const nextAnswers: Record<number, string> = {};
        for (const question of data.questions) {
          nextAnswers[question.question_id] = question.selected_answer ?? "";
        }
        setAnswers(nextAnswers);
      } catch (requestError: any) {
        if (requestError?.response?.status === 403) {
          setError("You are not allowed to start this mockset.");
        } else if (requestError?.response?.status === 400 || requestError?.response?.status === 409) {
          setError(requestError?.response?.data?.detail || "Unable to start attempt.");
        } else {
          setError("Unable to start attempt.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void initAttempt();
  }, [mocksetId]);

  useEffect(() => {
    if (!attemptId || hasSubmitted) {
      return;
    }

    const timerId = window.setInterval(() => {
      setTimeRemaining((previous) => (previous > 0 ? previous - 1 : 0));
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [attemptId, hasSubmitted]);

  const submitAttempt = async (autoSubmit: boolean) => {
    if (!attemptId) {
      return;
    }

    if (!autoSubmit) {
      const confirmed = window.confirm("Submit attempt now?");
      if (!confirmed) {
        return;
      }
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await api.post<SubmitResult>(`jee/attempts/${attemptId}/submit/`);
      setHasSubmitted(true);
      navigate(`/result/${attemptId}`, { state: { result: response.data } });
    } catch (requestError: any) {
      const statusCode = requestError?.response?.status;
      const result = requestError?.response?.data?.result;
      if (statusCode === 400 && result) {
        setHasSubmitted(true);
        navigate(`/result/${attemptId}`, { state: { result } });
      } else {
        setError("Unable to submit attempt.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!attemptId || hasSubmitted || isSubmitting) {
      return;
    }

    if (timeRemaining <= 0) {
      void submitAttempt(true);
    }
  }, [attemptId, hasSubmitted, isSubmitting, timeRemaining]);

  const saveAnswer = async (questionId: number, selectedAnswer: string) => {
    if (!attemptId || hasSubmitted) {
      return;
    }

    try {
      const response = await api.post(`jee/attempts/${attemptId}/answer/`, {
        question_id: questionId,
        selected_answer: selectedAnswer,
      });

      if (typeof response.data?.time_remaining_seconds === "number") {
        setTimeRemaining(response.data.time_remaining_seconds);
      }

      if (response.data?.auto_submitted) {
        setHasSubmitted(true);
        navigate(`/result/${attemptId}`, { state: { result: response.data.result } });
      }
    } catch (requestError: any) {
      const statusCode = requestError?.response?.status;
      if (statusCode === 400 && requestError?.response?.data?.result) {
        setHasSubmitted(true);
        navigate(`/result/${attemptId}`, {
          state: { result: requestError.response.data.result },
        });
      } else if (statusCode === 403) {
        setError("You are not allowed to save answers for this attempt.");
      } else {
        setError("Failed to save answer.");
      }
    }
  };

  const scheduleAnswerSave = (questionId: number, selectedAnswer: string) => {
    setAnswers((previous) => ({ ...previous, [questionId]: selectedAnswer }));

    const existingTimeoutId = saveTimeoutsRef.current[questionId];
    if (existingTimeoutId) {
      window.clearTimeout(existingTimeoutId);
    }

    saveTimeoutsRef.current[questionId] = window.setTimeout(() => {
      void saveAnswer(questionId, selectedAnswer);
    }, 300);
  };

  const currentQuestion = questions[currentIndex] ?? null;

  const formattedTimer = useMemo(() => {
    const minutes = Math.floor(timeRemaining / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (timeRemaining % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }, [timeRemaining]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-slate-700">Starting attempt...</p>
      </main>
    );
  }

  if (error && !currentQuestion) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  const options = Array.isArray(currentQuestion?.options)
    ? currentQuestion.options
    : [];

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mock Attempt</h1>
          <div className="mt-1 flex items-center gap-2">
            {isAdaptive ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Adaptive Practice
              </span>
            ) : null}
            {mocksetName ? <p className="text-sm text-slate-700">{mocksetName}</p> : null}
          </div>
          <p className="text-sm text-slate-600">
            Attempt #{attemptNumber ?? "-"} • Duration: {Math.floor(durationSeconds / 60)} minutes
          </p>
        </div>
        <div className="rounded-md bg-slate-900 px-4 py-2 text-lg font-semibold text-white">
          {formattedTimer}
        </div>
      </div>

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <div className="grid gap-6 md:grid-cols-[1fr_220px]">
        <section className="rounded-lg border p-6">
          {currentQuestion ? (
            <>
              <p className="text-sm text-slate-500">
                Question {currentIndex + 1} of {questions.length} • {currentQuestion.subject} •{" "}
                {currentQuestion.question_type}
              </p>
              <p className="mt-3 text-lg text-slate-900">{currentQuestion.question_text}</p>

              {currentQuestion.question_type === "MCQ" ? (
                <div className="mt-5 grid gap-2">
                  {options.map((option, index) => {
                    const value = String(option);
                    return (
                      <label key={`${currentQuestion.question_id}-${index}`} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`question-${currentQuestion.question_id}`}
                          checked={(answers[currentQuestion.question_id] ?? "") === value}
                          onChange={() => scheduleAnswerSave(currentQuestion.question_id, value)}
                          disabled={isSubmitting || hasSubmitted}
                        />
                        <span>{value}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5">
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-300 px-3 py-2"
                    value={answers[currentQuestion.question_id] ?? ""}
                    onChange={(event) =>
                      scheduleAnswerSave(currentQuestion.question_id, event.target.value)
                    }
                    disabled={isSubmitting || hasSubmitted}
                    placeholder="Enter numerical answer"
                  />
                </div>
              )}

              <div className="mt-8 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                  disabled={currentIndex === 0}
                  className="rounded-md border border-slate-300 px-4 py-2 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))
                  }
                  disabled={currentIndex === questions.length - 1}
                  className="rounded-md border border-slate-300 px-4 py-2 disabled:opacity-50"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => void submitAttempt(false)}
                  disabled={isSubmitting || hasSubmitted}
                  className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Submit Attempt"}
                </button>
              </div>
            </>
          ) : (
            <p className="text-slate-700">No questions available for this mockset.</p>
          )}
        </section>

        <aside className="rounded-lg border p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Question Nav
          </h2>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((question, index) => {
              const answered = Boolean((answers[question.question_id] ?? "").trim());
              const active = index === currentIndex;
              return (
                <button
                  key={question.question_id}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  className={`rounded-md border px-2 py-1 text-sm ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : answered
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-slate-300"
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </main>
  );
}

export default AttemptPage;
