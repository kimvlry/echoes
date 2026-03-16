document.addEventListener("DOMContentLoaded", () => {
  const getCurrentPath = () =>
    `${window.location.pathname}${window.location.search || ""}`;

  const setFormNext = (form, next) => {
    if (!form) {
      return;
    }
    const base = form.getAttribute("action") || "";
    const url = new URL(base, window.location.origin);
    url.searchParams.set("next", next || "/posts");
    form.setAttribute("action", `${url.pathname}?${url.searchParams.toString()}`);
  };

  const openModal = (id) => {
    window.location.hash = id;
    const modal = document.getElementById(id);
    const firstInput = modal ? modal.querySelector("input") : null;
    if (firstInput) {
      firstInput.focus();
    }
  };

  const loginForm = document.querySelector("#login-modal form");
  const registerForm = document.querySelector("#register-modal form");

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target !== modal) {
        return;
      }
      window.location.hash = "";
    });
  });

  document.querySelectorAll("[data-auth-open]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const target = el.getAttribute("data-auth-open");
      if (!target) {
        return;
      }

      e.preventDefault();
      const next = el.getAttribute("data-next") || getCurrentPath();

      if (target === "login") {
        setFormNext(loginForm, next);
        openModal("login-modal");
      } else if (target === "register") {
        setFormNext(registerForm, next);
        openModal("register-modal");
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") {
      return;
    }
    if (window.location.hash === "#login-modal" || window.location.hash === "#register-modal") {
      window.location.hash = "";
    }
  });
});
