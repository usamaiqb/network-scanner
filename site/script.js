(() => {
  const button = document.querySelector("#replay-scan");
  const count = document.querySelector("#device-count");
  const nodes = [...document.querySelectorAll(".device-node")];
  const label = button?.querySelector(".replay-label");
  const responseStatus = document.querySelector("#scan-response-status");
  const responseLabel = document.querySelector("#scan-response-label");
  const liveStatus = document.querySelector("#scan-live-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer;

  if (!button || !count || !label || !responseStatus || !responseLabel || !liveStatus) return;

  button.addEventListener("click", () => {
    window.clearTimeout(timer);
    nodes.forEach((node) => node.classList.remove("found"));
    count.textContent = "0";
    button.disabled = true;
    label.textContent = "Scanning…";
    button.setAttribute("aria-label", "Scanning sample network");
    responseStatus.classList.add("scanning");
    responseLabel.textContent = "Scanning…";
    liveStatus.textContent = "Scanning sample network.";

    if (reducedMotion.matches) {
      nodes.forEach((node) => node.classList.add("found"));
      count.textContent = String(nodes.length);
      finish();
      return;
    }

    if (nodes.length === 0) {
      finish();
      return;
    }

    let found = 0;
    const reveal = () => {
      nodes[found]?.classList.add("found");
      found += 1;
      count.textContent = String(found);
      if (found < nodes.length) {
        timer = window.setTimeout(reveal, 230);
      } else {
        timer = window.setTimeout(finish, 350);
      }
    };
    timer = window.setTimeout(reveal, 260);
  });

  function finish() {
    button.disabled = false;
    label.textContent = "Replay scan";
    button.setAttribute("aria-label", "Replay sample network scan");
    responseStatus.classList.remove("scanning");
    responseLabel.textContent = "All responding";
    liveStatus.textContent = `Sample scan complete. ${nodes.length} devices found.`;
  }
})();
