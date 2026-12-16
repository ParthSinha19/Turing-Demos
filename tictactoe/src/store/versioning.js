export function nextBotVersion(botLibrary, name, mode) {
  const normalizedName = String(name ?? '').trim().toLocaleLowerCase();
  const matchingVersions = botLibrary
    .filter((bot) => String(bot.name ?? '').trim().toLocaleLowerCase() === normalizedName && bot.mode === mode)
    .map((bot) => Number.isInteger(bot.version) && bot.version > 0 ? bot.version : 1);

  return matchingVersions.length ? Math.max(...matchingVersions) + 1 : 1;
}
