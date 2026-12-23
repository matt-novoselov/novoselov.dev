if (location.protocol === "https:" || location.protocol === "http:") {
  for (const icon of document.querySelectorAll("a.link-card[href] .link-icon")) {
    const hostname = new URL(icon.closest("a").href).hostname.replace(/^www\./, "");
    if (!hostname) continue;

    const favicon = new Image();
    favicon.onload = () => { icon.src = favicon.src; };
    favicon.src = new URL(`favicons/${hostname}.ico`, document.baseURI);
  }
}
