const $ = (id) => document.getElementById(id);

// Saved data (stays in this browser only)
let data = { breaks: [], checks: [], tips: [] };
try { data = JSON.parse(localStorage.getItem("calmshift")) || data; } catch (e) {}
const save = () => {
  try { localStorage.setItem("calmshift", JSON.stringify(data)); } catch (e) {}
};

// Feature 1: two-minute break timer
let left = 120;
let timer = null;
const showTime = () => {
  $("time").textContent = `0${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};
function stop() {
  clearInterval(timer);
  timer = null;
  $("start").textContent = "Start break";
}
$("start").addEventListener("click", () => {
  if (timer) { stop(); $("start").textContent = "Resume"; return; }
  if (left === 0) left = 120;
  $("start").textContent = "Pause";
  const end = Date.now() + left * 1000;
  timer = setInterval(() => {
    left = Math.max(0, Math.round((end - Date.now()) / 1000));
    showTime();
    $("step").textContent = left > 80 ? "Look about 20 feet away." : left > 40 ? "Roll your shoulders slowly." : "Breathe slowly and relax.";
    if (left === 0) {
      stop();
      $("step").textContent = "Break complete. Well done!";
      data.breaks.push(new Date().toDateString());
      save();
      showProgress();
    }
  }, 250);
});
$("reset").addEventListener("click", () => {
  stop();
  left = 120;
  showTime();
  $("step").textContent = "Press start, then look away from your screen.";
});

// Feature 2: check-in form with validation
$("checkForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const mood = document.querySelector('input[name="mood"]:checked');
  const sleep = $("sleep").value;
  if (!mood) { $("checkMsg").textContent = "Choose how you are feeling."; return; }
  if (sleep === "" || !$("sleep").validity.valid) {
    $("checkMsg").textContent = "Enter sleep hours from 0 to 14, in steps of 0.5.";
    return;
  }
  const pain = [...document.querySelectorAll('input[name="pain"]:checked')].map((box) => box.value);
  data.checks.unshift({ date: new Date().toDateString(), mood: mood.value, sleep, pain });
  save();
  showProgress();
  $("checkForm").reset();
  $("checkMsg").textContent = pain.includes("Eye strain") ? "Saved. Try the 20-20-20 eye rest guide." : "Saved. See Progress for your history.";
});

// Feature 3: filter the guides
document.querySelectorAll("#filters button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#filters button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    document.querySelectorAll("article").forEach((card) => {
      card.hidden = button.dataset.cat !== "all" && card.dataset.cat !== button.dataset.cat;
    });
  });
});

// Adds a list item safely (textContent stops HTML injection)
function addItem(list, text) {
  const item = document.createElement("li");
  item.textContent = text;
  $(list).append(item);
}

// Feature 4: progress chart and history
function showProgress() {
  $("chart").textContent = "";
  let week = 0;
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const count = data.breaks.filter((d) => d === day.toDateString()).length;
    week += count;
    const column = document.createElement("div");
    const bar = document.createElement("span");
    bar.style.height = `${Math.min(count, 8) * 12}%`; // height depends on data
    column.append(String(count), bar, day.toDateString().slice(0, 3));
    $("chart").append(column);
  }
  $("summary").textContent = `${week} breaks in the last 7 days, ${data.checks.length} check-ins saved.`;
  $("history").textContent = "";
  data.checks.slice(0, 5).forEach((c) => addItem("history", `${c.date}: ${c.mood}, ${c.sleep} h sleep, ${c.pain.join(", ") || "no discomfort"}`));
  $("tips").textContent = "";
  data.tips.forEach((tip) => addItem("tips", `${tip} (Pending review)`));
}

// Feature 5: anonymous tip form
$("tipForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const tip = $("tip").value.trim();
  if (tip.length < 10) { $("tipMsg").textContent = "Write at least 10 characters."; return; }
  data.tips.unshift(tip);
  save();
  showProgress();
  $("tipForm").reset();
  $("tipMsg").textContent = "Tip saved. Status: pending review.";
});

$("clear").addEventListener("click", () => {
  data = { breaks: [], checks: [], tips: [] };
  save();
  showProgress();
});

showProgress();
