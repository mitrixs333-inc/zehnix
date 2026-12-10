/* ==========================================================================
   EXPANDABLE PROJECT REGISTRY
   To add a new app, extension, doc, or video channel:
   Copy any object below, paste it into the array, and push to GitHub.
   Categories: "tools" | "extensions" | "studio"
   States: "live" | "preview" | "soon"
   ========================================================================== */
window.ZEHNIX_PROJECTS = [
  {
    title: "MiPDF (Zehnix PDF)",
    category: "tools",
    categoryLabel: "Web Tool • PWA",
    state: "live",
    stateLabel: "Live",
    description: "Offline-first PDF suite — split, merge, compress, sign, and watermark documents right in the browser without uploading files.",
    tags: ["Astro 5", "Offline PWA", "Zero Uploads"],
    url: "https://mipdf.pages.dev/",
    cta: "Launch Tool"
  },
  {
    title: "MiPDF Next (Preview)",
    category: "tools",
    categoryLabel: "Web Tool • Lab",
    state: "preview",
    stateLabel: "Preview",
    description: "Testing updated branding, icon system, and Zehnix transition before merging into the main production branch.",
    tags: ["Cloudflare Preview", "UI Refresh"],
    url: "https://preview-improvements.mipdf.pages.dev/",
    cta: "View Preview"
  },
  {
    title: "Zehnix LMS Extension",
    category: "extensions",
    categoryLabel: "Chrome Extension",
    state: "live",
    stateLabel: "v1.0.1",
    description: "Custom offline-first Chrome extension for VULMS and DigiSkills with Dark Mode, academic calendar, and clean PDF transcript exports.",
    tags: ["Manifest V3", "VULMS", "DigiSkills"],
    url: "#contact",
    cta: "Request Build"
  },
  {
    title: "SheroBhai & ChintuKhaala",
    category: "studio",
    categoryLabel: "AI Video Studio",
    state: "preview",
    stateLabel: "In Production",
    description: "3D animated short-form stories crafted for Pakistani families and kids — stamped with the Zehnix corner signature.",
    tags: ["3D AI Shorts", "Storytelling"],
    url: "#contact",
    cta: "Watch & Updates"
  },
  {
    title: "Zehnix Study & Word Packs",
    category: "studio",
    categoryLabel: "Docs & Resources",
    state: "live",
    stateLabel: "Active",
    description: "Cleanly formatted vocabulary sheets, physics notes, and exam prep PDFs carrying the Zehnix watermark and footer.",
    tags: ["Watermarked Docs", "Education"],
    url: "#contact",
    cta: "Get Resources"
  }
];
