"""
Siber Kalkan — Bilim Fuarı Siber Güvenlik Farkındalık Uygulaması (Flask Backend)
Doğrudan çalıştırmak için: python app.py
"""

from __future__ import annotations

import json
import os
import tempfile
import threading
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
SCENARIOS_PATH = DATA_DIR / "scenarios.json"
STATS_PATH = DATA_DIR / "stats.json"

VALID_CATEGORIES = ("email", "website", "password")
BADGE_NAMES = ("Siber Çaylak", "Dikkatli Kullanıcı", "Siber Dedektif")
CATEGORY_SHORT_LABELS = {
    "email": "E-posta",
    "website": "Sahte Site",
    "password": "Parola",
}

app = Flask(__name__)
stats_lock = threading.Lock()


def load_scenarios() -> list[dict[str, Any]]:
    """data/scenarios.json dosyasındaki tüm senaryoları yükler."""
    with SCENARIOS_PATH.open("r", encoding="utf-8") as f:
        scenarios = json.load(f)
    if not isinstance(scenarios, list):
        raise ValueError("scenarios.json bir liste olmalıdır.")
    return scenarios


def _build_default_stats(scenarios: list[dict[str, Any]]) -> dict[str, Any]:
    """Varsayılan data/stats.json yapısını senaryo listesine göre oluşturur."""
    return {
        "total_participants": 0,
        "total_score_sum": 0.0,
        "average_score": 0.0,
        "badges": {badge: 0 for badge in BADGE_NAMES},
        "scenario_stats": {
            str(item["id"]): {
                "attempts": 0,
                "mistakes": 0,
                "title": str(item.get("title", "")),
                "category": str(item.get("category", "")),
            }
            for item in scenarios
        },
    }


def _normalize_stats(
    raw_data: dict[str, Any], scenarios: list[dict[str, Any]]
) -> dict[str, Any]:
    """Eski veya eksik stats.json verilerini yeni şemaya güvenli biçimde uyarlar."""
    total_participants = max(0, int(raw_data.get("total_participants", 0)))
    average_score = max(0.0, float(raw_data.get("average_score", 0.0)))
    total_score_sum = max(
        0.0,
        float(raw_data.get("total_score_sum", total_participants * average_score)),
    )

    raw_badges = raw_data.get("badges", {})
    if not isinstance(raw_badges, dict):
        raw_badges = {}
    badges = {
        badge: max(0, int(raw_badges.get(badge, 0))) for badge in BADGE_NAMES
    }

    raw_scenario_stats = raw_data.get("scenario_stats", {})
    if not isinstance(raw_scenario_stats, dict):
        raw_scenario_stats = {}

    scenario_stats: dict[str, dict[str, Any]] = {}
    for item in scenarios:
        key = str(item["id"])
        existing = raw_scenario_stats.get(key, {})
        if not isinstance(existing, dict):
            existing = {}
        attempts = max(0, int(existing.get("attempts", 0)))
        mistakes = min(attempts, max(0, int(existing.get("mistakes", 0))))
        scenario_stats[key] = {
            "attempts": attempts,
            "mistakes": mistakes,
            "title": str(item.get("title", existing.get("title", ""))),
            "category": str(item.get("category", existing.get("category", ""))),
        }

    return {
        "total_participants": total_participants,
        "total_score_sum": total_score_sum,
        "average_score": round(average_score, 2),
        "badges": badges,
        "scenario_stats": scenario_stats,
    }


def ensure_stats_file() -> dict[str, Any]:
    """data/stats.json yoksa veya eksik alanlıysa güncel şemayla oluşturur."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    try:
        scenarios = load_scenarios()
    except (OSError, ValueError, json.JSONDecodeError):
        scenarios = []

    default_stats = _build_default_stats(scenarios)

    if not STATS_PATH.exists():
        _write_json_atomic(STATS_PATH, default_stats)
        return default_stats

    try:
        with STATS_PATH.open("r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            raise ValueError("Geçersiz istatistik biçimi")
        normalized = _normalize_stats(data, scenarios)
        # Eksik anahtarlar (badges / scenario_stats) eklendiyse diske yaz
        if data != normalized:
            _write_json_atomic(STATS_PATH, normalized)
        return normalized
    except (OSError, ValueError, TypeError, json.JSONDecodeError):
        _write_json_atomic(STATS_PATH, default_stats)
        return default_stats


def _write_json_atomic(target_path: Path, payload: dict[str, Any]) -> None:
    """Dosya bozulmasını önlemek için geçici dosyaya yazıp atomik olarak değiştirir."""
    target_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=str(target_path.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            json.dump(payload, tmp_file, ensure_ascii=False, indent=2)
        os.replace(tmp_name, target_path)
    except Exception:
        if os.path.exists(tmp_name):
            os.remove(tmp_name)
        raise


def calculate_awareness_level(score: int) -> str:
    """100 üzerinden puana göre farkındalık seviyesini döndürür."""
    if score <= 49:
        return "Siber Çaylak"
    if score <= 79:
        return "Dikkatli Kullanıcı"
    return "Siber Dedektif"


@app.route("/", methods=["GET"])
def index():
    """Ana sayfa şablonunu döndürür."""
    return render_template("index.html")


@app.route("/dashboard", methods=["GET"])
def dashboard():
    """İkinci ekran tam ekran (F11) canlı fuar istatistik panosunu döndürür."""
    return render_template("dashboard.html")


@app.route("/api/scenarios", methods=["GET"])
def get_scenarios():
    """
    Tüm senaryoları cevap anahtarı (is_safe ve explanation) olmadan döndürür.
    Böylece tarayıcı konsolundan doğru cevaplara önceden erişilemez.
    """
    try:
        scenarios = load_scenarios()
    except (OSError, ValueError, json.JSONDecodeError):
        return jsonify({"error": "Senaryo verisi yüklenemedi."}), 500

    public_scenarios = [
        {
            "id": item["id"],
            "category": item["category"],
            "title": item["title"],
            "content": item["content"],
            "clue": item["clue"],
        }
        for item in scenarios
    ]
    return jsonify(public_scenarios), 200


@app.route("/api/check", methods=["POST"])
def check_answer():
    """
    Öğrencinin bir senaryo için verdiği kararı doğrular ve
    ilgili senaryonun deneme / hata istatistiklerini data/stats.json'a kaydeder.
    Beklenen JSON: {"scenario_id": 1, "user_choice": false}
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Geçerli bir JSON gövdesi gönderilmelidir."}), 400

    scenario_id = payload.get("scenario_id")
    user_choice = payload.get("user_choice")
    timed_out = payload.get("timed_out", False)

    # Python'da bool aynı zamanda int alt sınıfı olduğu için ayrıca kontrol edilir
    if not isinstance(scenario_id, int) or isinstance(scenario_id, bool):
        return jsonify({"error": "'scenario_id' tam sayı olmalıdır."}), 400
    if not isinstance(user_choice, bool):
        return jsonify({"error": "'user_choice' boolean (true/false) olmalıdır."}), 400
    if not isinstance(timed_out, bool):
        return jsonify({"error": "'timed_out' boolean olmalıdır."}), 400

    try:
        scenarios = load_scenarios()
    except (OSError, ValueError, json.JSONDecodeError):
        return jsonify({"error": "Senaryo verisi yüklenemedi."}), 500

    scenario = next((item for item in scenarios if item.get("id") == scenario_id), None)
    if scenario is None:
        return jsonify({"error": "Belirtilen senaryo bulunamadı."}), 404

    is_correct = False if timed_out else (user_choice is bool(scenario["is_safe"]))

    # Senaryo bazlı attempts / mistakes istatistiğini güncelle
    with stats_lock:
        stats = ensure_stats_file()
        key = str(scenario_id)
        entry = stats["scenario_stats"].get(
            key,
            {
                "attempts": 0,
                "mistakes": 0,
                "title": str(scenario.get("title", "")),
                "category": str(scenario.get("category", "")),
            },
        )
        entry["attempts"] = int(entry.get("attempts", 0)) + 1
        if not is_correct:
            entry["mistakes"] = int(entry.get("mistakes", 0)) + 1
        entry["title"] = str(scenario.get("title", entry.get("title", "")))
        entry["category"] = str(scenario.get("category", entry.get("category", "")))
        stats["scenario_stats"][key] = entry
        _write_json_atomic(STATS_PATH, stats)

    return (
        jsonify(
            {
                "scenario_id": scenario_id,
                "is_correct": is_correct,
                "correct_answer": bool(scenario["is_safe"]),
                "clue": scenario["clue"],
                "explanation": scenario["explanation"],
            }
        ),
        200,
    )


@app.route("/api/complete", methods=["POST"])
def complete_quiz():
    """
    Test sonunda kategori bazlı doğruları alır, 100 üzerinden puanı ve
    farkındalık seviyesini hesaplar, ardından data/stats.json dosyasını
    (katılımcı, ortalama ve rozet dağılımı dahil) günceller.
    """
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Geçerli bir JSON gövdesi gönderilmelidir."}), 400

    raw_scores = payload.get("category_scores", payload)
    if not isinstance(raw_scores, dict):
        return jsonify({"error": "Kategori puanları nesne biçiminde olmalıdır."}), 400

    try:
        scenarios = load_scenarios()
    except (OSError, ValueError, json.JSONDecodeError):
        return jsonify({"error": "Senaryo verisi yüklenemedi."}), 500

    category_totals = {
        cat: sum(1 for item in scenarios if item.get("category") == cat)
        for cat in VALID_CATEGORIES
    }
    total_questions = sum(category_totals.values())
    if total_questions == 0:
        return jsonify({"error": "Değerlendirilecek senaryo bulunamadı."}), 500

    validated_scores: dict[str, int] = {}
    for category in VALID_CATEGORIES:
        value = raw_scores.get(category, 0)
        if not isinstance(value, int) or isinstance(value, bool):
            return (
                jsonify({"error": f"'{category}' doğru sayısı tam sayı olmalıdır."}),
                400,
            )
        if value < 0 or value > category_totals[category]:
            return (
                jsonify(
                    {
                        "error": (
                            f"'{category}' doğru sayısı 0 ile "
                            f"{category_totals[category]} arasında olmalıdır."
                        )
                    }
                ),
                400,
            )
        validated_scores[category] = value

    total_correct = sum(validated_scores.values())
    score = round((total_correct / total_questions) * 100)
    awareness_level = calculate_awareness_level(score)

    category_results = {
        cat: {
            "correct": validated_scores[cat],
            "total": category_totals[cat],
            "percentage": (
                round((validated_scores[cat] / category_totals[cat]) * 100)
                if category_totals[cat] > 0
                else 0
            ),
        }
        for cat in VALID_CATEGORIES
    }

    with stats_lock:
        stats = ensure_stats_file()
        new_participants = stats["total_participants"] + 1
        new_score_sum = stats["total_score_sum"] + score
        new_average = round(new_score_sum / new_participants, 2)

        stats["total_participants"] = new_participants
        stats["total_score_sum"] = new_score_sum
        stats["average_score"] = new_average
        stats["badges"][awareness_level] = int(stats["badges"].get(awareness_level, 0)) + 1

        _write_json_atomic(STATS_PATH, stats)

    return (
        jsonify(
            {
                "total_correct": total_correct,
                "total_questions": total_questions,
                "score": score,
                "awareness_level": awareness_level,
                "category_results": category_results,
                "stats": {
                    "total_participants": stats["total_participants"],
                    "average_score": stats["average_score"],
                },
            }
        ),
        200,
    )


@app.route("/api/stats", methods=["GET"])
def get_stats():
    """Karşılama ekranı için temel bilim fuarı stant istatistiklerini döndürür."""
    with stats_lock:
        stats = ensure_stats_file()

    return (
        jsonify(
            {
                "total_participants": stats["total_participants"],
                "average_score": stats["average_score"],
            }
        ),
        200,
    )


@app.route("/api/dashboard-stats", methods=["GET"])
def get_dashboard_stats():
    """
    İkinci ekran Canlı Fuar İstatistik Panosu için toplam katılımcı,
    genel ortalama puan, rozet dağılımı ve en çok düşülen ilk 3 tuzağı döndürür.
    """
    with stats_lock:
        stats = ensure_stats_file()

    traps: list[dict[str, Any]] = []
    for scenario_id_str, item in stats.get("scenario_stats", {}).items():
        attempts = int(item.get("attempts", 0))
        mistakes = int(item.get("mistakes", 0))
        if attempts <= 0:
            continue
        mistake_rate = round((mistakes / attempts) * 100, 1)
        category = str(item.get("category", ""))
        traps.append(
            {
                "scenario_id": int(scenario_id_str) if scenario_id_str.isdigit() else scenario_id_str,
                "title": str(item.get("title", "")),
                "category": category,
                "category_label": CATEGORY_SHORT_LABELS.get(category, category),
                "attempts": attempts,
                "mistakes": mistakes,
                "mistake_rate": mistake_rate,
            }
        )

    traps.sort(
        key=lambda t: (-t["mistake_rate"], -t["mistakes"], -t["attempts"], str(t["scenario_id"]))
    )
    top_traps = traps[:3]

    total_participants = int(stats.get("total_participants", 0))
    has_data = total_participants > 0 or len(top_traps) > 0

    return (
        jsonify(
            {
                "total_participants": total_participants,
                "average_score": float(stats.get("average_score", 0.0)),
                "badges": {
                    "Siber Dedektif": int(stats["badges"].get("Siber Dedektif", 0)),
                    "Dikkatli Kullanıcı": int(stats["badges"].get("Dikkatli Kullanıcı", 0)),
                    "Siber Çaylak": int(stats["badges"].get("Siber Çaylak", 0)),
                },
                "top_traps": top_traps,
                "has_data": has_data,
            }
        ),
        200,
    )


# Uygulama başlatıldığında data/stats.json dosyasının hazır olduğundan emin olunur
ensure_stats_file()

if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "5000"))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host=host, port=port, debug=debug_mode)
