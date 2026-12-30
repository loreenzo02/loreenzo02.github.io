const root = document.documentElement;

document.getElementById("lang").addEventListener("click", () => {
  root.lang = root.lang === "es" ? "en" : "es";
  try { localStorage.setItem("lang", root.lang); } catch { /* sin almacenamiento, no se recuerda */ }
  drawAuc();
});

// Mismas reglas y mismo mínimo que lib/conversation/{questions,scoring}.ts en vivia-whatsapp-demo.
const demo = document.getElementById("demo");
function updateScore() {
  const total = [...new FormData(demo).values()].reduce((sum, points) => sum + Number(points), 0);
  document.getElementById("score").textContent = total;
  document.getElementById("bar").style.width = `${total}%`;
  demo.classList.toggle("out", total < 50);
}
demo.addEventListener("change", updateScore);
demo.addEventListener("submit", (event) => event.preventDefault());

// AUC en test de las dos iteraciones del TFM. La barra empieza en 0,5, que es acertar al azar.
const AUC = [
  { es: "Regresión logística (elegida)", en: "Logistic regression (chosen)", values: [0.686, 0.681] },
  { es: "Random forest", en: "Random forest", values: [0.689, 0.688] },
  { es: "XGBoost", en: "XGBoost", values: [0.645, 0.665] },
];
function drawAuc() {
  const format = new Intl.NumberFormat(root.lang, { minimumFractionDigits: 3 });
  document.getElementById("auc").innerHTML = AUC.map((model) => `<div><b>${model[root.lang]}</b>${model.values
    .map((v, i) => `<div class="row${i ? " second" : ""}"><i style="width:${(v - 0.5) * 200}%"></i><span>${format.format(v)}</span></div>`)
    .join("")}</div>`).join("");
}

updateScore();
drawAuc();
