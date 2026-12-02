// Utilidades de navegador para audio y fotos antes de subirlos.

const RATE = 16000;

// PCM float [-1,1] -> WAV 16 bits mono. Puro, para poder probarlo fuera del navegador.
export function pcmAWav(pcm: Float32Array, rate = RATE): ArrayBuffer {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const txt = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  txt(8, "WAVE");
  txt(12, "fmt ");
  v.setUint32(16, 16, true); // tamaño del bloque fmt
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); // bytes por segundo
  v.setUint16(32, 2, true); // bytes por muestra
  v.setUint16(34, 16, true); // bits
  txt(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return v.buffer;
}

// El modelo no acepta webm/ogg: decodificamos, bajamos a 16 kHz mono y lo empacamos como WAV.
export async function aWav(grabacion: Blob): Promise<Blob> {
  const ctx = new AudioContext();
  const audio = await ctx.decodeAudioData(await grabacion.arrayBuffer()).finally(() => ctx.close());
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * RATE)), RATE);
  const src = off.createBufferSource();
  src.buffer = audio;
  src.connect(off.destination); // con 1 canal de salida el navegador mezcla a mono
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  return new Blob([pcmAWav(pcm)], { type: "audio/wav" });
}

// Máx 1280 px por lado, JPEG ~0.8: cabe de sobra en el límite de 4.5 MB de Vercel.
export async function reducirFoto(f: File, max = 1280): Promise<Blob> {
  const img = await createImageBitmap(f);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, mal) =>
    c.toBlob((b) => (b ? ok(b) : mal(new Error("toBlob"))), "image/jpeg", 0.8),
  );
}
