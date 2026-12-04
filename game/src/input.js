export function createInput() {
  return { left: false, right: false, up: false, down: false, brake: false, course: null };
}

export function attachInput(input, canvas, actions) {
  const keyMap = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    ShiftLeft: "brake", ShiftRight: "brake",
  };
  window.addEventListener("keydown", (event) => {
    const dir = keyMap[event.code];
    if (dir) { input[dir] = true; input.course = null; event.preventDefault(); }
    if (event.code === "Space") { actions.scan(); event.preventDefault(); }
    if (event.code === "KeyE") actions.interact();
    if (event.code === "KeyR") actions.restart();
  });
  window.addEventListener("keyup", (event) => {
    const dir = keyMap[event.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const sx = (event.clientX - rect.left) * scaleX;
    const sy = (event.clientY - rect.top) * scaleY;
    actions.setCourse(sx, sy);
  });
  document.getElementById("scanBtn").addEventListener("click", () => actions.scan());
  document.getElementById("mineBtn").addEventListener("click", () => actions.interact());
  document.getElementById("restartBtn").addEventListener("click", () => actions.restart());
  document.getElementById("summaryRestart").addEventListener("click", () => actions.restart());
}
