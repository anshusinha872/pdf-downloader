// PDF Detector and Downloader for SelfStudys
class PDFDownloader {
  constructor() {
    this.pdfUrl = null;
    this.title = null;
    this.autoDownloadEnabled = false;
    this.init();
  }

  init() {
    // Check settings
    chrome.storage.sync.get(["autoDownload"], (result) => {
      this.autoDownloadEnabled = result.autoDownload || false;

      // Detect PDF on page load
      this.detectPDF();

      // Add download button to page
      this.addDownloadButton();

      // Auto download if enabled
      if (this.autoDownloadEnabled && this.pdfUrl) {
        setTimeout(() => this.downloadPDF(), 2000);
      }
    });

    // Listen for messages from popup/background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "downloadPDF") {
        this.downloadPDF();
        sendResponse({ success: true });
      } else if (request.action === "getPDFInfo") {
        sendResponse({
          found: !!this.pdfUrl,
          url: this.pdfUrl,
          title: this.title,
        });
      }
      return true;
    });
  }

  detectPDF() {
    // Method 1: From global variable
    if (typeof pdfPath !== "undefined" && pdfPath) {
      this.pdfUrl = pdfPath;
    }

    // Method 2: Search in script tags
    if (!this.pdfUrl) {
      const scripts = document.querySelectorAll("script");
      for (let script of scripts) {
        const text = script.textContent;
        const match = text.match(/pdfPath\s*=\s*["']([^"']+)["']/);
        if (match && match[1]) {
          this.pdfUrl = match[1];
          break;
        }
      }
    }

    // Method 3: From download button
    if (!this.pdfUrl) {
      const downloadBtn = document.querySelector(
        '.downloadPdfBtn, [href*="sitepdfs"]',
      );
      if (downloadBtn) {
        const onclick = downloadBtn.getAttribute("onclick");
        if (onclick) {
          const match = onclick.match(/["']([^"']*sitepdfs[^"']*)["']/);
          if (match) this.pdfUrl = match[1];
        }
      }
    }
    // Method 4: flip viewer source
    if (!this.pdfUrl) {
      const container = document.querySelector(".pdff-container[source]");

      if (container) {
        let source = container.getAttribute("source");

        if (!source.startsWith("http")) {
          source = location.origin + source;
        }

        this.pdfUrl = source;
      }
    }

    this.title = this.getTitle();

    console.log("Final PDF URL:", this.pdfUrl);

    // Get title
    this.title = this.getTitle();

    console.log("PDF Detection:", {
      found: !!this.pdfUrl,
      url: this.pdfUrl,
      title: this.title,
    });

    return !!this.pdfUrl;
  }

  getTitle() {
    // Try h1 first
    const h1 = document.querySelector("h1");
    if (h1 && h1.textContent) {
      return h1.textContent.trim();
    }

    // Try document title
    if (document.title) {
      return document.title.replace(" - SelfStudys", "").trim();
    }

    // Try meta tag
    const metaTitle = document.querySelector('meta[property="og:title"]');
    if (metaTitle) {
      return metaTitle.getAttribute("content").trim();
    }

    return "SelfStudys_Document";
  }

  // sanitizeFilename(filename) {
  //   return (
  //     filename
  //       .replace(/[/\\?%*:|"<>]/g, "-")
  //       .replace(/\s+/g, "_")
  //       .substring(0, 200) + ".pdf"
  //   );
  // }
  // sanitizeFilename(name) {
  //   return (
  //     name
  //       // Remove invisible characters
  //       .replace(/[\u200B-\u200D\uFEFF]/g, "")
  //       // Remove emojis
  //       .replace(/[^\x00-\x7F]/g, "")
  //       // Remove illegal characters
  //       .replace(/[\\/:*?"<>|]/g, "")
  //       // Replace multiple spaces
  //       .replace(/\s+/g, "_")
  //       // Remove trailing dots or spaces
  //       .replace(/[. ]+$/, "")
  //       // Limit length
  //       .substring(0, 120)
  //       .trim()
  //   );
  // }
  sanitizeFilename(name) {
  return name
    .normalize("NFC") // Fix Unicode normalization
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "_")
    .replace(/[. ]+$/, "")
    .substring(0, 150)
    .trim();
}
  // getStructuredFilename() {
  //   const pathParts = window.location.pathname.split("/");

  //   let subject = "";
  //   let className = "";
  //   let bookSlug = "";

  //   // Example URL:
  //   // /books/ncert-solution/hindi/12th/भारत-लोग-और-अर्थव्यवस्था-भूगोल/5739

  //   if (pathParts.length > 5) {
  //     subject = pathParts[3]; // hindi
  //     className = pathParts[4]; // 12th
  //     bookSlug = pathParts[5]; // भारत-लोग-और-अर्थव्यवस्था-भूगोल
  //   }

  //   const formattedBook = bookSlug.replace(/-/g, " ").trim();

  //   const pageTitle = this.getTitle();

  //   const fullName = `Class_${className}_${subject}_${formattedBook}_${pageTitle}`;

  //   return this.sanitizeFilename(fullName) + ".pdf";
  // }
  getStructuredFilename() {
  const pathParts = window.location.pathname.split("/");

  let subject = "";
  let className = "";
  let bookSlug = "";

  if (pathParts.length > 5) {
    subject = decodeURIComponent(pathParts[3]);   // hindi
    className = decodeURIComponent(pathParts[4]); // 12th
    bookSlug = decodeURIComponent(pathParts[5]);  // Hindi slug
  }

  const formattedBook = bookSlug
    .replace(/-/g, " ")
    .trim();

  const pageTitle = decodeURIComponent(this.getTitle());

  const fullName = `Class_${className}_${subject}_${formattedBook}_${pageTitle}`;

  return this.sanitizeFilename(fullName) + ".pdf";
}
  downloadPDF() {
    if (!this.pdfUrl) {
      console.error("No PDF URL found");
      alert("PDF not found on this page");
      return;
    }

    const filename = this.getStructuredFilename(this.title);

    // Send message to background script to download
    chrome.runtime.sendMessage(
      {
        action: "downloadPDF",
        url: this.pdfUrl,
        filename: filename,
      },
      (response) => {
        if (response && response.success) {
          console.log("Download initiated:", filename);
        }
      },
    );
  }

  addDownloadButton() {
    if (!this.pdfUrl) return;

    // Check if button already exists
    if (document.getElementById("extension-download-btn")) return;

    const button = document.createElement("button");
    button.id = "extension-download-btn";
    button.innerHTML = "⬇️ Download PDF (Extension)";
    button.style.cssText = `
      position: fixed;
      top: 70px;
      right: 20px;
      z-index: 999999;
      padding: 12px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      transition: all 0.3s ease;
    `;

    button.onmouseover = () => {
      button.style.transform = "translateY(-2px)";
      button.style.boxShadow = "0 6px 20px rgba(0,0,0,0.3)";
    };

    button.onmouseout = () => {
      button.style.transform = "translateY(0)";
      button.style.boxShadow = "0 4px 15px rgba(0,0,0,0.2)";
    };

    button.onclick = () => this.downloadPDF();

    document.body.appendChild(button);
  }
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    new PDFDownloader();
  });
} else {
  new PDFDownloader();
}
