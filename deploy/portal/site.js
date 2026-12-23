(function () {
  "use strict";
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
  var toggle = document.getElementById("menuToggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
    });
  }
  var filters = document.getElementById("filters");
  if (filters) {
    filters.addEventListener("click", function (e) {
      var btn = e.target.closest(".filter-btn");
      if (!btn) return;
      filters.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var f = btn.getAttribute("data-filter") || "all";
      document.querySelectorAll("#products .product-card").forEach(function (card) {
        var cat = card.getAttribute("data-cat") || "";
        var show = f === "all" || cat.split(/\s+/).indexOf(f) !== -1;
        card.style.display = show ? "" : "none";
      });
    });
  }
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nome = document.getElementById("nome").value.trim();
      var email = document.getElementById("email").value.trim();
      var assunto = document.getElementById("assunto").value;
      var msg = document.getElementById("msg").value.trim();
      var body = "Nome: " + nome + "\nE-mail: " + email + "\n\n" + msg;
      var mailto = "mailto:admin@hrapp.com.br?subject=" + encodeURIComponent("[HRapp] " + assunto) + "&body=" + encodeURIComponent(body);
      var note = document.getElementById("formNote");
      if (note) note.style.display = "block";
      window.location.href = mailto;
    });
  }
})();
