import json
from pathlib import Path

from flask import Flask, jsonify, request

app=Flask(__name__)

@app.route("/hello")
def get_hello():
    """疎通確認用API"""
    return "hello!"

@app.route("/api/courses", methods=["GET"])
def get_courses():
    catalog_path = Path(__file__).resolve().parent / "scripts" / "data" / "course.json"
    with catalog_path.open(encoding="utf-8") as source:
        catalog = json.load(source)

    return jsonify(
        timetableYear=catalog["timetableYear"],
        rules=catalog["rules"],
        courses=catalog["courses"],
    )


@app.route("/api/plan", methods=["GET"])
def get_plan():
    return """
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        {
          "term": "1前",
          "score": 85
        }
      ]
    },
    "r7": {
      "attempts": [
        {
          "term": "1後",
          "score": 45
        },
        {
          "term": "2後",
          "score": null
        }
      ],
      "code": "641201"
    }
  }
}
""",500


@app.route("/api/plan", methods=["PUT"])
def update_plan():
    data=request.json()
    return """
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        {
          "term": "1前",
          "score": 85
        }
      ]
    },
    "r7": {
      "attempts": [
        {
          "term": "1後",
          "score": 45
        },
        {
          "term": "2後",
          "score": null
        }
      ],
      "code": "641201"
    }
  }
}"""

if(__name__=="__main__"):
    # ローカルホスト 5000ポートで実行
    app.run(debug=True,host="localhost",port=5000)
