/* Only Used Tesla — User Dash
   This is a UI prototype for GitHub Pages (no backend). Wire the action handlers to your API + payments. */

(() => {
  const LS = {
    session: "out_ud_session",
    ad: "out_ud_ad",
    purchases: "out_ud_purchases",
    chats: "out_ud_chats",
  };

  const DEFAULTS = {
    expiryDays: 30,
    prices: { bump: 25, refresh: 25, sms: 10, yoyo: 15 },
  };

  const $ = (id) => document.getElementById(id);

  const fmtInt = (n) => (n ?? 0).toLocaleString();
  const fmtMoney = (n) => `$${Number(n).toFixed(0)}`;
  const pad2 = (n) => String(n).padStart(2, "0");
  const fmtDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return `${d.toLocaleString(undefined, { month: "short" })} ${d.getDate()}, ${d.getFullYear()}`;
  };
  const fmtTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    const hr = d.getHours();
    const m = pad2(d.getMinutes());
    const ampm = hr >= 12 ? "PM" : "AM";
    const hr12 = hr % 12 || 12;
    return `${hr12}:${m} ${ampm}`;
  };
  const daysBetween = (a, b) => Math.floor((b - a) / (1000 * 60 * 60 * 24));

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
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, val) {
      localStorage.setItem(key, JSON.stringify(val));
    },
    del(key) {
      localStorage.removeItem(key);
    },
  };

  const ensureDemoData = () => {
    let session = storage.get(LS.session, null);
    let ad = storage.get(LS.ad, null);
    let purchases = storage.get(LS.purchases, null);
    let chats = storage.get(LS.chats, null);

    const url = new URL(window.location.href);
    const demo = url.searchParams.get("demo") === "1";

    if (!session && demo) {
      session = {
        userId: "demo_u_001",
        firstName: url.searchParams.get("first") || "Jordan",
        lastName: url.searchParams.get("last") || "Taylor",
        phone: url.searchParams.get("phone") || "(555) 555‑5555",
        email: url.searchParams.get("email") || "jordan@example.com",
        createdAt: new Date().toISOString(),
      };
      storage.set(LS.session, session);
    }

    if (!session) return { session: null, ad: null, purchases: null, chats: null };

    if (!ad) {
      const published = new Date(Date.now() - 1000 * 60 * 60 * 24 * 9); // 9 days ago
      ad = {
        listingId: "LST-4832",
        title: "2019 Tesla Model 3 — Long Range — Clean",
        publishDate: published.toISOString(),
        expiryDays: DEFAULTS.expiryDays,
        status: "LIVE", // LIVE | PAUSED | EXPIRED
        views: 1248,
        link: `${window.location.origin}${window.location.pathname.replace(/\/[^\/]*$/, "/")}` + "listing-preview.html?lid=LST-4832",
      };
      storage.set(LS.ad, ad);
    }

    if (!purchases) {
      purchases = {
        bumpCount: 0,
        lastBumpAt: null,
        lastRefreshAt: null,
        sms: { purchased: false, enabled: false, phone: "", shareWithBuyers: false },
        yoyo: { purchased: false },
        fb: { purchased: false },
      };
      storage.set(LS.purchases, purchases);
    }

    if (!chats) {
      const now = Date.now();
      chats = [
        {
          id: "c1",
          leadName: "Alex",
          leadPhone: "(555) 200‑1111",
          lastAt: new Date(now - 1000 * 60 * 11).toISOString(),
          unread: 1,
          messages: [
            { from: "lead", at: new Date(now - 1000 * 60 * 13).toISOString(), text: "Is it still available?" },
            { from: "me", at: new Date(now - 1000 * 60 * 12).toISOString(), text: "Yep! Want to come see it today?" },
            { from: "lead", at: new Date(now - 1000 * 60 * 11).toISOString(), text: "Can you do $22k?" },
          ],
        },
        {
          id: "c2",
          leadName: "Sam",
          leadPhone: "(555) 200‑2222",
          lastAt: new Date(now - 1000 * 60 * 50).toISOString(),
          unread: 0,
          messages: [{ from: "lead", at: new Date(now - 1000 * 60 * 50).toISOString(), text: "Any accidents?" }],
        },
        {
          id: "c3",
          leadName: "Mia",
          leadPhone: "(555) 200‑3333",
          lastAt: new Date(now - 1000 * 60 * 120).toISOString(),
          unread: 2,
          messages: [
            { from: "lead", at: new Date(now - 1000 * 60 * 122).toISOString(), text: "What’s the mileage?" },
            { from: "lead", at: new Date(now - 1000 * 60 * 120).toISOString(), text: "And does it have FSD?" },
          ],
        },
      ];
      storage.set(LS.chats, chats);
    }

    return { session, ad, purchases, chats };
  };

  const computeAdState = (ad) => {
    const published = new Date(ad.publishDate);
    const expiresAt = new Date(published.getTime() + (ad.expiryDays ?? DEFAULTS.expiryDays) * 24 * 60 * 60 * 1000);
    const now = new Date();
    const daysLeft = Math.max(0, Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24)));
    const isExpired = now >= expiresAt;
    const status = ad.status === "PAUSED" ? "PAUSED" : isExpired ? "EXPIRED" : "LIVE";
    return { published, expiresAt, daysLeft, status };
  };

  const UI = {
    setPill(status) {
      const el = $("statusPill");
      if (!el) return;
      el.textContent = status === "LIVE" ? "LIVE / ACTIVE" : status;
      el.classList.remove("pillSoft");
      if (status !== "LIVE") el.classList.add("pillSoft");
    },
    setNavBadge(count) {
      const b = $("navBadge");
      if (!b) return;
      b.hidden = !count;
      b.textContent = String(count);
    },
  };

  // Sheets / overlay
  const sheet = (() => {
    const overlay = $("overlay");
    const allSheets = ["sheetMenu", "sheetPurchase", "sheetCash", "sheetMessages", "sheetSettings"].map((id) => $(id));

    const closeAll = () => {
      allSheets.forEach((s) => s && (s.hidden = true));
      if (overlay) overlay.hidden = true;
      document.body.style.overflow = "";
    };
    const open = (id) => {
      closeAll();
      if (overlay) overlay.hidden = false;
      const el = $(id);
      if (el) el.hidden = false;
      document.body.style.overflow = "hidden";
    };

    overlay?.addEventListener("click", closeAll);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });

    return { open, closeAll };
  })();

  const payments = {
    // Replace this with Stripe Checkout, etc.
    async fakeCharge({ title, amount }) {
      await new Promise((r) => setTimeout(r, 420));
      toast(`✅ Purchased: ${title} (${fmtMoney(amount)})`);
      return { ok: true, receipt: `demo_rcpt_${Math.random().toString(16).slice(2)}` };
    },
  };

  const state = ensureDemoData();
  if (!state.session) {
    // No session: push user to dumb-easy login
    window.location.replace("login.html");
    return;
  }

  // Demo: tiny view growth over time
  (() => {
    const ad = storage.get(LS.ad, null);
    if (!ad) return;
    const last = storage.get("out_ud_last_view_tick", null);
    const now = Date.now();
    if (!last) {
      storage.set("out_ud_last_view_tick", now);
      return;
    }
    const deltaDays = Math.min(7, Math.max(0, daysBetween(new Date(last), new Date(now))));
    if (deltaDays > 0) {
      const bump = Math.floor(20 + Math.random() * 70) * deltaDays;
      ad.views = (ad.views ?? 0) + bump;
      storage.set(LS.ad, ad);
      storage.set("out_ud_last_view_tick", now);
    }
  })();

  const getAll = () => ({
    session: storage.get(LS.session, null),
    ad: storage.get(LS.ad, null),
    purchases: storage.get(LS.purchases, null),
    chats: storage.get(LS.chats, []),
  });

  // Purchase sheet config
  const purchaseCatalog = {
    bump: {
      title: "BUMP",
      desc: "Pushes your ad to the top. Great when the chat gets quiet.",
      amount: DEFAULTS.prices.bump,
      onSuccess({ purchases }) {
        purchases.bumpCount = (purchases.bumpCount ?? 0) + 1;
        purchases.lastBumpAt = new Date().toISOString();
      },
    },
    refresh: {
      title: "Refresh",
      desc: "Updates your publish date so your ad looks brand new.",
      amount: DEFAULTS.prices.refresh,
      onSuccess({ purchases, ad }) {
        purchases.lastRefreshAt = new Date().toISOString();
        ad.publishDate = new Date().toISOString();
      },
    },
    sms: {
      title: "SMS notifications",
      desc: "Get a text the second a buyer messages you.",
      amount: DEFAULTS.prices.sms,
      onSuccess({ purchases }) {
        purchases.sms.purchased = true;
        purchases.sms.enabled = true;
      },
    },
    yoyo: {
      title: "Yo‑Yo (AI helper)",
      desc: "One‑tap reply ideas, price tips, and faster closes.",
      amount: DEFAULTS.prices.yoyo,
      onSuccess({ purchases }) {
        purchases.yoyo.purchased = true;
      },
    },
  };

  let purchaseKey = null;

  const openPurchase = (key) => {
    purchaseKey = key;
    const item = purchaseCatalog[key];
    if (!item) return;

    $("purchaseTitle").textContent = item.title;
    $("purchaseDesc").textContent = item.desc;
    $("purchasePrice").textContent = fmtMoney(item.amount);
    $("purchaseTiny").textContent = "NO REFUNDS. You’re buying a boost feature for your current listing.";
    $("purchaseConfirm").textContent = `Buy for ${fmtMoney(item.amount)}`;
    sheet.open("sheetPurchase");
  };

  const render = () => {
    const { session, ad, purchases, chats } = getAll();
    if (!session || !ad) return;

    $("greeting").textContent = `Hey ${session.firstName}, welcome back 👋`;
    $("listingTitle").textContent = ad.title;

    // status + expiry
    const adState = computeAdState(ad);
    UI.setPill(adState.status);

    const expiry = $("expiryText");
    expiry.textContent =
      adState.status === "EXPIRED"
        ? "Expired"
        : adState.status === "PAUSED"
          ? "Paused (not visible)"
          : `Expires in ${adState.daysLeft} day${adState.daysLeft === 1 ? "" : "s"}`;

    $("viewsNum").textContent = fmtInt(ad.views ?? 0);
    $("publishedNum").textContent = fmtDate(ad.publishDate);

    // Leads = chats count
    $("leadsNum").textContent = fmtInt(chats.length);

    // purchase meta
    $("bumpMeta").textContent =
      purchases.bumpCount > 0
        ? `Bumped ${purchases.bumpCount}× • last: ${fmtDate(purchases.lastBumpAt)}`
        : "Not bumped yet.";
    $("refreshMeta").textContent = purchases.lastRefreshAt ? `Last refresh: ${fmtDate(purchases.lastRefreshAt)}` : "Not refreshed yet.";

    // SMS state
    const smsMeta = $("smsMeta");
    const smsBtn = $("buySms");
    const smsPhone = $("smsPhone");
    const toggleShare = $("toggleShare");
    smsPhone.value = purchases.sms.phone || session.phone || "";
    if (purchases.sms.purchased) {
      toggleShare.hidden = false;
      toggleShare.textContent = `Allow buyers to text me: ${purchases.sms.shareWithBuyers ? "ON ✅" : "OFF"}`;
      smsBtn.textContent = purchases.sms.enabled ? "SMS is ON ✅" : "Turn SMS ON";
      smsBtn.classList.add("btnSoft");
      smsBtn.classList.remove("btnPrimary");
      smsMeta.textContent = purchases.sms.enabled ? "You’ll get texts for new leads." : "SMS is off right now.";
    } else {
      toggleShare.hidden = true;
      smsBtn.textContent = `Enable SMS (${fmtMoney(DEFAULTS.prices.sms)})`;
      smsBtn.classList.add("btnPrimary");
      smsBtn.classList.remove("btnSoft");
      smsMeta.textContent = "Add your mobile number, then tap enable.";
    }

    // YoYo state
    $("yoyoPrice").textContent = fmtMoney(DEFAULTS.prices.yoyo);
    const yoyoBtn = $("buyYoyo");
    const yoyoMeta = $("yoyoMeta");
    if (purchases.yoyo.purchased) {
      yoyoBtn.textContent = "Yo‑Yo is ON ✅";
      yoyoBtn.classList.add("btnSoft");
      yoyoBtn.classList.remove("btnPrimary");
      yoyoMeta.textContent = "Open Messages to see one‑tap reply ideas.";
    } else {
      yoyoBtn.textContent = `Add Yo‑Yo (${fmtMoney(DEFAULTS.prices.yoyo)})`;
      yoyoBtn.classList.add("btnPrimary");
      yoyoBtn.classList.remove("btnSoft");
      yoyoMeta.textContent = "This costs us money — but it can save you a sale.";
    }

    // Messages preview + badge
    const unread = chats.reduce((a, c) => a + (c.unread || 0), 0);
    UI.setNavBadge(unread);
    $("msgPill").textContent = unread ? `${unread} new` : "All caught up";
    $("msgSub").textContent = unread ? "Tap Messages and reply fast." : "Your buyers will show up here.";

    const preview = $("messagesPreview");
    preview.innerHTML = "";
    chats.slice(0, 3).forEach((c) => {
      const last = c.messages?.[c.messages.length - 1];
      const el = document.createElement("div");
      el.className = "item";
      el.innerHTML = `
        <div style="min-width:0">
          <div class="itemTitle">${escapeHtml(c.leadName)} ${c.unread ? '<span class="tiny muted">• new</span>' : ""}</div>
          <div class="itemSub">${escapeHtml(last?.text || "—")}</div>
        </div>
        <div class="tiny muted">${fmtTime(c.lastAt)}</div>
      `;
      el.addEventListener("click", () => openMessages(c.id));
      preview.appendChild(el);
    });

    // Settings render
    $("settingsName").textContent = `${session.firstName} ${session.lastName}`;
    $("settingsEmail").textContent = session.email || "—";
    $("settingsListingId").textContent = ad.listingId;

    // status buttons
    $("statusMeta").textContent =
      adState.status === "PAUSED" ? "Paused. Buyers can’t see it." : adState.status === "EXPIRED" ? "Expired. Refresh to republish." : "Live. Buyers can see it.";
  };

  const escapeHtml = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  // Navigation + menu
  $("btnMenu").addEventListener("click", () => sheet.open("sheetMenu"));
  $("btnHome").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  $("navDash").addEventListener("click", () => {
    sheet.closeAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
    setNavActive("navDash");
  });
  $("navMsgs").addEventListener("click", () => openMessages());
  $("navSettings").addEventListener("click", () => openSettings());

  const setNavActive = (id) => {
    ["navDash", "navMsgs", "navSettings"].forEach((x) => $(x).classList.remove("navActive"));
    $(id).classList.add("navActive");
  };

  // Menu handlers
  $("menuPreview").addEventListener("click", () => { sheet.closeAll(); previewAd(); });
  $("menuShare").addEventListener("click", () => { sheet.closeAll(); copyLink(); });
  $("menuCash").addEventListener("click", () => { sheet.closeAll(); openCash(); });
  $("menuLogout").addEventListener("click", () => { sheet.closeAll(); logout(); });

  // Main actions
  $("ctaCash").addEventListener("click", () => openCash());
  $("btnPreview").addEventListener("click", () => previewAd());
  $("btnShare").addEventListener("click", () => copyLink());

  $("buyBump").addEventListener("click", () => openPurchase("bump"));
  $("buyRefresh").addEventListener("click", () => openPurchase("refresh"));

  $("buySms").addEventListener("click", () => {
    const { purchases } = getAll();
    const phone = $("smsPhone").value.trim();
    purchases.sms.phone = phone;
    storage.set(LS.purchases, purchases);

    if (purchases.sms.purchased) {
      purchases.sms.enabled = !purchases.sms.enabled;
      storage.set(LS.purchases, purchases);
      toast(purchases.sms.enabled ? "SMS notifications ON ✅" : "SMS notifications OFF");
      render();
      return;
    }
    if (!phone) {
      toast("Add your mobile # first.");
      $("smsPhone").focus();
      return;
    }
    openPurchase("sms");
  });

  $("toggleShare").addEventListener("click", () => {
    const { purchases } = getAll();
    if (!purchases.sms.purchased) {
      toast("Enable SMS first.");
      return;
    }
    purchases.sms.shareWithBuyers = !purchases.sms.shareWithBuyers;
    storage.set(LS.purchases, purchases);
    toast(purchases.sms.shareWithBuyers ? "Buyers can text you ✅" : "Buyer texting OFF");
    render();
  });

  $("buyYoyo").addEventListener("click", () => {
    const { purchases } = getAll();
    if (purchases.yoyo.purchased) {
      openMessages(); // show quick replies
      return;
    }
    openPurchase("yoyo");
  });

  $("goFb").addEventListener("click", () => {
    toast("Opening Facebook Groups…");
    // This should navigate to your existing FB posting flow.
    window.location.href = "fb-groups.html";
  });

  $("openMessages").addEventListener("click", () => openMessages());

  // Purchase sheet
  $("purchaseCancel").addEventListener("click", () => sheet.closeAll());
  $("purchaseConfirm").addEventListener("click", async () => {
    const key = purchaseKey;
    const item = purchaseCatalog[key];
    if (!item) return;

    // Update phone from input if SMS
    if (key === "sms") {
      const { purchases } = getAll();
      purchases.sms.phone = $("smsPhone").value.trim();
      storage.set(LS.purchases, purchases);
    }

    $("purchaseConfirm").disabled = true;
    $("purchaseConfirm").textContent = "Processing…";
    const res = await payments.fakeCharge({ title: item.title, amount: item.amount });
    $("purchaseConfirm").disabled = false;
    $("purchaseConfirm").textContent = `Buy for ${fmtMoney(item.amount)}`;
    if (!res.ok) return;

    const { ad, purchases } = getAll();
    item.onSuccess({ ad, purchases });
    storage.set(LS.ad, ad);
    storage.set(LS.purchases, purchases);

    sheet.closeAll();
    render();
  });

  // Cash sheet
  const openCash = () => sheet.open("sheetCash");
  $("cashCancel").addEventListener("click", () => sheet.closeAll());
  $("cashSubmit").addEventListener("click", () => {
    const zip = $("cashZip").value.trim();
    const miles = $("cashMiles").value.trim();
    if (!zip || !miles) {
      toast("ZIP + mileage, then tap offer.");
      return;
    }
    $("cashTiny").textContent = "✅ Submitted. We’ll text you offers soon. (Demo UI.)";
    toast("Request sent ✅");
  });

  // Settings sheet
  const openSettings = () => {
    sheet.open("sheetSettings");
    setNavActive("navSettings");
  };
  $("settingsClose").addEventListener("click", () => { sheet.closeAll(); setNavActive("navDash"); });

  $("savePhone").addEventListener("click", () => {
    const { session, purchases } = getAll();
    const v = $("settingsPhone").value.trim();
    if (!v) return toast("Add a phone # first.");
    session.phone = v;
    purchases.sms.phone = purchases.sms.phone || v;
    storage.set(LS.session, session);
    storage.set(LS.purchases, purchases);
    $("settingsPhoneMeta").textContent = "Saved ✅";
    toast("Saved ✅");
    render();
  });

  $("pauseListing").addEventListener("click", () => {
    const { ad } = getAll();
    ad.status = "PAUSED";
    storage.set(LS.ad, ad);
    toast("Listing paused.");
    render();
  });
  $("resumeListing").addEventListener("click", () => {
    const { ad } = getAll();
    ad.status = "LIVE";
    storage.set(LS.ad, ad);
    toast("Listing is live ✅");
    render();
  });

  $("logout").addEventListener("click", logout);

  // Delete everything (press & hold)
  (() => {
    const btn = $("deleteHold");
    let timer = null;

    const start = () => {
      btn.classList.add("holding");
      btn.textContent = "Keep holding…";
      timer = setTimeout(() => {
        timer = null;
        btn.classList.remove("holding");
        confirmDelete();
      }, 1200);
    };
    const cancel = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      btn.classList.remove("holding");
      btn.innerHTML = `Press & hold to DELETE EVERYTHING<span class="btnSub">This can’t be reversed.</span>`;
    };

    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", cancel);
    btn.addEventListener("pointerleave", cancel);
    btn.addEventListener("pointercancel", cancel);
  })();

  const confirmDelete = () => {
    const ok = window.confirm("Delete EVERYTHING forever? This cannot be reversed.");
    if (!ok) return;
    storage.del(LS.session);
    storage.del(LS.ad);
    storage.del(LS.purchases);
    storage.del(LS.chats);
    toast("Deleted. Redirecting…");
    setTimeout(() => window.location.replace("login.html"), 600);
  };

  // Preview / share
  const previewAd = () => {
    const { ad } = getAll();
    toast("Opening preview…");
    // Replace with your real listing route
    window.open(ad.link || "#", "_blank", "noopener,noreferrer");
  };

  const copyLink = async () => {
    const { ad } = getAll();
    const link = ad.link || `${window.location.origin}/listing/${ad.listingId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copied ✅");
    } catch {
      toast("Copy failed — long press to copy.");
      window.prompt("Copy your link:", link);
    }
  };

  // Messages
  let activeChatId = null;

  const openMessages = (chatId) => {
    sheet.open("sheetMessages");
    setNavActive("navMsgs");

    if (chatId) {
      activeChatId = chatId;
      showChatPane();
    } else {
      activeChatId = null;
      showChatList();
    }
    renderMessages();
  };

  $("msgsClose").addEventListener("click", () => { sheet.closeAll(); setNavActive("navDash"); });
  $("backToList").addEventListener("click", () => { activeChatId = null; showChatList(); renderMessages(); });

  const showChatList = () => {
    $("chatPane").hidden = true;
    $("chatList").hidden = false;
  };
  const showChatPane = () => {
    $("chatPane").hidden = false;
    $("chatList").hidden = true;
  };

  const renderMessages = () => {
    const { chats, purchases } = getAll();
    $("msgsMeta").textContent = `${chats.length} conversation${chats.length === 1 ? "" : "s"}`;

    const list = $("chatList");
    list.innerHTML = "";
    chats
      .slice()
      .sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt))
      .forEach((c) => {
        const last = c.messages?.[c.messages.length - 1];
        const el = document.createElement("div");
        el.className = "item";
        el.innerHTML = `
          <div style="min-width:0">
            <div class="itemTitle">${escapeHtml(c.leadName)}</div>
            <div class="itemSub">${escapeHtml(last?.text || "—")}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div class="tiny muted">${fmtTime(c.lastAt)}</div>
            ${c.unread ? '<div class="dot" aria-label="Unread"></div>' : ""}
          </div>
        `;
        el.addEventListener("click", () => {
          activeChatId = c.id;
          showChatPane();
          renderMessages();
        });
        list.appendChild(el);
      });

    if (!activeChatId) {
      UI.setNavBadge(chats.reduce((a, c) => a + (c.unread || 0), 0));
      return;
    }

    const chat = chats.find((c) => c.id === activeChatId);
    if (!chat) return;

    // mark as read
    chat.unread = 0;
    storage.set(LS.chats, chats);

    $("chatName").textContent = `${chat.leadName}`;
    $("callLead").onclick = () => {
      // Replace with tel: on mobile
      window.location.href = `tel:${chat.leadPhone.replace(/[^\d+]/g, "")}`;
    };

    const thread = $("chatThread");
    thread.innerHTML = "";
    (chat.messages || []).forEach((m) => {
      const b = document.createElement("div");
      b.className = `bubble ${m.from === "me" ? "me" : ""}`;
      b.innerHTML = `<div class="bTxt">${escapeHtml(m.text)}</div><div class="bMeta">${fmtTime(m.at)}</div>`;
      thread.appendChild(b);
    });
    thread.scrollTop = thread.scrollHeight;

    const quick = $("quickReplies");
    quick.innerHTML = "";
    const baseReplies = [
      "Yes, it’s available ✅",
      "What day/time works to see it?",
      "Happy to share VIN + Carfax.",
      "Mileage is ___ .",
      "I can do a quick test drive.",
    ];

    const yoyoReplies = purchases.yoyo.purchased
      ? [
          "Totally fair — I’m priced based on condition + comps. If you can do $___, we can meet today.",
          "I can hold it for 24 hours with a small deposit.",
          "Clean title. No accidents. Want the full details?",
        ]
      : [];

    const replies = [...baseReplies, ...yoyoReplies];
    $("yoyoHint").hidden = !purchases.yoyo.purchased;

    replies.slice(0, 8).forEach((txt) => {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.textContent = txt;
      chip.addEventListener("click", () => {
        $("chatInput").value = txt;
        $("chatInput").focus();
      });
      quick.appendChild(chip);
    });

    // update badges
    const unread = chats.reduce((a, c) => a + (c.unread || 0), 0);
    UI.setNavBadge(unread);
  };

  $("sendMsg").addEventListener("click", () => sendChat());
  $("chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendChat();
  });

  const sendChat = () => {
    const txt = $("chatInput").value.trim();
    if (!txt) return;
    const { chats } = getAll();
    const chat = chats.find((c) => c.id === activeChatId);
    if (!chat) return;

    chat.messages = chat.messages || [];
    const now = new Date().toISOString();
    chat.messages.push({ from: "me", at: now, text: txt });
    chat.lastAt = now;
    $("chatInput").value = "";
    storage.set(LS.chats, chats);
    renderMessages();
    toast("Sent ✅");
  };

  // Settings sheet content
  (() => {
    // injected in index.html - ids exist
    $("settingsPhone").value = state.session?.phone || "";
  })();

  // Wire up settings openers (button in nav)
  // (Messages is already wired.)

  // Index menu items already done.
  // Preview/share buttons already done.

  const logout = () => {
    storage.del(LS.session);
    toast("Logged out.");
    setTimeout(() => window.location.replace("login.html"), 350);
  };

  // Service worker (PWA-ish)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  render();
})();
