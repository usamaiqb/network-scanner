// Interactive sample scanner preview: switch interfaces, inspect any device's open ports, or run a scan.
(() => {
  const NETWORKS = [
    {
      name: "Home_5G",
      cidr: "192.168.1.0/24",
      icon: "#i-wifi",
      devices: [
        {
          name: "router.lan", ip: "192.168.1.1", vendor: "TP-Link", icon: "#i-router", ms: 3,
          os: "RouterOS / Linux", via: "ARP · SSDP",
          ports: [
            { port: 53, svc: "DNS", banner: "dnsmasq 2.89", proto: "TCP" },
            { port: 80, svc: "HTTP", banner: "Archer AX20 Web Admin", proto: "TCP" },
            { port: 443, svc: "HTTPS", banner: "TLS 1.3", proto: "TCP" }
          ]
        },
        {
          name: "Pixel 9", ip: "192.168.1.42", vendor: "Google", icon: "#i-phone", ms: 0, self: true,
          os: "Android 16", via: "Local interface",
          ports: []
        },
        {
          name: "nas.local", ip: "192.168.1.10", vendor: "Synology", icon: "#i-server", ms: 6,
          os: "Linux 5.x (Synology DSM)", via: "Ping · mDNS",
          ports: [
            { port: 22, svc: "SSH", banner: "SSH-2.0-OpenSSH_8.9", proto: "TCP" },
            { port: 445, svc: "SMB", banner: "Samba 4.15 file share", proto: "TCP" },
            { port: 5000, svc: "HTTP", banner: "Synology DSM", proto: "TCP" }
          ]
        },
        {
          name: "Living Room TV", ip: "192.168.1.28", vendor: "LG Electronics", icon: "#i-tv", ms: 14,
          os: "webOS TV", via: "SSDP · mDNS",
          ports: [
            { port: 3000, svc: "WebSocket", banner: "webOS remote control", proto: "TCP" },
            { port: 8008, svc: "Cast", banner: "Google Cast receiver", proto: "TCP" }
          ]
        }
      ]
    },
    {
      name: "Ethernet",
      cidr: "10.0.0.0/24",
      icon: "#i-ethernet",
      devices: [
        {
          name: "gateway.home", ip: "10.0.0.1", vendor: "MikroTik", icon: "#i-router", ms: 1,
          os: "MikroTik RouterOS", via: "ARP · Ping",
          ports: [
            { port: 22, svc: "SSH", banner: "SSH-2.0-ROSSSH", proto: "TCP" },
            { port: 53, svc: "DNS", banner: "RouterOS DNS", proto: "TCP" },
            { port: 80, svc: "HTTP", banner: "HTTP/1.0 200 OK", proto: "TCP" }
          ]
        },
        {
          name: "workstation", ip: "10.0.0.18", vendor: "Intel", icon: "#i-laptop", ms: 4,
          os: "Ubuntu Linux", via: "Ping · mDNS · NetBIOS",
          ports: [
            { port: 22, svc: "SSH", banner: "SSH-2.0-OpenSSH_9.6p1", proto: "TCP" },
            { port: 8080, svc: "HTTP", banner: "Local dev server", proto: "TCP" }
          ]
        },
        {
          name: "proxmox.lan", ip: "10.0.0.25", vendor: "Supermicro", icon: "#i-server", ms: 2,
          os: "Debian GNU/Linux", via: "Ping · mDNS",
          ports: [
            { port: 22, svc: "SSH", banner: "SSH-2.0-OpenSSH_9.2p1", proto: "TCP" },
            { port: 8006, svc: "HTTPS", banner: "Proxmox VE", proto: "TCP" }
          ]
        }
      ]
    }
  ];

  const listEl = document.getElementById("dev-list");
  const countEl = document.getElementById("dev-count");
  const ifaceNameEl = document.getElementById("iface-name");
  const ifaceCidrEl = document.getElementById("iface-cidr");
  const ifaceIconEl = document.getElementById("iface-icon");
  const ifaceToggleEl = document.getElementById("iface-toggle");
  const rescanBtnEl = document.getElementById("rescan-btn");
  const progressEl = document.getElementById("scan-progress");
  const progressFillEl = document.getElementById("progress-fill");
  const progressStageEl = document.getElementById("progress-stage");
  const progressFoundEl = document.getElementById("progress-found");
  const footEl = document.getElementById("scanner-foot");
  const liveStatusEl = document.getElementById("scan-live-status");

  if (!listEl || !countEl || !ifaceNameEl || !ifaceCidrEl || !ifaceIconEl) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let netIdx = 0;
  let openIdx = 0;
  let scanning = false;

  function buildCard(d, idx, isOpen, animate) {
    const li = document.createElement("li");
    li.className = "dev-item" + (animate ? " reveal" : "");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dev-btn";
    btn.setAttribute("aria-expanded", String(isOpen));
    const detailId = "dev-detail-" + idx;
    btn.setAttribute("aria-controls", detailId);
    btn.innerHTML =
      '<span class="dev-avatar">' +
        '<span class="dev-circle"><svg class="icon" aria-hidden="true"><use href="' + d.icon + '"/></svg></span>' +
        '<span class="status-dot" aria-hidden="true"></span>' +
      '</span>' +
      '<span class="dev-info">' +
        '<span class="dev-title-row"><span class="dev-name"></span>' +
          (d.self ? '<span class="self-badge">This Device</span>' : "") +
        '</span>' +
        '<span class="dev-ip"></span>' +
        '<span class="dev-vendor"></span>' +
      '</span>' +
      '<span class="val-badge">' + d.ms + 'ms</span>';
    btn.querySelector(".dev-name").textContent = d.name;
    btn.querySelector(".dev-ip").textContent = d.ip;
    btn.querySelector(".dev-vendor").textContent = d.vendor;
    btn.addEventListener("click", () => {
      openIdx = openIdx === idx ? -1 : idx;
      listEl.querySelectorAll(".dev-item").forEach((item, j) => {
        const isNowOpen = j === openIdx;
        item.querySelector(".dev-btn").setAttribute("aria-expanded", String(isNowOpen));
        item.querySelector(".dev-detail").hidden = !isNowOpen;
      });
    });
    li.appendChild(btn);

    const detail = document.createElement("div");
    detail.className = "dev-detail";
    detail.id = detailId;
    detail.hidden = !isOpen;
    const meta = document.createElement("div");
    meta.className = "dev-meta-line";
    meta.innerHTML = '<span>OS: <strong></strong></span><span>Found via <code></code></span>';
    meta.querySelector("strong").textContent = d.os;
    meta.querySelector("code").textContent = d.via;
    detail.appendChild(meta);

    if (d.ports.length) {
      const ul = document.createElement("ul");
      ul.className = "port-list";
      ul.setAttribute("role", "list");
      d.ports.forEach((p) => {
        const row = document.createElement("li");
        row.className = "port-row";
        row.innerHTML =
          '<span class="port-num"></span>' +
          '<span class="port-svc"><strong></strong><span></span></span>' +
          '<span class="proto-badge"></span>';
        row.querySelector(".port-num").textContent = p.port;
        row.querySelector("strong").textContent = p.svc;
        row.querySelector(".port-svc span").textContent = p.banner;
        row.querySelector(".proto-badge").textContent = p.proto;
        ul.appendChild(row);
      });
      detail.appendChild(ul);
    } else {
      const none = document.createElement("div");
      none.className = "dev-meta-line";
      none.style.marginBottom = "0";
      none.textContent = "No open ports exposed on this device.";
      detail.appendChild(none);
    }
    li.appendChild(detail);
    return li;
  }

  function render(animate) {
    const net = NETWORKS[netIdx];
    ifaceNameEl.textContent = net.name;
    ifaceCidrEl.textContent = net.cidr;
    ifaceIconEl.setAttribute("href", net.icon);
    countEl.textContent = String(net.devices.length);
    listEl.innerHTML = "";
    net.devices.forEach((d, i) => {
      listEl.appendChild(buildCard(d, i, i === openIdx, animate));
    });
  }

  function announce(msg) {
    if (liveStatusEl) liveStatusEl.textContent = msg;
  }

  function runScan() {
    if (scanning) return;
    const net = NETWORKS[netIdx];
    announce("Scanning sample network " + net.cidr + ".");

    if (reducedMotion.matches) {
      openIdx = 0;
      render(false);
      announce("Sample scan complete. " + net.devices.length + " devices found.");
      return;
    }

    scanning = true;
    openIdx = -1;
    listEl.innerHTML = "";
    countEl.textContent = "0";
    footEl.hidden = true;
    progressEl.hidden = false;
    progressFillEl.style.width = "8%";
    progressStageEl.textContent = "Ping sweep " + net.cidr + "…";
    progressFoundEl.textContent = "0 devices found";

    const stages = [
      "Ping sweep " + net.cidr + "…",
      "Reading ARP cache…",
      "Querying mDNS & SSDP…",
      "Resolving NetBIOS names…"
    ];
    let i = 0;
    function step() {
      if (i < net.devices.length) {
        const d = net.devices[i];
        d.ms = d.self ? 0 : Math.max(1, d.ms + Math.round((Math.random() - 0.5) * 4));
        listEl.appendChild(buildCard(d, i, false, true));
        i += 1;
        countEl.textContent = String(i);
        progressFillEl.style.width = Math.round((i / net.devices.length) * 100) + "%";
        progressStageEl.textContent = stages[Math.min(i, stages.length - 1)];
        progressFoundEl.textContent = i + (i === 1 ? " device found" : " devices found");
        setTimeout(step, 260);
      } else {
        setTimeout(() => {
          scanning = false;
          progressEl.hidden = true;
          footEl.hidden = false;
          openIdx = 0;
          render(false);
          announce("Sample scan complete. " + net.devices.length + " devices found.");
        }, 220);
      }
    }
    setTimeout(step, 220);
  }

  ifaceToggleEl?.addEventListener("click", () => {
    if (scanning) return;
    netIdx = (netIdx + 1) % NETWORKS.length;
    openIdx = 0;
    render(true);
    const net = NETWORKS[netIdx];
    announce("Switched sample interface to " + net.name + ", " + net.cidr + ". " + net.devices.length + " devices.");
  });
  rescanBtnEl?.addEventListener("click", runScan);

  render(false);
})();

// Point the APK link at the latest release's file. The asset name contains the version, so it
// comes from the GitHub API. If the API fails, the link keeps pointing at the release page.
(() => {
  fetch("https://api.github.com/repos/usamaiqb/network-scanner/releases/latest")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((rel) => {
      const version = rel.tag_name.replace(/^v/, "");
      const apk = (rel.assets || []).find((a) => /\.apk$/.test(a.name));
      const apkLink = document.getElementById("dl-apk");
      const apkSub = document.getElementById("dl-apk-sub");
      const dlMeta = document.getElementById("dl-meta");
      if (apk && apkLink) apkLink.href = apk.browser_download_url;
      if (apkSub) apkSub.textContent = "Version " + version + ", from GitHub releases.";
      if (dlMeta) {
        dlMeta.textContent =
          "Version " + version + " · Android 8.0 and later · Open source (GPL-3.0) · Works fully offline";
      }
    })
    .catch(() => {});
})();
