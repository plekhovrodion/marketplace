export async function readPhoto(file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type))
    throw new Error("Некорректный формат");
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    image.close();
    throw new Error("Нет доступа к холсту");
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/webp", 0.88);
}
