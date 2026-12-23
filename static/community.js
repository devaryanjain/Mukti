"use strict";
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  statusBox = $("#status");
const hi = localStorage.lang === "hi",
  t = (en, h) => (hi ? h : en);
document.documentElement.lang = t("en", "hi");
$("#lang").textContent = t("हिन्दी", "English");
$("#lang").onclick = () => {
  localStorage.lang = t("hi", "en");
  location.reload();
};
const admin = location.pathname.endsWith("manage.html"),
  publicPage = location.pathname.endsWith("community.html");
const demo = t(
  "Local demo · Fictional details only. No dispatch or real payments.",
  "स्थानीय डेमो · केवल काल्पनिक विवरण दें। कोई वास्तविक भुगतान या सेवा नहीं होगी।",
);
$("#notice").textContent = demo;
const e = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
let data,
  info,
  tab = "members",
  page = 0,
  query = "",
  edit = {},
  preview;
const label = (r, k) => e(r[k + t("_en", "_hi")]);
function field(k, l, attrs = "", value = "") {
  return `<label>${l}<input name="${k}" ${attrs.includes("optional") ? "" : "required"} ${attrs} value="${e(value)}"></label>`;
}
function menu(k, l, options, v) {
  return `<label>${l}<select name="${k}">${options.map((x) => `<option value="${e(x.id ?? x)}" ${(x.id ?? x) === v ? "selected" : ""}>${e(x.label ?? x)}</option>`).join("")}</select></label>`;
}
function form(action, body, title) {
  return `<form data-action="${action}">${body}<button>${title}</button></form>`;
}
const btn = (a, text, id = "") =>
  `<button type="button" data-action="${a}" data-id="${id}">${text}</button>`;
async function api(path, b) {
  const r = await fetch(
    "/api/" + path,
    b
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b),
        }
      : {},
  );
  if (!r.ok && r.status === 401 && b?.action === "me") return {};
  if (!r.ok)
    throw Error(
      r.status === 401
        ? t("Sign in required. Check your details.", "लॉग इन के लिए विवरण जाँचें।")
        : (await r.json()).detail,
    );
  return b?.action === "card" ? r.text() : r.json();
}
function download(name, text, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const empty = t("No entries yet.", "अभी कोई प्रविष्टि नहीं है।");
const image = field(
  "file",
  t("Optional JPEG or PNG · up to 1 MB", "वैकल्पिक JPEG या PNG · 1 MB तक"),
  'type=file accept="image/jpeg,image/png" optional',
);
const pay =
  field("amount", t("Demo amount (₹)", "डेमो राशि (₹)"), "type=number min=1") +
  menu("period", t("Frequency", "आवृत्ति"), [
    { id: "once", label: t("One time", "एक बार") },
    { id: "monthly", label: t("Monthly", "मासिक") },
    { id: "annual", label: t("Annual", "वार्षिक") },
  ]) +
  field(
    "ref",
    t("Optional DEMO- reference", "वैकल्पिक DEMO- संदर्भ"),
    'optional placeholder="DEMO-123"',
  ) +
  image;
const nameInput = (v) => field("name", t("Name", "नाम"), "maxlength=120", v);
const states = {
  pending: "लंबित",
  active: "सक्रिय",
  expired: "समाप्त",
  suspended: "निलंबित",
  rejected: "अस्वीकृत",
  completed: "पूर्ण",
  declined: "अस्वीकृत",
};
function member(d) {
  data = d;
  if (!d.member) {
    const login =
      field(
        "phone",
        t("Fictional phone", "काल्पनिक फ़ोन"),
        'inputmode=numeric pattern="[0-9]{10}"',
      ) +
      field(
        "password",
        t("Password · 12 or more characters", "पासवर्ड · कम से कम 12 अक्षर"),
        "type=password minlength=12 maxlength=128",
      );
    root.innerHTML =
      "<h1>" +
      t("Membership", "सदस्यता") +
      '</h1><div class="grid"><div>' +
      form("login", login, t("Sign in", "लॉग इन")) +
      "</div>" +
      form(
        "apply",
        nameInput("") +
          login +
          menu("branch", t("Branch", "शाखा"), info.branches) +
          menu(
            "category",
            t("Category · annual demo fee", "श्रेणी · वार्षिक डेमो शुल्क"),
            info.categories.map((r) => ({
              id: r.id,
              label: r[t("name_en", "name_hi")] + " ₹" + r.annual_fee,
            })),
          ) +
          '<label><input type="checkbox" required name="consent" value="yes">' +
          t(
            " I agree to local storage and review of my fictional application.",
            " मैं काल्पनिक आवेदन के स्थानीय संग्रह और समीक्षा की सहमति देता हूँ।",
          ) +
          "</label>",
        t("Apply", "आवेदन करें"),
      ) +
      "</div>";
    return;
  }
  const category = info.categories.find((c) => c.id === d.member.category_id);
  const m = d.member,
    active = m.status === "active";
  root.innerHTML = `<div class="line"><h1>${e(m.full_name)}</h1>${btn("logout", t("Sign out", "लॉग आउट"))}</div>
 <article><h2>${m.member_code} · ${t(m.status, states[m.status])}</h2>${category ? label(category, "name") + " · ₹" + category.annual_fee + " · " : ""}${e(m.branch)} · ${m.valid_from} – ${m.valid_until}<p>${e(m.staff_note)}</p>
 ${active ? btn("card", t("Issue card and replace previous QR", "कार्ड जारी करें और पिछला QR बदलें")) + '<div id="card"></div>' : ""}
 ${active || m.status === "expired" ? "<p>" + (Date.parse(m.valid_until) - Date.now() < 2592000000 ? t("Renewal due", "नवीनीकरण का समय") : "") + "</p>" + (d.renewing ? t("Renewal requested", "नवीनीकरण अनुरोध भेजा गया") : btn("renew", t("Request renewal", "नवीनीकरण अनुरोध"))) : ""}</article>
 <div class="grid"><div>${form("profile", nameInput(m.full_name), t("Update profile", "प्रोफ़ाइल बदलें"))}<h2>${t("History", "इतिहास")}</h2>${d.history.map((x) => "<p>" + e(x.created + " · " + x.event) + "</p>").join("")}</div>
 <div><h2>${t("Demo contributions", "डेमो योगदान")}</h2>${active || m.status === "expired" ? form("pay", pay, t("Submit for review", "समीक्षा हेतु भेजें")) : ""}
 ${d.payments.map((x) => "<article>" + e(x.txn_ref) + " · ₹" + x.amount + " · " + t(x.status, states[x.status]) + "<p>" + e(x.note) + "</p>" + (x.status === "completed" ? btn("receipt", t("Demo receipt", "डेमो रसीद"), x.id) : "") + "</article>").join("") || empty}</div></div>`;
}

function list() {
  const rr = (preview || data[tab]).filter((r) =>
    Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase()),
  );
  $("#rows").innerHTML =
    "<p>" +
    rr.length +
    " results</p>" +
    (rr
      .slice(page * 10, page * 10 + 10)
      .map((r) => {
        let actions = [];
        if (!preview) {
          if (tab === "members")
            actions = (
              {
                pending: ["approve", "reject"],
                active: ["suspend"],
                suspended: ["resume"],
              }[r.status] || []
            ).concat(r.renewing ? ["extend", "deny"] : []);
          if (tab === "payments" && r.status === "pending")
            actions = ["completed", "declined"];
          if (tab === "posts")
            actions = [
              "edit",
              r.status === "published" ? "unpublish" : "published",
              "archived",
            ];
          if (tab === "categories") actions = ["edit"];
        }
        return (
          "<article>" +
          (!preview && tab === "posts"
            ? "<h3>Preview · " +
              e(r.kind) +
              "</h3>" +
              (JSON.parse(r.meta_json).image
                ? '<img loading="lazy" src="/api/preview/' +
                  r.id +
                  '" alt="' +
                  label(r, "title") +
                  '">'
                : "") +
              '<div class="grid"><div><h3>' +
              e(r.title_en) +
              "</h3><p>" +
              e(r.body_en) +
              '</p></div><div lang="hi"><h3>' +
              e(r.title_hi) +
              "</h3><p>" +
              e(r.body_hi) +
              "</p></div></div>"
            : "") +
          Object.entries(r)
            .filter(
              ([k]) =>
                ![
                  "title_en",
                  "title_hi",
                  "body_en",
                  "body_hi",
                  "meta_json",
                  "summary_json",
                  "receipt_media_id",
                ].includes(k),
            )
            .map(([k, v]) =>
              v !== null && v !== ""
                ? "<div><strong>" +
                  e(k.replaceAll("_", " ")) +
                  "</strong> " +
                  e(v) +
                  "</div>"
                : "",
            )
            .join("") +
          '<div class="line">' +
          actions
            .map((a) => btn(a, a === "published" ? "Publish" : a, r.id))
            .join("") +
          (r.receipt_media_id
            ? '<a target="_blank" href="/api/proof/' +
              r.id +
              '">Private proof</a>'
            : "") +
          "</div></article>"
        );
      })
      .join("") || empty) +
    '<div class="line">' +
    (page ? btn("prev", "Previous") : "") +
    ((page + 1) * 10 < rr.length ? btn("next", "Next") : "") +
    "</div>";
}
function dashboard() {
  const id = edit.id ? field("id", "", "type=hidden", edit.id) : "";
  let tools = "";
  if (tab === "posts")
    tools = form(
      "draft",
      id +
        menu("kind", "Section", data.kinds, edit.kind) +
        menu(
          "album",
          "Album for Gallery entries · both must be published",
          [
            { id: "", label: "Standalone" },
            ...data.posts
              .filter((x) => x.kind === "Album" && x.id !== edit.id)
              .map((x) => ({ id: x.id, label: x.title_en + " · " + x.status })),
          ],
          edit.album_id,
        ) +
        ["en", "hi"]
          .map(
            (l) =>
              field("title_" + l, "Title · " + l, "", edit["title_" + l]) +
              "<label>Text · " +
              l +
              '<textarea required maxlength="4000" name="body_' +
              l +
              '">' +
              e(edit["body_" + l]) +
              "</textarea></label>",
          )
          .join("") +
        image +
        "<p>Saving replaces the current publication with a private draft. Review both languages below before publishing.</p>",
      "Save draft",
    );
  if (tab === "categories")
    tools = form(
      "category",
      id +
        field("en", "Category", "", "" + (edit.name_en || "")) +
        field("hi", "श्रेणी", "", edit.name_hi) +
        field("fee", "Annual demo fee ₹", "type=number min=0", edit.annual_fee),
      "Save category",
    );
  if (tab === "payments")
    tools = form(
      "offline",
      field("id", "Member row ID", "type=number") + pay,
      "Record offline demo",
    );
  if (tab === "imports")
    tools = form(
      "preview",
      field(
        "file",
        "Synthetic CSV / XLSX only · up to 1 MB",
        'type=file accept=".csv,.xlsx"',
      ) +
        field("service", "Service column (rath / freezer)", "", "service") +
        field("location", "Branch column", "", "location") +
        field("reference", "Unique reference column", "", "external_ref"),
      "Preview",
    );
  if (["payments", "imports"].includes(tab))
    tools +=
      "<nav>" +
      ["csv", "xlsx"]
        .map(
          (f) =>
            '<a href="/api/export/' + tab + "/" + f + '">Export ' + f + "</a>",
        )
        .join("") +
      "</nav>";
  root.innerHTML =
    '<a href="/admin">Operations</a><h1>Community administration</h1><nav>' +
    ["members", "categories", "payments", "posts", "imports", "audit"]
      .map((x) => btn("tab", x, x))
      .join("") +
    "</nav><h2>" +
    tab +
    "</h2>" +
    tools +
    '<div id="confirm"></div>' +
    field(
      "search",
      "Search or filter by branch, status or reference",
      "type=search optional",
      query,
    ) +
    '<div id="rows"></div>';
  $("[name=search]").oninput = (ev) => {
    query = ev.target.value;
    page = 0;
    list();
  };
  list();
}
async function run(fn) {
  if (root.inert) return;
  statusBox.textContent = "…";
  root.inert = true;
  try {
    await fn();
    statusBox.textContent = "";
  } catch (err) {
    statusBox.textContent = err.message;
  } finally {
    root.inert = false;
  }
}
async function refresh() {
  preview = null;
  edit = {};
  page = 0;
  if (admin) {
    root.innerHTML = '<a href="/admin">Sign in to Operations</a>';
    data = await api("manage");
    dashboard();
  } else {
    info = await api("community");
    if (publicPage) {
      const children = new Map();
      for (const r of info.posts) {
        if (!r.album_id) continue;
        if (!children.has(r.album_id)) children.set(r.album_id, []);
        children.get(r.album_id).push(r);
      }
      const article = (r) =>
        '<article id="post-' +
        r.id +
        '"><h2>' +
        label(r, "title") +
        "</h2>" +
        (JSON.parse(r.meta_json).image
          ? '<img loading="lazy" alt="' +
            label(r, "title") +
            '" src="/api/photo/' +
            r.id +
            '">'
          : "") +
        "<p>" +
        label(r, "body") +
        "</p>" +
        (r.kind === "Document"
          ? '<a href="/api/document/' +
            r.id +
            "?language=" +
            t("en", "hi") +
            '">' +
            t("Download document", "दस्तावेज़ डाउनलोड करें") +
            "</a>"
          : "") +
        (children.has(r.id)
          ? '<div class="grid">' +
            children.get(r.id).map(article).join("") +
            "</div>"
          : "") +
        "</article>";
      root.innerHTML =
        "<h1>" +
        t("Organisation and updates", "संस्था और समाचार") +
        "</h1>" +
        (info.posts
          .filter((r) => !r.album_id)
          .map(article)
          .join("") ||
          "<p>" +
            t(
              "There are no published updates yet.",
              "अभी कोई समाचार प्रकाशित नहीं हुआ है।",
            ) +
            '</p><a href="/#services">' +
            t("Explore services", "सेवाएँ देखें") +
            "</a>");
    } else member(await api("member", { action: "me" }));
  }
}
root.addEventListener("input", (ev) => {
  if (ev.target.closest("[data-action=preview]") && preview) {
    preview = null;
    $("#confirm").replaceChildren();
    $("#confirm").onclick = null;
    list();
  }
});
root.onsubmit = (ev) => {
  ev.preventDefault();
  const f = ev.target,
    b = Object.fromEntries(new FormData(f));
  b.action = f.dataset.action;
  run(async () => {
    if (b.file) {
      const file = b.file;
      delete b.file;
      if (file.size > 1000000) throw Error("1 MB maximum");
      if (file.size) {
        b.filename = file.name;
        b.file = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
    }
    if (b.action === "draft" && b.id && !confirm("Replace with draft?")) return;
    const d = await api(admin ? "manage" : "member", b);
    if (b.action === "preview") {
      preview = d;
      page = 0;
      query = "";
      $("[name=search]").value = "";
      list();
      $("#confirm").innerHTML = d.some((r) => r.error)
        ? "Resolve all row errors before importing."
        : btn("commit", "Import " + d.length + " reviewed rows");
      $("#confirm").onclick = () => {
        if (!d.some((r) => r.error) && confirm("Import reviewed rows?"))
          run(async () => {
            await api("manage", { ...b, action: "import" });
            await refresh();
          });
      };
      return;
    }
    if (admin) await refresh();
    else member(d);
    const msg = document.createElement("p");
    msg.setAttribute("role", "status");
    msg.textContent = t("Saved", "सहेजा गया");
    root.prepend(msg);
    window.scrollTo(0, 0);
  });
};
root.addEventListener("click", (ev) => {
  const x = ev.target.closest("button[data-action]");
  if (!x) return;
  const { action: a, id } = x.dataset;
  if (a === "commit" || a === "save") return;
  run(async () => {
    if (a === "tab") {
      tab = id;
      query = "";
      await refresh();
      return;
    }
    if (a === "next" || a === "prev") {
      page += a === "next" ? 1 : -1;
      list();
      $("#rows").scrollIntoView();
      return;
    }
    if (a === "edit") {
      edit = data[tab].find((r) => r.id == id);
      dashboard();
      window.scrollTo(0, 0);
      return;
    }
    if (admin) {
      const reason = ["published", "archived", "unpublish"].includes(a)
        ? confirm(a + " #" + id + "?")
          ? "confirmed"
          : ""
        : prompt("Reason for " + a);
      if (reason) {
        await api("manage", { action: a, id, reason });
        await refresh();
      }
      return;
    }
    if (a === "receipt") {
      const r = data.payments.find((x) => x.id == id);
      download(
        "demo-receipt.txt",
        [
          "Mukti · DEMO ONLY · No payment made",
          data.member.member_code,
          r.txn_ref,
          r.created_at,
          r.period_label,
          "INR " + r.amount,
        ].join("\n"),
      );
      return;
    }
    if (
      a === "card" &&
      !confirm(t("Replace any previous card?", "पिछला कार्ड बदलें?"))
    )
      return;
    const d = await api("member", { action: a });
    if (a === "card") {
      const m = data.member;
      const card =
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="365"><rect width="100%" height="100%" fill="white"/><g font-family="sans-serif" text-anchor="middle" fill="#112855"><text x="160" y="32">Mukti Sanstha · DEMO</text><text x="160" y="62">' +
        m.member_code +
        '</text><text x="160" y="86">' +
        m.valid_until +
        '</text></g><g transform="translate(40 100)">' +
        d +
        "</g></svg>";
      $("#card").innerHTML =
        '<img alt="Membership QR" src="' +
        ("data:image/svg+xml;charset=utf-8," + encodeURIComponent(card)) +
        '">' +
        btn("save", t("Download", "डाउनलोड"));
      $("#card button").onclick = (event) => {
        event.stopPropagation();
        download("mukti.svg", card, "image/svg+xml");
      };
    } else member(d);
  });
});
run(refresh);
