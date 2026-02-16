import { FormEvent, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type QuestionType = "MCQ" | "NUM";

type Question = {
  id: number;
  subject: string;
  question_type: QuestionType;
  question_text: string;
  options: unknown;
  correct_answer: string;
  marks: number;
  negative_marks: number;
  created_at: string;
  updated_at: string;
};

const SUBJECT_CODES = ["PHY", "CHEM", "MATH"];

function QuestionManagerPage() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";

  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [subjectCode, setSubjectCode] = useState("PHY");
  const [questionType, setQuestionType] = useState<QuestionType>("MCQ");
  const [questionText, setQuestionText] = useState("");
  const [optionsText, setOptionsText] = useState("A, B, C, D");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [marks, setMarks] = useState("4");
  const [negativeMarks, setNegativeMarks] = useState("1");
  const [submitting, setSubmitting] = useState(false);

  const pageTitle = useMemo(() => {
    if (isAdmin) {
      return "Question Management (Admin)";
    }
    return "Question Management (Staff)";
  }, [isAdmin]);

  const resetForm = () => {
    setEditingId(null);
    setSubjectCode("PHY");
    setQuestionType("MCQ");
    setQuestionText("");
    setOptionsText("A, B, C, D");
    setCorrectAnswer("");
    setMarks("4");
    setNegativeMarks("1");
  };

  const formatOptions = (value: unknown) => {
    if (Array.isArray(value)) {
      return value.join(", ");
    }
    if (value === null || value === undefined) {
      return "";
    }
    return String(value);
  };

  const fetchQuestions = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await api.get<Question[]>("jee/questions/");
      setQuestions(response.data);
    } catch (requestError: any) {
      if (requestError?.response?.status === 403) {
        setError("You are not allowed to access this page.");
      } else {
        setError("Failed to load questions.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchQuestions();
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isStudent) {
    return <Navigate to="/dashboard" replace />;
  }

  const parseOptions = () => {
    if (questionType === "NUM") {
      return null;
    }

    const parsed = optionsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (parsed.length === 0) {
      throw new Error("MCQ requires at least one option.");
    }

    return parsed;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const payload: Record<string, unknown> = {
        question_type: questionType,
        question_text: questionText,
        options: parseOptions(),
        correct_answer: correctAnswer,
        marks: Number(marks),
        negative_marks: Number(negativeMarks),
      };

      if (isAdmin) {
        payload.subject_code = subjectCode;
      }

      if (editingId) {
        await api.patch(`jee/questions/${editingId}/`, payload);
      } else {
        await api.post("jee/questions/", payload);
      }

      resetForm();
      await fetchQuestions();
    } catch (requestError: any) {
      if (requestError instanceof Error) {
        setError(requestError.message);
      } else if (requestError?.response?.status === 403) {
        setError("Operation not allowed for your role.");
      } else {
        const detail = requestError?.response?.data;
        if (detail?.detail) {
          setError(String(detail.detail));
        } else {
          setError("Unable to save question.");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (question: Question) => {
    setEditingId(question.id);
    setSubjectCode(question.subject);
    setQuestionType(question.question_type);
    setQuestionText(question.question_text);
    setOptionsText(formatOptions(question.options));
    setCorrectAnswer(question.correct_answer);
    setMarks(String(question.marks));
    setNegativeMarks(String(question.negative_marks));
  };

  const handleDelete = async (id: number) => {
    setError("");
    try {
      await api.delete(`jee/questions/${id}/`);
      await fetchQuestions();
    } catch (requestError: any) {
      if (requestError?.response?.status === 403) {
        setError("You are not allowed to delete this question.");
      } else {
        setError("Failed to delete question.");
      }
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="text-3xl font-bold">{pageTitle}</h1>
      <p className="mt-3 text-slate-700">
        {isAdmin
          ? "Admin can manage questions for all subjects."
          : "Your subject is fixed by admin assignment."}
      </p>

      <form className="mt-8 grid gap-3 rounded-lg border p-4" onSubmit={handleSubmit}>
        <h2 className="text-xl font-semibold">
          {editingId ? "Edit Question" : "Create Question"}
        </h2>

        {isAdmin ? (
          <select
            className="rounded-md border border-slate-300 px-3 py-2"
            value={subjectCode}
            onChange={(event) => setSubjectCode(event.target.value)}
          >
            {SUBJECT_CODES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-slate-600">Subject is auto-fixed by your assignment.</p>
        )}

        <select
          className="rounded-md border border-slate-300 px-3 py-2"
          value={questionType}
          onChange={(event) => setQuestionType(event.target.value as QuestionType)}
        >
          <option value="MCQ">MCQ</option>
          <option value="NUM">NUM</option>
        </select>

        <textarea
          className="rounded-md border border-slate-300 px-3 py-2"
          rows={4}
          placeholder="Question text"
          value={questionText}
          onChange={(event) => setQuestionText(event.target.value)}
          required
        />

        {questionType === "MCQ" ? (
          <input
            className="rounded-md border border-slate-300 px-3 py-2"
            placeholder="Options separated by commas"
            value={optionsText}
            onChange={(event) => setOptionsText(event.target.value)}
            required
          />
        ) : null}

        <input
          className="rounded-md border border-slate-300 px-3 py-2"
          placeholder="Correct answer"
          value={correctAnswer}
          onChange={(event) => setCorrectAnswer(event.target.value)}
          required
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="number"
            step="0.01"
            className="rounded-md border border-slate-300 px-3 py-2"
            placeholder="Marks"
            value={marks}
            onChange={(event) => setMarks(event.target.value)}
          />
          <input
            type="number"
            step="0.01"
            className="rounded-md border border-slate-300 px-3 py-2"
            placeholder="Negative marks"
            value={negativeMarks}
            onChange={(event) => setNegativeMarks(event.target.value)}
          />
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
          >
            {submitting ? "Saving..." : editingId ? "Update" : "Create"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-slate-300 px-4 py-2"
            >
              Cancel Edit
            </button>
          ) : null}
        </div>
      </form>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Questions</h2>
        {isLoading ? <p className="mt-3 text-slate-600">Loading...</p> : null}

        {!isLoading && questions.length === 0 ? (
          <p className="mt-3 text-slate-600">No questions found.</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {questions.map((question) => (
              <article key={question.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-slate-600">
                    #{question.id} • {question.subject} • {question.question_type}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(question)}
                      className="rounded-md border border-slate-300 px-3 py-1 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(question.id)}
                      className="rounded-md bg-red-600 px-3 py-1 text-sm text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-slate-800">{question.question_text}</p>
                <p className="mt-2 text-sm text-slate-600">
                  Marks: {question.marks} | Negative: {question.negative_marks}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default QuestionManagerPage;
