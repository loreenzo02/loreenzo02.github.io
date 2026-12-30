const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const t = (es, en) => (root.lang === "es" ? es : en);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// ---- Conversación ----
const ask = $("#ask");
const turns = [...document.querySelectorAll(".turn")];
const questionOf = (turn) => turn.querySelector(`.q [lang=${root.lang}]`).textContent;

function renderAsk() {
  const pending = turns.filter((turn) => !turn.classList.contains("on"));
  ask.replaceChildren(...pending.map((turn) => {
    const button = el("button", "", questionOf(turn));
    button.type = "button";
    button.addEventListener("click", () => answer(turn));
    return button;
  }));
  if (pending.length > 1) {
    const all = el("button", "all", t("Ver todas las respuestas", "Show all the answers"));
    all.type = "button";
    all.addEventListener("click", () => {
      pending.forEach(open);
      renderAsk();
      focusOn(pending[0]);
    });
    ask.append(all);
  }
}

function open(turn) {
  ask.before(turn);
  turn.classList.add("on");
}

function focusOn(turn) {
  turn.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  turn.querySelector(".q").focus({ preventScroll: true });
}

function answer(turn) {
  if (!turn.classList.contains("on")) {
    open(turn);
    renderAsk();
    if (!calm) typing(turn);
  }
  history.replaceState(null, "", `#${turn.id}`);
  focusOn(turn);
}

/** Puntos de "escribiendo" un momento antes de la respuesta. */
function typing(turn) {
  const body = turn.querySelector(".a");
  const dots = el("div", "dots");
  dots.append(el("i"), el("i"), el("i"));
  body.hidden = true;
  body.style.display = "none";
  body.before(dots);
  setTimeout(() => {
    dots.remove();
    body.hidden = false;
    body.style.display = "";
    turn.scrollIntoView({ behavior: "smooth", block: "start" }); // ahora ya hay altura para subirla arriba
  }, 650);
}

// Palabras que reconoce el campo de texto. Reglas, igual que el bot de alquiler.
const plain = (text) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
const RULES = [
  ["cerebro", /cerebro|brain|obsidian|wiki|apunte|\bnotas?\b|\bnotes?\b|tiempo libre|free time|fuera del trabajo|outside work|hobb|dia a dia/],
  ["contacto", /contact|correo|email|mail|escrib|hablar|hablo|llamar|telefono|linkedin|touch|hire|contrat|reach/],
  ["ml", /machine|learning|\bml\b|\btfm\b|modelo|model|datos|\bdata\b|hospital|tesis|thesis|predic/],
  ["ia", /\bia\b|\bai\b|\brag\b|agent|llm|inteligencia|intelligence|chatgpt|claude/],
  ["bot", /proyect|project|\bbot\b|whatsapp|hecho|built|build|portfolio|codigo|\bcode\b|github|ensena|show/],
  ["estudios", /estudi|study|studied|carrera|master|universi|degree|formacion|education|ingles|english|idioma/],
  ["trabajo", /trabaj|work|experien|empresa|company|companies|delonia|empathy|\bjob\b|puesto/],
  ["stack", /tecnolog|technolog|stack|lenguaje|language|java|react|python|spring|sabes|skill|herramient|tools/],
];

$("#write").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#msg");
  const text = input.value.trim();
  if (!text) return input.focus();
  input.value = "";
  const rule = RULES.find(([, pattern]) => pattern.test(plain(text)));
  if (rule) return answer(document.getElementById(rule[0]));

  const turn = el("section", "turn on");
  const body = el("div", "a");
  body.append(el("p", "", t(
    "Esa no me la sé. Contesto con reglas, sin IA, así que prefiero decírtelo a inventarme algo. Prueba con una de estas o escríbeme.",
    "I don't know that one. I answer with rules, not AI, so I'd rather say so than make something up. Try one of these or write to me.",
  )));
  turn.append(el("p", "typed", text), body);
  ask.before(turn);
  turn.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
});

// ---- Bot de alquiler: mismas reglas y mínimo que vivia-whatsapp-demo ----
const BOT = [
  { q: ["¿Cuántas personas viviríais en la vivienda?", "How many people would live in the flat?"],
    options: [["De 1 a 4", "1 to 4", 15], ["5 o más", "5 or more", 5]] },
  { q: ["¿Tenéis contrato indefinido?", "Do you have a permanent contract?"],
    options: [["Sí", "Yes", 35], ["No", "No", 10]] },
  { q: ["¿Cuánto ingresáis al mes entre todos?", "What's your combined monthly income?"],
    options: [["Menos de 900 €", "Under €900", 5], ["900 a 1.499 €", "€900 to €1,499", 20], ["1.500 € o más", "€1,500 or more", 35]] },
  { q: ["¿Tenéis mascotas?", "Any pets?"],
    options: [["Sí", "Yes", 5], ["No", "No", 15]] },
];
let given = [];

function renderBot() {
  const i = root.lang === "es" ? 0 : 1;
  const nodes = [];
  BOT.slice(0, given.length + 1).forEach((step, n) => {
    nodes.push(el("p", "", step.q[i]));
    if (n < given.length) {
      const option = step.options[given[n]];
      nodes.push(el("p", "mine", option[i]), el("p", "pts", `+${option[2]} ${t("puntos", "points")}`));
    }
  });
  const options = el("div", "opts");
  if (given.length < BOT.length) {
    BOT[given.length].options.forEach((option, n) => {
      const button = el("button", "", option[i]);
      button.type = "button";
      button.addEventListener("click", () => { given.push(n); renderBot(); $("#play .opts button").focus({ preventScroll: true }); });
      options.append(button);
    });
  } else {
    const total = given.reduce((sum, choice, n) => sum + BOT[n].options[choice][2], 0);
    const end = el("p", "end");
    end.append(el("b", "", `${total} %`), total >= 50
      ? t("Encajas: te ofrezco una visita.", "You're a match: I'm offering you a viewing.")
      : t("No llegas al 50 %, así que no hay visita.", "That's under 50%, so no viewing."));
    nodes.push(end);
    const again = el("button", "", t("Probar otra vez", "Try again"));
    again.type = "button";
    again.addEventListener("click", () => { given = []; renderBot(); $("#play .opts button").focus({ preventScroll: true }); });
    options.append(again);
  }
  $("#play").replaceChildren(...nodes, options);
}

// ---- Gráfica del TFM. La barra empieza en 0,5, que es acertar al azar ----
const AUC = [
  [["Regresión logística, la elegida", "Logistic regression, my choice"], 0.686, 0.681],
  [["Random forest", "Random forest"], 0.689, 0.688],
  [["XGBoost", "XGBoost"], 0.645, 0.665],
];
function renderAuc() {
  const format = new Intl.NumberFormat(root.lang, { minimumFractionDigits: 3 });
  $("#auc").replaceChildren(...AUC.map(([names, base, plus]) => {
    const model = el("div", "model", t(...names));
    [[base, "bar", t("Sin análisis", "No labs")], [plus, "bar plus", t("Con análisis", "With labs")]].forEach(([value, className, label]) => {
      const row = el("div", className);
      const track = el("span");
      const fill = el("i", "", label);
      fill.style.width = `${(value - 0.5) * 200}%`;
      track.append(fill);
      row.append(track, el("span", "", format.format(value)));
      model.append(row);
    });
    return model;
  }));
}

function render() {
  document.title = t("Alejandro Lorenzo · Desarrollador full stack e IA", "Alejandro Lorenzo · Full stack and AI developer");
  $("#msg").placeholder = t("Pregunta algo", "Ask something");
  renderAsk();
  renderBot();
  renderAuc();
}

$("#lang").addEventListener("click", () => {
  root.lang = t("en", "es");
  try { localStorage.setItem("lang", root.lang); } catch { /* sin almacenamiento, no se recuerda */ }
  render();
});

render();
const linked = turns.find((turn) => `#${turn.id}` === location.hash);
if (linked) answer(linked);
