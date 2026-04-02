// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'downloadPDF') {
    handleDownload(request.url, request.filename);
    sendResponse({ success: true });
  }
  return true;
});

// Download PDF function
async function handleDownload(url, filename) {

  try {

    console.log("Downloading from:", url);

    const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        "Accept": "application/pdf",
        "Referer": "https://www.selfstudys.com/"
      }
    });

    if (!response.ok) {
      throw new Error("Fetch failed: " + response.status);
    }

    const blob = await response.blob();

    console.log("Blob size:", blob.size);

    // Convert blob → base64 data URL (WORKS in service worker)
    const dataUrl = await blobToDataURL(blob);

    let finalName = filename || "SelfStudys.pdf";

    if (!finalName.endsWith(".pdf")) {
      finalName += ".pdf";
    }

    finalName = /* "SelfStudys/" +  */sanitizeFilename(finalName);

    chrome.downloads.download({
      url: dataUrl,
      filename: finalName,
      saveAs: false
    }, (downloadId) => {

      if (chrome.runtime.lastError) {

        console.error("Download failed:", chrome.runtime.lastError);

      } else {

        console.log("Download success:", downloadId);

      }

    });

  } catch (error) {

    console.error("Download error:", error);

  }

}


// Convert blob → dataURL
function blobToDataURL(blob) {

  return new Promise((resolve, reject) => {

    const reader = new FileReader();

    reader.onloadend = () => resolve(reader.result);

    reader.onerror = reject;

    reader.readAsDataURL(blob);

  });

}


function sanitizeFilename(name) {

  return name
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "_");

}
// Listen for extension icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.url.includes('selfstudys.com')) {
    chrome.tabs.sendMessage(tab.id, { action: 'downloadPDF' });
  }
});