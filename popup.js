document.addEventListener('DOMContentLoaded', async () => {
  const downloadBtn = document.getElementById('downloadBtn');
  const autoDownloadCheckbox = document.getElementById('autoDownload');
  const pdfInfoDiv = document.getElementById('pdfInfo');
  const downloadCountSpan = document.getElementById('downloadCount');

  // Load settings
  chrome.storage.sync.get(['autoDownload', 'downloadCount'], (result) => {
    autoDownloadCheckbox.checked = result.autoDownload || false;
    downloadCountSpan.textContent = result.downloadCount || 0;
  });

  // Save auto-download setting
  autoDownloadCheckbox.addEventListener('change', (e) => {
    chrome.storage.sync.set({ autoDownload: e.target.checked });
  });

  // Get active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Check if we're on SelfStudys
  if (!tab.url.includes('selfstudys.com')) {
    pdfInfoDiv.innerHTML = '<p class="error">⚠️ Not on SelfStudys.com</p>';
    return;
  }

  // Get PDF info from content script
  chrome.tabs.sendMessage(tab.id, { action: 'getPDFInfo' }, (response) => {
    if (chrome.runtime.lastError) {
      pdfInfoDiv.innerHTML = '<p class="error">Error: Page not loaded</p>';
      return;
    }

    if (response && response.found) {
      pdfInfoDiv.innerHTML = `
        <p class="success">✅ PDF Found!</p>
        <p class="title">${response.title}</p>
        <p class="url-text">${response.url.substring(0, 50)}...</p>
      `;
      downloadBtn.disabled = false;
    } else {
      pdfInfoDiv.innerHTML = '<p class="error">❌ No PDF found on this page</p>';
    }
  });

  // Download button click
  downloadBtn.addEventListener('click', () => {
    chrome.tabs.sendMessage(tab.id, { action: 'downloadPDF' }, (response) => {
      if (response && response.success) {
        // Increment download count
        chrome.storage.sync.get(['downloadCount'], (result) => {
          const newCount = (result.downloadCount || 0) + 1;
          chrome.storage.sync.set({ downloadCount: newCount });
          downloadCountSpan.textContent = newCount;
        });

        // Show success message
        pdfInfoDiv.innerHTML = '<p class="success">✅ Download started!</p>';
      }
    });
  });
});