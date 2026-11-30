// 科目データ（科目・開講クラス・判定の決まりごと）。ダブルクリックでも読めるように JSON を JS の変数に入れている。
window.COURSE_DATA = {
 "timetableYear": 2026,
 "rules": {
  "requirements": {
   "advanced": {
    "PC": [10, 20, 8, 12, 21, 14, 9, 15, 104],
    "DE": [10, 20, 8, 12, 21, 14, 9, 15, 104],
    "HM": [10, 20, 8, 12, 21, 14, 9, 15, 104],
    "NS": [10, 20, 8, 12, 21, 14, 9, 15, 104]
   },
   "general": {
    "PC": [10, 20, 8, 12, 10, 16, 9, 20, 104],
    "DE": [10, 20, 8, 12, 10, 16, 9, 20, 104],
    "HM": [10, 20, 8, 12, 10, 16, 9, 20, 104],
    "NS": [10, 20, 8, 12, 10, 16, 9, 20, 104]
   }
  },
  "notCounted": [
   {
    "entrance": [2023],
    "courseType": "advanced",
    "name": "情報技術の応用と職業"
   }
  ],
  "judgments": {
   "advance": {
    "upto": "2後",
    "infoBasic": 3,
    "units": 62
   },
   "seminar": {
    "upto": "3前",
    "units": 85,
    "thesisBlockedFrom": 2024
   },
   "thesis": {
    "upto": "3後",
    "maxRemaining": 10
   },
   "dsai": {
    "courses": 7
   }
  }
 },
 "courses": [
  {
   "id": "r6",
   "dept": "総合基礎部門",
   "group": "",
   "name": "英語コミュニケーションⅠ",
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
   "dsai": false,
   "offers": [
    {
     "code": "641101",
     "label": "A：英語コミュニケーションⅠ①",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-413",
     "teacher": "松本(望)",
     "note": null
    },
    {
     "code": "641102",
     "label": "A：英語コミュニケーションⅠ②",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(寺西)",
     "note": null
    },
    {
     "code": "641103",
     "label": "A：英語コミュニケーションⅠ③",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "12-402",
     "teacher": "(安藤)",
     "note": null
    },
    {
     "code": "641104",
     "label": "A：英語コミュニケーションⅠ④",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "松村",
     "note": null
    },
    {
     "code": "641105",
     "label": "B：英語コミュニケーションⅠ①",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-402",
     "teacher": "(松林)",
     "note": null
    },
    {
     "code": "641106",
     "label": "B：英語コミュニケーションⅠ②",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(寺西)",
     "note": null
    },
    {
     "code": "641107",
     "label": "B：英語コミュニケーションⅠ③",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｓ-405",
     "teacher": "（萩）",
     "note": null
    },
    {
     "code": "641108",
     "label": "B：英語コミュニケーションⅠ④",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-403",
     "teacher": "(尾野)",
     "note": null
    },
    {
     "code": "641191",
     "label": "英語コミュニケーションⅠ（再）",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "T-607",
     "teacher": "（尾関）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r7",
   "dept": "総合基礎部門",
   "group": "",
   "name": "英語コミュニケーションⅡ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641501",
     "label": "A：英語コミュニケーションⅡ①",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R4-102",
     "teacher": "松本(望)",
     "note": null
    },
    {
     "code": "641502",
     "label": "A：英語コミュニケーションⅡ②",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(寺西)",
     "note": null
    },
    {
     "code": "641503",
     "label": "A：英語コミュニケーションⅡ③",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "12-402",
     "teacher": "(安藤)",
     "note": null
    },
    {
     "code": "641504",
     "label": "A：英語コミュニケーションⅡ④",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "松村",
     "note": null
    },
    {
     "code": "641505",
     "label": "B：英語コミュニケーションⅡ①",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-402",
     "teacher": "（松林）",
     "note": null
    },
    {
     "code": "641506",
     "label": "B：英語コミュニケーションⅡ②",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(寺西)",
     "note": null
    },
    {
     "code": "641507",
     "label": "B：英語コミュニケーションⅡ③",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "S-405",
     "teacher": "(萩)",
     "note": null
    },
    {
     "code": "641508",
     "label": "B：英語コミュニケーションⅡ④",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-403",
     "teacher": "(尾野)",
     "note": null
    },
    {
     "code": "641591",
     "label": "英語コミュニケーションⅡ（再）",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "T-707",
     "teacher": "（尾関）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r8",
   "dept": "総合基礎部門",
   "group": "",
   "name": "英語コミュニケーションⅢ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642101",
     "label": "A：英語コミュニケーションⅢ①",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-404",
     "teacher": "中村",
     "note": null
    },
    {
     "code": "642102",
     "label": "A：英語コミュニケーションⅢ②",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-303",
     "teacher": "榎本",
     "note": null
    },
    {
     "code": "642103",
     "label": "A：英語コミュニケーションⅢ③",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "642104",
     "label": "A：英語コミュニケーションⅢ④",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "(平野(尚))",
     "note": null
    },
    {
     "code": "642105",
     "label": "B：英語コミュニケーションⅢ①",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "642106",
     "label": "B：英語コミュニケーションⅢ②",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "S-406",
     "teacher": "(久米)",
     "note": null
    },
    {
     "code": "642107",
     "label": "B：英語コミュニケーションⅢ③",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "松村",
     "note": null
    },
    {
     "code": "642108",
     "label": "B：英語コミュニケーションⅢ④",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "(平野(尚))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r9",
   "dept": "総合基礎部門",
   "group": "",
   "name": "英語コミュニケーションⅣ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642501",
     "label": "A：英語コミュニケーションⅣ①",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-404",
     "teacher": "中村",
     "note": null
    },
    {
     "code": "642502",
     "label": "A：英語コミュニケーションⅣ②",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-303",
     "teacher": "榎本",
     "note": null
    },
    {
     "code": "642503",
     "label": "A：英語コミュニケーションⅣ③",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "642504",
     "label": "A：英語コミュニケーションⅣ④",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "(平野(尚))",
     "note": null
    },
    {
     "code": "642505",
     "label": "B：英語コミュニケーションⅣ①",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "642506",
     "label": "B：英語コミュニケーションⅣ②",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "S-406",
     "teacher": "(久米)",
     "note": null
    },
    {
     "code": "642507",
     "label": "B：英語コミュニケーションⅣ③",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "松村",
     "note": null
    },
    {
     "code": "642508",
     "label": "B：英語コミュニケーションⅣ④",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "(平野(尚))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r10",
   "dept": "総合基礎部門",
   "group": "",
   "name": "プラクティカル・イングリッシュⅠ",
   "kind": "選必",
   "credits": 1,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643101",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-516",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643102",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-508",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643103",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-516",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643104",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-508",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643105",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-502",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643106",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "(M.Marshall)",
     "note": null
    },
    {
     "code": "643107",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-502",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643108",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "(M.Marshall)",
     "note": null
    },
    {
     "code": "643109",
     "label": "プラクティカルイングリッシュI",
     "sem": "前期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-603",
     "teacher": "(R.Harris)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r11",
   "dept": "総合基礎部門",
   "group": "",
   "name": "プラクティカル・イングリッシュⅡ",
   "kind": "選必",
   "credits": 1,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643501",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-516",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643502",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-403",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643503",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-516",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643504",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-403",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643505",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-502",
     "teacher": "(C.G.Wood)",
     "note": null
    },
    {
     "code": "643506",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "(M.Marshall)",
     "note": null
    },
    {
     "code": "643507",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-502",
     "teacher": "(G.VanHorn)",
     "note": null
    },
    {
     "code": "643508",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "(M.Marshall)",
     "note": null
    },
    {
     "code": "643509",
     "label": "プラクティカルイングリッシュII",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-603",
     "teacher": "(R.Harris)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r12",
   "dept": "総合基礎部門",
   "group": "",
   "name": "ドイツ語Ⅰ",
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
   "dsai": false,
   "offers": [
    {
     "code": "641121",
     "label": "A：ドイツ語Ⅰ①",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "長澤",
     "note": null
    },
    {
     "code": "641122",
     "label": "B：ドイツ語Ⅰ②",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-402",
     "teacher": "山本(恵)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r13",
   "dept": "総合基礎部門",
   "group": "",
   "name": "ドイツ語Ⅱ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641521",
     "label": "A：ドイツ語Ⅱ①",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-221",
     "teacher": "長澤",
     "note": null
    },
    {
     "code": "641522",
     "label": "B：ドイツ語Ⅱ②",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R4-103",
     "teacher": "山本(恵)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r14",
   "dept": "総合基礎部門",
   "group": "",
   "name": "ドイツ語Ⅲ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642121",
     "label": "A：ドイツ語Ⅲ①",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R4-102",
     "teacher": "山本(恵)",
     "note": null
    },
    {
     "code": "642122",
     "label": "B：ドイツ語Ⅲ②",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-702",
     "teacher": "(村元)",
     "note": null
    },
    {
     "code": "642191",
     "label": "ドイツ語Ⅲ(再)",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-603",
     "teacher": "長澤",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r15",
   "dept": "総合基礎部門",
   "group": "",
   "name": "ドイツ語Ⅳ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642521",
     "label": "A：ドイツ語Ⅳ①",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R4-102",
     "teacher": "山本(恵)",
     "note": null
    },
    {
     "code": "642522",
     "label": "B：ドイツ語Ⅳ②",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-702",
     "teacher": "(村元)",
     "note": null
    },
    {
     "code": "642591",
     "label": "ドイツ語Ⅳ(再)",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-603",
     "teacher": "長澤",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r16",
   "dept": "総合基礎部門",
   "group": "",
   "name": "フランス語Ⅰ",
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
   "dsai": false,
   "offers": [
    {
     "code": "641123",
     "label": "AB：フランス語Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "E-403",
     "teacher": "(山口(憲))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r17",
   "dept": "総合基礎部門",
   "group": "",
   "name": "フランス語Ⅱ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641523",
     "label": "AB：フランス語Ⅱ",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "E-403",
     "teacher": "(山口(憲))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r18",
   "dept": "総合基礎部門",
   "group": "",
   "name": "フランス語Ⅲ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642123",
     "label": "AB：フランス語Ⅲ",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-403",
     "teacher": "(河脇)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r19",
   "dept": "総合基礎部門",
   "group": "",
   "name": "フランス語Ⅳ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642523",
     "label": "AB：フランス語Ⅳ",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-403",
     "teacher": "(河脇)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r20",
   "dept": "総合基礎部門",
   "group": "",
   "name": "中国語Ⅰ",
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
   "dsai": false,
   "offers": [
    {
     "code": "641125",
     "label": "AB：中国語Ⅰ②",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-103",
     "teacher": "(龍神)",
     "note": null
    },
    {
     "code": "641124",
     "label": "A：中国語Ⅰ①",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-403",
     "teacher": "(秋元)",
     "note": null
    },
    {
     "code": "641126",
     "label": "B：中国語Ⅰ③",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-106",
     "teacher": "(武田)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r21",
   "dept": "総合基礎部門",
   "group": "",
   "name": "中国語Ⅱ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641525",
     "label": "AB：中国語Ⅱ②",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-306",
     "teacher": "(龍神)",
     "note": null
    },
    {
     "code": "641524",
     "label": "A：中国語Ⅱ①",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-403",
     "teacher": "(秋元)",
     "note": null
    },
    {
     "code": "641526",
     "label": "B：中国語Ⅱ③",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-206",
     "teacher": "(武田)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r22",
   "dept": "総合基礎部門",
   "group": "",
   "name": "中国語Ⅲ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642125",
     "label": "AB：中国語Ⅲ②",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(寺澤)",
     "note": null
    },
    {
     "code": "642124",
     "label": "A：中国語Ⅲ①",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-506",
     "teacher": "(熊谷)",
     "note": null
    },
    {
     "code": "642126",
     "label": "B：中国語Ⅲ③",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-405",
     "teacher": "(何)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r23",
   "dept": "総合基礎部門",
   "group": "",
   "name": "中国語Ⅳ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642525",
     "label": "AB：中国語Ⅳ②",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(寺澤)",
     "note": null
    },
    {
     "code": "642524",
     "label": "A：中国語Ⅳ①",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-506",
     "teacher": "(熊谷)",
     "note": null
    },
    {
     "code": "642526",
     "label": "B：中国語Ⅳ③",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-405",
     "teacher": "(何)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r24",
   "dept": "総合基礎部門",
   "group": "",
   "name": "体育科学Ⅰ",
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
   "dsai": false,
   "offers": [
    {
     "code": "641131",
     "label": "体育科学Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-104 N-405 N-401 N-202 S-506",
     "teacher": "加藤(幸)・鈴木(茂)・遠藤・(内山)・(高山)",
     "note": "※初回4/15：ガイダンス"
    },
    {
     "code": "641192",
     "label": "体育科学Ⅰ(再)",
     "sem": "前期",
     "day": "木",
     "period": 6,
     "slots": [
      {
       "day": "木",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(内山)",
     "note": "※初回4/16：ガイダンス"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r25",
   "dept": "総合基礎部門",
   "group": "",
   "name": "体育科学Ⅱ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総選", "総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641531",
     "label": "体育科学Ⅱ",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-104 N-405 N-401 N-202 S-506",
     "teacher": "加藤(幸)・鈴木(茂)・遠藤・(内山)・(高山)",
     "note": "※初回9/23：ガイダンス"
    },
    {
     "code": "641592",
     "label": "体育科学Ⅱ(再)",
     "sem": "後期",
     "day": "木",
     "period": 6,
     "slots": [
      {
       "day": "木",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(内山)",
     "note": "※初回9/17：ガイダンス"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r26",
   "dept": "総合基礎部門",
   "group": "",
   "name": "体育科学Ⅲ",
   "kind": "選択",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642131",
     "label": "体育科学Ⅲ",
     "sem": "前期",
     "day": "木",
     "period": 5,
     "slots": [
      {
       "day": "木",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-307 N-303 S-401 N-406",
     "teacher": "(門間)・(永田)・(内田)・(高田)",
     "note": "※初回4/15：ガイダンス"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r27",
   "dept": "総合基礎部門",
   "group": "",
   "name": "体育科学Ⅳ",
   "kind": "選択",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642531",
     "label": "体育科学Ⅳ",
     "sem": "後期",
     "day": "木",
     "period": 5,
     "slots": [
      {
       "day": "木",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-307 N-303 S-401 N-406",
     "teacher": "(門間)・(永田)・(内田)・(高田)",
     "note": "※初回9/17：ガイダンス"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r28",
   "dept": "総合基礎部門",
   "group": "",
   "name": "人文科学基礎Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641141",
     "label": "人文科学基礎Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-106",
     "teacher": "(星)",
     "note": null
    },
    {
     "code": "641142",
     "label": "人文科学基礎Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(河津)",
     "note": null
    },
    {
     "code": "641193",
     "label": "人文科学基礎Ⅰ（再）",
     "sem": "前期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "N-202",
     "teacher": "(星)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r29",
   "dept": "総合基礎部門",
   "group": "",
   "name": "人文科学基礎Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641532",
     "label": "人文科学基礎Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-106",
     "teacher": "(星)",
     "note": null
    },
    {
     "code": "641533",
     "label": "人文科学基礎Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(河津)",
     "note": null
    },
    {
     "code": "641593",
     "label": "人文科学基礎Ⅱ（再）",
     "sem": "後期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "N-202",
     "teacher": "(星)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r30",
   "dept": "総合基礎部門",
   "group": "",
   "name": "社会科学基礎Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641143",
     "label": "社会科学基礎Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-323",
     "teacher": "(早坂)",
     "note": null
    },
    {
     "code": "641144",
     "label": "社会科学基礎Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "(齋藤(滋))",
     "note": null
    },
    {
     "code": "641145",
     "label": "社会科学基礎Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-204",
     "teacher": "(賀茂)",
     "note": null
    },
    {
     "code": "641194",
     "label": "社会科学基礎Ⅰ（再）",
     "sem": "前期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(齋藤(滋))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r31",
   "dept": "総合基礎部門",
   "group": "",
   "name": "社会科学基礎Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641534",
     "label": "社会科学基礎Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-103",
     "teacher": "(早坂)",
     "note": null
    },
    {
     "code": "641535",
     "label": "社会科学基礎Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-305",
     "teacher": "(齋藤(滋))",
     "note": null
    },
    {
     "code": "641536",
     "label": "社会科学基礎Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-204",
     "teacher": "(賀茂)",
     "note": null
    },
    {
     "code": "641594",
     "label": "社会科学基礎Ⅱ（再）",
     "sem": "後期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201",
     "teacher": "(齋藤(滋))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r32",
   "dept": "総合基礎部門",
   "group": "",
   "name": "アジア文化論Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642141",
     "label": "アジア文化論Ⅰ<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-305",
     "teacher": "(菅沼)",
     "note": null
    },
    {
     "code": "642142",
     "label": "アジア文化論Ⅰ<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-602",
     "teacher": "（齋藤(滋)）",
     "note": null
    },
    {
     "code": "642143",
     "label": "アジア文化論Ⅰ<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-105",
     "teacher": "大知",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r33",
   "dept": "総合基礎部門",
   "group": "",
   "name": "アジア文化論Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642541",
     "label": "アジア文化論Ⅱ<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "(菅沼)",
     "note": null
    },
    {
     "code": "642542",
     "label": "アジア文化論Ⅱ<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-203",
     "teacher": "(齋藤(滋))",
     "note": null
    },
    {
     "code": "642543",
     "label": "アジア文化論Ⅱ<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "大知",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r34",
   "dept": "総合基礎部門",
   "group": "",
   "name": "欧米文化論Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642144",
     "label": "欧米文化論Ⅰ<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-205",
     "teacher": "松本(望)",
     "note": null
    },
    {
     "code": "642145",
     "label": "欧米文化論Ⅰ<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-202",
     "teacher": "（小野）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r35",
   "dept": "総合基礎部門",
   "group": "",
   "name": "欧米文化論Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642544",
     "label": "欧米文化論Ⅱ<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-202",
     "teacher": "長澤",
     "note": null
    },
    {
     "code": "642545",
     "label": "欧米文化論Ⅱ<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(小野)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r36",
   "dept": "総合基礎部門",
   "group": "",
   "name": "国際関係論",
   "kind": "選択",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643541",
     "label": "国際関係論<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-307",
     "teacher": "森口",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r37",
   "dept": "総合基礎部門",
   "group": "",
   "name": "文学",
   "kind": "選択",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643542",
     "label": "文学<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-303",
     "teacher": "(松浦(由))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r38",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本国憲法",
   "kind": "選択",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643543",
     "label": "日本国憲法<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(日比)",
     "note": null
    },
    {
     "code": "643544",
     "label": "日本国憲法<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "(川中)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r39",
   "dept": "総合基礎部門",
   "group": "",
   "name": "国際経済論",
   "kind": "選択",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643141",
     "label": "国際経済論<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-206",
     "teacher": "名和",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r40",
   "dept": "総合基礎部門",
   "group": "",
   "name": "心理学",
   "kind": "選択",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643142",
     "label": "心理学<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-404",
     "teacher": "(吉本)",
     "note": null
    },
    {
     "code": "643143",
     "label": "心理学<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "(岡田)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r41",
   "dept": "総合基礎部門",
   "group": "",
   "name": "基礎ゼミナールⅠ",
   "kind": "選択",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r42",
   "dept": "総合基礎部門",
   "group": "",
   "name": "基礎ゼミナールⅡ",
   "kind": "選択",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r43",
   "dept": "総合基礎部門",
   "group": "",
   "name": "職業指導論",
   "kind": "選択",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643181",
     "label": "職業指導論",
     "sem": "前期",
     "day": "木",
     "period": 6,
     "slots": [
      {
       "day": "木",
       "period": 6
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "(鵜飼)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r45",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本語Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r46",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本語Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r47",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本語Ⅲ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r48",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本語Ⅳ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r49",
   "dept": "総合基礎部門",
   "group": "",
   "name": "日本語Ⅴ",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["総計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  },
  {
   "id": "r51",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "微分積分Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理指", "理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641202",
     "label": "AB：微分積分Ⅰ②",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "R4-101",
     "teacher": "前野",
     "note": null
    },
    {
     "code": "641201",
     "label": "A：微分積分Ⅰ①",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-304",
     "teacher": "小澤(哲)",
     "note": null
    },
    {
     "code": "641203",
     "label": "B：微分積分Ⅰ③",
     "sem": "前期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "鍜治",
     "note": null
    },
    {
     "code": "641291",
     "label": "微分積分Ⅰ（再）",
     "sem": "前期",
     "day": "金",
     "period": 6,
     "slots": [
      {
       "day": "金",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-101",
     "teacher": "(岡)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r52",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "微分積分Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理指", "理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641602",
     "label": "AB：微分積分Ⅱ②",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "R4-101",
     "teacher": "柴田",
     "note": null
    },
    {
     "code": "641601",
     "label": "A：微分積分Ⅱ①",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-304",
     "teacher": "小澤(哲)",
     "note": null
    },
    {
     "code": "641603",
     "label": "B：微分積分Ⅱ③",
     "sem": "後期",
     "day": "火",
     "period": 2,
     "slots": [
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-401",
     "teacher": "土田",
     "note": null
    },
    {
     "code": "641691",
     "label": "微分積分Ⅱ(再)",
     "sem": "後期",
     "day": "金",
     "period": 6,
     "slots": [
      {
       "day": "金",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-101",
     "teacher": "(岡)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r53",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "線形代数Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理指", "理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641205",
     "label": "AB：線形代数Ⅰ②",
     "sem": "前期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "N-104",
     "teacher": "佐藤",
     "note": null
    },
    {
     "code": "641204",
     "label": "A：線形代数Ⅰ①",
     "sem": "前期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "12-302",
     "teacher": "剱持",
     "note": null
    },
    {
     "code": "641206",
     "label": "B：線形代数Ⅰ③",
     "sem": "前期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "(加藤(直))",
     "note": null
    },
    {
     "code": "641292",
     "label": "線形代数Ⅰ(再)",
     "sem": "前期",
     "day": "水",
     "period": 6,
     "slots": [
      {
       "day": "水",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "Ｅ-301",
     "teacher": "(片岡(紀))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r54",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "線形代数Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理指", "理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641605",
     "label": "AB：線形代数Ⅱ②",
     "sem": "後期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "AB",
     "retake": false,
     "biweekly": null,
     "room": "E-404",
     "teacher": "内村",
     "note": null
    },
    {
     "code": "641604",
     "label": "A：線形代数Ⅱ①",
     "sem": "後期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "12-302",
     "teacher": "冨田",
     "note": null
    },
    {
     "code": "641606",
     "label": "B：線形代数Ⅱ③",
     "sem": "後期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "(加藤(直))",
     "note": null
    },
    {
     "code": "641692",
     "label": "線形代数Ⅱ(再)",
     "sem": "後期",
     "day": "水",
     "period": 6,
     "slots": [
      {
       "day": "水",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-301",
     "teacher": "(片岡(紀))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r55",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641207",
     "label": "A：物理学Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-321",
     "teacher": "(小山)",
     "note": null
    },
    {
     "code": "641208",
     "label": "B：物理学Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-321",
     "teacher": "(小山)",
     "note": null
    },
    {
     "code": "641293",
     "label": "物理学Ⅰ(再)",
     "sem": "前期",
     "day": "火",
     "period": 6,
     "slots": [
      {
       "day": "火",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201 E-202 E-203 E-204 E-403",
     "teacher": "坂東・大久保・土屋・小澤(理)・(片岡(啓))",
     "note": "※初回4/14：クラス分け"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r56",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641607",
     "label": "A：物理学Ⅱ",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "(小山)",
     "note": null
    },
    {
     "code": "641608",
     "label": "B：物理学Ⅱ",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "(小山)",
     "note": null
    },
    {
     "code": "641693",
     "label": "物理学Ⅱ(再)",
     "sem": "後期",
     "day": "火",
     "period": 6,
     "slots": [
      {
       "day": "火",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-201 E-202 E-203 E-204 E-403",
     "teacher": "坂東・大久保・土屋・小澤(理)・片岡(啓)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r57",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学演習",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641609",
     "label": "A：物理学演習",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "(鈴木(智))",
     "note": null
    },
    {
     "code": "641610",
     "label": "B：物理学演習",
     "sem": "後期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "(石田)",
     "note": null
    },
    {
     "code": "641694",
     "label": "物理学演習(再)",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-403",
     "teacher": "片岡(啓)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r58",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学実験Ⅰ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641209",
     "label": "A：物理学実験Ⅰ(隔週A)",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "R2-043",
     "teacher": "田中(崇)・土屋・(神野)・(中野(拓))・（徳永）",
     "note": "※初回4/14：12-304"
    },
    {
     "code": "641210",
     "label": "B：物理学実験Ⅰ(隔週B)",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "R2-043",
     "teacher": "田中(崇)・土屋・(神野)・(中野(拓))・（徳永）",
     "note": "※初回4/21：12-304"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r59",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学実験Ⅱ",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641611",
     "label": "A：物理学実験Ⅱ(隔週A)",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "R2-043",
     "teacher": "田中(崇)・土屋・(神野)・(中野(拓))・（徳永）",
     "note": "※初回9/29：12-304"
    },
    {
     "code": "641612",
     "label": "B：物理学実験Ⅱ(隔週B)",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "R2-043",
     "teacher": "田中(崇)・土屋・(神野)・(中野(拓))・（徳永）",
     "note": "※初回10/6：12-304"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r60",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641211",
     "label": "化学Ⅰ",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "（田中）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r61",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641613",
     "label": "化学Ⅱ",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "（田中）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r62",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学実験Ⅰ",
   "kind": "選択",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641212",
     "label": "A：化学実験Ⅰ(隔週B)",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R2-048",
     "teacher": "景山・神藤・(村手)",
     "note": null
    },
    {
     "code": "641213",
     "label": "B：化学実験Ⅰ(隔週A)",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R2-048",
     "teacher": "景山・神藤・(村手)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r63",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学実験Ⅱ",
   "kind": "選択",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641614",
     "label": "A：化学実験Ⅱ(隔週B)",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R2-048",
     "teacher": "景山・神藤・(村手)",
     "note": null
    },
    {
     "code": "641615",
     "label": "B：化学実験Ⅱ(隔週A)",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R2-048",
     "teacher": "景山・神藤・(村手)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r64",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "地学Ⅰ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642201",
     "label": "地学Ⅰ<抽選>",
     "sem": "前期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(塚腰)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r65",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "地学Ⅱ",
   "kind": "選択",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642601",
     "label": "地学Ⅱ<抽選>",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "(塚腰)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r66",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "地学実験Ⅰ",
   "kind": "選択",
   "credits": 1,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643201",
     "label": "地学実験Ⅰ<抽選>",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R2-046",
     "teacher": "齊藤(毅)・(居川)・(平野)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r67",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "地学実験Ⅱ",
   "kind": "選択",
   "credits": 1,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643601",
     "label": "地学実験Ⅱ<抽選>",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R2-046",
     "teacher": "齊藤(毅)・(平野)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r68",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "生物学",
   "kind": "選択",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641616",
     "label": "生物学<抽選>",
     "sem": "後期",
     "day": "土",
     "period": 2,
     "slots": [
      {
       "day": "土",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-321",
     "teacher": "（寺野）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r69",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "生物学実験",
   "kind": "選択",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642202",
     "label": "生物学実験",
     "sem": "前期",
     "day": null,
     "period": null,
     "slots": [],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": null,
     "teacher": null,
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r70",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "理工学概論",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641214",
     "label": "理工学概論<抽選>",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-203",
     "teacher": null,
     "note": "※右欄も参照"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r71",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "技術者倫理",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642602",
     "label": "A：技術者倫理",
     "sem": "後期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-602",
     "teacher": "(齋藤(滋))",
     "note": null
    },
    {
     "code": "642603",
     "label": "B：技術者倫理",
     "sem": "後期",
     "day": "木",
     "period": 2,
     "slots": [
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-203",
     "teacher": "(成瀬)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r72",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "コンピューターリテラシー",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["理選", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641215",
     "label": "A：コンピューターリテラシー",
     "sem": "前期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-504",
     "teacher": "(福間)",
     "note": null
    },
    {
     "code": "641216",
     "label": "B：コンピューターリテラシー",
     "sem": "前期",
     "day": "木",
     "period": 3,
     "slots": [
      {
       "day": "木",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-504",
     "teacher": "(福間)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "x_math1",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "数学基礎演習Ⅰ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641251",
     "label": "数学基礎演習Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-301",
     "teacher": "(片岡(紀))",
     "note": null
    },
    {
     "code": "641252",
     "label": "数学基礎演習Ⅰ",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-101",
     "teacher": "(岡)",
     "note": null
    },
    {
     "code": "641253",
     "label": "数学基礎演習Ⅰ(advanced)",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "遠隔授業",
     "teacher": "橋本",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_math2",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "数学基礎演習Ⅱ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641651",
     "label": "数学基礎演習Ⅱ",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-301",
     "teacher": "(片岡(紀))",
     "note": null
    },
    {
     "code": "641652",
     "label": "数学基礎演習Ⅱ",
     "sem": "後期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-101",
     "teacher": "(岡)",
     "note": null
    },
    {
     "code": "641653",
     "label": "数学基礎演習Ⅱ(advanced)",
     "sem": "後期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "遠隔授業",
     "teacher": "橋本",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_phys1",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学基礎演習Ⅰ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641254",
     "label": "物理学基礎演習Ⅰ",
     "sem": "前期",
     "day": "木",
     "period": 5,
     "slots": [
      {
       "day": "木",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-102",
     "teacher": "（片岡）",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_phys2",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "物理学基礎演習Ⅱ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641654",
     "label": "物理学基礎演習Ⅱ",
     "sem": "後期",
     "day": "木",
     "period": 4,
     "slots": [
      {
       "day": "木",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-102",
     "teacher": "（片岡）",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_chem1",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学基礎演習Ⅰ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641255",
     "label": "化学基礎演習Ⅰ",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "(村手)",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_chem2",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "化学基礎演習Ⅱ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641655",
     "label": "化学基礎演習Ⅱ",
     "sem": "後期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-101",
     "teacher": "(村手)",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_eng1",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "英語基礎演習Ⅰ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641256",
     "label": "英語基礎演習Ⅰ",
     "sem": "前期",
     "day": "月",
     "period": 5,
     "slots": [
      {
       "day": "月",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "641257",
     "label": "英語基礎演習Ⅰ(advanced)",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-406",
     "teacher": "(蟹江)",
     "note": null
    },
    {
     "code": "641258",
     "label": "英語基礎演習Ⅰ(advanced)",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-303",
     "teacher": "榎本",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "x_eng2",
   "dept": "専門教育部門",
   "group": "理工学基礎科目",
   "name": "英語基礎演習Ⅱ",
   "kind": "自由",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641656",
     "label": "英語基礎演習Ⅱ",
     "sem": "後期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-202",
     "teacher": "(岩塚)",
     "note": null
    },
    {
     "code": "641657",
     "label": "英語基礎演習Ⅱ(advanced)",
     "sem": "後期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-406",
     "teacher": "(蟹江)",
     "note": null
    },
    {
     "code": "641658",
     "label": "英語基礎演習Ⅱ(advanced)",
     "sem": "後期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-303",
     "teacher": "榎本",
     "note": null
    }
   ],
   "extra": true,
   "courseType": "both"
  },
  {
   "id": "r73",
   "dept": "専門教育部門",
   "group": "情報工学基礎科目",
   "name": "情報工学の世界",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "基礎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641301",
     "label": "A：情報工学の世界",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-604",
     "teacher": "情報工学部全教員",
     "note": null
    },
    {
     "code": "641302",
     "label": "B：情報工学の世界",
     "sem": "前期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-604",
     "teacher": "情報工学部全教員",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r74",
   "dept": "専門教育部門",
   "group": "情報工学基礎科目",
   "name": "情報工学基礎演習",
   "kind": "選必",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "基礎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641303",
     "label": "A：情報工学基礎演習",
     "sem": "前期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-504",
     "teacher": "宇佐見",
     "note": null
    },
    {
     "code": "641304",
     "label": "B：情報工学基礎演習",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-504",
     "teacher": "宇佐見",
     "note": null
    },
    {
     "code": "641791",
     "label": "情報工学基礎演習(再)",
     "sem": "後期",
     "day": "金",
     "period": 6,
     "slots": [
      {
       "day": "金",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "T-705",
     "teacher": "宇佐見",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r75",
   "dept": "専門教育部門",
   "group": "情報工学基礎科目",
   "name": "テクニカルリテラシー",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "基礎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641701",
     "label": "A：テクニカルリテラシー",
     "sem": "後期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-301",
     "teacher": "坂野",
     "note": null
    },
    {
     "code": "641702",
     "label": "B：テクニカルリテラシー",
     "sem": "後期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-301",
     "teacher": "坂野",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r76",
   "dept": "専門教育部門",
   "group": "情報工学基礎科目",
   "name": "プラクティカルICT",
   "kind": "選必",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "基礎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641703",
     "label": "A：プラクティカルICT（隔週A)",
     "sem": "後期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      },
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "R3-301",
     "teacher": "旭・(神道)",
     "note": null
    },
    {
     "code": "641704",
     "label": "B：プラクティカルICT（隔週B)",
     "sem": "後期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      },
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "R3-301",
     "teacher": "旭・(神道)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r77",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報通信ネットワーク",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "◎"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641491",
     "label": "情報通信ネットワーク（再）",
     "sem": "前期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-302",
     "teacher": "鈴木(秀)",
     "note": null
    },
    {
     "code": "641801",
     "label": "A：情報通信ネットワーク",
     "sem": "後期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-203 R3-301",
     "teacher": "鈴木(秀)",
     "note": null
    },
    {
     "code": "641802",
     "label": "B：情報通信ネットワーク",
     "sem": "後期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "S-203 R3-301",
     "teacher": "鈴木(秀)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r78",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報理論",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "○",
    "DE": "◎",
    "HM": "○",
    "NS": "◎"
   },
   "req": ["専計", "PC○", "DE◎", "HM○", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642491",
     "label": "情報理論(再)",
     "sem": "前期",
     "day": "金",
     "period": 6,
     "slots": [
      {
       "day": "金",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-203",
     "teacher": "宇佐見",
     "note": null
    },
    {
     "code": "642801",
     "label": "A：情報理論",
     "sem": "後期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-321",
     "teacher": "宇佐見",
     "note": null
    },
    {
     "code": "642802",
     "label": "B：情報理論",
     "sem": "後期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-321",
     "teacher": "宇佐見",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r79",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報セキュリティ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": "※"
   },
   "req": ["専計", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643401",
     "label": "A：情報セキュリティ",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-202",
     "teacher": "野崎",
     "note": null
    },
    {
     "code": "643402",
     "label": "B：情報セキュリティ",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-202",
     "teacher": "野崎",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r80",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報通信システム",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": "※"
   },
   "req": ["専計", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643801",
     "label": "情報通信システム",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "鈴木(秀)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r81",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "信号伝送論",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": "※"
   },
   "req": ["専計", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643802",
     "label": "信号伝送論<抽選>",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-504",
     "teacher": "旭",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r82",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "符号理論",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": "※"
   },
   "req": ["専計", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644401",
     "label": "符号理論",
     "sem": "前期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-206",
     "teacher": "宇佐見",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r83",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ワイヤレス通信",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": "※"
   },
   "req": ["専計", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644402",
     "label": "ワイヤレス通信",
     "sem": "前期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-203",
     "teacher": "鈴木(秀)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r84",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "コンピュータアーキテクチャⅠ",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "◎",
    "DE": "◎",
    "HM": "○",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE◎", "HM○", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641492",
     "label": "コンピュータアーキテクチャⅠ(再)",
     "sem": "前期",
     "day": "月",
     "period": 5,
     "slots": [
      {
       "day": "月",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-301",
     "teacher": "吉川",
     "note": null
    },
    {
     "code": "641803",
     "label": "A：コンピュータアーキテクチャⅠ",
     "sem": "後期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "吉川",
     "note": null
    },
    {
     "code": "641804",
     "label": "B：コンピュータアーキテクチャⅠ",
     "sem": "後期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "吉川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r85",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "コンピュータアーキテクチャⅡ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "○",
    "DE": "",
    "HM": "",
    "NS": "○"
   },
   "req": ["専計", "PC○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643403",
     "label": "A：コンピュータアーキテクチャII",
     "sem": "前期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "吉川",
     "note": null
    },
    {
     "code": "643404",
     "label": "B：コンピュータアーキテクチャII",
     "sem": "前期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "吉川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r86",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ディジタル回路Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "◎",
    "DE": "○",
    "HM": "○",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE○", "HM○", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642401",
     "label": "A：ディジタル回路Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "S-203",
     "teacher": "山田（宗）",
     "note": null
    },
    {
     "code": "642402",
     "label": "B：ディジタル回路Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "S-203",
     "teacher": "山田(宗)",
     "note": null
    },
    {
     "code": "642891",
     "label": "ディジタル回路Ⅰ(再)",
     "sem": "後期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-401",
     "teacher": "山田(宗)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r87",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ディジタル回路Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "◎",
    "DE": "",
    "HM": "",
    "NS": "○"
   },
   "req": ["専計", "PC◎", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642492",
     "label": "ディジタル回路Ⅱ(再)",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-102",
     "teacher": "山田(啓)",
     "note": null
    },
    {
     "code": "642803",
     "label": "A：ディジタル回路Ⅱ",
     "sem": "後期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-321",
     "teacher": "山田（啓）",
     "note": null
    },
    {
     "code": "642804",
     "label": "B：ディジタル回路Ⅱ",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-321",
     "teacher": "山田（啓）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r88",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "電気電子回路Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "◎",
    "DE": "",
    "HM": "",
    "NS": "○"
   },
   "req": ["専計", "PC◎", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642403",
     "label": "A：電気電子回路Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-205",
     "teacher": "倉地",
     "note": null
    },
    {
     "code": "642404",
     "label": "B：電気電子回路Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-205",
     "teacher": "倉地",
     "note": null
    },
    {
     "code": "642892",
     "label": "電気電子回路Ⅰ(再)",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-301",
     "teacher": "倉地",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r89",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "電気電子回路Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "○",
    "DE": "",
    "HM": "",
    "NS": "○"
   },
   "req": ["専計", "PC○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643405",
     "label": "A：電気電子回路II",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "柳田",
     "note": null
    },
    {
     "code": "643406",
     "label": "B：電気電子回路II",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "柳田",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r90",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ディジタル信号処理Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "◎",
    "DE": "◎",
    "HM": "◎",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE◎", "HM◎", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642405",
     "label": "A：ディジタル信号処理Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-301",
     "teacher": "柳田",
     "note": null
    },
    {
     "code": "642406",
     "label": "B：ディジタル信号処理Ⅰ",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-301",
     "teacher": "柳田",
     "note": null
    },
    {
     "code": "642893",
     "label": "ディジタル信号処理Ⅰ(再)",
     "sem": "後期",
     "day": "月",
     "period": 6,
     "slots": [
      {
       "day": "月",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-404",
     "teacher": "柳田",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r91",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ディジタル信号処理Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642805",
     "label": "A：ディジタル信号処理Ⅱ",
     "sem": "後期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-305",
     "teacher": "坂野",
     "note": null
    },
    {
     "code": "642806",
     "label": "B：ディジタル信号処理Ⅱ",
     "sem": "後期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-305",
     "teacher": "坂野",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r92",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "システム制御",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "※",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "PC※", "PC○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643407",
     "label": "システム制御",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-201",
     "teacher": "小中",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r93",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "フィジカルコンピューティング",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "※",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "PC※", "PC○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643803",
     "label": "フィジカルコンピューティング",
     "sem": "後期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-105",
     "teacher": "向井",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r94",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ハードウェア記述言語",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "※",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "PC※", "PC○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643804",
     "label": "ハードウェア記述言語<抽選>",
     "sem": "後期",
     "day": "金",
     "period": 2,
     "slots": [
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "T-605",
     "teacher": "竹本",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r95",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "センサ工学",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "※",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "PC※", "PC○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644403",
     "label": "センサ工学",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-301",
     "teacher": "向井",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r96",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "集積回路設計",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "※",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "PC※", "PC○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644404",
     "label": "集積回路設計",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-206",
     "teacher": "吉川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r97",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "アルゴリズム・データ構造",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "◎",
    "DE": "◎",
    "HM": "◎",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE◎", "HM◎", "NS◎"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "642407",
     "label": "A：アルゴリズム・データ構造",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "（山本（修））",
     "note": null
    },
    {
     "code": "642408",
     "label": "B：アルゴリズム・データ構造",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-107",
     "teacher": "（山本（修））",
     "note": null
    },
    {
     "code": "642894",
     "label": "アルゴリズム・データ構造（再）",
     "sem": "後期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "T-705",
     "teacher": "（山本（修））",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r98",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "オペレーティングシステム",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "○",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642409",
     "label": "A：オペレーティングシステム",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-323",
     "teacher": "亀谷",
     "note": null
    },
    {
     "code": "642410",
     "label": "B：オペレーティングシステム",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-323",
     "teacher": "亀谷",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r99",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "データベース",
   "kind": "選必",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "○",
    "HM": "",
    "NS": "○"
   },
   "req": ["専計", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642411",
     "label": "A：データベース",
     "sem": "前期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-104",
     "teacher": "亀谷",
     "note": null
    },
    {
     "code": "642412",
     "label": "B：データベース",
     "sem": "前期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-104",
     "teacher": "亀谷",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r100",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "ソフトウェア工学",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "○",
    "DE": "◎",
    "HM": "◎",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE◎", "HM◎", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642493",
     "label": "ソフトウェア工学(再)",
     "sem": "前期",
     "day": "火",
     "period": 6,
     "slots": [
      {
       "day": "火",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-101",
     "teacher": "米澤(弘)",
     "note": null
    },
    {
     "code": "642807",
     "label": "A：ソフトウェア工学",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "米澤(弘)",
     "note": null
    },
    {
     "code": "642808",
     "label": "B：ソフトウェア工学",
     "sem": "後期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-324",
     "teacher": "米澤(弘)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r101",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "言語・オートマトン",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "◎",
    "HM": "◎",
    "NS": "○"
   },
   "req": ["専計", "DE◎", "HM◎", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642494",
     "label": "言語・オートマトン(再)",
     "sem": "前期",
     "day": "水",
     "period": 6,
     "slots": [
      {
       "day": "水",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "N-203",
     "teacher": "佐川",
     "note": null
    },
    {
     "code": "642809",
     "label": "A：言語・オートマトン",
     "sem": "後期",
     "day": "水",
     "period": 4,
     "slots": [
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-324",
     "teacher": "佐川",
     "note": null
    },
    {
     "code": "642810",
     "label": "B：言語・オートマトン",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｎ-324",
     "teacher": "佐川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r102",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "人工知能",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "※",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "DE※", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643408",
     "label": "A：人工知能",
     "sem": "前期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-207",
     "teacher": "山田(啓)",
     "note": null
    },
    {
     "code": "643409",
     "label": "B：人工知能",
     "sem": "前期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-207",
     "teacher": "山田(啓)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r103",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "数値解析",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "○",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643410",
     "label": "数値解析",
     "sem": "前期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "（山本（修））",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r104",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "コンパイラ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "○",
    "HM": "○",
    "NS": ""
   },
   "req": ["専計", "DE○", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643411",
     "label": "A：コンパイラ",
     "sem": "前期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-106",
     "teacher": "佐川",
     "note": null
    },
    {
     "code": "643412",
     "label": "B：コンパイラ",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-106",
     "teacher": "佐川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r105",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "プログラミング言語論",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "※",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE※", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643805",
     "label": "プログラミング言語論",
     "sem": "後期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-324",
     "teacher": "（山本（修））",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r106",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "パターン認識",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "※",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE※", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643806",
     "label": "パターン認識",
     "sem": "後期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "S-301",
     "teacher": "山田(啓)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r107",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "応用アルゴリズム",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "※",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE※", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644405",
     "label": "応用アルゴリズム",
     "sem": "前期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-302",
     "teacher": "髙比良",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r108",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "数理計画法",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "※",
    "HM": "",
    "NS": ""
   },
   "req": ["専計", "DE※", "DE○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644406",
     "label": "数理計画法",
     "sem": "前期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-303",
     "teacher": "水沼",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r109",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "マルチメディア基礎",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "◎",
    "NS": ""
   },
   "req": ["専計", "HM◎"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "641401",
     "label": "A：マルチメディア基礎",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "田中(敏)",
     "note": null
    },
    {
     "code": "641402",
     "label": "B：マルチメディア基礎",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-102",
     "teacher": "田中(敏)",
     "note": null
    },
    {
     "code": "641891",
     "label": "マルチメディア基礎（再）",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-102",
     "teacher": "田中（敏）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r110",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "画像処理",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "○",
    "DE": "",
    "HM": "◎",
    "NS": ""
   },
   "req": ["専計", "PC○", "HM◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642495",
     "label": "画像処理(再)",
     "sem": "前期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "N-204",
     "teacher": "山田(宗)",
     "note": null
    },
    {
     "code": "642811",
     "label": "A：画像処理",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-701",
     "teacher": "山田(宗)",
     "note": null
    },
    {
     "code": "642812",
     "label": "B：画像処理",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-701",
     "teacher": "山田(宗)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r111",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "コンピュータグラフィックス",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "",
    "DE": "○",
    "HM": "※",
    "NS": ""
   },
   "req": ["専計", "DE○", "HM※", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643413",
     "label": "A：コンピュータグラフィックス",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-103",
     "teacher": "田中(敏)",
     "note": null
    },
    {
     "code": "643414",
     "label": "B：コンピュータグラフィックス",
     "sem": "前期",
     "day": "火",
     "period": 4,
     "slots": [
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-103",
     "teacher": "田中(敏)",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r112",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "コンピュータビジョン",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "○",
    "DE": "",
    "HM": "○",
    "NS": ""
   },
   "req": ["専計", "PC○", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643807",
     "label": "コンピュータビジョン",
     "sem": "後期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-602",
     "teacher": "寺本",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r113",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "感性情報処理",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "※",
    "NS": ""
   },
   "req": ["専計", "HM※", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643808",
     "label": "感性情報処理",
     "sem": "後期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "川澄",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r114",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "音声・音響信号処理",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "※",
    "NS": ""
   },
   "req": ["専計", "HM※", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643809",
     "label": "音声・音響信号処理",
     "sem": "後期",
     "day": "月",
     "period": 4,
     "slots": [
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "坂野",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r115",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "バーチャルリアリティ",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "※",
    "NS": ""
   },
   "req": ["専計", "HM※", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644407",
     "label": "バーチャルリアリティ",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "N-202",
     "teacher": "柳田",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r116",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "言語情報処理",
   "kind": "選必",
   "credits": 2,
   "terms": ["4前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "※",
    "NS": ""
   },
   "req": ["専計", "HM※", "HM○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644408",
     "label": "言語情報処理",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-401",
     "teacher": "佐川",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r117",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "離散数学",
   "kind": "選必",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "◎",
    "DE": "◎",
    "HM": "◎",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE◎", "HM◎", "NS◎"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641403",
     "label": "A：離散数学",
     "sem": "前期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "倉地",
     "note": null
    },
    {
     "code": "641404",
     "label": "B：離散数学",
     "sem": "前期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "E-302",
     "teacher": "倉地",
     "note": null
    },
    {
     "code": "641892",
     "label": "離散数学(再)",
     "sem": "後期",
     "day": "月",
     "period": 5,
     "slots": [
      {
       "day": "月",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "S-203",
     "teacher": "倉地",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r118",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "確率・統計",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "641493",
     "label": "確率・統計(再)",
     "sem": "前期",
     "day": "水",
     "period": 6,
     "slots": [
      {
       "day": "水",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-302",
     "teacher": "水沼",
     "note": null
    },
    {
     "code": "641805",
     "label": "A：確率・統計",
     "sem": "後期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-323",
     "teacher": "水沼",
     "note": null
    },
    {
     "code": "641806",
     "label": "B：確率・統計",
     "sem": "後期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-323",
     "teacher": "水沼",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r119",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "データサイエンス基礎",
   "kind": "必修",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "642413",
     "label": "A：データサイエンス基礎",
     "sem": "前期",
     "day": "金",
     "period": 3,
     "slots": [
      {
       "day": "金",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-205",
     "teacher": "寺本",
     "note": null
    },
    {
     "code": "642414",
     "label": "B：データサイエンス基礎",
     "sem": "前期",
     "day": "金",
     "period": 4,
     "slots": [
      {
       "day": "金",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-205",
     "teacher": "寺本",
     "note": null
    },
    {
     "code": "642895",
     "label": "データサイエンス基礎（再）",
     "sem": "後期",
     "day": "月",
     "period": 5,
     "slots": [
      {
       "day": "月",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "E-402",
     "teacher": "寺本",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r120",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "応用解析",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642813",
     "label": "A：応用解析",
     "sem": "後期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-201",
     "teacher": "小中",
     "note": null
    },
    {
     "code": "642814",
     "label": "B：応用解析",
     "sem": "後期",
     "day": "月",
     "period": 2,
     "slots": [
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-322",
     "teacher": "小中",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r121",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "電磁気学",
   "kind": "選択",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642415",
     "label": "電磁気学",
     "sem": "前期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "Ｅ-701",
     "teacher": "向井",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r122",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "プログラミング演習Ⅰ",
   "kind": "必修",
   "credits": 1,
   "terms": ["1前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "641405",
     "label": "A：プログラミング演習Ⅰ(隔週A)",
     "sem": "前期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "T-703 T-704 T-705",
     "teacher": "旭・（徳田）",
     "note": null
    },
    {
     "code": "641407",
     "label": "B：プログラミング演習Ⅰ(隔週B)",
     "sem": "前期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "T-703 T-704 T-705",
     "teacher": "旭・（徳田）",
     "note": null
    },
    {
     "code": "641893",
     "label": "プログラミング演習Ⅰ(再)",
     "sem": "後期",
     "day": "水",
     "period": 6,
     "slots": [
      {
       "day": "水",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "T-605",
     "teacher": "旭",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r123",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "プログラミング演習Ⅱ",
   "kind": "必修",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "641494",
     "label": "プログラミング演習Ⅱ（再）",
     "sem": "前期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "Ｔ-705",
     "teacher": "川澄",
     "note": null
    },
    {
     "code": "641807",
     "label": "A：プログラミング演習Ⅱ(隔週A)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "T-703 T-704 T-705",
     "teacher": "川澄・（徳田）",
     "note": null
    },
    {
     "code": "641809",
     "label": "B：プログラミング演習Ⅱ(隔週B)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "T-703 T-704 T-705",
     "teacher": "川澄・（徳田）",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r124",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "プログラミング演習Ⅲ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642416",
     "label": "A：プログラミング演習Ⅲ(隔週A)",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "T-705",
     "teacher": "寺本",
     "note": null
    },
    {
     "code": "642417",
     "label": "B：プログラミング演習Ⅲ(隔週B)",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "T-705",
     "teacher": "寺本",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r125",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "プログラミング演習Ⅳ",
   "kind": "選必",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "※",
    "DE": "※",
    "HM": "※",
    "NS": "※"
   },
   "req": ["専計", "PC※", "PC○", "DE※", "DE○", "HM※", "HM○", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642815",
     "label": "A：プログラミング演習Ⅳ（隔週A)",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      },
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "A",
     "room": "T-705",
     "teacher": "竹本",
     "note": null
    },
    {
     "code": "642816",
     "label": "B：プログラミング演習Ⅳ（隔週B)",
     "sem": "後期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      },
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "B",
     "room": "T-705",
     "teacher": "竹本",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r126",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報工学実験Ⅰ",
   "kind": "必修",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": true,
   "offers": [
    {
     "code": "642418",
     "label": "A：情報工学実験Ⅰ",
     "sem": "前期",
     "day": "火",
     "period": 1,
     "slots": [
      {
       "day": "火",
       "period": 1
      },
      {
       "day": "火",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-301 R3-401 R3-403",
     "teacher": "水沼・寺本・髙比良・川澄・野崎・東條・(藤井)",
     "note": null
    },
    {
     "code": "642419",
     "label": "B：情報工学実験Ⅰ",
     "sem": "前期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-301 R3-401 R3-403",
     "teacher": "水沼・寺本・髙比良・川澄・野崎・東條・(藤井)",
     "note": null
    },
    {
     "code": "642496",
     "label": "情報工学実験Ⅰ(再)",
     "sem": "前期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      },
      {
       "day": "火",
       "period": 6
      }
     ],
     "cls": "",
     "retake": true,
     "biweekly": null,
     "room": "R3-301 R3-401 R3-403",
     "teacher": "水沼・寺本・髙比良・川澄・野崎",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r127",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報工学実験Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "※",
    "DE": "※",
    "HM": "※",
    "NS": "※"
   },
   "req": ["専計", "PC※", "PC○", "DE※", "DE○", "HM※", "HM○", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642817",
     "label": "A：情報工学実験Ⅱ",
     "sem": "後期",
     "day": "月",
     "period": 1,
     "slots": [
      {
       "day": "月",
       "period": 1
      },
      {
       "day": "月",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-301 R3-401 R3-403",
     "teacher": "米澤(弘)・髙比良・旭・竹本・(藤井)",
     "note": null
    },
    {
     "code": "642818",
     "label": "B：情報工学実験Ⅱ",
     "sem": "後期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-301 R3-401 R3-403",
     "teacher": "米澤(弘)・髙比良・旭・竹本・(藤井)・(山本(真))",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r128",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "インターンシップ",
   "kind": "選択",
   "credits": 1,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643810",
     "label": "インターンシップ",
     "sem": "後期",
     "day": null,
     "period": null,
     "slots": [],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": null,
     "teacher": null,
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r129",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "グローバルゼミナール",
   "kind": "選択",
   "credits": 1,
   "terms": ["1後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641813",
     "label": "グローバルゼミナール",
     "sem": "後期",
     "day": null,
     "period": null,
     "slots": [],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": null,
     "teacher": null,
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r130",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "キャリアゼミナール",
   "kind": "選必",
   "credits": 1,
   "terms": ["3前"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643415",
     "label": "キャリアゼミナール",
     "sem": "前期",
     "day": "金",
     "period": 5,
     "slots": [
      {
       "day": "金",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "水沼・吉川・川澄・鈴木・野崎・向井・旭",
     "note": null
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r131",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "研究ゼミナール",
   "kind": "選必",
   "credits": 1,
   "terms": ["3後"],
   "prog": {
    "PC": "※",
    "DE": "※",
    "HM": "※",
    "NS": "※"
   },
   "req": ["専計", "PC※", "PC○", "DE※", "DE○", "HM※", "HM○", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643811",
     "label": "研究ゼミナール",
     "sem": "後期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-701",
     "teacher": "情報工学部全教員",
     "note": "※右欄も参照"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "r132",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報工学総合ゼミナール",
   "kind": "選必",
   "credits": 1,
   "terms": ["3前"],
   "prog": {
    "PC": "※",
    "DE": "※",
    "HM": "※",
    "NS": "※"
   },
   "req": ["専計", "PC※", "PC○", "DE※", "DE○", "HM※", "HM○", "NS※", "NS○"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "643416",
     "label": "情報工学総合ゼミナール",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      },
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-604",
     "teacher": "情報工学部全教員",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r133",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報技術の応用と職業",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "643812",
     "label": "A：情報技術の応用と職業",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "寺本・髙比良・宇佐見・田中(敏)・(北野)・(伊藤)・(佐々木)・(平野(智))・(古橋)・(石原)・(塩谷)",
     "note": null
    },
    {
     "code": "643813",
     "label": "B：情報技術の応用と職業",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "寺本・髙比良・宇佐見・田中(敏)・(北野)・(伊藤)・(佐々木)・(平野(智))・(古橋)・(石原)・(塩谷)",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r134",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "情報技術の応用と職業",
   "kind": "選択",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643812",
     "label": "A：情報技術の応用と職業",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "寺本・髙比良・宇佐見・田中(敏)・(北野)・(伊藤)・(佐々木)・(平野(智))・(古橋)・(石原)・(塩谷)",
     "note": null
    },
    {
     "code": "643813",
     "label": "B：情報技術の応用と職業",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "N-107",
     "teacher": "寺本・髙比良・宇佐見・田中(敏)・(北野)・(伊藤)・(佐々木)・(平野(智))・(古橋)・(石原)・(塩谷)",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r135",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "創造的思考法",
   "kind": "必修",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "641811",
     "label": "A：創造的思考法（隔週B)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R3-301",
     "teacher": "鈴木(秀)・(加藤)",
     "note": null
    },
    {
     "code": "641812",
     "label": "B：創造的思考法（隔週A)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R3-301",
     "teacher": "鈴木(秀)・(加藤)",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r136",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "研究開発リテラシー",
   "kind": "必修",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642420",
     "label": "A：研究開発リテラシー(隔週B)＜別途抽選＞",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R3-301",
     "teacher": "米澤(弘)・(宮内)",
     "note": null
    },
    {
     "code": "642421",
     "label": "B：研究開発リテラシー(隔週A)＜別途抽選＞",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R3-301",
     "teacher": "米澤(弘)・(宮内)",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r137",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "アプリケーション開発",
   "kind": "必修",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642819",
     "label": "A：アプリケーション開発＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "野崎・吉川・(神道(圭))・(上田)・(片野)・(石黒)",
     "note": null
    },
    {
     "code": "642820",
     "label": "B：アプリケーション開発＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "野崎・吉川・(神道(圭))・(上田)・(片野)・(石黒)",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r138",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "PBL概論",
   "kind": "必修",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "642821",
     "label": "PBL概論＜別途抽選＞",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "亀谷・竹本",
     "note": null
    },
    {
     "code": "642822",
     "label": "PBL概論＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "亀谷・竹本",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r139",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "先進プロジェクト実験Ⅰ",
   "kind": "必修",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643417",
     "label": "A：先進プロジェクト実験I＜別途抽選＞",
     "sem": "前期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      },
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-401 R3-403",
     "teacher": "田中(敏)・米澤(弘)・(神道)",
     "note": null
    },
    {
     "code": "643418",
     "label": "B：先進プロジェクト実験I＜別途抽選＞",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      },
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-401 R3-403",
     "teacher": "向井・野崎・(神道)",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r140",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "先進プロジェクト実験Ⅱ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3後"],
   "prog": {
    "PC": "※",
    "DE": "※",
    "HM": "※",
    "NS": "※"
   },
   "req": ["専計", "PC※", "PC○", "DE※", "DE○", "HM※", "HM○", "NS※", "NS○"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643814",
     "label": "先進プロジェクト実験2",
     "sem": "後期",
     "day": "火",
     "period": 3,
     "slots": [
      {
       "day": "火",
       "period": 3
      },
      {
       "day": "火",
       "period": 4
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "柳田・亀谷・小中",
     "note": "※右欄も参照"
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r141",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "先進プロジェクトゼミナール",
   "kind": "必修",
   "credits": 1,
   "terms": ["3前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "643419",
     "label": "先進プロジェクトゼミナール",
     "sem": "前期",
     "day": "木",
     "period": 1,
     "slots": [
      {
       "day": "木",
       "period": 1
      },
      {
       "day": "木",
       "period": 2
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "E-604",
     "teacher": "情報工学部全教員",
     "note": null
    }
   ],
   "courseType": "advanced"
  },
  {
   "id": "r142",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "創造的思考法",
   "kind": "選必",
   "credits": 2,
   "terms": ["1後"],
   "prog": {
    "PC": "◎",
    "DE": "◎",
    "HM": "◎",
    "NS": "◎"
   },
   "req": ["専計", "PC◎", "DE◎", "HM◎", "NS◎"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "641811",
     "label": "A：創造的思考法（隔週B)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R3-301",
     "teacher": "鈴木(秀)・(加藤)",
     "note": null
    },
    {
     "code": "641812",
     "label": "B：創造的思考法（隔週A)",
     "sem": "後期",
     "day": "金",
     "period": 1,
     "slots": [
      {
       "day": "金",
       "period": 1
      },
      {
       "day": "金",
       "period": 2
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R3-301",
     "teacher": "鈴木(秀)・(加藤)",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r143",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "研究開発リテラシー",
   "kind": "選択",
   "credits": 2,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "642420",
     "label": "A：研究開発リテラシー(隔週B)＜別途抽選＞",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": "B",
     "room": "R3-301",
     "teacher": "米澤(弘)・(宮内)",
     "note": null
    },
    {
     "code": "642421",
     "label": "B：研究開発リテラシー(隔週A)＜別途抽選＞",
     "sem": "前期",
     "day": "月",
     "period": 3,
     "slots": [
      {
       "day": "月",
       "period": 3
      },
      {
       "day": "月",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": "A",
     "room": "R3-301",
     "teacher": "米澤(弘)・(宮内)",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r144",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "アプリケーション開発",
   "kind": "選択",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "642819",
     "label": "A：アプリケーション開発＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 2,
     "slots": [
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "野崎・吉川・(神道(圭))・(上田)・(片野)・(石黒)",
     "note": null
    },
    {
     "code": "642820",
     "label": "B：アプリケーション開発＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "野崎・吉川・(神道(圭))・(上田)・(片野)・(石黒)",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r145",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "PBL概論",
   "kind": "選択",
   "credits": 2,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "642821",
     "label": "PBL概論＜別途抽選＞",
     "sem": "後期",
     "day": "火",
     "period": 5,
     "slots": [
      {
       "day": "火",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "亀谷・竹本",
     "note": null
    },
    {
     "code": "642822",
     "label": "PBL概論＜別途抽選＞",
     "sem": "後期",
     "day": "水",
     "period": 5,
     "slots": [
      {
       "day": "水",
       "period": 5
      }
     ],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": "R3-301",
     "teacher": "亀谷・竹本",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r146",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "先進プロジェクト実験Ⅰ",
   "kind": "選必",
   "credits": 2,
   "terms": ["3前"],
   "prog": {
    "PC": "○",
    "DE": "○",
    "HM": "○",
    "NS": "○"
   },
   "req": ["専計", "PC○", "DE○", "HM○", "NS○"],
   "hidden": true,
   "dsai": false,
   "offers": [
    {
     "code": "643417",
     "label": "A：先進プロジェクト実験I＜別途抽選＞",
     "sem": "前期",
     "day": "水",
     "period": 1,
     "slots": [
      {
       "day": "水",
       "period": 1
      },
      {
       "day": "水",
       "period": 2
      }
     ],
     "cls": "A",
     "retake": false,
     "biweekly": null,
     "room": "R3-401 R3-403",
     "teacher": "田中(敏)・米澤(弘)・(神道)",
     "note": null
    },
    {
     "code": "643418",
     "label": "B：先進プロジェクト実験I＜別途抽選＞",
     "sem": "前期",
     "day": "水",
     "period": 3,
     "slots": [
      {
       "day": "水",
       "period": 3
      },
      {
       "day": "水",
       "period": 4
      }
     ],
     "cls": "B",
     "retake": false,
     "biweekly": null,
     "room": "R3-401 R3-403",
     "teacher": "向井・野崎・(神道)",
     "note": null
    }
   ],
   "courseType": "general"
  },
  {
   "id": "r147",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "卒業研究",
   "kind": "必修",
   "credits": 4,
   "terms": ["4前"],
   "prog": {
    "PC": "必",
    "DE": "必",
    "HM": "必",
    "NS": "必"
   },
   "req": ["必", "専計"],
   "hidden": false,
   "dsai": false,
   "offers": [
    {
     "code": "644801",
     "label": "卒業研究",
     "sem": "通年",
     "day": null,
     "period": null,
     "slots": [],
     "cls": "",
     "retake": false,
     "biweekly": null,
     "room": null,
     "teacher": null,
     "note": "研究室ごとに実施（時間割表の全コマに記載）"
    }
   ],
   "courseType": "both"
  },
  {
   "id": "x_mobileA",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "モバイルアプリ開発A",
   "kind": "自由",
   "credits": 1,
   "terms": ["2後"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "extra": true,
   "note": "夏期集中",
   "courseType": "both"
  },
  {
   "id": "x_mobileB",
   "dept": "専門教育部門",
   "group": "情報工学専門科目",
   "name": "モバイルアプリ開発B",
   "kind": "自由",
   "credits": 1,
   "terms": ["2前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": [],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "extra": true,
   "termsByYear": {
    "2023": ["2後"]
   },
   "note": "夏期集中",
   "courseType": "both"
  },
  {
   "id": "r148",
   "dept": "他学部",
   "group": "専門他",
   "name": "データサイエンス・AI入門",
   "kind": "選択",
   "credits": 2,
   "terms": ["1前"],
   "prog": {
    "PC": "",
    "DE": "",
    "HM": "",
    "NS": ""
   },
   "req": ["専計"],
   "hidden": false,
   "dsai": false,
   "offers": [],
   "courseType": "both"
  }
 ]
};
