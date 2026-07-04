function initGame() {
  const startButton = document.querySelector("#startButton");
  const resetButton = document.querySelector("#resetButton");
  const scoreValue = document.querySelector("#scoreValue");
  const bestValue = document.querySelector("#bestValue");

  const buttonMap = {
    redButton: document.querySelector("#redButton"),
    blueButton: document.querySelector("#blueButton"),
    yellowButton: document.querySelector("#yellowButton"),
    greenButton: document.querySelector("#greenButton")
  };

  const soundMap = {
    redButton: 523.25,
    blueButton: 659.25,
    yellowButton: 783.99,
    greenButton: 392.0
  };

  const state = {
    sequence: [],
    userIndex: 0,
    isPlaying: false,
    isWaiting: false,
    score: 0,
    bestScore: Number(localStorage.getItem("colorGameBestScore") || 0)
  };

  let audioContext;

  const message = document.createElement("p");
  message.id = "message";
  message.textContent = "Press Start Game to begin.";
  document.body.appendChild(message);

  function ensureAudioContext() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  function playTone(frequency, duration = 1, volume = 0.08, type = "sine") {
    ensureAudioContext();
    if (!audioContext) {
      return;
    }

    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function playButtonTone(colorName) {
    playTone(soundMap[colorName], 0.25, 0.08);
  }

  function playSuccessSound() {
    playTone(659.25, 0.12, 0.08);
    setTimeout(() => playTone(783.99, 0.12, 0.08), 90);
  }

  function playFailureSound() {
    playTone(220, 0.22, 0.09, "triangle");
    setTimeout(() => playTone(180, 0.24, 0.09, "triangle"), 90);
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function flashButton(button, duration = 320) {
    button.classList.add("active");
    setTimeout(() => button.classList.remove("active"), duration);
  }

  function flashAllButtons() {
    Object.values(buttonMap).forEach((button) => flashButton(button, 250));
  }

  function setButtonsEnabled(isEnabled) {
    Object.values(buttonMap).forEach((button) => {
      button.disabled = !isEnabled;
    });
  }

  function showMessage(text) {
    message.textContent = text;
  }

  function updateScoreDisplay() {
    scoreValue.textContent = state.score;
    bestValue.textContent = state.bestScore;
  }

  function pickNextColor() {
    const colors = Object.keys(buttonMap);
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function resetGame() {
    state.sequence = [];
    state.userIndex = 0;
    state.isPlaying = false;
    state.isWaiting = false;
    state.score = 0;
    updateScoreDisplay();
    setButtonsEnabled(false);
    showMessage("Game reset. Press Start Game to play again.");
  }

  async function playSequence() {
    state.isPlaying = true;
    state.isWaiting = false;
    setButtonsEnabled(false);
    showMessage("Watch the sequence!");

    for (const colorName of state.sequence) {
      flashButton(buttonMap[colorName]);
      playButtonTone(colorName);
      await wait(700);
    }

    state.isPlaying = false;
    state.isWaiting = true;
    state.userIndex = 0;
    setButtonsEnabled(true);
    showMessage("Your turn! Repeat the pattern.");
  }

  function handleButtonClick(colorName) {
    if (state.isPlaying || !state.isWaiting) {
      return;
    }

    flashButton(buttonMap[colorName], 250);
    playButtonTone(colorName);

    const expectedColor = state.sequence[state.userIndex];

    if (colorName !== expectedColor) {
      state.isPlaying = false;
      state.isWaiting = false;
      setButtonsEnabled(false);
      flashAllButtons();
      playFailureSound();
      showMessage("Wrong move! Press Start Game to try again.");
      return;
    }

    state.userIndex += 1;

    if (state.userIndex === state.sequence.length) {
      state.isWaiting = false;
      setButtonsEnabled(false);
      state.score += 1;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        localStorage.setItem("colorGameBestScore", state.bestScore);
      }
      updateScoreDisplay();
      playSuccessSound();
      showMessage("Great! Next round!");
      state.sequence.push(pickNextColor());
      setTimeout(() => {
        playSequence();
      }, 900);
    }
  }

  function startGame() {
    state.sequence = [pickNextColor()];
    state.userIndex = 0;
    state.score = 0;
    updateScoreDisplay();
    playSuccessSound();
    playSequence();
  }

  Object.entries(buttonMap).forEach(([colorName, button]) => {
    button.addEventListener("click", () => handleButtonClick(colorName));
  });

  startButton.addEventListener("click", startGame);
  resetButton.addEventListener("click", resetGame);

  updateScoreDisplay();
  resetGame();
}

document.addEventListener("DOMContentLoaded", initGame);

