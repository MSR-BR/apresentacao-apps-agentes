(function () {
  const sourceSlides = Array.isArray(window.AcademicStorySlides) ? window.AcademicStorySlides : [];
  const hierarchy = window.AcademicStoryHierarchy || { sections: [], slideMap: new Map() };
  const slides = sourceSlides.filter((slide) => slide.layout !== "modal");
  const modalSlides = sourceSlides.filter((slide) => slide.layout === "modal");

  const deck = document.getElementById("deck");
  const index = document.getElementById("story-index");
  const counter = document.getElementById("slide-counter");
  const progress = document.getElementById("story-progress-bar");
  const sectionLabel = document.getElementById("current-section");
  const topicLabel = document.getElementById("current-topic");
  const previousButton = document.getElementById("previous-slide");
  const nextButton = document.getElementById("next-slide");
  let currentIndex = 0;

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const escapeAttribute = (value) => escapeHtml(value).replaceAll("`", "&#096;");

  function enrichSlide(slide) {
    const entry = hierarchy.slideMap?.get(slide.id);
    if (!entry) return slide;
    return {
      ...slide,
      hierarchy: {
        sectionNumber: entry.section.number,
        sectionKey: entry.section.key,
        sectionLabel: entry.section.label,
        sectionTitle: entry.section.title,
        topicNumber: entry.topicNumber,
        topicTitle: entry.topic
      }
    };
  }

  function renderTags(tags) {
    if (!Array.isArray(tags) || tags.length === 0) return "";
    return `<div class="slide-tags reveal-item">${tags
      .map((tag) => `<span class="slide-tag">${escapeHtml(tag)}</span>`)
      .join("")}</div>`;
  }

  function renderList(items) {
    if (!Array.isArray(items) || items.length === 0) return "";
    return `<ul class="content-list reveal-item">${items
      .map((item) => `<li>${escapeHtml(typeof item === "string" ? item : item.text || "")}</li>`)
      .join("")}</ul>`;
  }

  function renderCards(cards) {
    if (!Array.isArray(cards) || cards.length === 0) return "";
    return `<div class="card-grid count-${Math.min(cards.length, 4)}">${cards
      .map((card, cardIndex) => {
        const tag = card.href ? "a" : "article";
        const link = card.href
          ? ` href="${escapeAttribute(card.href)}" target="_blank" rel="noopener noreferrer"`
          : "";
        const target = card.slideTarget
          ? ` data-slide-target="${escapeAttribute(card.slideTarget)}" role="button" tabindex="0"`
          : "";
        const classes = card.slideTarget ? "info-card navigable-card reveal-item" : "info-card reveal-item";
        return `
          <${tag} class="${classes}" style="--reveal-order:${cardIndex + 1}"${link}${target}>
            ${card.number ? `<span class="card-number">${escapeHtml(card.number)}</span>` : ""}
            ${card.label ? `<h3>${escapeHtml(card.label)}</h3>` : ""}
            ${card.meta ? `<p class="card-meta">${escapeHtml(card.meta)}</p>` : ""}
            <p>${escapeHtml(card.text || "")}</p>
          </${tag}>
        `;
      })
      .join("")}</div>`;
  }

  function renderFigure(figure) {
    if (!figure) return "";
    const caption = figure.caption ? `<figcaption>${escapeHtml(figure.caption)}</figcaption>` : "";
    if (!figure.src) {
      return `
        <figure class="deck-figure reveal-item">
          <div class="figure-placeholder" role="img" aria-label="${escapeAttribute(figure.alt || "Espaço reservado para figura")}">
            <span>Substitua pela figura principal</span>
            <small>assets/figures/arquivo.ext</small>
          </div>
          ${caption}
        </figure>
      `;
    }
    const image = `<img src="${escapeAttribute(figure.src)}" alt="${escapeAttribute(figure.alt || "")}" />`;
    const media = figure.href
      ? `<a href="${escapeAttribute(figure.href)}" target="_blank" rel="noopener noreferrer">${image}</a>`
      : image;
    return `<figure class="deck-figure reveal-item">${media}${caption}</figure>`;
  }

  function renderEquations(equations) {
    if (!Array.isArray(equations) || equations.length === 0) return "";
    return `<div class="equation-stack">${equations
      .map((equation, equationIndex) => {
        if (equation.src) {
          return `<figure class="equation-line reveal-item" style="--reveal-order:${equationIndex + 1}">
            <img src="${escapeAttribute(equation.src)}" alt="${escapeAttribute(equation.alt || "Equação")}" />
          </figure>`;
        }
        return `<div class="equation-line reveal-item" style="--reveal-order:${equationIndex + 1}">${equation.html || escapeHtml(equation)}</div>`;
      })
      .join("")}</div>`;
  }

  function renderTimeline(milestones) {
    if (!Array.isArray(milestones) || milestones.length === 0) return "";
    return `<div class="timeline">${milestones
      .map(
        (milestone, milestoneIndex) => `
          <article class="timeline-item reveal-item" style="--reveal-order:${milestoneIndex + 1}">
            <h3>${escapeHtml(milestone.label)}</h3>
            <p>${escapeHtml(milestone.text)}</p>
          </article>
        `
      )
      .join("")}</div>`;
  }

  function renderMetrics(metrics) {
    if (!Array.isArray(metrics) || metrics.length === 0) return "";
    return `<div class="metric-grid">${metrics
      .map(
        (metric, metricIndex) => `
          <article class="metric-item reveal-item" style="--reveal-order:${metricIndex + 1}">
            <strong>${escapeHtml(metric.value)}</strong>
            <span>${escapeHtml(metric.label)}</span>
          </article>
        `
      )
      .join("")}</div>`;
  }

  function renderActions(actions) {
    if (!Array.isArray(actions) || actions.length === 0) return "";
    return `<div class="slide-actions reveal-item">${actions
      .map((action) => {
        if (action.modalTarget) {
          return `<button type="button" data-modal-target="${escapeAttribute(action.modalTarget)}">${escapeHtml(action.label)}</button>`;
        }
        return `<a href="${escapeAttribute(action.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(action.label)}</a>`;
      })
      .join("")}</div>`;
  }

  function renderBody(slide) {
    if (slide.bodyHtml) return slide.bodyHtml;
    const cards = renderCards(slide.cards);
    const figure = renderFigure(slide.figure);
    const equations = renderEquations(slide.equations);
    const timeline = renderTimeline(slide.milestones);
    const metrics = renderMetrics(slide.metrics);
    const items = renderList(slide.items);

    switch (slide.layout) {
      case "figure-board":
        return `<div class="figure-board">${figure}<div class="figure-context">${cards}</div></div>`;
      case "technical":
        return `<div class="technical-board"><div>${equations}</div><div>${cards}</div></div>`;
      case "timeline":
        return timeline;
      case "metrics":
        return metrics;
      default:
        return `${figure}${equations}${cards}${items}`;
    }
  }

  function renderSlide(rawSlide, slideIndex) {
    const slide = enrichSlide(rawSlide);
    const hierarchyData = slide.hierarchy || {};
    return `
      <section class="slide layout-${escapeAttribute(slide.layout)} section-${escapeAttribute(slide.section)}"
        id="${escapeAttribute(slide.id)}"
        data-index="${slideIndex}"
        data-section="${escapeAttribute(slide.section)}"
        aria-labelledby="${escapeAttribute(slide.id)}-title">
        <div class="slide-shell">
          ${slide.sectionHeading === "" ? "" : `<p class="section-heading">${escapeHtml(slide.sectionHeading || hierarchyData.sectionLabel || slide.section)}</p>`}
          ${slide.eyebrow ? `<p class="eyebrow reveal-item">${escapeHtml(slide.eyebrow)}</p>` : ""}
          <h2 id="${escapeAttribute(slide.id)}-title" class="slide-title reveal-item">${escapeHtml(slide.title)}</h2>
          ${slide.subtitle ? `<p class="slide-subtitle reveal-item">${escapeHtml(slide.subtitle)}</p>` : ""}
          ${slide.lead ? `<p class="slide-lead reveal-item">${escapeHtml(slide.lead)}</p>` : ""}
          ${renderTags(slide.tags)}
          <div class="slide-content">${renderBody(slide)}</div>
          ${renderActions(slide.actions)}
          ${renderReferences(slide)}
          <span class="slide-topic-number" aria-hidden="true">${escapeHtml(hierarchyData.topicNumber || "")}</span>
        </div>
      </section>
    `;
  }

  function renderReferences(slide) {
    const rows=(slide.referenceIds||[]).map(id=>{const r=window.AcademicStoryReferences[id];return `<div class="reference-row"><a href="${escapeAttribute(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.citation)}</a><button class="ref-info" data-reference="${escapeAttribute(id)}" aria-label="Resumo da referência: ${escapeAttribute(r.citation)}">ⓘ</button></div>`;}).join("");
    return rows||slide.footerRefs ? `<footer class="slide-footer reference-footer">${slide.footerRefs?`<div class="source-description">${escapeHtml(slide.footerRefs)}</div>`:""}${rows}</footer>` : "";
  }
  function renderModal(slide) {
    return `
      <dialog id="${escapeAttribute(slide.id)}" class="deck-dialog">
        <button class="dialog-close" type="button" aria-label="Fechar">×</button>
        <h2>${escapeHtml(slide.title)}</h2>
        ${renderList(slide.items)}
      </dialog>
    `;
  }

  function scrollToIndex(nextIndex) {
    const boundedIndex = Math.max(0, Math.min(slides.length - 1, nextIndex));
    document.getElementById(slides[boundedIndex].id)?.scrollIntoView({ behavior: "instant" });
  }

  function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }

  function updateHeader(slideIndex) {
    currentIndex = slideIndex;
    const slide = enrichSlide(slides[slideIndex]);
    const slideHierarchy = slide.hierarchy || {};
    sectionLabel.textContent = slide.section === "abertura" ? (slide.id === "s01-title" ? "" : "Roteiro") : slideHierarchy.sectionLabel || slide.section || "";
    topicLabel.textContent = slideHierarchy.topicTitle || slide.title || "";
    counter.textContent = `${String(slideIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    progress.style.transform = `scaleX(${(slideIndex + 1) / slides.length})`;
    document.body.dataset.section = slide.section;
    previousButton.disabled = slideIndex === 0;
    nextButton.disabled = slideIndex === slides.length - 1;
    history.replaceState(null, "", `#${slide.id}`);
    index.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.section === slide.section);
    });
  }

  deck.innerHTML = slides.map(renderSlide).join("");
  document.body.insertAdjacentHTML("beforeend", modalSlides.map(renderModal).join(""));
  index.innerHTML = hierarchy.sections
    .map(
      (section) => `<button type="button" aria-label="${escapeAttribute(section.label)}" title="${escapeAttribute(section.label)}" data-section="${escapeAttribute(section.key)}" data-slide-target="${escapeAttribute(section.targetId)}">
        <span class="section-index-number">${String(section.number).padStart(2, "0")}</span>
        <span class="section-index-label">${escapeHtml(section.label)}</span>
      </button>`
    )
    .join("");

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-visible", entry.isIntersecting));
    },
    { threshold: 0.16 }
  );
  document.querySelectorAll(".reveal-item").forEach((item) => revealObserver.observe(item));

  const slideObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) updateHeader(Number(visible.target.dataset.index));
    },
    { threshold: [0.5, 0.7, 0.9] }
  );
  document.querySelectorAll(".slide").forEach((slide) => slideObserver.observe(slide));

  document.addEventListener("click", (event) => {
    const navigationTarget = event.target.closest("[data-slide-target]");
    if (navigationTarget) scrollToId(navigationTarget.dataset.slideTarget);

    const modalTarget = event.target.closest("[data-modal-target]");
    if (modalTarget) document.getElementById(modalTarget.dataset.modalTarget)?.showModal();

    const closeButton = event.target.closest(".dialog-close");
    if (closeButton) closeButton.closest("dialog")?.close();
  });

  document.addEventListener("keydown", (event) => {
    const navigationCard = event.target.closest("[data-slide-target]");
    if (navigationCard && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      scrollToId(navigationCard.dataset.slideTarget);
      return;
    }
    if (document.querySelector("dialog[open]")) return;
    if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) scrollToIndex(currentIndex + 1);
    if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) scrollToIndex(currentIndex - 1);
    if (event.key === "Home") scrollToIndex(0);
    if (event.key === "End") scrollToIndex(slides.length - 1);
    if (event.key === "Escape") document.querySelector("dialog[open]")?.close();
  });

  previousButton.addEventListener("click", () => scrollToIndex(currentIndex - 1));
  nextButton.addEventListener("click", () => scrollToIndex(currentIndex + 1));

  const initialId = location.hash.slice(1);
  const initialIndex = slides.findIndex((slide) => slide.id === initialId);
  updateHeader(initialIndex >= 0 ? initialIndex : 0);
  if (initialIndex >= 0) requestAnimationFrame(() => scrollToId(initialId));
})();
