/** PAANDRADE figlet — printed by every service on bootstrap. */
export function printBanner(subtitle: string): void {
  const b = `
     ____   _    _   _ ____  ____      _    ____  _____
    |  _ \\ / \\  | \\ | |  _ \\|  _ \\    / \\  |  _ \\| ____|
    | |_) / _ \\ |  \\| | | | | |_) |  / _ \\ | | | |  _|
    |  __/ ___ \\| |\\  | |_| |  _ <  / ___ \\| |_| | |___
    |_| /_/   \\_\\_| \\_|____/|_| \\_\\/_/   \\_\\____/|_____|
`;
  process.stdout.write(b + '\n    ' + subtitle + '\n\n');
}
