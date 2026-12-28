const emails = Array.isArray(window.MOCK_EMAILS) ? window.MOCK_EMAILS : [];

let currentIndex = 0;
let history = []; // Stack of { email, action }
const decisions = {
  trash: [],
  keep: []
};

const cardArea = document.getElementById("card-area");
const counterEl = document.getElementById("counter");
const btnTrash = document.getElementById("btn-trash");
const btnKeep = document.getElementById("btn-keep");
const btnUndo = document.getElementById("btn-undo");

const SWIPE_THRESHOLD = 90;

function updateControls() {
  const hasCurrent = currentIndex < emails.length;
  btnTrash.disabled = !hasCurrent;
  btnKeep.disabled = !hasCurrent;
  btnUndo.disabled = history.length === 0;

  if (emails.length === 0) {
    counterEl.textContent = "0 / 0";
  } else if (!hasCurrent) {
    counterEl.textContent = `${emails.length} / ${emails.length}`;
  } else {
    counterEl.textContent = `${currentIndex + 1} / ${emails.length}`;
  }
}

function escapeHTML(str = "") {
  return String(str)
    .replaceAll("&", "&")
    .replaceAll("<", "<")
    .replaceAll(">", ">")
    .replaceAll('"', """);
}

function attachDragListeners(card) {
  let startX = 0;
  let currentX = 0;
  let dragging = false;

  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    startX = e.clientX;
    currentX = 0;
    card.setPointerCapture(e.pointerId);
    card.classList.add("dragging");
  });

  card.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    currentX = e.clientX - startX;
    const rotate = currentX * 0.06;
    card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;

    card.classList.toggle("swipe-left", currentX < -25);
    card.classList.toggle("swipe-right", currentX > 25);
  });

  function finishDrag(e) {
    if (!dragging) return;
    dragging = false;
    card.classList.remove("dragging");
    if (card.hasPointerCapture(e.pointerId)) {
      card.releasePointerCapture(e.pointerId);
    }

    if (currentX <= -SWIPE_THRESHOLD) {
      decide("trash");
    } else if (currentX >= SWIPE_THRESHOLD) {
      decide("keep");
    } else {
      card.style.transform = "";
      card.classList.remove("swipe-left", "swipe-right");
    }
  }

  card.addEventListener("pointerup", finishDrag);
  card.addEventListener("pointercancel", finishDrag);
}

function render() {
  updateControls();

  if (emails.length === 0) {
    cardArea.innerHTML = `
      <div class="empty-state">
        <h2>No emails found</h2>
        <p>Add items to MOCK_EMAILS to start swiping.</p>
      </div>
    `;
    return;
  }

  if (currentIndex >= emails.length) {
    cardArea.innerHTML = `
      <div class="empty-state">
        <h2>All caught up</h2>
        <p>Trash/Archive: ${decisions.trash.length} · Keep: ${decisions.keep.length}</p>
      </div>
    `;
    return;
  }

  const email = emails[currentIndex];
  cardArea.innerHTML = `
    <article class="card" id="active-card">
      <div>
        <div class="card-meta">
          <span class="card-sender">${escapeHTML(email.sender)}</span>
          <span>${escapeHTML(email.date || "")}</span>
        </div>
        <h2 class="card-subject">${escapeHTML(email.subject || "(No subject)")}</h2>
        <p class="card-snippet">${escapeHTML(email.snippet || "")}</p>
      </div>
      <div class="card-footer">
        ${escapeHTML(email.senderEmail || "")}${email.category ? ` · ${escapeHTML(email.category)}` : ""}
      </div>
    </article>
  `;

  const activeCard = document.getElementById("active-card");
  attachDragListeners(activeCard);
}

function decide(action) {
  if (currentIndex >= emails.length) return;
  if (action !== "trash" && action !== "keep") return;

  const email = emails[currentIndex];
  decisions[action].push(email);
  history.push({ email, action });
  currentIndex += 1;
  render();
}

function undo() {
  if (history.length === 0) return;

  const last = history.pop();
  currentIndex = Math.max(0, currentIndex - 1);

  const list = decisions[last.action];
  const idx = list.findIndex((item) => item.id === last.email.id);
  if (idx !== -1) {
    list.splice(idx, 1);
  }

  render();
}

btnTrash.addEventListener("click", () => decide("trash"));
btnKeep.addEventListener("click", () => decide("keep"));
btnUndo.addEventListener("click", undo);

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    decide("trash");
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    decide("keep");
  } else if (e.key === "Backspace" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z")) {
    e.preventDefault();
    undo();
  }
});

render();
