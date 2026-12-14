// style.gotham.rugby — click-to-copy, section highlighting, mobile menu.

(() => {
  // ---- click-to-copy on anything with data-copy ----
  const toast = document.getElementById("toast");
  let toastTimer;
  const showToast = (value) => {
    toast.innerHTML = "";
    toast.append("Copied ", Object.assign(document.createElement("code"), { textContent: value }));
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 1600);
  };
  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // clipboard API needs a secure context; fall back for file:// and old browsers
      const ta = Object.assign(document.createElement("textarea"), { value });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(value);
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-copy]");
    if (el) copy(el.dataset.copy);
  });

  // ---- email signature builder ----
  // The markup is email-client HTML: tables, inline styles, absolute URLs. Gmail keeps
  // all of it when it's pasted into the signature box as rich text.
  const sigForm = document.getElementById("sig-form");
  if (sigForm) {
    const LOGO = "https://style.gotham.rugby/assets/email/signature-logo.png";
    const FONT = "font-family:Arial,Helvetica,sans-serif;";
    const preview = document.getElementById("sig-preview");
    const status = document.getElementById("sig-status");
    const esc = (v) =>
      v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const read = () => {
      const val = (id) => document.getElementById(id).value.trim();
      const pronouns = val("sig-pronouns").replace(/^\(+|\)+$/g, "").trim();
      return { name: val("sig-name"), pronouns, role: val("sig-role"), phone: val("sig-phone") };
    };
    // sample details stand in until the real ones are typed, so the preview is never empty
    const withSample = (d) =>
      d.name || d.pronouns || d.role || d.phone
        ? d
        : { name: "Alex Rivera", pronouns: "they/them", role: "Match Secretary", phone: "" };

    const sigHTML = (d, logoSrc = LOGO) => {
      const link = "color:#0D1D41;text-decoration:none;font-weight:bold;";
      const dot = '<span style="color:#B6BCC8;">&nbsp;&middot;&nbsp;</span>';
      const contact = [
        `<a href="https://gotham.rugby/" style="${link}">gotham.rugby</a>`,
        `<a href="https://instagram.com/gothamrugby" style="${link}">@gothamrugby</a>`,
      ];
      if (d.phone) {
        const tel = d.phone.replace(/[^\d+]/g, "");
        contact.push(`<a href="tel:${esc(tel)}" style="${link}font-weight:normal;white-space:nowrap;">${esc(d.phone)}</a>`);
      }
      const rows = [
        `<tr><td style="${FONT}font-size:15px;line-height:1.2;font-weight:bold;color:#0D1D41;">${esc(d.name)}` +
          (d.pronouns
            ? ` <span style="font-size:12px;font-weight:normal;color:#5D6473;">(${esc(d.pronouns)})</span>`
            : "") +
          "</td></tr>",
      ];
      if (d.role) {
        rows.push(
          `<tr><td style="${FONT}font-size:12px;line-height:1.4;font-weight:bold;color:#353B49;padding-top:2px;">${esc(d.role)}</td></tr>`
        );
      }
      rows.push(
        `<tr><td style="padding:10px 0 8px;"><a href="https://gotham.rugby/" style="text-decoration:none;"><img src="${logoSrc}" width="96" height="37" alt="Gotham Knights Rugby Football Club" style="display:block;border:0;"></a></td></tr>`,
        `<tr><td style="${FONT}font-size:12px;line-height:1.4;color:#353B49;">${contact.join(dot)}</td></tr>`
      );
      return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${rows.join("")}</table>`;
    };
    const sigText = (d) =>
      [
        d.name + (d.pronouns ? ` (${d.pronouns})` : ""),
        d.role,
        "",
        ["gotham.rugby", "@gothamrugby", d.phone].filter(Boolean).join(" · "),
      ]
        .filter((line, i) => line || i === 2)
        .join("\n");

    const say = (msg, bad) => {
      status.textContent = msg;
      status.style.color = bad ? "var(--danger)" : "";
    };
    const render = () => {
      // the preview uses the repo's copy of the logo so it shows before a deploy
      preview.innerHTML = sigHTML(withSample(read()), "assets/email/signature-logo.png");
      say("");
    };
    sigForm.addEventListener("input", render);
    sigForm.addEventListener("submit", (e) => e.preventDefault());
    render();

    const ready = () => {
      const d = read();
      if (d.name) return d;
      say("Add your name first.", true);
      document.getElementById("sig-name").focus();
      return null;
    };
    // rich copy: Gmail's signature box needs text/html on the clipboard, not markup as text
    const copyRich = async (html, text) => {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
        return true;
      } catch {
        // no async clipboard (file://, older browsers): copy a rendered selection instead
        const box = document.createElement("div");
        box.style.cssText = "position:fixed;left:-9999px;top:0;background:#fff";
        box.innerHTML = html;
        document.body.append(box);
        const sel = getSelection();
        const range = document.createRange();
        range.selectNodeContents(box);
        sel.removeAllRanges();
        sel.addRange(range);
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch {}
        sel.removeAllRanges();
        box.remove();
        return ok;
      }
    };
    document.getElementById("sig-copy").addEventListener("click", async () => {
      const d = ready();
      if (!d) return;
      if (await copyRich(sigHTML(d), sigText(d))) {
        showToast("signature");
        say("Copied. Paste it into Gmail's signature box (steps below).");
      } else {
        say("Your browser blocked the copy. Select the preview and copy it by hand.", true);
      }
    });
    document.getElementById("sig-copy-html").addEventListener("click", async () => {
      const d = ready();
      if (!d) return;
      await copy(sigHTML(d));
      showToast("signature HTML");
      say("HTML copied, for mail apps that take a signature as code.");
    });
  }

  // ---- mobile menu ----
  const sidebar = document.getElementById("sidebar");
  const menuBtn = document.getElementById("menu-btn");
  const setOpen = (open) => {
    sidebar.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  };
  menuBtn.addEventListener("click", () => setOpen(!sidebar.classList.contains("is-open")));
  sidebar.addEventListener("click", (e) => {
    if (e.target.closest(".nav a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  // ---- highlight the section being read ----
  const links = new Map(
    [...document.querySelectorAll(".nav a")].map((a) => [a.getAttribute("href").slice(1), a])
  );
  const setActive = (id) => {
    links.forEach((a, key) => {
      const on = key === id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-15% 0px -75% 0px" }
  );
  links.forEach((_, id) => {
    const sec = document.getElementById(id);
    if (sec) observer.observe(sec);
  });
})();
