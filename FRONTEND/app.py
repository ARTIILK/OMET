from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

MOCK_EXAMS = [
    {
        "id": "JEE-MAIN-001",
        "title": "JEE Main Mock - Full Syllabus",
        "duration": "3h 00m",
        "questions": 90,
        "status": "Published",
        "window": "Every Sunday, 9:00 AM",
    },
    {
        "id": "JEE-ADV-020",
        "title": "Advanced Practice - Physics & Maths",
        "duration": "2h 30m",
        "questions": 60,
        "status": "Draft",
        "window": "Weekend Slot",
    },
    {
        "id": "CHEM-010",
        "title": "Chemistry Rapid Revision",
        "duration": "1h 30m",
        "questions": 45,
        "status": "Published",
        "window": "Weekdays, 6:00 PM",
    },
]

TEACHER_TASKS = [
    "Review 12 pending question submissions.",
    "Publish the next mock test for Batch 11-A.",
    "Download last week's analytics report.",
]

SYSTEM_STATUS = {
    "live_sessions": 124,
    "active_schools": 18,
    "flagged_events": 2,
    "uptime": "99.98%",
}


@app.context_processor
def inject_nav():
    return {
        "nav_items": [
            {"label": "Home", "endpoint": "index"},
            {"label": "Students", "endpoint": "student"},
            {"label": "Teachers", "endpoint": "teacher"},
            {"label": "Admin", "endpoint": "admin"},
        ],
        "current_path": request.path,
    }


@app.get("/")
def index():
    return render_template(
        "index.html",
        title="Hostomock - Home",
        exams=MOCK_EXAMS,
        status=SYSTEM_STATUS,
    )


@app.get("/students")
def student():
    return render_template(
        "student.html",
        title="Hostomock - Students",
        exams=MOCK_EXAMS,
    )


@app.get("/teachers")
def teacher():
    return render_template(
        "teacher.html",
        title="Hostomock - Teachers",
        tasks=TEACHER_TASKS,
        exams=MOCK_EXAMS,
    )


@app.get("/admin")
def admin():
    return render_template(
        "admin.html",
        title="Hostomock - Admin",
        status=SYSTEM_STATUS,
    )


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.get("/api/exams")
def exams():
    return jsonify(MOCK_EXAMS)


@app.get("/api/overview")
def overview():
    return jsonify(
        {
            "status": SYSTEM_STATUS,
            "pending_tasks": len(TEACHER_TASKS),
            "exam_count": len(MOCK_EXAMS),
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3000, debug=True)
