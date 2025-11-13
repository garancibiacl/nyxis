// Navbar mobile toggle (accesible y robusto)
const btnMenu = document.getElementById("btnMenu");
const menuMobile = document.getElementById("menuMobile");
const menuBackdrop = document.getElementById("menuBackdrop");
const body = document.body;

// Utilidades de animación (Tailwind utilities ya en HTML)
const enterClasses = ["opacity-100", "translate-y-0"];
const exitClassesRemove = ["opacity-0", "-translate-y-2"];

// Soporte motion-reduce
const prefersReduced =
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function withNoMotion(cb) {
  if (!menuMobile) return;
  if (prefersReduced) {
    const prev = menuMobile.style.transitionDuration;
    menuMobile.style.transitionDuration = "1ms";
    cb();
    setTimeout(() => {
      menuMobile.style.transitionDuration = prev || "";
    }, 0);
  } else {
    cb();
  }
}

let lastFocused = null;
let releaseTrap = null;

function setExpanded(isOpen) {
  if (btnMenu) btnMenu.setAttribute("aria-expanded", String(isOpen));
  if (menuMobile) menuMobile.setAttribute("aria-hidden", String(!isOpen));
}

function getFocusable() {
  if (!menuMobile) return [];
  return Array.prototype.slice.call(
    menuMobile.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

function trapFocus() {
  const els = getFocusable();
  if (!els.length) return null;
  const first = els[0];
  const last = els[els.length - 1];
  function onKey(e) {
    if (e.key !== "Tab") return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  menuMobile.addEventListener("keydown", onKey);
  return () => menuMobile.removeEventListener("keydown", onKey);
}

function showBackdrop(show) {
  if (!menuBackdrop) return;
  if (show) {
    menuBackdrop.classList.remove("hidden");
  } else {
    menuBackdrop.classList.add("hidden");
  }
}

function lockScroll(lock) {
  if (lock) {
    body.classList.add("overflow-hidden");
  } else {
    body.classList.remove("overflow-hidden");
  }
}

function openMenu() {
  if (!btnMenu || !menuMobile) return;
  if (!menuMobile.classList.contains("hidden")) return; // ya abierto
  lastFocused = document.activeElement;
  setExpanded(true);
  // Toggle icono a 'close' y aria-label
  const icoBurger = btnMenu.querySelector('[data-icon="burger"]');
  const icoClose = btnMenu.querySelector('[data-icon="close"]');
  if (icoBurger && icoClose) {
    if (prefersReduced) {
      icoBurger.style.display = "none";
      icoClose.style.display = "";
    } else {
      icoBurger.classList.add("opacity-0", "rotate-90");
      icoBurger.classList.remove("opacity-100", "rotate-0");
      icoClose.classList.remove("opacity-0", "-rotate-90");
      icoClose.classList.add("opacity-100", "rotate-0");
    }
  }
  btnMenu.setAttribute("aria-label", "Cerrar menú");
  showBackdrop(true);
  lockScroll(true);
  menuMobile.classList.remove("hidden");
  // aplicar animación de entrada
  withNoMotion(() => {
    menuMobile.classList.remove("opacity-0", "-translate-y-2");
    menuMobile.classList.add("opacity-100", "translate-y-0");
  });
  // foco
  const focusables = getFocusable();
  const target = focusables[0] || menuMobile;
  try {
    target.focus({ preventScroll: true });
  } catch (_) {
    target.focus();
  }
  releaseTrap = trapFocus();
}

function closeMenu(restore = true) {
  if (!btnMenu || !menuMobile) return;
  if (menuMobile.classList.contains("hidden")) return; // ya cerrado
  setExpanded(false);
  // Toggle icono a 'burger' y aria-label
  const icoBurger = btnMenu.querySelector('[data-icon="burger"]');
  const icoClose = btnMenu.querySelector('[data-icon="close"]');
  if (icoBurger && icoClose) {
    if (prefersReduced) {
      icoBurger.style.display = "";
      icoClose.style.display = "none";
    } else {
      icoBurger.classList.remove("opacity-0", "rotate-90");
      icoBurger.classList.add("opacity-100", "rotate-0");
      icoClose.classList.add("opacity-0", "-rotate-90");
      icoClose.classList.remove("opacity-100", "rotate-0");
    }
  }
  btnMenu.setAttribute("aria-label", "Abrir menú");
  showBackdrop(false);
  lockScroll(false);
  // animación de salida
  withNoMotion(() => {
    menuMobile.classList.remove("opacity-100", "translate-y-0");
    menuMobile.classList.add("opacity-0", "-translate-y-2");
  });
  if (releaseTrap) {
    releaseTrap();
    releaseTrap = null;
  }
  // esperar el fin de transición
  setTimeout(
    () => {
      menuMobile.classList.add("hidden");
      if (restore && lastFocused && typeof lastFocused.focus === "function") {
        try {
          lastFocused.focus({ preventScroll: true });
        } catch (_) {
          lastFocused.focus();
        }
      }
    },
    prefersReduced ? 1 : 200
  );
}

function toggleMenu() {
  if (!menuMobile) return;
  if (menuMobile.classList.contains("hidden")) openMenu();
  else closeMenu();
}

// Eventos de interacción (PointerEvent con fallback)
if (btnMenu) {
  if (window.PointerEvent) {
    btnMenu.addEventListener("pointerup", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenu();
    });
  } else {
    let ignoreNextClick = false;
    btnMenu.addEventListener(
      "touchend",
      (e) => {
        ignoreNextClick = true;
        e.preventDefault();
        e.stopPropagation();
        toggleMenu();
        setTimeout(() => (ignoreNextClick = false), 350);
      },
      { passive: false }
    );
    btnMenu.addEventListener("click", (e) => {
      if (ignoreNextClick) {
        e.preventDefault();
        return;
      }
      toggleMenu();
    });
  }
  // Teclado
  btnMenu.addEventListener("keydown", (e) => {
    const k = e.key || e.code;
    if (k === "Enter" || k === " " || k === "Spacebar") {
      e.preventDefault();
      toggleMenu();
    }
  });
}

// Cerrar con ESC
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

// Cerrar con clic fuera (backdrop)
if (menuBackdrop) {
  if (window.PointerEvent) {
    menuBackdrop.addEventListener("pointerup", () => closeMenu(false));
  } else {
    menuBackdrop.addEventListener("click", () => closeMenu(false));
    menuBackdrop.addEventListener("touchend", () => closeMenu(false));
  }
}

// Cerrar al navegar (delegación en enlaces del panel)
if (menuMobile) {
  menuMobile.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a) closeMenu(false);
  });
}

// Cerrar al pasar a >= md
const mq = window.matchMedia("(min-width: 768px)");
function handleBp(e) {
  if (e.matches) closeMenu(false);
}
if (mq.addEventListener) mq.addEventListener("change", handleBp);
else mq.addListener(handleBp);

// Theme toggle with localStorage (desktop + mobile)
const toggleTheme = document.getElementById("toggleTheme");
const mobileToggleTheme = document.getElementById("mobileToggleTheme");
const mobileThemeText = document.getElementById("mobileThemeText");
const faviconEl = document.getElementById("favicon");
const rootEl = document.documentElement;
const storedTheme = localStorage.getItem("theme");
if (
  storedTheme === "dark" ||
  (!storedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)
) {
  rootEl.classList.add("dark");
}

function setFaviconForTheme() {
  if (!faviconEl) return;
  const isDark = rootEl.classList.contains("dark");
  const href = isDark
    ? "assets/images/isotipo-nyxis-white.png"
    : "assets/images/isotipo-nyxis.png";
  if (faviconEl.getAttribute("href") !== href)
    faviconEl.setAttribute("href", href);
}

function syncThemeUI() {
  const isDark = rootEl.classList.contains("dark");
  if (toggleTheme) toggleTheme.setAttribute("aria-checked", String(isDark));
  if (mobileToggleTheme)
    mobileToggleTheme.setAttribute("aria-checked", String(isDark));
  if (mobileThemeText)
    mobileThemeText.textContent = isDark ? "Modo claro" : "Modo oscuro";
  setFaviconForTheme();
}

function toggleThemeHandler() {
  const isDark = rootEl.classList.toggle("dark");
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch (_) {}
  syncThemeUI();
  setFaviconForTheme();
  // micro-animación del knob en móvil
  if (!prefersReduced && mobileToggleTheme) {
    const knob = mobileToggleTheme.querySelector(".relative .inline-block");
    if (knob) {
      knob.classList.add("scale-95");
      setTimeout(() => knob.classList.remove("scale-95"), 150);
    }
  }
}

if (toggleTheme) toggleTheme.addEventListener("click", toggleThemeHandler);
if (mobileToggleTheme)
  mobileToggleTheme.addEventListener("click", toggleThemeHandler);
// Initialize UI state
syncThemeUI();
// Loader hide on load (with fallback)
const loaderEl = document.getElementById("appLoader");
function hideLoader() {
  if (!loaderEl) return;
  try {
    document.body.removeAttribute("aria-busy");
  } catch (_) {}
  if (prefersReduced) {
    loaderEl.style.display = "none";
    return;
  }
  loaderEl.classList.add("opacity-0");
  setTimeout(() => {
    if (loaderEl) loaderEl.style.display = "none";
  }, 320);
}
// When all resources finish loading
window.addEventListener("load", () => {
  setTimeout(hideLoader, 150);
});
// Fallback in case load is delayed
setTimeout(hideLoader, 4500);

// Year in footer
const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();

// Gallery (Opción A): tarjetas de proyectos + lightbox
const track = document.getElementById("galeriaTrack");
const prev = document.getElementById("galPrev");
const next = document.getElementById("galNext");

var projects = [
  {
    title: "Aires acondicionados",
    category: "Climatización",
    cover: "assets/gallery/aire-acondicionado/portada.jpg",
    images: [
      {
        src: "assets/gallery/aire-acondicionado/portada.jpg",
        caption: "Aire acondicionado - Portada",
      },
      {
        src: "assets/gallery/aire-acondicionado/aire-acondicionado-1.jpg",
        caption: "Aire acondicionado - Instalación 1",
      },
      {
        src: "assets/gallery/aire-acondicionado/aire-acondicionado-2.jpg",
        caption: "Aire acondicionado - Instalación 2",
      },
      {
        src: "assets/gallery/aire-acondicionado/aire-acondicionado-3.jpg",
        caption: "Aire acondicionado - Instalación 3",
      },
    ],
  },
  {
    title: "Aires acondicionados data center huechun",
    category: "Climatización",
    cover:
      "assets/gallery/aires-acondicionados-data-center-huechun/portada.jpg",
    images: [
      {
        src: "assets/gallery/aires-acondicionados-data-center-huechun/portada.jpg",
        caption: "Huechún - Portada",
      },
      {
        src: "assets/gallery/aires-acondicionados-data-center-huechun/aire-huechun-1.jpg",
        caption: "Huechún - Instalación 1",
      },
      {
        src: "assets/gallery/aires-acondicionados-data-center-huechun/aire-huechun-2.jpg",
        caption: "Huechún - Instalación 2",
      },
      {
        src: "assets/gallery/aires-acondicionados-data-center-huechun/aire-huechun-3.jpg",
        caption: "Huechún - Instalación 3",
      },
    ],
  },
  {
    title: "Empalmes",
    category: "Eléctrico",
    cover: "assets/gallery/empalmes/portada.jpg",
    images: [
      {
        src: "assets/gallery/empalmes/portada.jpg",
        caption: "Empalme - Portada",
      },
      {
        src: "assets/gallery/empalmes/empalmes-1.jpg",
        caption: "Empalme - Gabinetes inversores",
      },
      {
        src: "assets/gallery/empalmes/empalmes-2.jpg",
        caption: "Empalme - Caja estanca en poste",
      },
      {
        src: "assets/gallery/empalmes/empalmes-3.jpg",
        caption: "Empalme - Tablero y señalización",
      },
      {
        src: "assets/gallery/empalmes/empalmes-4.jpg",
        caption: "Empalme - Tablero y señalización",
      },
    ],
  },
  {
    title: "Escuela huechun",
    category: "Eléctrico",
    cover: "assets/gallery/escuela-huechun/portada.jpg",
    images: [
      {
        src: "assets/gallery/escuela-huechun/portada.jpg",
        caption: "Escuela Huechún - Portada",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-1.jpg",
        caption: "Escuela Huechún - 1",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-2.jpg",
        caption: "Escuela Huechún - 2",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-3.jpg",
        caption: "Escuela Huechún - 3",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-4.jpg",
        caption: "Escuela Huechún - 4",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-5.jpg",
        caption: "Escuela Huechún - 5",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-6.jpg",
        caption: "Escuela Huechún - 6",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-7.jpg",
        caption: "Escuela Huechún - 7",
      },
      {
        src: "assets/gallery/escuela-huechun/escuela-8.jpg",
        caption: "Escuela Huechún - 8",
      },
    ],
  },
  {
    title: "Heladería Vitacura",
    category: "Eléctrico",
    cover: "assets/gallery/heladeria-vitacura/portada.jpg",
    images: [
      {
        src: "assets/gallery/heladeria-vitacura/portada.jpg",
        caption: "Heladería Vitacura - Portada",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-1.jpg",
        caption: "Heladería Vitacura - 1",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-2.jpg",
        caption: "Heladería Vitacura - 2",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-3.jpg",
        caption: "Heladería Vitacura - 3",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-4.jpg",
        caption: "Heladería Vitacura - 4",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-5.jpg",
        caption: "Heladería Vitacura - 5",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-6.jpg",
        caption: "Heladería Vitacura - 6",
      },
      {
        src: "assets/gallery/heladeria-vitacura/heladeria-7.jpg",
        caption: "Heladería Vitacura - 7",
      },
    ],
  },
  {
    title: "Instalaciones FV",
    category: "Fotovoltaico",
    cover: "assets/gallery/instalaciones-fv/portada.jpg",
    images: [
      {
        src: "assets/gallery/instalaciones-fv/portada.jpg",
        caption: "Instalaciones FV - Portada",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-1.jpg",
        caption: "Instalación FV - 1",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-2.jpg",
        caption: "Instalación FV - 2",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-3.jpg",
        caption: "Instalación FV - 3",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-4.jpg",
        caption: "Instalación FV - 4",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-5.jpg",
        caption: "Instalación FV - 5",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-6.jpg",
        caption: "Instalación FV - 6",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-7.jpg",
        caption: "Instalación FV - 7",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-8.jpg",
        caption: "Instalación FV - 8",
      },
      {
        src: "assets/gallery/instalaciones-fv/instalacion-fv-9.jpg",
        caption: "Instalación FV - 9",
      },
    ],
  },
  {
    title: "Reparación bombas grindex",
    category: "Industrial",
    cover: "assets/gallery/reparacion-bombas-grindex/portada.jpg",
    images: [
      {
        src: "assets/gallery/reparacion-bombas-grindex/portada.jpg",
        caption: "Bombas Grindex - Portada",
      },
      {
        src: "assets/gallery/reparacion-bombas-grindex/bombas-1.jpg",
        caption: "Bombas Grindex - 1",
      },
      {
        src: "assets/gallery/reparacion-bombas-grindex/bombas-2.jpg",
        caption: "Bombas Grindex - 2",
      },
      {
        src: "assets/gallery/reparacion-bombas-grindex/bombas-3.jpg",
        caption: "Bombas Grindex - 3",
      },
      {
        src: "assets/gallery/reparacion-bombas-grindex/bombas-4.jpg",
        caption: "Bombas Grindex - 4",
      },
    ],
  },
  {
    title: "Transferencia automática",
    category: "Eléctrico",
    cover: "assets/gallery/transferencia-automatica/portada.jpg",
    images: [
      {
        src: "assets/gallery/transferencia-automatica/portada.jpg",
        caption: "Transferencia automática - Portada",
      },
      {
        src: "assets/gallery/transferencia-automatica/transferencia-1.jpg",
        caption: "Transferencia automática - 1",
      },
      {
        src: "assets/gallery/transferencia-automatica/transferencia-2.jpg",
        caption: "Transferencia automática - 2",
      },
      {
        src: "assets/gallery/transferencia-automatica/transferencia-3.jpg",
        caption: "Transferencia automática - 3",
      },
      {
        src: "assets/gallery/transferencia-automatica/transferencia-4.jpg",
        caption: "Transferencia automática - 4",
      },
      {
        src: "assets/gallery/transferencia-automatica/transferencia-5.jpg",
        caption: "Transferencia automática - 5",
      },
    ],
  },
];

function buildProjectCard(p) {
  var card = document.createElement("button");
  card.type = "button";
  card.className =
    "relative snap-center w-[85%] sm:w-[60%] lg:w-[40%] rounded-xl shadow-soft shrink-0 overflow-hidden aspect-[4/3] focus:outline-none focus:ring-2 focus:ring-nyxred";
  card.setAttribute("aria-label", "Abrir proyecto " + p.title);

  if (p.cover) {
    var img = document.createElement("img");
    img.src = p.cover;
    img.alt = p.title;
    img.loading = "lazy";
    img.decoding = "async";
    img.className = "absolute inset-0 h-full w-full object-cover";
    card.appendChild(img);
  } else {
    var ph = document.createElement("div");
    ph.className =
      "absolute inset-0 bg-gradient-to-br from-nyxred/80 to-neutral-800/70";
    card.appendChild(ph);
  }

  var overlay = document.createElement("div");
  overlay.className = "absolute inset-0 bg-black/30";
  card.appendChild(overlay);

  // Badge de categoría (opcional)
  if (p.category) {
    var badge = document.createElement("span");
    badge.className =
      "absolute top-3 left-3 text-xs px-2 py-1 rounded-full bg-white/90 dark:bg-neutral-900/90 text-neutral-900 dark:text-neutral-100 ring-1 ring-neutral-300/60 dark:ring-neutral-700/60";
    badge.textContent = p.category;
    card.appendChild(badge);
  }

  var titleWrap = document.createElement("div");
  titleWrap.className =
    "absolute inset-0 flex items-center justify-center px-4";
  var title = document.createElement("p");
  title.className =
    "text-white text-center text-lg sm:text-xl font-medium drop-shadow";
  title.textContent = p.title;
  titleWrap.appendChild(title);
  card.appendChild(titleWrap);

  return card;
}

function populateProjects() {
  if (!track) return;
  track.innerHTML = "";
  for (var i = 0; i < projects.length; i++) {
    (function (index) {
      var card = buildProjectCard(projects[index]);
      card.addEventListener("click", function () {
        // Si el proyecto tiene portada + fotos, abrimos en la primera foto (índice 1)
        var proj = projects[index];
        var hasMore =
          proj && proj.cover && proj.images && proj.images.length > 1;
        openLightbox(index, hasMore ? 1 : 0);
      });
      track.appendChild(card);
    })(i);
  }
}
populateProjects();

// Navegación del carrusel (scroll)
function scrollByAmount(dir = 1) {
  if (!track) return;
  var card = track.firstElementChild;
  var amount = card ? card.getBoundingClientRect().width + 24 : 300;
  track.scrollBy({ left: amount * dir, behavior: "smooth" });
}
if (prev) prev.addEventListener("click", () => scrollByAmount(-1));
if (next) next.addEventListener("click", () => scrollByAmount(1));

// Lightbox accesible
var lb = document.getElementById("lightbox");
var lbBackdrop = document.getElementById("lightboxBackdrop");
var lbImg = document.getElementById("lbImage");
var lbPrev = document.getElementById("lbPrev");
var lbNext = document.getElementById("lbNext");
var lbClose = document.getElementById("lbClose");
var lbProj = document.getElementById("lbProject");
var lbCap = document.getElementById("lbCaption");
// Contador visible 1/N
var lbCount = document.createElement("span");
lbCount.id = "lbCount";
lbCount.className = "ml-1 opacity-80";
if (lbCap && lbCap.parentNode) {
  lbCap.parentNode.insertBefore(lbCount, lbCap.nextSibling);
}
var lbIndex = 0;
var lbProject = 0;
var lastLbFocus = null;
var lbThumbs = null; // contenedor de miniaturas

function getProjectImages(proj) {
  proj = proj || { cover: null, images: [] };
  var list = [];
  if (proj.cover) list.push({ src: proj.cover, caption: "" });
  if (proj.images && proj.images.length) {
    for (var i = 0; i < proj.images.length; i++) {
      var it = proj.images[i];
      list.push(typeof it === "string" ? { src: it, caption: "" } : it);
    }
  }
  return list;
}

function updateLightbox() {
  if (!lb || !lbImg) return;
  var proj = projects[lbProject] || { title: "", images: [] };
  var imgs = getProjectImages(proj);
  if (!imgs.length) return;
  var curr = imgs[lbIndex];
  if (!prefersReduced) {
    lbImg.classList.remove("opacity-100");
    lbImg.classList.add("opacity-0");
    setTimeout(function () {
      lbImg.src = curr.src;
    }, 75);
    setTimeout(function () {
      lbImg.classList.remove("opacity-0");
      lbImg.classList.add("opacity-100");
    }, 90);
  } else {
    lbImg.src = curr.src;
  }
  lbImg.alt = curr.caption || proj.title || "";
  if (lbProj) lbProj.textContent = proj.title || "";
  if (lbCap) lbCap.textContent = curr.caption || "";
  if (lbCount) lbCount.textContent = " " + (lbIndex + 1) + " / " + imgs.length;
  // Precarga adyacentes para navegación fluida
  try {
    var nextIdx = (lbIndex + 1) % imgs.length;
    var prevIdx = (lbIndex - 1 + imgs.length) % imgs.length;
    var nimg = new Image();
    nimg.src = imgs[nextIdx].src;
    var pimg = new Image();
    pimg.src = imgs[prevIdx].src;
  } catch (_) {}
  // Pintar/actualizar miniaturas activas
  if (
    lbThumbs &&
    lbThumbs.children &&
    lbThumbs.children.length === imgs.length
  ) {
    for (var i = 0; i < lbThumbs.children.length; i++) {
      if (i === lbIndex)
        lbThumbs.children[i].classList.add("ring-2", "ring-nyxred");
      else lbThumbs.children[i].classList.remove("ring-2", "ring-nyxred");
    }
  }
}

function openLightbox(projectIdx, startIdx) {
  lbProject = projectIdx || 0;
  lbIndex = startIdx || 0;
  lastLbFocus = document.activeElement;
  if (!lb) return;
  lb.classList.remove("hidden");
  lb.setAttribute("aria-hidden", "false");
  withNoMotion(function () {
    /* sin animación brusca */
  });
  updateLightbox();
  try {
    (lbClose || lb).focus({ preventScroll: true });
  } catch (_) {
    (lbClose || lb).focus();
  }
  document.addEventListener("keydown", onLbKey);
  // Asegurar listeners por si el DOM cambió
  lbPrev = document.getElementById("lbPrev");
  lbNext = document.getElementById("lbNext");
  if (lbPrev && !lbPrev._bound) {
    lbPrev.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      prevLb();
    });
    lbPrev._bound = true;
  }
  if (lbNext && !lbNext._bound) {
    lbNext.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      nextLb();
    });
    lbNext._bound = true;
  }
  // No bloquear propagación dentro del contenido; el cierre se maneja solo en el backdrop y botón X
  // Swipe básico en móvil
  var touchStartX = null;
  lb.addEventListener(
    "touchstart",
    function (e) {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
    },
    { passive: true }
  );
  lb.addEventListener("touchend", function (e) {
    if (touchStartX == null) return;
    var dx =
      e.changedTouches && e.changedTouches[0]
        ? e.changedTouches[0].clientX - touchStartX
        : 0;
    if (Math.abs(dx) > 30) {
      if (dx < 0) nextLb();
      else prevLb();
    }
    touchStartX = null;
  });

  // Construir tira de miniaturas dinámicamente
  try {
    var container = lb.querySelector(".bg-white, .dark\\:bg-neutral-900");
    if (container) {
      // Buscar la caja de imagen principal (primer div con aspect ratio)
      var mainArea = container.querySelector(".relative.aspect-\\[16/9\\]");
      // Buscar barra de info (div con p-3 al final)
      var infoBar = container.querySelector(
        ".flex.items-center.justify-between.p-3"
      );
      // Crear lbThumbs si no existe
      if (!lbThumbs) {
        lbThumbs = document.createElement("div");
        lbThumbs.id = "lbThumbs";
        lbThumbs.className =
          "px-3 py-2 overflow-x-auto flex gap-2 bg-white/70 dark:bg-neutral-900/70";
      }
      // Insertar antes de la infoBar
      if (infoBar && lbThumbs.parentNode !== container) {
        container.insertBefore(lbThumbs, infoBar);
      }
      // Poblar thumbs
      var proj = projects[lbProject] || { images: [], cover: null };
      var imgs = getProjectImages(proj);
      lbThumbs.innerHTML = "";
      for (var i = 0; i < imgs.length; i++) {
        (function (ti) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className =
            "relative shrink-0 rounded overflow-hidden w-16 h-10 bg-neutral-200 dark:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-nyxred";
          var im = document.createElement("img");
          im.src = imgs[ti].src;
          im.alt = imgs[ti].caption || "";
          im.className = "absolute inset-0 w-full h-full object-cover";
          btn.appendChild(im);
          btn.addEventListener("click", function () {
            lbIndex = ti;
            updateLightbox();
          });
          lbThumbs.appendChild(btn);
        })(i);
      }
      // Marcar activa
      updateLightbox();
    }
  } catch (_) {}
}

function closeLightbox() {
  if (!lb) return;
  lb.setAttribute("aria-hidden", "true");
  lb.classList.add("hidden");
  document.removeEventListener("keydown", onLbKey);
  if (lastLbFocus)
    try {
      lastLbFocus.focus({ preventScroll: true });
    } catch (_) {
      lastLbFocus.focus();
    }
}

function onLbKey(e) {
  var k = e.key || e.keyCode;
  if (k === "Escape" || k === "Esc" || k === 27) {
    closeLightbox();
    return;
  }
  if (k === "ArrowRight" || k === 39) {
    nextLb();
    return;
  }
  if (k === "ArrowLeft" || k === 37) {
    prevLb();
    return;
  }
}

function nextLb() {
  var proj = projects[lbProject] || { images: [], cover: null };
  var imgs = getProjectImages(proj);
  if (!imgs.length) return;
  lbIndex = (lbIndex + 1) % imgs.length;
  updateLightbox();
}
function prevLb() {
  var proj = projects[lbProject] || { images: [], cover: null };
  var imgs = getProjectImages(proj);
  if (!imgs.length) return;
  lbIndex = (lbIndex - 1 + imgs.length) % imgs.length;
  updateLightbox();
}

// Si una imagen falla, avanza a la siguiente para no quedar en negro
if (lbImg) {
  lbImg.addEventListener("error", function () {
    nextLb();
  });
}

if (lbBackdrop) lbBackdrop.addEventListener("click", closeLightbox);
if (lbClose)
  lbClose.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeLightbox();
    },
    { capture: true }
  );
if (lbNext)
  lbNext.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      nextLb();
    },
    { capture: true }
  );
if (lbPrev)
  lbPrev.addEventListener(
    "click",
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      prevLb();
    },
    { capture: true }
  );

// CTA hero: abrir WhatsApp y desplazarse a galería
(function () {
  var agendaBtn = document.getElementById("btnHeroAgenda");
  var galeriaBtn = document.getElementById("btnHeroGaleria");
  if (agendaBtn) {
    agendaBtn.addEventListener("click", function () {
      var url = agendaBtn.getAttribute("data-whatsapp-url");
      if (!url) return;
      var popup = window.open(url, "_blank", "noopener,noreferrer");
      if (popup) popup.opener = null;
      else window.location.href = url;
    });
  }
  if (galeriaBtn) {
    galeriaBtn.addEventListener("click", function () {
      var galeria = document.getElementById("galeria");
      if (!galeria) return;
      if (prefersReduced) galeria.scrollIntoView();
      else galeria.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
})();

function initContactForm() {
  var form = document.getElementById("contactForm");
  if (!form) return;

  var fields = {
    nombre: {
      input: document.getElementById("contactNombre"),
      error: document.getElementById("contactNombreError"),
      min: 3,
      max: 120,
    },
    email: {
      input: document.getElementById("contactEmail"),
      error: document.getElementById("contactEmailError"),
      max: 180,
    },
    telefono: {
      input: document.getElementById("contactTelefono"),
      error: document.getElementById("contactTelefonoError"),
      max: 40,
    },
    mensaje: {
      input: document.getElementById("contactMensaje"),
      error: document.getElementById("contactMensajeError"),
      min: 10,
      max: 2000,
    },
  };

  var submitBtn = document.getElementById("contactSubmit");
  var btnSpinner = submitBtn ? submitBtn.querySelector(".spinner") : null;
  var btnText = submitBtn ? submitBtn.querySelector(".btn-text") : null;
  var honeypot = document.getElementById("contactEmpresa");
  var focusTarget = document.getElementById("contactoTitulo");
  var emailRegex =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
  var phoneRegex = /^[+0-9 ()-]{7,40}$/;
  var submitting = false;

  function setError(key, message) {
    var field = fields[key];
    if (!field) return;
    if (field.error) {
      field.error.textContent = message || "";
    }
    if (field.input) {
      if (message) {
        field.input.setAttribute("aria-invalid", "true");
      } else {
        field.input.setAttribute("aria-invalid", "false");
      }
    }
  }

  function clearErrors() {
    for (var key in fields) {
      if (Object.prototype.hasOwnProperty.call(fields, key)) {
        setError(key, "");
      }
    }
  }

  function getValue(field) {
    if (!field.input) return "";
    return (field.input.value || "").trim();
  }

  function getPayload() {
    return {
      nombre: getValue(fields.nombre),
      email: getValue(fields.email),
      telefono: getValue(fields.telefono),
      mensaje: getValue(fields.mensaje),
    };
  }

  function validate() {
    var data = getPayload();
    var hasErrors = false;

    if (!data.nombre || data.nombre.length < fields.nombre.min) {
      setError("nombre", "Ingresa tu nombre (mínimo " + fields.nombre.min + " caracteres).");
      hasErrors = true;
    } else if (data.nombre.length > fields.nombre.max) {
      setError("nombre", "El nombre no puede superar " + fields.nombre.max + " caracteres.");
      hasErrors = true;
    } else {
      setError("nombre", "");
    }

    if (!data.email || !emailRegex.test(data.email)) {
      setError("email", "Ingresa un correo válido.");
      hasErrors = true;
    } else if (data.email.length > fields.email.max) {
      setError("email", "El correo es demasiado largo.");
      hasErrors = true;
    } else {
      setError("email", "");
    }

    if (data.telefono) {
      if (!phoneRegex.test(data.telefono)) {
        setError(
          "telefono",
          "El teléfono solo puede contener números, espacios y + ( ) -."
        );
        hasErrors = true;
      } else if (data.telefono.length > fields.telefono.max) {
        setError("telefono", "El teléfono es demasiado largo.");
        hasErrors = true;
      } else {
        setError("telefono", "");
      }
    } else {
      setError("telefono", "");
    }

    if (!data.mensaje || data.mensaje.length < fields.mensaje.min) {
      setError(
        "mensaje",
        "Cuéntanos más detalles (mínimo " + fields.mensaje.min + " caracteres)."
      );
      hasErrors = true;
    } else if (data.mensaje.length > fields.mensaje.max) {
      setError(
        "mensaje",
        "El mensaje no puede superar " + fields.mensaje.max + " caracteres."
      );
      hasErrors = true;
    } else {
      setError("mensaje", "");
    }

    return { data: data, hasErrors: hasErrors };
  }

  function setLoading(state) {
    if (!submitBtn) return;
    submitBtn.disabled = state;
    submitBtn.setAttribute("aria-busy", state ? "true" : "false");
    if (btnText) {
      btnText.textContent = state
        ? submitBtn.getAttribute("data-loading-text") || "Enviando…"
        : submitBtn.getAttribute("data-default-text") || "Enviar";
    }
    if (btnSpinner) {
      if (state) btnSpinner.classList.remove("hidden");
      else btnSpinner.classList.add("hidden");
    }
  }

  function showAlert(type, message) {
    if (!window.Swal) return;
    if (type === "success") {
      window.Swal.fire({
        icon: "success",
        title: "¡Gracias!",
        text: message,
        confirmButtonColor: "#ef2024",
      });
    } else {
      window.Swal.fire({
        icon: "error",
        title: "Ups, algo pasó",
        text: message,
        confirmButtonColor: "#ef2024",
      });
    }
  }

  Object.keys(fields).forEach(function (key) {
    var input = fields[key].input;
    if (!input) return;
    input.addEventListener("input", function () {
      if (fields[key].error && fields[key].error.textContent) {
        validate();
      }
    });
  });

  form.addEventListener(
    "submit",
    function (event) {
      event.preventDefault();
      if (submitting) return;

      clearErrors();
      var result = validate();
      if (result.hasErrors) {
        var firstInvalid = null;
        Object.keys(fields).some(function (key) {
          if (
            fields[key].input &&
            fields[key].input.getAttribute("aria-invalid") === "true"
          ) {
            firstInvalid = fields[key].input;
            return true;
          }
          return false;
        });
        if (firstInvalid) {
          try {
            firstInvalid.focus({ preventScroll: true });
          } catch (_) {
            firstInvalid.focus();
          }
        }
        return;
      }

      if (honeypot && honeypot.value.trim() !== "") {
        form.reset();
      }

      submitting = true;
      setLoading(true);

      // Determine API endpoint: use production PHP when running locally
      var apiUrl = (function () {
        try {
          var host = String(window.location.hostname || "");
          if (/nyxis\.cl$/i.test(host)) {
            return "/api/send.php";
          }
        } catch (e) {}
        return "https://nyxis.cl/api/send.php";
      })();

      var formBody = new URLSearchParams();
      Object.keys(result.data).forEach(function (k) {
        if (result.data[k] != null) formBody.append(k, String(result.data[k]));
      });

      fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: formBody.toString(),
      })
        .then(function (res) {
          if (res.status === 422) {
            return res.json().then(function (body) {
              if (body && body.errors) {
                Object.keys(body.errors).forEach(function (key) {
                  setError(key, body.errors[key]);
                });
              }
              throw new Error("validation");
            });
          }
          if (!res.ok) throw new Error("http");
          return res.json();
        })
        .then(function (body) {
          if (!body || !body.ok) throw new Error("api");
          form.reset();
          clearErrors();
          showAlert(
            "success",
            "¡Gracias! Recibimos tu solicitud. Te contactaremos a la brevedad con la cotización."
          );
          if (focusTarget) {
            try {
              focusTarget.focus({ preventScroll: prefersReduced });
            } catch (_) {
              focusTarget.focus();
            }
          }
        })
        .catch(function () {
          showAlert(
            "error",
            "Intenta de nuevo o escribe a contacto@nyxis.cl si el problema continúa."
          );
        })
        .finally(function () {
          submitting = false;
          setLoading(false);
        });
    },
    { passive: false }
  );
}

initContactForm();
