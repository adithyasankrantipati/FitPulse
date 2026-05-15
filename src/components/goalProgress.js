// goalProgress.js — Dual progress bars for body recomp goals

export function createGoalProgress(goalData) {
  const {
    currentLeanMass, targetLeanMass, muscleGainNeeded,
    currentBodyFat, targetBodyFat, fatLossNeeded,
    remaining, timeProgress, elapsed, totalDays
  } = goalData;

  // For now, progress is time-based. Users can update actual measurements in settings.
  const muscleProgress = Math.min(100, timeProgress);
  const fatProgress = Math.min(100, timeProgress);

  return `
    <div class="goal-progress-card glass">
      <div class="goal-progress-header">
        <div>
          <div class="goal-progress-title">🎯 Body Recomposition Goal</div>
          <div class="goal-progress-subtitle">${remaining} days remaining · ${elapsed} of ${totalDays} days elapsed</div>
        </div>
        <div class="goal-countdown">
          <div class="goal-countdown-number">${remaining}</div>
          <div class="goal-countdown-label">days left</div>
        </div>
      </div>

      <div class="goal-bars">
        <div class="goal-bar-section">
          <div class="goal-bar-header">
            <span class="goal-bar-label">💪 Muscle Gain</span>
            <span class="goal-bar-values">${currentLeanMass} kg → ${targetLeanMass} kg <span style="color:var(--accent-running)">(+${muscleGainNeeded} kg)</span></span>
          </div>
          <div class="goal-bar-track">
            <div class="goal-bar-fill goal-bar-fill--muscle" style="width:${muscleProgress}%"></div>
            <div class="goal-bar-marker" style="left:${timeProgress}%"></div>
          </div>
          <div class="goal-bar-footer">
            <span>${currentLeanMass} kg</span>
            <span>${targetLeanMass} kg</span>
          </div>
        </div>

        <div class="goal-bar-section">
          <div class="goal-bar-header">
            <span class="goal-bar-label">🔥 Fat Loss</span>
            <span class="goal-bar-values">${currentBodyFat}% → ${targetBodyFat}% <span style="color:var(--accent-walking)">(-${fatLossNeeded}%)</span></span>
          </div>
          <div class="goal-bar-track">
            <div class="goal-bar-fill goal-bar-fill--fat" style="width:${fatProgress}%"></div>
            <div class="goal-bar-marker" style="left:${timeProgress}%"></div>
          </div>
          <div class="goal-bar-footer">
            <span>${currentBodyFat}%</span>
            <span>${targetBodyFat}%</span>
          </div>
        </div>
      </div>

      <div class="goal-timeline">
        <div class="goal-timeline-bar">
          <div class="goal-timeline-fill" style="width:${timeProgress}%"></div>
        </div>
        <div class="goal-timeline-labels">
          <span>Start</span>
          <span style="color:var(--text-primary);font-weight:600">Week ${Math.ceil(elapsed / 7)}</span>
          <span>12 Weeks</span>
        </div>
      </div>
    </div>
  `;
}
