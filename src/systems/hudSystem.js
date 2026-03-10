export function updateHud(game, els) {
  const alive = game.enemies.filter((e) => !e.dead).length;
  const seconds = Math.max(0, Math.ceil(game.levelTimeLeftMs / 1000));
  const minsPart = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secsPart = String(seconds % 60).padStart(2, "0");
  const deaths = Math.max(1, game.stats.deaths);
  const kd = (game.stats.kills / deaths).toFixed(2);

  els.level.textContent = `Level ${game.level} (${game.maze.grid[0].length}x${game.maze.grid.length})`;
  els.enemies.textContent = `Enemies: ${alive}`;
  els.hp.textContent = `HP: ${Math.max(0, Math.ceil(game.player.hp))}`;
  els.ammo.textContent = `Ammo: ${game.player.ammo}`;
  els.explosive.textContent = `Explosive: ${game.player.explosives}`;
  els.timer.textContent = `Time: ${minsPart}:${secsPart}`;
  els.kd.textContent = `K/D: ${kd}`;
  els.score.textContent = `Score: ${game.stats.score}`;
  els.status.textContent = game.state === "playing" ? "Playing" : game.state;
}
