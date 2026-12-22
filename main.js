// Portfolio v2: small, dependency-free enhancements. The page works without it.
document.documentElement.classList.add("js");

// Header border once the page scrolls
const header = document.querySelector(".top");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Fade sections in as they arrive (skipped for reduced motion via CSS)
const revealables = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );
  revealables.forEach((el) => io.observe(el));
} else {
  revealables.forEach((el) => el.classList.add("is-in"));
}

// Project index filters
const filters = document.querySelectorAll(".filter");
const rows = document.querySelectorAll(".row");
const count = document.querySelector(".index__count");

function applyFilter(area) {
  let shown = 0;
  rows.forEach((row) => {
    const match = area === "all" || row.dataset.area === area;
    row.hidden = !match;
    if (match) shown++;
  });
  filters.forEach((btn) => {
    const on = btn.dataset.filter === area;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  count.textContent = `Showing ${shown} of ${rows.length} projects`;
}

filters.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.filter)));
applyFilter("all");
