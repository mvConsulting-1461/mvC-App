/* views/timeline.js — Timeline View (Platzhalter) */

const TimelineView = {

  render() {
    const container = document.getElementById('view-container');
    if (!container) return;

    container.innerHTML = `
      <div style="padding: 40px; text-align: center; color: var(--text-2);">
        <div style="font-size: 3rem; margin-bottom: 16px;">⏱️</div>
        <h2 style="margin-bottom: 8px;">Timeline View</h2>
        <p>Die Timeline-Ansicht ist in Arbeit.<br>Hier werden zukünftig chronologische Verläufe dargestellt.</p>
      </div>
    `;
  }

};