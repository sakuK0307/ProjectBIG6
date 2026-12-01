from flask import Flask, request, render_template

app=Flask(__name__)

# HOME画面
@app.route("/")
def home():
    return render_template("index.html")


# LIST画面
@app.route("/list")
def list_page():
    return render_template("list.html")


# CHECK画面
@app.route("/check")
def check_page():
    return render_template("check.html")

@app.route("/hello")
def get_hello():
    """疎通確認用API"""
    return "hello!"

@app.route("/api/courses", methods=["GET"])
def get_courses():
    """"""
    return """
{
  "timetableYear": 2026,
  "rules": {
    "requirements": {
      "advanced": {
        "PC": [10, 20, 8, 12, 21, 14, 9, 15, 104],
        "DE": [],
        "HM": [],
        "NS": []
      },
      "general": {
        "PC": [10, 20, 8, 12, 10, 16, 9, 20, 104],
        "DE": [],
        "HM": [],
        "NS": []
      }
    },
    "notCounted": [],
    "judgments": {}
  },
  "courses": [
    {
      "id": "r6",
      "name": "英語コミュニケーションⅠ",
      "dept": "総合基礎部門",
      "group": "",
      "kind": "選必",
      "credits": 1,
      "terms": ["1前"],
      "prog": {
        "PC": "",
        "DE": "",
        "HM": "",
        "NS": ""
      },
      "req": ["総選", "総計"],
      "hidden": false,
      "courseType": "both",
      "dsai": false,
      "offers": []
    }
  ]
}""", 500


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