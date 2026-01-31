// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'downloadPDF') {
    downloadPDF(request.url, request.filename);
    sendResponse({ success: true });
  }
  return true;
});

// Download PDF function
async function downloadPDF(url, filename) {
  try {
    console.log('Downloading PDF:', filename);
    
    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: false // Set to true if you want "Save As" dialog
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Download failed:', chrome.runtime.lastError);
      } else {
        console.log('Download started with ID:', downloadId);
        
        // Show notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon48.png',
          title: 'PDF Download Started',
          message: `Downloading: ${filename}`
        });
      }
    });
  } catch (error) {
    console.error('Error downloading PDF:', error);
  }
}

// Listen for extension icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.url.includes('selfstudys.com')) {
    chrome.tabs.sendMessage(tab.id, { action: 'downloadPDF' });
  }
});