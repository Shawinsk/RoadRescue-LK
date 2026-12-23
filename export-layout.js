// Export SVG
async () => {
  const viewportWidth = innerWidth;
  const viewportHeight = innerHeight;

  const escapeXml = text =>
    String(text)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');

  const rgbToHex = color => {
    const channels = (color.match(/\d+/g) || []).slice(0, 3);
    return (
      '#' +
      channels.map(channel => Number(channel).toString(16).padStart(2, '0')).join('')
    );
  };

  const round = value => Math.round(value * 10) / 10;

  // Embed photo
  const photo = new Image();
  photo.src = '/road.webp';
  await photo.decode();

  const canvas = document.createElement('canvas');
  canvas.width = photo.width;
  canvas.height = photo.height;
  canvas.getContext('2d').drawImage(photo, 0, 0);
  const photoDataUrl = canvas.toDataURL('image/jpeg', 0.87);

  function renderText(content, x, y, style) {
    const fontWeight = Number(style.fontWeight) >= 600 ? 700 : 400;
    return (
      `<text x="${round(x)}" y="${round(y)}" font-family="Inter" ` +
      `font-size="${parseFloat(style.fontSize)}" font-weight="${fontWeight}" ` +
      `fill="${rgbToHex(style.color)}">${escapeXml(content)}</text>`
    );
  }

  function serializeNode(node) {
    if (node.nodeType === 3) {
      const value = node.data.trim();
      if (!value) return '';

      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      const style = getComputedStyle(node.parentElement);
      return renderText(value, rect.left, rect.top + rect.height * 0.8, style);
    }

    if (node.nodeType !== 1) return '';

    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    const isHidden =
      !rect.width ||
      !rect.height ||
      rect.top >= viewportHeight ||
      rect.left >= viewportWidth ||
      rect.bottom < 0 ||
      style.display === 'none';

    if (isHidden) return '';

    const label = node.className || node.localName;
    const x = round(rect.x);
    const y = round(rect.y);
    const width = round(rect.width);
    const height = round(rect.height);
    const bounds = ` x="${x}" y="${y}" width="${width}" height="${height}"`;

    let svg = `<g id="${escapeXml(label)}">`;

    if (
      style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
      parseFloat(style.borderTopWidth)
    ) {
      const fill =
        style.backgroundColor === 'rgba(0, 0, 0, 0)'
          ? 'none'
          : rgbToHex(style.backgroundColor);
      const radius = Math.min(height / 2, parseFloat(style.borderRadius) || 0);
      svg +=
        `<rect${bounds} rx="${radius}" fill="${fill}" ` +
        `stroke="${rgbToHex(style.borderTopColor)}" ` +
        `stroke-width="${parseFloat(style.borderTopWidth)}"/>`;
    }

    if (label === 'hero') {
      const topOffset = viewportWidth < 768 ? height - width * 0.51 : 0;
      svg +=
        `<image x="${x}" y="${y + topOffset}" width="${width}" ` +
        `height="${height - topOffset}" preserveAspectRatio="xMidYMid slice" ` +
        `xlink:href="${photoDataUrl}"/>`;
    }

    if (node.tagName === 'IMG' && node.src.endsWith('rescue.svg')) {
      svg +=
        `<rect${bounds} rx="8" fill="#ffcb32"/>` +
        `<path transform="translate(${x} ${y}) scale(${width / 40})" ` +
        `d="M5 30 15 9h4l-5 21zm30 0L25 9h-4l5 21z"/>`;
    } else if (node.tagName === 'SELECT' || node.tagName === 'INPUT') {
      svg += renderText(node.value, x + 12, y + height * 0.62, style);
    } else {
      for (const child of node.childNodes) {
        svg += serializeNode(child);
      }
    }

    return `${svg}</g>`;
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `viewBox="0 0 ${viewportWidth} ${viewportHeight}" width="${viewportWidth}" height="${viewportHeight}">` +
    `<rect width="100%" height="100%" fill="#f8fafc"/>` +
    `${serializeNode(document.querySelector('#root'))}</svg>`
  );
}
