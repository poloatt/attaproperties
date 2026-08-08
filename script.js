const header = document.querySelector(".site-header");
const reveals = document.querySelectorAll(".reveal");
const roomTrack = document.getElementById("room-track");
const roomPrev = document.getElementById("room-prev");
const roomNext = document.getElementById("room-next");
const heroSlides = document.querySelectorAll("#hero-media img");

const tourRooms = window.PHOTO_TOUR?.rooms || [];

const gallery = tourRooms.flatMap((room) =>
  room.photos.map((photo) => ({
    src: photo.src,
    alt: photo.alt || room.label,
    room: room.label,
    roomId: room.id,
    caption: photo.caption || room.label,
    orientation: photo.orientation,
  }))
);

const rooms = tourRooms.map((room) => ({
  id: room.id,
  label: room.label,
  cover: room.photos[0]?.src,
}));

const prefersReduced =
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const FOTOS = "fotos/";

function tourUrl(roomId, fotoIndex) {
  const hash = roomId ? `#${roomId}` : "";
  const q = Number.isFinite(fotoIndex) ? `?foto=${fotoIndex}` : "";
  return `${FOTOS}${q}${hash}`;
}

function openTour(roomId, fotoIndex) {
  window.location.href = tourUrl(roomId, fotoIndex);
}

const onScroll = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

function initHeroSlideshow() {
  if (heroSlides.length < 2 || prefersReduced) return;

  let index = 0;
  const intervalMs = 5500;

  setInterval(() => {
    const current = heroSlides[index];
    index = (index + 1) % heroSlides.length;
    const next = heroSlides[index];

    current.classList.remove("is-active");
    next.style.animation = "none";
    void next.offsetWidth;
    next.style.animation = "";
    next.classList.add("is-active");
  }, intervalMs);
}

initHeroSlideshow();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  reveals.forEach((el) => observer.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("is-visible"));
}

function indicesForRoom(roomId) {
  if (!roomId) return gallery.map((_, i) => i);
  return gallery.reduce((acc, item, i) => {
    if (item.roomId === roomId) acc.push(i);
    return acc;
  }, []);
}

function buildRoomPicker() {
  if (!roomTrack) return;
  roomTrack.innerHTML = "";

  rooms.forEach((room) => {
    const count = indicesForRoom(room.id).length;
    if (!count) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "room-card";
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", "false");
    btn.dataset.room = room.id;
    btn.innerHTML = `
      <img class="room-card-media" src="${room.cover}" alt="" loading="lazy" />
      <span class="room-card-label">${room.label}<span class="room-card-count">${count} ${count === 1 ? "foto" : "fotos"}</span></span>
    `;
    btn.addEventListener("click", () => openTour(room.id));
    roomTrack.appendChild(btn);
  });

  syncRoomNav();
}

function syncRoomNav() {
  if (!roomTrack || !roomPrev || !roomNext) return;
  const maxScroll = roomTrack.scrollWidth - roomTrack.clientWidth;
  const x = roomTrack.scrollLeft;
  roomPrev.disabled = x <= 4;
  roomNext.disabled = x >= maxScroll - 4;
}

function scrollRooms(direction) {
  if (!roomTrack) return;
  const amount = Math.max(roomTrack.clientWidth * 0.7, 180);
  roomTrack.scrollBy({
    left: direction * amount,
    behavior: prefersReduced ? "auto" : "smooth",
  });
}

buildRoomPicker();

roomPrev?.addEventListener("click", () => scrollRooms(-1));
roomNext?.addEventListener("click", () => scrollRooms(1));
roomTrack?.addEventListener("scroll", syncRoomNav, { passive: true });
window.addEventListener("resize", syncRoomNav);

/* —— Plano interactivo (minimalista) —— */
const M = 36;
const PAD = 16;
const W_TOTAL = 8.66;
const W_LEFT = 5.66;
const W_RIGHT = W_TOTAL - W_LEFT;
const H_COCINA = 4; // alineada con Hab 1 (sin exceso superior)
const H_SALA = 9;
const H_HAB = 4;
const H_HALL = H_SALA - H_HAB;
const H_PATIO = 2.2;
const H_FRENTE = 1.8;
const HALL_W = 1.0;
const BANO_W = W_RIGHT - HALL_W;

const X0 = PAD;
const Y0 = PAD;
const X_RIGHT = X0 + W_LEFT * M;
const Y_COCINA = Y0 + H_PATIO * M;
const Y_HAB1 = Y_COCINA;
const Y_SALA = Y_COCINA + H_COCINA * M;
const Y_HAB2 = Y_SALA + H_HALL * M;
const Y_FRENTE = Y_SALA + H_SALA * M;
const Y_END = Y_FRENTE + H_FRENTE * M;
const W_PX = W_TOTAL * M;
const VB_W = Math.ceil(X0 + W_PX + PAD);
const VB_H = Math.ceil(Y_END + PAD + 16);

function rectPath(x, y, w, h) {
  return `M${x} ${y}h${w}v${h}h${-w}Z`;
}

const FLOORPLAN = {
  pb: {
    label: "Planta baja",
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    rooms: [
      {
        id: "Patio-trasero",
        label: "Patio",
        desc: "Patio trasero con mesa al aire libre, plantas e hiedra.",
        path: rectPath(X0, Y0, W_PX, H_PATIO * M),
        cx: X0 + W_PX / 2,
        cy: Y0 + (H_PATIO * M) / 2 + 4,
        outdoor: true,
      },
      {
        id: "Cocina-completa",
        label: "Cocina",
        desc: "Cocina completa. Arriba está la oficina.",
        path: rectPath(X0, Y_COCINA, W_LEFT * M, H_COCINA * M),
        cx: X0 + (W_LEFT * M) / 2,
        cy: Y_COCINA + (H_COCINA * M) / 2,
      },
      {
        id: "Dormitorio-1",
        label: "Hab 1",
        desc: "Dormitorio 1 con cama queen. Acceso por el hall.",
        path: rectPath(X_RIGHT, Y_HAB1, W_RIGHT * M, H_HAB * M),
        cx: X_RIGHT + (W_RIGHT * M) / 2,
        cy: Y_HAB1 + (H_HAB * M) / 2,
      },
      {
        id: "Living",
        label: "Sala",
        desc: "Living amplio con arte y cine en casa.",
        path: rectPath(X0, Y_SALA, W_LEFT * M, H_SALA * M),
        cx: X0 + (W_LEFT * M) / 2,
        cy: Y_SALA + (H_SALA * M) / 2,
        preview: "img/plano-sala.png",
      },
      {
        id: "Bano-completo-2",
        label: "Baño 2",
        desc: "Baño completo. Acceso desde el hall.",
        path: rectPath(X_RIGHT + HALL_W * M, Y_SALA, BANO_W * M, (H_HALL * M) / 2),
        cx: X_RIGHT + HALL_W * M + (BANO_W * M) / 2,
        cy: Y_SALA + (H_HALL * M) / 4,
      },
      {
        id: "Bano-completo-1",
        label: "Baño 1",
        desc: "Baño completo. Acceso desde el hall.",
        path: rectPath(X_RIGHT + HALL_W * M, Y_SALA + (H_HALL * M) / 2, BANO_W * M, (H_HALL * M) / 2),
        cx: X_RIGHT + HALL_W * M + (BANO_W * M) / 2,
        cy: Y_SALA + (H_HALL * M) * 0.75,
      },
      {
        id: "Dormitorio-2",
        label: "Hab 2",
        desc: "Dormitorio 2 con dos camas. Acceso por el hall.",
        path: rectPath(X_RIGHT, Y_HAB2, W_RIGHT * M, H_HAB * M),
        cx: X_RIGHT + (W_RIGHT * M) / 2,
        cy: Y_HAB2 + (H_HAB * M) / 2,
      },
      {
        id: "Exterior",
        label: "Jardín",
        desc: "Jardín delantero al frente de la casa.",
        path: rectPath(X0, Y_FRENTE, W_LEFT * M, H_FRENTE * M),
        cx: X0 + (W_LEFT * M) / 2,
        cy: Y_FRENTE + (H_FRENTE * M) / 2 + 4,
        outdoor: true,
      },
      {
        id: "Cochera",
        label: "Cochera",
        desc: "Estacionamiento descubierto al frente de la casa.",
        path: rectPath(X_RIGHT, Y_FRENTE, W_RIGHT * M, H_FRENTE * M),
        cx: X_RIGHT + (W_RIGHT * M) / 2,
        cy: Y_FRENTE + (H_FRENTE * M) / 2 + 4,
        outdoor: true,
      },
    ],
    extras: `
      <g class="fp-hall" aria-hidden="true">
        <rect class="fp-hall-fill" x="${X_RIGHT}" y="${Y_SALA}" width="${HALL_W * M}" height="${H_HALL * M}"/>
        <text class="fp-label" x="${X_RIGHT + (HALL_W * M) / 2}" y="${Y_SALA + (H_HALL * M) / 2}" transform="rotate(-90 ${X_RIGHT + (HALL_W * M) / 2} ${Y_SALA + (H_HALL * M) / 2})">Hall</text>
      </g>
    `,
  },
  pa: {
    label: "Planta alta",
    viewBox: `0 0 ${VB_W} ${Math.ceil(PAD + H_COCINA * M + 80)}`,
    rooms: [
      {
        id: "Oficina",
        label: "Oficina",
        desc: "Oficina en el primer piso, arriba de la cocina.",
        path: rectPath(X0, PAD + 24, W_LEFT * M, H_COCINA * M),
        cx: X0 + (W_LEFT * M) / 2,
        cy: PAD + 24 + (H_COCINA * M) / 2,
      },
      {
        id: "Terraza",
        label: "Terraza",
        desc: "Terraza en planta alta.",
        path: rectPath(X_RIGHT, PAD + 24, W_RIGHT * M, H_COCINA * M),
        cx: X_RIGHT + (W_RIGHT * M) / 2,
        cy: PAD + 24 + (H_COCINA * M) / 2,
        outdoor: true,
      },
    ],
    extras: "",
  },
};

const ROOM_META = Object.fromEntries(
  tourRooms.map((room) => [
    room.id,
    {
      label: room.label,
      cover: room.photos[0]?.src || "",
      alt: room.photos[0]?.alt || room.label,
    },
  ])
);

const floorStage = document.getElementById("floorplan-stage");
const floorTabs = document.querySelectorAll(".floor-tab");
const fpImg = document.getElementById("fp-preview-img");
const fpFloor = document.getElementById("fp-preview-floor");
const fpTitle = document.getElementById("fp-preview-title");
const fpDesc = document.getElementById("fp-preview-desc");
const fpLink = document.getElementById("fp-preview-link");

let activeFloor = "pb";
let activeFpRoom = "Living";

function roomById(floorKey, roomId) {
  return FLOORPLAN[floorKey]?.rooms.find((r) => r.id === roomId);
}

function roomLabelMarkup(room) {
  return `<text class="fp-label" x="${room.cx}" y="${room.cy}">${room.label}</text>`;
}

function switchFloor(floor, roomId) {
  if (!FLOORPLAN[floor]) return;
  activeFloor = floor;
  floorTabs.forEach((t) => {
    const on = t.dataset.floor === floor;
    t.classList.toggle("is-active", on);
    t.setAttribute("aria-selected", on ? "true" : "false");
  });
  if (floorStage) {
    floorStage.setAttribute("aria-labelledby", floor === "pb" ? "tab-pb" : "tab-pa");
  }
  activeFpRoom = roomId || (floor === "pb" ? "Living" : "Oficina");
  renderFloor(floor);
}

function renderFloor(floorKey) {
  if (!floorStage) return;
  const floor = FLOORPLAN[floorKey];
  if (!floor) return;

  const parts = floor.viewBox.split(" ").map(Number);
  floorStage.classList.toggle("is-portrait", parts[3] > parts[2]);

  const roomsMarkup = floor.rooms
    .map((room) => {
      const outdoor = room.outdoor ? " fp-outdoor" : "";
      const photo = room.cover
        ? `
          <clipPath id="fp-clip-${room.id}">
            <path d="${room.path}" />
          </clipPath>
          <image
            class="fp-room-photo"
            href="${room.cover}"
            x="${room.x}"
            y="${room.y}"
            width="${room.w}"
            height="${room.h}"
            preserveAspectRatio="xMidYMid slice"
            clip-path="url(#fp-clip-${room.id})"
            pointer-events="none"
          />`
        : "";
      return `
        <g class="fp-room${outdoor}" data-room="${room.id}" tabindex="0" role="button" aria-label="${room.label}">
          <path class="fp-fill" d="${room.path}" />
          ${photo}
          ${roomLabelMarkup(room)}
        </g>
      `;
    })
    .join("");

  floorStage.innerHTML = `
    <svg class="floorplan-svg" viewBox="${floor.viewBox}" role="img" aria-label="Plano de ${floor.label}">
      ${floor.extras || ""}
      ${roomsMarkup}
    </svg>
  `;

  floorStage.querySelectorAll(".fp-room").forEach((el) => {
    const select = () => {
      const room = roomById(floorKey, el.dataset.room);
      if (room?.gotoFloor) {
        setFloorRoom(el.dataset.room, floorKey);
        return;
      }
      setFloorRoom(el.dataset.room, floorKey);
    };
    el.addEventListener("click", () => {
      const room = roomById(floorKey, el.dataset.room);
      setFloorRoom(el.dataset.room, floorKey);
      if (room?.gotoFloor) switchFloor(room.gotoFloor, "Oficina");
    });
    el.addEventListener("mouseenter", select);
    el.addEventListener("focus", select);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const room = roomById(floorKey, el.dataset.room);
        if (room?.gotoFloor) {
          switchFloor(room.gotoFloor, "Oficina");
        } else {
          setFloorRoom(el.dataset.room, floorKey);
          openTour(el.dataset.room);
        }
      }
    });
  });

  const first = floor.rooms[0]?.id;
  const keep = roomById(floorKey, activeFpRoom) ? activeFpRoom : first;
  setFloorRoom(keep, floorKey);
}

function setFloorRoom(roomId, floorKey = activeFloor) {
  activeFpRoom = roomId;
  const planRoom = roomById(floorKey, roomId);
  const meta = ROOM_META[roomId];
  if (!planRoom) return;

  floorStage?.querySelectorAll(".fp-room").forEach((el) => {
    el.classList.toggle("is-hot", el.dataset.room === roomId);
  });

  if (fpFloor) fpFloor.textContent = FLOORPLAN[floorKey].label;
  if (fpTitle) fpTitle.textContent = planRoom.label;
  if (fpDesc) fpDesc.textContent = planRoom.desc;
  if (fpLink) {
    if (meta?.cover) {
      fpLink.hidden = false;
      fpLink.href = tourUrl(roomId);
      fpLink.textContent = `Ver fotos · ${meta.label || planRoom.label}`;
    } else {
      fpLink.hidden = true;
    }
  }

  if (fpImg) {
    const nextSrc = planRoom.preview || meta?.cover || "";
    const nextAlt = planRoom.preview ? planRoom.label : meta?.alt || planRoom.label;
    const current = fpImg.getAttribute("src") || "";
    const apply = () => {
      if (nextSrc) {
        fpImg.src = nextSrc;
        fpImg.alt = nextAlt;
      }
      fpImg.classList.remove("is-swapping");
    };
    if (!nextSrc) {
      fpImg.removeAttribute("src");
      fpImg.alt = "";
    } else if (prefersReduced || current === nextSrc || !current) {
      apply();
    } else {
      fpImg.classList.add("is-swapping");
      window.setTimeout(apply, 180);
    }
  }
}

floorTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const floor = tab.dataset.floor;
    if (!floor || floor === activeFloor) return;
    switchFloor(floor);
  });
});

fpImg?.addEventListener("click", () => {
  if (activeFpRoom && ROOM_META[activeFpRoom]?.cover) openTour(activeFpRoom);
});

if (floorStage) renderFloor("pb");

