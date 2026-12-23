/* ============================================================
   TEMPLATE PORTFÓLIO ROXO — interações
   EDITE AQUI: e-mail de contato e habilidades exibidas.
   ============================================================ */
const CONTACT_EMAIL = "rennanpenga@gmail.com";

const SKILLS = {
  dados: [
    ["Power BI", "DAX · dashboards · análise"],
    ["SQL", "consulta e organização de dados"],
    ["Python", "análise e automação"],
    ["Tableau", "visualização de dados"],
  ],
  web: [
    ["HTML", "estrutura das páginas"],
    ["CSS", "layout, responsividade e animação"],
    ["JavaScript", "interações · em estudo"],
    ["GitHub Pages", "publicação de sites"],
  ],
  ferramentas: [
    ["GitHub", "repositórios e versionamento"],
    ["SharePoint", "fontes e documentos corporativos"],
    ["ETL", "preparação de dados para BI"],
  ],
};

const header = document.querySelector(".site-header");
const menuOverlay = document.getElementById("menuOverlay");
const menuButton = document.getElementById("menuButton");
const menuClose = document.getElementById("menuClose");
const themeToggle = document.getElementById("themeToggle");

function updateHeader() {
  const nearEnd = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 420;
  header.classList.toggle("compact", window.scrollY > window.innerHeight * 1.5 && !nearEnd);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

function setMenu(open) {
  menuOverlay.classList.toggle("open", open);
  menuOverlay.setAttribute("aria-hidden", String(!open));
  menuButton.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
}
menuButton.addEventListener("click", () => setMenu(true));
menuClose.addEventListener("click", () => setMenu(false));
menuOverlay.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
document.querySelectorAll(".menu-group-title").forEach((button) => {
  button.addEventListener("click", () => button.closest(".menu-group").classList.toggle("open"));
});

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("portfolio-theme", next);
});

document.querySelectorAll(".reveal").forEach((element) => element.classList.add("visible"));

document.querySelectorAll("[data-count]").forEach((element) => {
  const target = Number(element.dataset.count);
  const started = performance.now();
  const duration = 1200;
  function tick(now) {
    const progress = Math.min((now - started) / duration, 1);
    element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
});

const skillTable = document.getElementById("skillTable");
function renderSkills(area) {
  skillTable.innerHTML = SKILLS[area]
    .map(([name, detail], index) => `
      <div class="skill-row" style="animation-delay:${index * 70}ms">
        <strong>${name}</strong>
        <span><em>0${index + 1}</em> · ${detail}</span>
      </div>`)
    .join("");
}
document.querySelectorAll("[data-skill-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-skill-tab]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    renderSkills(button.dataset.skillTab);
  });
});
renderSkills("dados");

document.querySelectorAll(".faq-item > button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const wasOpen = item.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach((faq) => {
      faq.classList.remove("open");
      faq.querySelector("button span").textContent = "+";
    });
    if (!wasOpen) {
      item.classList.add("open");
      button.querySelector("span").textContent = "−";
    }
  });
});

document.getElementById("copyEmail").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    button.textContent = "E-mail copiado ✓";
  } catch {
    button.textContent = CONTACT_EMAIL;
  }
  setTimeout(() => { button.textContent = "Copiar e-mail"; }, 2200);
});

document.getElementById("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const subject = encodeURIComponent(`Contato pelo portfólio — ${data.get("nome")}`);
  const body = encodeURIComponent(`${data.get("mensagem")}\n\n— ${data.get("nome")} (${data.get("email")})`);
  document.getElementById("formStatus").textContent = "Abrindo seu e-mail…";
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
});

document.getElementById("year").textContent = new Date().getFullYear();

/* Fundo dither animado do hero: pontos que respiram em ondas. */
const canvas = document.getElementById("ditherCanvas");
const context = canvas.getContext("2d");
let width = 0;
let height = 0;
let mouseX = 0.5;
let mouseY = 0.35;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

canvas.parentElement.addEventListener("pointermove", (event) => {
  const rect = canvas.parentElement.getBoundingClientRect();
  mouseX = (event.clientX - rect.left) / rect.width;
  mouseY = (event.clientY - rect.top) / rect.height;
});

function drawDither(time) {
  context.clearRect(0, 0, width, height);
  const gap = width < 640 ? 13 : 16;
  for (let y = gap; y < height; y += gap) {
    for (let x = gap; x < width; x += gap) {
      const nx = x / width;
      const ny = y / height;
      const edge = Math.pow(Math.abs(nx - 0.5) * 2, 2.2) + Math.pow(ny, 2.4);
      const mouseDistance = Math.hypot(nx - mouseX, ny - mouseY);
      const wave = Math.sin(nx * 9 + ny * 5 + time * 0.0011) * 0.5 + 0.5;
      const strength = Math.max(0, edge * 0.72 + wave * 0.22 + Math.max(0, 0.32 - mouseDistance) * 0.8 - 0.18);
      if (strength <= 0.02) continue;
      context.beginPath();
      context.fillStyle = `rgba(255,255,255,${Math.min(strength, 0.78)})`;
      context.arc(x, y, 0.7 + strength * 2.1, 0, Math.PI * 2);
      context.fill();
    }
  }
  requestAnimationFrame(drawDither);
}
drawDither(0);

/* Segurança: nenhum conteúdo pode ficar preso invisível por animação. */
setTimeout(() => {
  document.querySelectorAll(".reveal:not(.visible)").forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.5) element.classList.add("visible");
  });
}, 2500);

/* Parallax do fundo do hero: a ilustração sobe a ~2/3 da velocidade do conteúdo */
(function heroParallax() {
  const god = document.querySelector(".hero-god");
  const canvas = document.getElementById("ditherCanvas");
  const hero = document.querySelector(".hero");
  if (!god || !hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  function update() {
    ticking = false;
    const y = Math.min(window.scrollY, hero.offsetHeight);
    const shift = `translateY(${y * 0.34}px)`;
    god.style.transform = shift;
    if (canvas) canvas.style.transform = shift;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();


/* Parallax suave nas imagens dos cards, projetos e panorâmica */
(function cardParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const imgs = document.querySelectorAll(".feature-card img, .project-media img, .panorama");
  let ticking = false;
  function update() {
    ticking = false;
    const vh = window.innerHeight;
    imgs.forEach(img => {
      const r = img.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const progress = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5
      img.style.transform = `translateY(${progress * -26}px)`;
    });
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();

/* Animações extras: progresso, parallax geral, reveal em tudo */
(function premiumFx(){
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bar=document.createElement("div");bar.className="scroll-progress";document.body.appendChild(bar);
  const targets=document.querySelectorAll(".panorama,.trajectory-art img,.footer-art img,.section-head");
  let ticking=false;
  function update(){
    const max=document.documentElement.scrollHeight-innerHeight;
    bar.style.width=(max>0?(scrollY/max)*100:0)+"%";
    targets.forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
      const p=(r.top+r.height/2-innerHeight/2)/innerHeight;
      el.style.transform=`translateY(${p*-18}px)`;});
    ticking=false;
  }
  addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});
  update();
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target);}}),{threshold:.12});
  document.querySelectorAll(".reveal:not(.visible),.feature-card,.project,.cert-card").forEach(el=>{el.classList.add("reveal");io.observe(el);});
})();
