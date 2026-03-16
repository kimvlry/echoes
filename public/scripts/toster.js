(function () {
  const ensureContainer = () => {
    let el = document.getElementById("toster");
    if (el) {
      return el;
    }
    el = document.createElement("div");
    el.id = "toster";
    document.body.appendChild(el);
    return el;
  };

  window.toster = function toster(message, options) {
    const opts = options || {};
    const type = opts.type || "info";
    const timeoutMs = typeof opts.timeoutMs === "number" ? opts.timeoutMs : 3500;

    const container = ensureContainer();
    const toast = document.createElement("div");
    toast.className = `toster__toast toster__toast--${type}`;
    toast.textContent = String(message || "");
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("is-hide");
      setTimeout(() => toast.remove(), 260);
    }, timeoutMs);
  };
})();

