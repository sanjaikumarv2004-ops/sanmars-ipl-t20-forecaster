# 🏏 IPL Match Prediction System

An end-to-end machine learning web application that predicts **first innings final scores**
and **second innings match outcomes** in IPL cricket matches using ball-by-ball data.
Built with CatBoost, Python Flask, and a responsive HTML/CSS/JS frontend.

---

## 📌 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Usage](#usage)
- [Screenshots](#screenshots)

---

## 🧠 Overview

This project is divided into two prediction phases:

| Phase | Task | Type | Model Used |
|-------|------|------|------------|
| Phase 1 | Predict the **final score** of the first innings | Regression | CatBoost Regressor |
| Phase 2 | Predict whether the **batting team wins** the second innings chase | Classification | CatBoost Classifier |

Both phases use ball-by-ball match data enriched with pitch conditions and
live player statistics. Player names are entered via an autocomplete search field,
and their stats are silently looked up from a precomputed JSON file — no manual
stat entry required from the user.

---

## ✨ Features

- 🎯 **First Innings Score Predictor** — predicts the projected final score based on
  current match situation, pitch conditions, and on-field player stats
- 🏆 **Second Innings Win Predictor** — predicts Win or Loss for the batting team
  with a confidence percentage
- 🔍 **Player Autocomplete** — type a player name and get instant suggestions from
  the dataset. Stats are fetched and injected silently
- ⚡ **Auto-calculated fields** — CRR, RRR, and Runs Needed are computed automatically
  from other inputs, reducing manual entry
- 📊 **Comprehensive model comparison** — DL models (MLP, Wide & Deep, 1D-CNN) and
  ML models (XGBoost, LightGBM, CatBoost) were trained and benchmarked for both tasks
- 🌐 **Responsive UI** — works on desktop and mobile browsers

---

## 🏗️ System Architecture

User Input (Browser)
│
▼
Flask Backend (app.py)
│
├── /suggest_batter  ──► batter_stats.json  (autocomplete)
├── /suggest_bowler  ──► bowler_stats.json  (autocomplete)
│
├── /predict_phase1
│       ├── Label Encode categoricals
│       ├── StandardScaler transform
│       └── CatBoost Regressor ──► Predicted Final Score
│
└── /predict_phase2
├── Label Encode categoricals
├── StandardScaler transform
└── CatBoost Classifier ──► Win / Loss + Confidence %

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Data Processing | Pandas, NumPy |
| Backend | Python Flask |
| Frontend | HTML5, CSS3, JavaScript (Vanilla) |
| Player Stats | JSON (precomputed at startup) |
| Development Environment | Anaconda, Jupyter Notebook, VSCode |

---

---

## 🚀 Usage

### First Innings Score Predictor

1. Navigate to the **First Innings** page
2. Select batting team, bowling team, and stadium
3. Select pitch conditions
4. Enter the current match situation — score, balls remaining, wickets fallen
5. CRR is calculated automatically
6. Type player names in the autocomplete fields and select from suggestions
7. Click **Predict Final Score**

### Second Innings Win Predictor

1. Navigate to the **Second Innings** page
2. Select batting team, bowling team, and stadium
3. Select pitch conditions
4. Enter target score, current score, and balls remaining
5. Runs Needed, CRR, and RRR are calculated automatically
6. Type player names in the autocomplete fields and select from suggestions
7. Click **Predict Match Outcome**
8. The result displays **Win** or **Loss** with a confidence percentage

---

## 📸 Screenshots

<img width="1871" height="867" alt="image" src="https://github.com/user-attachments/assets/afa99735-899c-4060-935a-254d2e9a4c34" />

<img width="1865" height="871" alt="image" src="https://github.com/user-attachments/assets/4ba29ba7-ad81-49e3-9663-01aed6ccb830" />

<img width="1866" height="868" alt="image" src="https://github.com/user-attachments/assets/71d344cb-5a1b-4133-b76b-9d5dea137d47" />


---

## 📄 License

This project is intended for academic and portfolio purposes.
