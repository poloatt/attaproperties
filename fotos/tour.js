(() => {
  const data = window.PHOTO_TOUR;
  if (!data?.rooms?.length) return;

  const jumpEl = document.getElementById("tour-jump");
  const sectionsEl = document.getElementById("tour-sections");
  const viewer = document.getElementById("tour-viewer");
  const viewerImg = document.getElementById("viewer-img");
  const viewerProgress = document.getElementById("viewer-progress");
  const viewerRoom = document.getElementById("viewer-room");
  const viewerCaption = document.getElementById("viewer-caption");

  const flat = [];
  data.rooms.forEach((room, roomIndex) => {
    room.photos.forEach((photo, photoIndex) => {
      flat.push({
        ...photo,
        roomId: room.id,
        roomLabel: room.label,
        roomIndex,
        photoIndex,
        globalIndex: flat.length,
      });
    });
  });

  let current = 0;
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderAmenities(room) {
    if (!room.amenities?.length) return "";
    const preview = room.amenitiesPreview ?? 6;
    const shown = room.amenities.slice(0, preview);
    const rest = room.amenities.length - shown.length;
    const items = shown.map((a) => `<li>${escapeHtml(a)}</li>`).join("");
    const more =
      rest > 0
        ? `<li><button type="button" class="tour-more" data-room="${escapeHtml(room.id)}">Mostrar más</button></li>`
        : "";
    return `<ul class="tour-amenities" data-room="${escapeHtml(room.id)}" data-expanded="false">${items}${more}</ul>`;
  }

  function pickTallIndex(photos) {
    const portrait = photos.findIndex((p) => p.orientation === "PORTRAIT");
    if (portrait >= 0) return portrait;
    return Math.min(2, photos.length - 1);
  }

  function renderPhotoGrid(room) {
    const photos = room.photos;
    const count = photos.length;

    const makeBtn = (photo, i, extraClass = "") => {
      const global = flat.find((f) => f.roomId === room.id && f.photoIndex === i)?.globalIndex;
      const classes = [
        photo.orientation === "PORTRAIT" ? "is-portrait" : "is-landscape",
        extraClass,
      ]
        .filter(Boolean)
        .join(" ");
      return `<button type="button" class="${classes}" data-index="${global}" aria-label="${escapeHtml(
        `${room.label}: foto ${i + 1}`
      )}"><img src="${escapeHtml(photo.src)}" alt="${escapeHtml(
        photo.alt || room.label
      )}" loading="${i < 2 ? "eager" : "lazy"}" /></button>`;
    };

    // 1 foto
    if (count === 1) {
      return `<div class="tour-photos" data-count="1">${makeBtn(photos[0], 0)}</div>`;
    }

    // 2 fotos
    if (count === 2) {
      return `<div class="tour-photos" data-count="2">${photos
        .map((p, i) => makeBtn(p, i))
        .join("")}</div>`;
    }

    // 3 fotos — collage Airbnb (2 apiladas + 1 alta)
    if (count === 3) {
      const tallIdx = pickTallIndex(photos);
      const order = [0, 1, 2].filter((i) => i !== tallIdx).concat(tallIdx);
      // DOM order: short, short, tall — CSS places tall in col 2
      const short = order.slice(0, 2);
      const tall = order[2];
      return `<div class="tour-photos" data-count="3">${makeBtn(
        photos[short[0]],
        short[0]
      )}${makeBtn(photos[short[1]], short[1])}${makeBtn(
        photos[tall],
        tall,
        "span-tall"
      )}</div>`;
    }

    // 4+ : bloques collage de 3 cuando hay portrait o queda impar; si no, pares
    const chunks = [];
    let i = 0;
    while (i < count) {
      const remaining = count - i;
      const next3 = photos.slice(i, i + 3);
      const hasPortrait = next3.some((p) => p.orientation === "PORTRAIT");
      const useTrio =
        remaining === 3 ||
        (remaining >= 3 && hasPortrait) ||
        (remaining >= 5 && remaining % 2 === 1);

      if (useTrio && remaining >= 3) {
        const idxs = [i, i + 1, i + 2];
        const slice = idxs.map((idx) => photos[idx]);
        const tallLocal = pickTallIndex(slice);
        const tall = idxs[tallLocal];
        const shorts = idxs.filter((x) => x !== tall);
        chunks.push(
          `<div class="tour-photos" data-count="3">${makeBtn(
            photos[shorts[0]],
            shorts[0]
          )}${makeBtn(photos[shorts[1]], shorts[1])}${makeBtn(
            photos[tall],
            tall,
            "span-tall"
          )}</div>`
        );
        i += 3;
      } else {
        const pair = photos.slice(i, i + 2);
        chunks.push(
          `<div class="tour-photos" data-count="2">${pair
            .map((p, j) => makeBtn(p, i + j))
            .join("")}</div>`
        );
        i += pair.length;
      }
    }

    return `<div class="tour-photos-stack">${chunks.join("")}</div>`;
  }

  function syncJumpNav() {
    const prev = document.getElementById("tour-jump-prev");
    const next = document.getElementById("tour-jump-next");
    if (!jumpEl || !prev || !next) return;
    const maxScroll = jumpEl.scrollWidth - jumpEl.clientWidth;
    const x = jumpEl.scrollLeft;
    prev.disabled = x <= 4;
    next.disabled = x >= maxScroll - 4;
  }

  function scrollJump(direction) {
    if (!jumpEl) return;
    const amount = Math.max(jumpEl.clientWidth * 0.7, 160);
    jumpEl.scrollBy({
      left: direction * amount,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function buildJump() {
    jumpEl.innerHTML = data.rooms
      .map((room) => {
        const cover = room.photos[0];
        return `<button type="button" class="tour-jump-item" data-target="${escapeHtml(
          room.id
        )}" aria-label="Desplazate hacia ${escapeHtml(room.label)}">
          <img class="tour-jump-media" src="${escapeHtml(cover.src)}" alt="" loading="lazy" />
          <span class="tour-jump-label">${escapeHtml(room.label)}</span>
        </button>`;
      })
      .join("");

    jumpEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".tour-jump-item");
      if (!btn) return;
      const id = btn.dataset.target;
      const section = document.getElementById(id);
      section?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", `#${id}`);
    });

    jumpEl.addEventListener("scroll", syncJumpNav, { passive: true });
    document.getElementById("tour-jump-prev")?.addEventListener("click", () => scrollJump(-1));
    document.getElementById("tour-jump-next")?.addEventListener("click", () => scrollJump(1));
    window.addEventListener("resize", syncJumpNav);
    syncJumpNav();
  }

  function buildSections() {
    sectionsEl.innerHTML = data.rooms
      .map(
        (room) => `
      <section class="tour-room" id="${escapeHtml(room.id)}" aria-label="${escapeHtml(room.label)}">
        <div class="tour-room-layout">
          <div class="tour-room-meta">
            <h2 class="tour-room-title">${escapeHtml(room.label)}</h2>
            ${renderAmenities(room)}
          </div>
          ${renderPhotoGrid(room)}
        </div>
      </section>`
      )
      .join("");

    sectionsEl.addEventListener("click", (e) => {
      const more = e.target.closest(".tour-more");
      if (more) {
        const room = data.rooms.find((r) => r.id === more.dataset.room);
        const list = more.closest(".tour-amenities");
        if (!room || !list) return;
        list.innerHTML = room.amenities.map((a) => `<li>${escapeHtml(a)}</li>`).join("");
        list.dataset.expanded = "true";
        return;
      }

      const photoBtn = e.target.closest(".tour-photos button");
      if (photoBtn) openViewer(Number(photoBtn.dataset.index));
    });
  }

  let lastActiveRoom = null;

  function syncJumpActive() {
    const sticky = document.querySelector(".tour-sticky");
    const offset = (sticky?.offsetHeight || 160) + 8;
    let active = data.rooms[0]?.id;
    for (const room of data.rooms) {
      const el = document.getElementById(room.id);
      if (!el) continue;
      if (el.getBoundingClientRect().top - offset <= 0) active = room.id;
    }
    jumpEl.querySelectorAll(".tour-jump-item").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.target === active);
    });
    if (active !== lastActiveRoom) {
      lastActiveRoom = active;
      const activeBtn = jumpEl.querySelector(`.tour-jump-item[data-target="${CSS.escape(active)}"]`);
      activeBtn?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
      syncJumpNav();
    }
  }

  function syncViewer(index) {
    const item = flat[index];
    if (!item) return;
    current = index;
    viewerImg.src = item.src;
    viewerImg.alt = item.alt || item.roomLabel;
    viewerProgress.textContent = `${index + 1} / ${flat.length}`;
    viewerRoom.textContent = item.roomLabel;
    viewerCaption.textContent = item.caption || "";
  }

  function openViewer(index) {
    if (!Number.isFinite(index) || index < 0 || index >= flat.length) return;
    syncViewer(index);
    if (viewer && typeof viewer.showModal === "function") {
      viewer.showModal();
      document.body.style.overflow = "hidden";
    }
  }

  function closeViewer() {
    if (viewer?.open) viewer.close();
    document.body.style.overflow = "";
  }

  function step(delta) {
    const next = (current + delta + flat.length) % flat.length;
    syncViewer(next);
  }

  document.getElementById("viewer-close")?.addEventListener("click", closeViewer);
  document.getElementById("viewer-prev")?.addEventListener("click", () => step(-1));
  document.getElementById("viewer-next")?.addEventListener("click", () => step(1));
  viewer?.addEventListener("close", () => {
    document.body.style.overflow = "";
  });
  viewer?.addEventListener("click", (e) => {
    if (e.target === viewer) closeViewer();
  });

  document.addEventListener("keydown", (e) => {
    if (!viewer?.open) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    }
    if (e.key === "Escape") closeViewer();
  });

  document.getElementById("tour-share")?.addEventListener("click", async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Casa Porteña — Recorrido fotográfico", url });
      } else {
        await navigator.clipboard.writeText(url);
        const btn = document.getElementById("tour-share");
        const span = btn?.querySelector("span");
        if (span) {
          const prev = span.textContent;
          span.textContent = "Enlace copiado";
          setTimeout(() => {
            span.textContent = prev;
          }, 1600);
        }
      }
    } catch {
      /* user cancelled */
    }
  });

  const saveBtn = document.getElementById("tour-save");
  const saveKey = "casa-portena-saved";
  if (saveBtn) {
    const saved = localStorage.getItem(saveKey) === "1";
    saveBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    saveBtn.addEventListener("click", () => {
      const next = saveBtn.getAttribute("aria-pressed") !== "true";
      saveBtn.setAttribute("aria-pressed", next ? "true" : "false");
      localStorage.setItem(saveKey, next ? "1" : "0");
    });
  }

  buildJump();
  buildSections();
  syncJumpActive();
  window.addEventListener("scroll", syncJumpActive, { passive: true });

  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash) {
    const target =
      document.getElementById(hash) ||
      data.rooms.find((r) => r.label === hash || r.id === hash);
    const el = typeof target === "string" ? null : target?.id ? document.getElementById(target.id) : target;
    const node = document.getElementById(hash) || el;
    if (node) {
      requestAnimationFrame(() => {
        node.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
  }

  const params = new URLSearchParams(location.search);
  const open = params.get("foto");
  if (open != null) openViewer(Number(open) || 0);
})();
