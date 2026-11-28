// Turkey Dash: screenshot poses. ?shot=title|play|caught|escaped&seed=N poses
// the game into a fixed scene and freezes it, then flags window.__shotReady
// so Playwright knows the frame is ready to capture.
(function poseForShot() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const game = window.TurkeyDash;
  if (!game) return;
  game.pose(shot);
  game.frozen = true;
  game.draw();
  window.__shotReady = true;
})();
