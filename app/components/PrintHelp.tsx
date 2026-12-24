export function PrintHelp() {
  return <ol>{['Match paper size and sticker media in the driver.', 'Choose high or photo quality for that paper.', 'Print at 100% actual size. Disable Fit to page.', 'Check printer and paper color profiles. Use sRGB source artwork here.', 'Measure a plain-paper test before printing stickers.', 'Let ink dry as the paper maker recommends.'].map(t =>
    <li key={t}>{t}</li>)}</ol>;
}
