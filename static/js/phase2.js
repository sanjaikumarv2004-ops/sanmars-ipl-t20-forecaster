/* ================================================
   IPL PREDICTOR — PHASE 2 JAVASCRIPT
   Second Innings Win Predictor
   ================================================ */


/* ────────────────────────────────────────────────
   AUTOCOMPLETE SETUP
──────────────────────────────────────────────── */

const autocompleteConfigs = [
    {
        inputId    : 'batter_input',
        dropdownId : 'batter_dropdown',
        hiddenId   : 'batter_value',
        endpoint   : '/suggest_batter'
    },
    {
        inputId    : 'non_striker_input',
        dropdownId : 'non_striker_dropdown',
        hiddenId   : 'non_striker_value',
        endpoint   : '/suggest_batter'       // Non-striker uses batter stats
    },
    {
        inputId    : 'bowler_input',
        dropdownId : 'bowler_dropdown',
        hiddenId   : 'bowler_value',
        endpoint   : '/suggest_bowler'
    }
];


/* ────────────────────────────────────────────────
   AUTOCOMPLETE INITIALIZATION
──────────────────────────────────────────────── */

function initAutocomplete(config) {

    const input    = document.getElementById(config.inputId);
    const dropdown = document.getElementById(config.dropdownId);
    const hidden   = document.getElementById(config.hiddenId);

    let debounceTimer = null;

    // ── Listen for user typing ──
    input.addEventListener('input', () => {

        const query = input.value.trim();

        hidden.value = '';

        if (query.length < 2) {
            closeDropdown(dropdown);
            return;
        }

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            fetchSuggestions(query, config.endpoint, dropdown, input, hidden);
        }, 250);
    });

    // ── Close dropdown when clicking outside ──
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !dropdown.contains(e.target)) {
            closeDropdown(dropdown);
        }
    });

    // ── Keyboard navigation ──
    input.addEventListener('keydown', (e) => {
        const items    = dropdown.querySelectorAll('.autocomplete-item');
        const selected = dropdown.querySelector('.autocomplete-item.selected');
        let index      = -1;

        if (selected) {
            index = Array.from(items).indexOf(selected);
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (index < items.length - 1) {
                if (selected) selected.classList.remove('selected');
                items[index + 1].classList.add('selected');
                items[index + 1].scrollIntoView({ block: 'nearest' });
            }
        }

        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (index > 0) {
                if (selected) selected.classList.remove('selected');
                items[index - 1].classList.add('selected');
                items[index - 1].scrollIntoView({ block: 'nearest' });
            }
        }

        else if (e.key === 'Enter') {
            e.preventDefault();
            if (selected) {
                selectItem(selected.textContent, input, hidden, dropdown);
            }
        }

        else if (e.key === 'Escape') {
            closeDropdown(dropdown);
        }
    });
}


/* ────────────────────────────────────────────────
   FETCH SUGGESTIONS FROM FLASK
──────────────────────────────────────────────── */

function fetchSuggestions(query, endpoint, dropdown, input, hidden) {
    fetch(`${endpoint}?q=${encodeURIComponent(query)}`)
        .then(res => res.json())
        .then(names => {
            renderDropdown(names, dropdown, input, hidden);
        })
        .catch(() => {
            closeDropdown(dropdown);
        });
}


/* ────────────────────────────────────────────────
   RENDER DROPDOWN ITEMS
──────────────────────────────────────────────── */

function renderDropdown(names, dropdown, input, hidden) {

    dropdown.innerHTML = '';

    if (names.length === 0) {
        closeDropdown(dropdown);
        return;
    }

    names.forEach(name => {
        const item = document.createElement('div');
        item.classList.add('autocomplete-item');
        item.textContent = name;

        item.addEventListener('mousedown', (e) => {
            e.preventDefault();
            selectItem(name, input, hidden, dropdown);
        });

        dropdown.appendChild(item);
    });

    dropdown.classList.add('active');
}


/* ────────────────────────────────────────────────
   SELECT AN ITEM FROM THE DROPDOWN
──────────────────────────────────────────────── */

function selectItem(name, input, hidden, dropdown) {
    input.value  = name;
    hidden.value = name;
    closeDropdown(dropdown);
}


/* ────────────────────────────────────────────────
   CLOSE DROPDOWN
──────────────────────────────────────────────── */

function closeDropdown(dropdown) {
    dropdown.classList.remove('active');
    dropdown.innerHTML = '';
}


/* ────────────────────────────────────────────────
   INITIALIZE ALL AUTOCOMPLETE FIELDS
──────────────────────────────────────────────── */

autocompleteConfigs.forEach(config => initAutocomplete(config));


/* ────────────────────────────────────────────────
   AUTO-CALCULATE RUNS NEEDED, CRR & RRR (Phase 2)
   runs_needed = target_score - current_score
   CRR = (current_score / balls_bowled) * 6
         balls_bowled = 120 - balls_remaining
   RRR = (runs_needed / balls_remaining) * 6
──────────────────────────────────────────────── */

function autoCalculateFields() {
    const target         = parseInt(document.getElementById('target_score').value);
    const current        = parseInt(document.getElementById('current_score').value);
    const ballsRemaining = parseInt(document.getElementById('balls_remaining').value);

    // ── Runs Needed ──
    if (!isNaN(target) && !isNaN(current)) {
        const runsNeeded = target - current;
        document.getElementById('runs_needed').value = runsNeeded >= 0 ? runsNeeded : 0;
    }

    // ── CRR ──
    if (!isNaN(current) && !isNaN(ballsRemaining)) {
        const ballsBowled = 120 - ballsRemaining;
        if (ballsBowled > 0) {
            const crr = (current / ballsBowled) * 6;
            document.getElementById('crr').value = crr.toFixed(2);
        } else {
            document.getElementById('crr').value = '0.00';
        }
    }

    // ── RRR ──
    if (!isNaN(target) && !isNaN(current) && !isNaN(ballsRemaining)) {
        const runsNeeded = target - current;
        if (ballsRemaining > 0) {
            const rrr = (runsNeeded / ballsRemaining) * 6;
            document.getElementById('rrr').value = rrr.toFixed(2);
        } else {
            document.getElementById('rrr').value = '0.00';
        }
    }
}

document.getElementById('target_score').addEventListener('input', autoCalculateFields);
document.getElementById('current_score').addEventListener('input', autoCalculateFields);
document.getElementById('balls_remaining').addEventListener('input', autoCalculateFields);


/* ────────────────────────────────────────────────
   VALIDATION
──────────────────────────────────────────────── */

function validatePhase2() {

    const fields = [
        { id: 'batting_team',     label: 'Batting Team'          },
        { id: 'bowling_team',     label: 'Bowling Team'          },
        { id: 'stadium',          label: 'Stadium'               },
        { id: 'pitch_type',       label: 'Pitch Type'            },
        { id: 'grass_cover',      label: 'Grass Cover'           },
        { id: 'moisture',         label: 'Moisture'              },
        { id: 'bounce_and_carry', label: 'Bounce & Carry'        },
        { id: 'target_score',     label: 'Target Score'          },
        { id: 'current_score',    label: 'Current Score'         },
        { id: 'runs_needed',      label: 'Runs Needed'           },
        { id: 'balls_remaining',  label: 'Balls Remaining'       },
        { id: 'wickets_left',     label: 'Wickets Left'          },
        { id: 'crr',              label: 'Current Run Rate'      },
        { id: 'rrr',              label: 'Required Run Rate'     }
    ];

    for (const field of fields) {
        const el = document.getElementById(field.id);
        if (!el || el.value === '' || el.value === null) {
            return `Please fill in: ${field.label}`;
        }
    }

    // Validate player selections via hidden fields
    if (!document.getElementById('batter_value').value) {
        return 'Please select a Batter from the suggestions.';
    }
    if (!document.getElementById('non_striker_value').value) {
        return 'Please select a Non Striker from the suggestions.';
    }
    if (!document.getElementById('bowler_value').value) {
        return 'Please select a Bowler from the suggestions.';
    }

    // Validate batting and bowling teams are different
    const batting = document.getElementById('batting_team').value;
    const bowling = document.getElementById('bowling_team').value;
    if (batting === bowling) {
        return 'Batting Team and Bowling Team cannot be the same.';
    }

    // Validate numeric ranges
    const targetScore    = parseInt(document.getElementById('target_score').value);
    const currentScore   = parseInt(document.getElementById('current_score').value);
    const runsNeeded     = parseInt(document.getElementById('runs_needed').value);
    const ballsRemaining = parseInt(document.getElementById('balls_remaining').value);
    const wicketsLeft    = parseInt(document.getElementById('wickets_left').value);
    const crr            = parseFloat(document.getElementById('crr').value);
    const rrr            = parseFloat(document.getElementById('rrr').value);

    if (targetScore < 0 || targetScore > 400) {
        return 'Target Score must be between 0 and 400.';
    }
    if (currentScore < 0 || currentScore > 400) {
        return 'Current Score must be between 0 and 400.';
    }
    if (currentScore >= targetScore) {
        return 'Current Score must be less than Target Score.';
    }
    if (runsNeeded < 0 || runsNeeded > 400) {
        return 'Runs Needed must be between 0 and 400.';
    }
    if (runsNeeded !== targetScore - currentScore) {
        return `Runs Needed must equal Target Score minus Current Score (${targetScore - currentScore}).`;
    }
    if (ballsRemaining < 0 || ballsRemaining > 120) {
        return 'Balls Remaining must be between 0 and 120.';
    }
    if (wicketsLeft < 0 || wicketsLeft > 10) {
        return 'Wickets Left must be between 0 and 10.';
    }
    if (crr < 0 || crr > 54) {
        return 'Current Run Rate must be between 0 and 54.';
    }
    if (rrr < 0 || rrr > 54) {
        return 'Required Run Rate must be between 0 and 54.';
    }

    return null;    // null means no error
}


/* ────────────────────────────────────────────────
   SHOW / HIDE HELPERS
──────────────────────────────────────────────── */

function showError(message) {
    const errorBox  = document.getElementById('error_box');
    const errorMsg  = document.getElementById('error_message');
    const resultBox = document.getElementById('result_box');

    resultBox.style.display = 'none';
    errorMsg.textContent    = message;
    errorBox.style.display  = 'block';
}

function showResult(prediction, confidence) {
    const resultBox = document.getElementById('result_box');
    const resultVal = document.getElementById('result_value');
    const resultSub = document.getElementById('result_sub');
    const errorBox  = document.getElementById('error_box');

    errorBox.style.display = 'none';

    // Apply win/loss color class
    resultVal.className  = 'result-value';
    resultVal.classList.add(prediction === 'Win' ? 'win' : 'loss');

    const emoji          = prediction === 'Win' ? '🏆' : '❌';
    resultVal.textContent = `${emoji} ${prediction}`;
    resultSub.textContent = `Confidence: ${confidence}%`;

    resultBox.style.display = 'block';
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setButtonLoading(isLoading) {
    const btn = document.getElementById('predict_btn');
    if (isLoading) {
        btn.disabled  = true;
        btn.innerHTML = '<span class="spinner"></span> Predicting...';
    } else {
        btn.disabled  = false;
        btn.innerHTML = '🏆 Predict Match Outcome';
    }
}


/* ────────────────────────────────────────────────
   MAIN PREDICT FUNCTION
   Called when user clicks the Predict button.
──────────────────────────────────────────────── */

function predictPhase2() {

    // ── Step 1: Validate ──
    const validationError = validatePhase2();
    if (validationError) {
        showError(validationError);
        return;
    }

    // ── Step 2: Build payload ──
    const payload = {
        batting_team     : document.getElementById('batting_team').value,
        bowling_team     : document.getElementById('bowling_team').value,
        stadium          : document.getElementById('stadium').value,
        pitch_type       : document.getElementById('pitch_type').value,
        grass_cover      : document.getElementById('grass_cover').value,
        moisture         : document.getElementById('moisture').value,
        bounce_and_carry : document.getElementById('bounce_and_carry').value,
        target_score     : document.getElementById('target_score').value,
        current_score    : document.getElementById('current_score').value,
        runs_needed      : document.getElementById('runs_needed').value,
        balls_remaining  : document.getElementById('balls_remaining').value,
        wickets_left     : document.getElementById('wickets_left').value,
        crr              : document.getElementById('crr').value,
        rrr              : document.getElementById('rrr').value,
        batter           : document.getElementById('batter_value').value,
        non_striker      : document.getElementById('non_striker_value').value,
        bowler           : document.getElementById('bowler_value').value
    };

    // ── Step 3: Set button to loading state ──
    setButtonLoading(true);

    // ── Step 4: Send POST request to Flask ──
    fetch('/predict_phase2', {
        method  : 'POST',
        headers : { 'Content-Type': 'application/json' },
        body    : JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        setButtonLoading(false);
        if (data.status === 'success') {
            showResult(data.prediction, data.confidence);
        } else {
            showError('Prediction failed: ' + data.message);
        }
    })
    .catch(() => {
        setButtonLoading(false);
        showError('Network error. Please check if the Flask server is running.');
    });
}