import os
import json
import joblib
import numpy as np
from flask import Flask, request, jsonify, render_template
from catboost import CatBoostRegressor, CatBoostClassifier

app = Flask(__name__)

with open("./player_stats/batter_stats.json", "r") as f:
    BATTER_STATS = json.load(f)

with open("./player_stats/bowler_stats.json", "r") as f:
    BOWLER_STATS = json.load(f)

print(f"Loaded {len(BATTER_STATS)} batters and {len(BOWLER_STATS)} bowlers.")

# CatBoost Regressor
phase1_model = CatBoostRegressor()
phase1_model.load_model("./models/phase1/catboost_model.cbm")

# Scaler and Label Encoders
phase1_scaler   = joblib.load("./models/phase1/scaler.pkl")
phase1_encoders = joblib.load("./models/phase1/label_encoders.pkl")

print("Phase 1 model loaded successfully.")

# CatBoost Classifier
phase2_model = CatBoostClassifier()
phase2_model.load_model("./models/phase2/catboost_clf.cbm")

# Scaler and Label Encoders
phase2_scaler   = joblib.load("./models/phase2/scaler.pkl")
phase2_encoders = joblib.load("./models/phase2/label_encoders.pkl")

print("Phase 2 model loaded successfully.")

def encode_categoricals(data_dict, encoders):
    """
    Encodes categorical fields in data_dict using the
    provided label encoders. Returns the same dict with
    encoded integer values in place of string values.
    """
    categorical_cols = [
        'batting_team', 'bowling_team', 'stadium',
        'pitch_type', 'grass_cover', 'moisture', 'bounce_and_carry'
    ]
    for col in categorical_cols:
        le = encoders[col]
        data_dict[col] = int(le.transform([data_dict[col]])[0])
    return data_dict

def get_batter_stats(name):
    """
    Returns batter_avg and batter_sr for a given player name.
    Falls back to dataset mean if player not found.
    """
    if name in BATTER_STATS:
        return BATTER_STATS[name]['batter_avg'], BATTER_STATS[name]['batter_sr']
    # Fallback — dataset mean values
    return 30.0, 125.0


def get_bowler_stats(name):
    """
    Returns bowler_econ and bowler_avg for a given player name.
    Falls back to dataset mean if player not found.
    """
    if name in BOWLER_STATS:
        return BOWLER_STATS[name]['bowler_econ'], BOWLER_STATS[name]['bowler_avg']
    # Fallback — dataset mean values
    return 8.5, 28.0

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/phase1')
def phase1():
    return render_template('phase1.html')

@app.route('/phase2')
def phase2():
    return render_template('phase2.html')

@app.route('/suggest_batter')
def suggest_batter():
    query = request.args.get('q', '').strip().lower()
    if not query:
        return jsonify([])
    suggestions = [
        name for name in BATTER_STATS.keys()
        if query in name.lower()
    ]
    suggestions = sorted(suggestions)[:10]   # Max 10 suggestions
    return jsonify(suggestions)


@app.route('/suggest_bowler')
def suggest_bowler():
    query = request.args.get('q', '').strip().lower()
    if not query:
        return jsonify([])
    suggestions = [
        name for name in BOWLER_STATS.keys()
        if query in name.lower()
    ]
    suggestions = sorted(suggestions)[:10]   # Max 10 suggestions
    return jsonify(suggestions)

@app.route('/predict_phase1', methods=['POST'])
def predict_phase1():
    try:
        data = request.get_json()

        # --- Fetch player stats ---
        batter_avg, batter_sr             = get_batter_stats(data['batter'])
        non_striker_avg, non_striker_sr   = get_batter_stats(data['non_striker'])
        bowler_econ, bowler_avg           = get_bowler_stats(data['bowler'])

        # --- Build input dict ---
        input_dict = {
            'batting_team'    : data['batting_team'],
            'bowling_team'    : data['bowling_team'],
            'stadium'         : data['stadium'],
            'pitch_type'      : data['pitch_type'],
            'grass_cover'     : data['grass_cover'],
            'moisture'        : data['moisture'],
            'bounce_and_carry': data['bounce_and_carry'],
            'current_score'   : float(data['current_score']),
            'balls_remaining' : float(data['balls_remaining']),
            'wickets_fallen'  : float(data['wickets_fallen']),
            'crr'             : float(data['crr']),
            'batter_avg'      : batter_avg,
            'batter_sr'       : batter_sr,
            'non_striker_avg' : non_striker_avg,
            'non_striker_sr'  : non_striker_sr,
            'bowler_econ'     : bowler_econ,
            'bowler_avg'      : bowler_avg
        }

        # --- Encode categoricals ---
        input_dict = encode_categoricals(input_dict, phase1_encoders)

        # --- Build feature array in correct column order ---
        feature_order = [
            'batting_team', 'bowling_team', 'stadium', 'pitch_type',
            'grass_cover', 'moisture', 'bounce_and_carry',
            'current_score', 'balls_remaining', 'wickets_fallen', 'crr',
            'batter_avg', 'batter_sr', 'non_striker_avg', 'non_striker_sr',
            'bowler_econ', 'bowler_avg'
        ]
        input_array = np.array([[input_dict[col] for col in feature_order]])

        # --- Scale ---
        input_scaled = phase1_scaler.transform(input_array)

        # --- Predict ---
        predicted_score = phase1_model.predict(input_scaled)[0]
        predicted_score = max(0, round(float(predicted_score)))

        return jsonify({
            'status'         : 'success',
            'predicted_score': predicted_score
        })

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@app.route('/predict_phase2', methods=['POST'])
def predict_phase2():
    try:
        data = request.get_json()

        # --- Fetch player stats ---
        batter_avg, batter_sr             = get_batter_stats(data['batter'])
        non_striker_avg, non_striker_sr   = get_batter_stats(data['non_striker'])
        bowler_econ, bowler_avg           = get_bowler_stats(data['bowler'])

        # --- Build input dict ---
        input_dict = {
            'batting_team'    : data['batting_team'],
            'bowling_team'    : data['bowling_team'],
            'stadium'         : data['stadium'],
            'pitch_type'      : data['pitch_type'],
            'grass_cover'     : data['grass_cover'],
            'moisture'        : data['moisture'],
            'bounce_and_carry': data['bounce_and_carry'],
            'target_score'    : float(data['target_score']),
            'current_score'   : float(data['current_score']),
            'runs_needed'     : float(data['runs_needed']),
            'balls_remaining' : float(data['balls_remaining']),
            'wickets_left'    : float(data['wickets_left']),
            'crr'             : float(data['crr']),
            'rrr'             : float(data['rrr']),
            'batter_avg'      : batter_avg,
            'batter_sr'       : batter_sr,
            'non_striker_avg' : non_striker_avg,
            'non_striker_sr'  : non_striker_sr,
            'bowler_econ'     : bowler_econ,
            'bowler_avg'      : bowler_avg
        }

        # --- Encode categoricals ---
        input_dict = encode_categoricals(input_dict, phase2_encoders)

        # --- Build feature array in correct column order ---
        feature_order = [
            'batting_team', 'bowling_team', 'stadium', 'pitch_type',
            'grass_cover', 'moisture', 'bounce_and_carry',
            'target_score', 'current_score', 'runs_needed',
            'balls_remaining', 'wickets_left', 'crr', 'rrr',
            'batter_avg', 'batter_sr', 'non_striker_avg', 'non_striker_sr',
            'bowler_econ', 'bowler_avg'
        ]
        input_array = np.array([[input_dict[col] for col in feature_order]])

        # --- Scale ---
        input_scaled = phase2_scaler.transform(input_array)

        # --- Predict ---
        win_probability = float(phase2_model.predict_proba(input_scaled)[0][1])
        prediction      = 'Win' if win_probability >= 0.5 else 'Loss'
        confidence      = round(win_probability * 100, 2) if prediction == 'Win' \
                          else round((1 - win_probability) * 100, 2)

        return jsonify({
            'status'         : 'success',
            'prediction'     : prediction,
            'confidence'     : confidence
        })

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)