/* Only Used Tesla — frictionless-ish login (demo)
   Real implementation idea:
   - If user arrives via magic link: /login.html?t=<token> -> verify token server-side, set session cookie, redirect.
   - If user already logged in: one-tap Continue.
*/

(() => {
  const LS_SESSION = "out_ud_session";
  const $ = (id) => document.getElementById(id);

  const toast = (() => {
    let t = null;
    return (msg) => {
      const el = $("toast");
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
      clearTimeout(t);
      t = setTimeout(() => (el.hidden = true), 2200);
    };
  })();

  const storage = {
    get(k) {
      try {
        const raw = localStorage.getItem(k);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    set(k, v) {
      localStorage.setItem(k, JSON.stringify(v));
    },
    del(k) {
      localStorage.removeItem(k);
    },
  };

  const url = new URL(window.location.href);
  const token = url.searchParams.get("t");
  const demo = url.searchParams.get("demo") === "1";

  const existing = storage.get(LS_SESSION);

  const showContinue = (user) => {
    $("continueBtn").hidden = false;
    $("divider").hidden = false;
    $("continueSub").textContent = `as ${user.firstName} ${user.lastName}`;
    $("continueBtn").onclick = () => {
      toast("Welcome back ✅");
      window.location.replace("index.html");
    };
  };

  // 1) If already logged in: one-tap continue.
  if (existing && existing.firstName) {
    $("authTitle").textContent = `Hey ${existing.firstName} 👋`;
    $("authSubtitle").textContent = "Tap once and you’re back in.";
    showContinue(existing);
  }

  // 2) If token present: in production you'd verify token server-side.
  if (token) {
    // Demo: accept token and create session from query params.
    const first = url.searchParams.get("first") || "Friend";
    const last = url.searchParams.get("last") || "";
    const phone = url.searchParams.get("phone") || "";
    const email = url.searchParams.get("email") || "";
    const session = {
      userId: `u_${Math.random().toString(16).slice(2)}`,
      firstName: first,
      lastName: last,
      phone,
      email,
      createdAt: new Date().toISOString(),
    };
    storage.set(LS_SESSION, session);
    toast("Signed in ✅");
    window.location.replace("index.html");
    return;
  }

  // 3) Demo mode
  if (demo && !existing) {
    storage.set(LS_SESSION, {
      userId: "demo_u_001",
      firstName: "Jordan",
      lastName: "Taylor",
      phone: "(555) 555‑5555",
      email: "jordan@example.com",
      createdAt: new Date().toISOString(),
    });
    window.location.replace("index.html?demo=1");
    return;
  }

  $("sendLink").addEventListener("click", () => {
    const id = $("identifier").value.trim();
    if (!id) return toast("Type your phone or email.");
    toast("✅ Link sent. (Demo UI.)");
    // Demo: create a session immediately (no OTP). Replace with real magic link flow.
    const session = {
      userId: `u_${Math.random().toString(16).slice(2)}`,
      firstName: "You",
      lastName: "",
      phone: id.includes("@") ? "" : id,
      email: id.includes("@") ? id : "",
      createdAt: new Date().toISOString(),
    };
    storage.set(LS_SESSION, session);
    window.location.replace("index.html?demo=1&first=You");
  });

  $("demoMode").addEventListener("click", () => {
    storage.del(LS_SESSION);
    window.location.replace("index.html?demo=1");
  });
})();
