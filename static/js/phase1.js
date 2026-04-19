/* ================================================
   IPL PREDICTOR — PHASE 1 JAVASCRIPT
   First Innings Score Predictor
   ================================================ */


/* ────────────────────────────────────────────────
   AUTOCOMPLETE SETUP
   Each player field gets its own autocomplete
   instance with its own endpoint and field IDs.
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
   Sets up event listeners for each config above.
──────────────────────────────────────────────── */

function initAutocomplete(config) {

    const input    = document.getElementById(config.inputId);
    const dropdown = document.getElementById(config.dropdownId);
    const hidden   = document.getElementById(config.hiddenId);

    let debounceTimer = null;

    // ── Listen for user typing ──
    input.addEventListener('input', () => {

        const query = input.value.trim();

        // Clear hidden value when user edits the field
        hidden.value = '';

        // Hide dropdown if query is too short
        if (query.length < 2) {
            closeDropdown(dropdown);
            return;
        }

        // Debounce — wait 250ms after user stops typing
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
        const items = dropdown.querySelectorAll('.autocomplete-item');
        const selected = dropdown.querySelector('.autocomplete-item.selected');
        let index = -1;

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
   AUTO-CALCULATE CRR (Phase 1)
   CRR = (current_score / balls_bowled) * 6
   balls_bowled = 120 - balls_remaining
──────────────────────────────────────────────── */

function autoCalculateCRR() {
    const currentScore   = parseInt(document.getElementById('current_score').value);
    const ballsRemaining = parseInt(document.getElementById('balls_remaining').value);

    if (!isNaN(currentScore) && !isNaN(ballsRemaining)) {
        const ballsBowled = 120 - ballsRemaining;
        if (ballsBowled > 0) {
            const crr = (currentScore / ballsBowled) * 6;
            document.getElementById('crr').value = crr.toFixed(2);
        } else {
            document.getElementById('crr').value = '0.00';
        }
    }
}

document.getElementById('current_score').addEventListener('input', autoCalculateCRR);
document.getElementById('balls_remaining').addEventListener('input', autoCalculateCRR);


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
            // mousedown fires before blur so dropdown stays open long enough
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
   VALIDATION
   Checks all fields before sending to Flask.
──────────────────────────────────────────────── */

function validatePhase1() {

    const fields = [
        { id: 'batting_team',     label: 'Batting Team'         },
        { id: 'bowling_team',     label: 'Bowling Team'         },
        { id: 'stadium',          label: 'Stadium'              },
        { id: 'pitch_type',       label: 'Pitch Type'           },
        { id: 'grass_cover',      label: 'Grass Cover'          },
        { id: 'moisture',         label: 'Moisture'             },
        { id: 'bounce_and_carry', label: 'Bounce & Carry'       },
        { id: 'current_score',    label: 'Current Score'        },
        { id: 'balls_remaining',  label: 'Balls Remaining'      },
        { id: 'wickets_fallen',   label: 'Wickets Fallen'       },
        { id: 'crr',              label: 'Current Run Rate'     }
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
    const batting  = document.getElementById('batting_team').value;
    const bowling  = document.getElementById('bowling_team').value;
    if (batting === bowling) {
        return 'Batting Team and Bowling Team cannot be the same.';
    }

    // Validate numeric ranges
    const currentScore   = parseInt(document.getElementById('current_score').value);
    const ballsRemaining = parseInt(document.getElementById('balls_remaining').value);
    const wicketsFallen  = parseInt(document.getElementById('wickets_fallen').value);
    const crr            = parseFloat(document.getElementById('crr').value);

    if (currentScore < 0 || currentScore > 400) {
        return 'Current Score must be between 0 and 400.';
    }
    if (ballsRemaining < 0 || ballsRemaining > 120) {
        return 'Balls Remaining must be between 0 and 120.';
    }
    if (wicketsFallen < 0 || wicketsFallen > 10) {
        return 'Wickets Fallen must be between 0 and 10.';
    }
    if (crr < 0 || crr > 54) {
        return 'Current Run Rate must be between 0 and 54.';
    }

    return null;   // null means no error
}


/* ────────────────────────────────────────────────
   SHOW / HIDE HELPERS
──────────────────────────────────────────────── */

function showError(message) {
    const errorBox = document.getElementById('error_box');
    const errorMsg = document.getElementById('error_message');
    const resultBox = document.getElementById('result_box');

    resultBox.style.display = 'none';
    errorMsg.textContent    = message;
    errorBox.style.display  = 'block';
}

function showResult(score) {
    const resultBox  = document.getElementById('result_box');
    const resultVal  = document.getElementById('result_value');
    const resultSub  = document.getElementById('result_sub');
    const errorBox   = document.getElementById('error_box');

    errorBox.style.display  = 'none';

    resultVal.className     = 'result-value';   // Reset classes
    resultVal.textContent   = `${score} runs`;
    resultSub.textContent   = 'Predicted Final Score for this innings';
    resultBox.style.display = 'block';
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setButtonLoading(isLoading) {
    const btn = document.getElementById('predict_btn');
    if (isLoading) {
        btn.disabled   = true;
        btn.innerHTML  = '<span class="spinner"></span> Predicting...';
    } else {
        btn.disabled   = false;
        btn.innerHTML  = '🎯 Predict Final Score';
    }
}


/* ────────────────────────────────────────────────
   MAIN PREDICT FUNCTION
   Called when user clicks the Predict button.
──────────────────────────────────────────────── */

function predictPhase1() {

    // ── Step 1: Validate ──
    const validationError = validatePhase1();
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
        current_score    : document.getElementById('current_score').value,
        balls_remaining  : document.getElementById('balls_remaining').value,
        wickets_fallen   : document.getElementById('wickets_fallen').value,
        crr              : document.getElementById('crr').value,
        batter           : document.getElementById('batter_value').value,
        non_striker      : document.getElementById('non_striker_value').value,
        bowler           : document.getElementById('bowler_value').value
    };

    // ── Step 3: Set button to loading state ──
    setButtonLoading(true);

    // ── Step 4: Send POST request to Flask ──
    fetch('/predict_phase1', {
        method  : 'POST',
        headers : { 'Content-Type': 'application/json' },
        body    : JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        setButtonLoading(false);
        if (data.status === 'success') {
            showResult(data.predicted_score);
        } else {
            showError('Prediction failed: ' + data.message);
        }
    })
    .catch(() => {
        setButtonLoading(false);
        showError('Network error. Please check if the Flask server is running.');
    });
}