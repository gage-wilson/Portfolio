// Waits for HTML file to be fully loaded before running the JavaScript file
document.addEventListener("DOMContentLoaded", () => {

    // Element Initialzation
    const rollButton = document.getElementById("rollButton");
    const resetButton = document.getElementById("resetButton");
    const rollArea = document.querySelector(".rolling_container");
    const diceContainer = document.querySelector(".dice_container");
    const dice = document.querySelectorAll(".die");
    const messageContainer = document.querySelector(".message_container");

    // Creates positioning for pips for die faces
    const pipPositions = {
        1: [[50, 50]],
        2: [[25, 25], [75, 75]],
        3: [[25, 25], [50, 50], [75, 75]],
        4: [[25, 25], [75, 25], [25, 75], [75, 75]],
        5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
        6: [[25, 25], [25, 50], [25, 75], [75, 25], [75, 50], [75, 75]] 
    };

    // Keeps track of points in all categories
    const scores = {
        Ones: null, Twos: null, Threes: null, Fours: null, Fives: null, Sixes: null,
        Sum: null, Bonus: null, "Three of a Kind": null, "Four of a Kind": null,
        "Full House": null, "Small Straight": null, "Large Straight": null,
        Chance: null, Yahtzee: null, TotalSum: null
    };

    // Variable Initialization
    let rollsThisRound = 0;
    let roundActive = false;

    // Toggles the "held" state for dice
    dice.forEach((die, i) => updateDieValue(die, i + 1));
    dice.forEach(die => die.addEventListener("click", () => {
        if (rollsThisRound === 0) return;
        die.classList.toggle("die_keep");
    }));

    // Calls function to print inital message on screen
    updateMessage();

    // Provides functionality for the "Roll" button
    rollButton.addEventListener("click", () => {
        if (rollsThisRound === 3) return;
        rollsThisRound++;
        roundActive = true;
        rollButton.disabled = true;
        diceContainer.style.visibility = "hidden";

        // Chooses "unheld" dice
        const diceToRoll = Array.from(dice).filter(die => !die.classList.contains("die_keep"));
        let finishedAnimations = 0;

        // Changes the value on dice randomly
        diceToRoll.forEach(die => {
            const randomValue = Math.floor(Math.random() * 6) + 1;
            updateDieValue(die, randomValue);

            // Clones the dice for rolling animation
            const dieClone = die.cloneNode(true);
            dieClone.classList.add("die_clone");
            rollArea.appendChild(dieClone);

            // Creates random movement for dice rolling animation
            const offsetX = Math.random() * (rollArea.clientWidth - 60) - (rollArea.clientWidth / 2 - 30);
            const offsetY = Math.random() * (rollArea.clientHeight - 60) - (rollArea.clientHeight / 2 - 30);
            const rotate = Math.random() * 720 + 360;

            // Initial animation state
            dieClone.style.transform = `translate(0, -150%) rotate(0deg)`;
            dieClone.style.transition = "transform 1s cubic-bezier(0.25, 1, 0.5, 1)";

            // Animates the rolling of the dice
            requestAnimationFrame(() => {
                dieClone.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotate}deg)`;
            });

            // Returns the dice to the center of the rolling container in animation
            setTimeout(() => {
                dieClone.style.transition = "transform 0.8s ease-in-out";
                dieClone.style.transform = `translate(0px, 0px) rotate(${rotate + 720}deg)`;
            }, 1200);

            // Ends the animation
            setTimeout(() => {
                dieClone.remove();
                finishedAnimations++;
                if (finishedAnimations === diceToRoll.length) {
                    rollButton.disabled = false;
                    diceContainer.style.visibility = "visible";
                    updatePotentialScores();
                    updateMessage();
                }
            }, 2200);
        });

        // Disables the roll button if all dice are "held"
        if (diceToRoll.length === 0) {
            updateMessage();
            rollButton.disabled = false;
            diceContainer.style.visibility = "visible";
        }
    });

    // Changes the pips on the dice depending on their values
    function updateDieValue(die, value) {
        die.dataset.value = value;
        die.innerHTML = "";
        pipPositions[value].forEach(([x, y]) => {
            const pip = document.createElement("div");
            pip.classList.add("pip");
            pip.style.left = `${x}%`;
            pip.style.top = `${y}%`;
            pip.style.transform = "translate(-50%, -50%)";
            die.appendChild(pip);
        });
    }

    // Shows the possible amount of points for each category based on the current dice values
    function updatePotentialScores() {
        const diceValues = Array.from(dice).map(d => parseInt(d.dataset.value));
        document.querySelectorAll(".scoreboard tr").forEach(tr => {
            const cat = tr.children[0]?.textContent;
            const td = tr.children[1];
            if (!cat || !(cat in scores) || ["Sum", "Bonus", "TotalSum"].includes(cat)) return;
            if (scores[cat] === null) {
                const potential = calculateCategoryScore(cat, diceValues);
                td.textContent = potential > 0 ? potential : "";
                td.classList.toggle("potential", potential > 0);
                td.style.color = potential > 0 ? "#F5C542" : "";
            }
        });
    }

    // Functionality for saving points in scoreboard
    document.querySelectorAll(".scoreboard tr").forEach(tr => {
        const td = tr.children[1];
        td?.addEventListener("click", () => {
            const category = tr.children[0]?.textContent;
            if (!category || scores[category] !== null || rollsThisRound === 0) return;

            // Calculates total points for a category based on current dice values
            const diceValues = Array.from(dice).map(d => parseInt(d.dataset.value));
            const points = calculateCategoryScore(category, diceValues);

            // Saves and displays the saved points on scoreboard
            td.textContent = points;
            td.classList.remove("potential");
            td.style.color = "white";
            scores[category] = points;

            // Clears the potential scores from the scoreboard
            document.querySelectorAll(".scoreboard tr").forEach(r => {
                const cat = r.children[0]?.textContent;
                const cell = r.children[1];
                if (!cat || !(cat in scores) || scores[cat] !== null) return;
                cell.textContent = "";
                cell.classList.remove("potential");
                cell.style.color = "";
            });

            // Calls function to change the value in a category
            // Calls function to prepare for next round
            // Calls functions to change the message on screen
            updateTotals();
            startNextRound();
            updateMessage();
        });
    });

    // Calculates the score for each category based on dice values
    function calculateCategoryScore(category, diceValues) {
        switch(category) {
            case "Ones": return sumOfValue(diceValues,1);
            case "Twos": return sumOfValue(diceValues,2);
            case "Threes": return sumOfValue(diceValues,3);
            case "Fours": return sumOfValue(diceValues,4);
            case "Fives": return sumOfValue(diceValues,5);
            case "Sixes": return sumOfValue(diceValues,6);
            case "Three of a Kind": return hasNOfAKind(diceValues,3)?sumAll(diceValues):0;
            case "Four of a Kind": return hasNOfAKind(diceValues,4)?sumAll(diceValues):0;
            case "Full House": return isFullHouse(diceValues)?25:0;
            case "Small Straight": return isSmallStraight(diceValues)?30:0;
            case "Large Straight": return isLargeStraight(diceValues)?40:0;
            case "Chance": return sumAll(diceValues);
            case "Yahtzee": return hasNOfAKind(diceValues,5)?50:0;
            default: return 0;
        }
    }

    // Helper Functions
    function sumOfValue(values, n) { return values.filter(v => v===n).reduce((a,b)=>a+b,0); }
    function sumAll(values) { return values.reduce((a,b)=>a+b,0); }
    function hasNOfAKind(values, n) { const counts={}; values.forEach(v => counts[v]=(counts[v]||0)+1); return Object.values(counts).some(c => c>=n); }
    function isFullHouse(values) { const counts={}; values.forEach(v => counts[v]=(counts[v]||0)+1); const vals = Object.values(counts); return vals.includes(3) && vals.includes(2); }
    function isSmallStraight(values) { const unique = [...new Set(values)].sort((a,b)=>a-b); const straights = [[1,2,3,4],[2,3,4,5],[3,4,5,6]]; return straights.some(s => s.every(v => unique.includes(v))); }
    function isLargeStraight(values) { const unique = [...new Set(values)].sort((a,b)=>a-b); return JSON.stringify(unique) === JSON.stringify([1,2,3,4,5]) || JSON.stringify(unique) === JSON.stringify([2,3,4,5,6]); }

    // Updates total and shows value for "Total Sum" category after the last category is filled
    function updateTotals() {
    const upperCats = ["Ones","Twos","Threes","Fours","Fives","Sixes"];
    if (upperCats.every(cat => scores[cat] !== null)) {
        const upperSum = upperCats.reduce((sum,cat)=>sum + (scores[cat]||0),0);
        scores.Sum = upperSum;
        scores.Bonus = upperSum >= 63 ? 35 : 0;
    }

    // Calculates total score
    const scoringCats = ["Ones","Twos","Threes","Fours","Fives","Sixes","Three of a Kind","Four of a Kind","Full House","Small Straight","Large Straight","Chance","Yahtzee"];
    const total = scoringCats.reduce((sum, cat) => sum + (scores[cat] || 0), 0);
    scores.TotalSum = total;

    // Changes what is displayed on the scoreboard
    document.querySelectorAll(".scoreboard tr").forEach(tr => {
        const cat = tr.children[0]?.textContent;
        const td = tr.children[1];
        if (!cat || !td) return;

        if (cat in scores && scores[cat] !== null) {
            td.textContent = scores[cat];
        }

        if (cat === "Total Sum") {
            const allFilled = ["Ones", "Twos", "Threes", "Fours", "Fives", "Sixes", "Three of a Kind", "Four of a Kind", 
            "Full House", "Small Straight", "Large Straight", "Chance", "Yahtzee"].every(c => scores[c] != null);
            td.textContent = allFilled? scores.TotalSum: "";

        }
    });
}

    // Prepares for next round after points are selected
    function startNextRound() {
        rollsThisRound = 0;
        roundActive = false;
        dice.forEach(die => die.classList.remove("die_keep"));
        rollButton.disabled = false;
    }

    // Restarts the game
    resetButton.addEventListener("click", () => { 
        rollsThisRound = 0;
        roundActive = false;

        // Resets dice to be in order: 1, 2, 3, 4, 5
        dice.forEach((die, index) => {
            die.classList.remove("die_keep");
            updateDieValue(die, index + 1);
        });

        // Resets scores
        for (const cat in scores) scores[cat] = null;

        // Clears scoreboard
        document.querySelectorAll(".scoreboard tr").forEach((tr, i) => {
            if (i === 0) return;
            const td = tr.children[1];
            if (td) {
                td.textContent = "";
                td.classList.remove("potential");
                td.style.color = "";
            }
        });

        // Enables the "roll" button
        // Makes the dice container visible
        // Calls function to change the message on screen
        rollButton.disabled = false;
        diceContainer.style.visibility = "visible";
        updateMessage();
    });

    // Functionality for changing the message on screen
    function updateMessage() {
        const rollsLeft = 3 - rollsThisRound;
        const cats = ["Ones","Twos","Threes","Fours","Fives","Sixes","Three of a Kind","Four of a Kind","Full House","Small Straight","Large Straight","Chance","Yahtzee"];
        const remaining = cats.filter(cat => scores[cat] === null).length;

        // End of game message
        if (remaining === 0) {
            messageContainer.innerHTML = `<div style="text-align:center">Well Played!</div><div style="text-align:center">Points: ${scores.TotalSum}</div>`;
            return;
        }

        // Shows start of game message, then shows rolls left and score throughout the game
        if (rollsLeft === 3 && scores.TotalSum === null)  {
            messageContainer.textContent = "Roll the dice to begin";

        } 
        else if (rollsLeft === 3) {
            messageContainer.innerHTML = `<div style="text-align:center">Rolls Left: 3</div><div style="text-align:center">Current Score: ${scores.TotalSum ?? "0"}</div>`;
        }
        else if (rollsLeft > 0) {
            messageContainer.innerHTML = `<div style="text-align:center">Rolls Left: ${rollsLeft}</div><div style="text-align:center">Current Score: ${scores.TotalSum ?? "0"}</div>`;
        } 
        else {
            messageContainer.innerHTML = `<div style="text-align:center">Rolls Left: 0 - Select your points</div><div style="text-align:center">Current Score: ${scores.TotalSum ?? "0"}</div>`;
        }
    }
});