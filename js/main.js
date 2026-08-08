(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  root.classList.add("js");

  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Preloader */
  var preloader = $("#preloader");
  var preloaderDone = false;
  function hidePreloader() {
    if (preloaderDone || !preloader) return;
    preloaderDone = true;
    preloader.classList.add("hidden");
    setTimeout(function () { if (preloader.parentNode) preloader.parentNode.removeChild(preloader); }, 700);
  }
  if (window.addEventListener) {
    window.addEventListener("load", hidePreloader);
    setTimeout(hidePreloader, 1600);
  }

  /* Nav, progress bar, back-to-top, active links */
  var nav = $("#nav");
  var progress = $("#scrollProgress");
  var toTop = $("#toTop");
  var navLinks = $$(".nav-link");

  var sections = $$("main section[id]");

  function onScroll() {
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    if (progress) {
      var h = doc.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    }
    if (toTop) toTop.classList.toggle("show", y > 700);

    var currentId = "";
    var probe = y + window.innerHeight * 0.35;
    for (var i = 0; i < sections.length; i++) {
      var el = sections[i];
      if (probe >= el.offsetTop) currentId = el.id;
    }
    navLinks.forEach(function (link) {
      var target = link.getAttribute("href") || "";
      if (target === "#" + currentId) link.classList.add("active");
      else link.classList.remove("active");
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  /* Mobile menu */
  var navToggle = $("#navToggle");
  var mobileMenu = $("#mobileMenu");
  var menuOpen = false;

  function setMenu(open) {
    menuOpen = open;
    if (navToggle) {
      navToggle.classList.toggle("open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (mobileMenu) mobileMenu.classList.toggle("open", open);
    doc.body.style.overflow = open ? "hidden" : "";
    if (mobileMenu) {
      $$(".mm-link", mobileMenu).forEach(function (link, idx) {
        link.style.transitionDelay = open ? idx * 60 + "ms" : "0ms";
      });
    }
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", function () { setMenu(!menuOpen); });
    $$("a", mobileMenu).forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuOpen) setMenu(false);
  });

  /* Scroll reveal */
  var revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = parseInt(el.getAttribute("data-delay") || "0", 10);
          if (delay) el.style.transitionDelay = delay + "ms";
          el.classList.add("revealed");
          revealObserver.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("revealed"); });
  }

  /* Counters */
  var statNums = $$(".stat-num");
  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-count") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    var duration = 1500;
    if (target >= 1900) {
      el.textContent = prefix + target + suffix;
      return;
    }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    statNums.forEach(function (el) { counterObserver.observe(el); });
  } else {
    statNums.forEach(animateCounter);
  }

  /* Service card 3D tilt */
  var tiltCards = $$(".tilt");
  if (finePointer && !prefersReducedMotion) {
    tiltCards.forEach(function (card) {
      card.addEventListener("mouseenter", function () { card.classList.remove("tilt-reset"); });
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width;
        var py = (e.clientY - rect.top) / rect.height;
        card.style.setProperty("--ry", (px * 2 - 1) * 8 + "deg");
        card.style.setProperty("--rx", (py * -2 + 1) * 8 + "deg");
      });
      card.addEventListener("mouseleave", function () {
        card.classList.add("tilt-reset");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }
  if (tiltCards.length) {
    doc.head.insertAdjacentHTML("beforeend", "<style>.tilt-reset{transition:transform .5s var(--ease),border-color .35s,background .35s!important}</style>");
  }

  /* FAQ accordion */
  var faqItems = $$(".faq-item");
  faqItems.forEach(function (item) {
    var summary = $("summary", item);
    if (!summary) return;
    summary.addEventListener("click", function () {
      var isOpening = !item.open;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
      if (isOpening) {
        setTimeout(function () {
          item.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
        }, 60);
      }
    });
  });

  /* Booking form → WhatsApp / Email */
  var valetForm = $("#valetForm");
  if (valetForm) {
    var fields = {
      name: $("#bf-name"),
      phone: $("#bf-phone"),
      email: $("#bf-email"),
      vehicle: $("#bf-vehicle"),
      service: $("#bf-service"),
      date: $("#bf-date"),
      notes: $("#bf-notes")
    };
    var actions = $("#formActions");
    var preview = $("#formPreview");
    var previewMsg = $("#previewMsg");
    var formError = $("#formError");
    var waBtn = $("#sendWhatsApp");
    var mailBtn = $("#sendEmail");

    var BUSINESS_PHONE = "447720175330";
    var BUSINESS_EMAIL = "mansellsvaleting@outlook.com";
    var REQUIRED = ["name", "phone", "email", "vehicle", "service", "date"];

    function validPhone(v) {
      return /^[+()\-\s\d]{10,20}$/.test(v) && v.replace(/\D/g, "").length >= 10;
    }
    function validEmail(v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    }
    function isValidField(f) {
      if (!f || !f.hasAttribute("required")) return true;
      var v = String(f.value).trim();
      if (v === "") return false;
      if (f === fields.phone) return validPhone(v);
      if (f === fields.email) return validEmail(v);
      return true;
    }
    function validateField(f) {
      if (!f || !f.hasAttribute("required")) return;
      var v = String(f.value).trim();
      f.classList.toggle("invalid", v === "" || !isValidField(f));
    }
    function composeMessage() {
      var lines = [
        "New valeting booking request",
        "--------------------------------",
        "Name: " + fields.name.value.trim(),
        "Phone: " + fields.phone.value.trim(),
        "Email: " + fields.email.value.trim(),
        "Vehicle: " + fields.vehicle.value.trim(),
        "Service: " + fields.service.value,
        "Preferred date: " + fields.date.value
      ];
      if (fields.notes && fields.notes.value.trim()) {
        lines.push("Notes: " + fields.notes.value.trim());
      }
      lines.push("--------------------------------", "Sent from mansellsvaleting.co.uk");
      return lines.join("\n");
    }
    function refresh() {
      var complete = true;
      REQUIRED.forEach(function (k) {
        var f = fields[k];
        var ok = isValidField(f);
        if (f) f.classList.toggle("invalid", String(f.value).trim() !== "" && !ok);
        if (!ok) complete = false;
      });
      actions.classList.toggle("complete", complete);
      if (complete) {
        var msg = composeMessage();
        previewMsg.textContent = msg;
        preview.hidden = false;
        if (formError) formError.hidden = true;
        waBtn.href = "https://wa.me/" + BUSINESS_PHONE + "?text=" + encodeURIComponent(msg);
        var subject = "Valeting booking request - " + fields.name.value.trim();
        mailBtn.href = "mailto:" + BUSINESS_EMAIL +
          "?subject=" + encodeURIComponent(subject) +
          "&body=" + encodeURIComponent(msg.replace(/\n/g, "\r\n"));
      } else {
        preview.hidden = true;
        waBtn.href = "#";
        mailBtn.href = "#";
      }
    }
    function showSendError(e) {
      e.preventDefault();
      var firstInvalid = null;
      REQUIRED.forEach(function (k) {
        var f = fields[k];
        if (f && !isValidField(f)) {
          f.classList.add("invalid");
          if (!firstInvalid) firstInvalid = f;
        }
      });
      if (formError) formError.hidden = false;
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
        setTimeout(function () { firstInvalid.focus({ preventScroll: true }); }, 300);
      }
    }
    waBtn.addEventListener("click", function (e) {
      if (!actions.classList.contains("complete")) showSendError(e);
    });
    mailBtn.addEventListener("click", function (e) {
      if (!actions.classList.contains("complete")) showSendError(e);
    });
    Object.keys(fields).forEach(function (k) {
      var f = fields[k];
      if (!f) return;
      f.addEventListener("input", refresh);
      f.addEventListener("change", refresh);
      f.addEventListener("blur", function () { validateField(f); });
    });
    refresh();
  }
})();
