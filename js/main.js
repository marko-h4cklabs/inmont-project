/* =========================================================================
   INMONT PROJECT d.o.o. — main.js
   Vanilla JS only. Progressive enhancement — the site works without it.
   -------------------------------------------------------------------------
   Features:
     1. Sticky header opacity on scroll
     2. Scroll-progress bar
     3. Mobile hamburger menu
     4. Scroll-reveal (IntersectionObserver)
     5. Pointer-follow glow on area cards
     6. Gallery lightbox (open / close / prev / next / keyboard)
     7. Contact form: client-side validation + placeholder submit
   ========================================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------------------
     1. STICKY HEADER — add .scrolled once the user leaves the very top
     2. SCROLL-PROGRESS BAR — width tracks page scroll
     Both run off a single throttled scroll handler.
  --------------------------------------------------------------------- */
  var header = document.querySelector(".site-header");
  var progress = document.querySelector(".scroll-progress");
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle("scrolled", y > 12);
    }

    if (progress) {
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? (y / docHeight) * 100 : 0;
      progress.style.width = pct + "%";
    }
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScroll(); // set initial state


  /* ---------------------------------------------------------------------
     3. MOBILE HAMBURGER MENU
  --------------------------------------------------------------------- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.querySelector(".nav__links");

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Close the menu after tapping a link
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }


  /* ---------------------------------------------------------------------
     4. SCROLL-REVEAL via IntersectionObserver
  --------------------------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    // No IO support → just show everything
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }


  /* ---------------------------------------------------------------------
     5. POINTER-FOLLOW GLOW on area cards
        Updates CSS vars --mx/--my used by .area-card::before
  --------------------------------------------------------------------- */
  document.querySelectorAll(".area-card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - rect.left + "px");
      card.style.setProperty("--my", e.clientY - rect.top + "px");
    });
  });


  /* ---------------------------------------------------------------------
     6. GALLERY LIGHTBOX
  --------------------------------------------------------------------- */
  var galleryItems = Array.prototype.slice.call(
    document.querySelectorAll(".gallery__item")
  );
  var lightbox = document.querySelector(".lightbox");

  if (galleryItems.length && lightbox) {
    var lbImg = lightbox.querySelector(".lightbox__img");
    var lbCounter = lightbox.querySelector(".lightbox__counter");
    var btnClose = lightbox.querySelector(".lightbox__close");
    var btnPrev = lightbox.querySelector(".lightbox__prev");
    var btnNext = lightbox.querySelector(".lightbox__next");
    var current = 0;

    // Build a list of full-size sources (data-full falls back to the <img> src)
    var sources = galleryItems.map(function (item) {
      var img = item.querySelector("img");
      return {
        src: item.getAttribute("data-full") || (img ? img.src : ""),
        alt: img ? img.alt : "",
      };
    });

    function showImage(index) {
      current = (index + sources.length) % sources.length; // wrap around
      lbImg.src = sources[current].src;
      lbImg.alt = sources[current].alt;
      if (lbCounter) {
        lbCounter.textContent = current + 1 + " / " + sources.length;
      }
    }

    function openLightbox(index) {
      showImage(index);
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden"; // lock background scroll
      if (btnClose) btnClose.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    galleryItems.forEach(function (item, i) {
      item.addEventListener("click", function () {
        openLightbox(i);
      });
      // Keyboard access (items are focusable via tabindex in the HTML)
      item.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(i);
        }
      });
    });

    if (btnClose) btnClose.addEventListener("click", closeLightbox);
    if (btnPrev) btnPrev.addEventListener("click", function () { showImage(current - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { showImage(current + 1); });

    // Click on the dim backdrop (but not the image/buttons) closes
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    // Keyboard navigation
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") showImage(current - 1);
      else if (e.key === "ArrowRight") showImage(current + 1);
    });
  }


  /* ---------------------------------------------------------------------
     7. CONTACT FORM — client-side validation + placeholder submit
     -------------------------------------------------------------------
     NOTE FOR LATER: there is NO backend wired up here. On a valid submit
     we just console.log the payload and show a success banner. To make it
     really send, either:
       • point the <form action> at a handler like Formspree
         (e.g. action="https://formspree.io/f/XXXX" method="POST"), or
       • POST `data` to your own endpoint / email API inside handleSubmit().
  --------------------------------------------------------------------- */
  var form = document.querySelector("#contact-form");

  if (form) {
    var successBanner = form.querySelector(".form-success");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function setError(field, hasError) {
      var wrap = field.closest(".field");
      if (wrap) wrap.classList.toggle("invalid", hasError);
    }

    function validate() {
      var ok = true;
      var email = form.querySelector("#email");
      var message = form.querySelector("#message");

      // Email — required + format
      var emailOk = email.value.trim() !== "" && emailRe.test(email.value.trim());
      setError(email, !emailOk);
      if (!emailOk) ok = false;

      // Message — required
      var msgOk = message.value.trim() !== "";
      setError(message, !msgOk);
      if (!msgOk) ok = false;

      return ok;
    }

    // Clear the error state as the user fixes a field
    form.querySelectorAll("input, textarea").forEach(function (el) {
      el.addEventListener("input", function () {
        var wrap = el.closest(".field");
        if (wrap && wrap.classList.contains("invalid")) validate();
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault(); // prevent real navigation until a backend is wired up

      if (!validate()) {
        var firstInvalid = form.querySelector(".field.invalid input, .field.invalid textarea");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Collect the payload
      var data = {
        name: (form.querySelector("#name") || {}).value || "",
        email: form.querySelector("#email").value.trim(),
        message: form.querySelector("#message").value.trim(),
      };

      // TODO: replace this console.log with a real submission (Formspree / API).
      console.log("[Inmont contact form] submission payload:", data);

      // Show success feedback + reset
      if (successBanner) {
        successBanner.classList.add("show");
        successBanner.setAttribute("role", "status");
      }
      form.reset();
    });
  }
})();
