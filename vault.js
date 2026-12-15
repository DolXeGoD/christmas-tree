// CT01 = version + random salt + random nonce + AES-GCM ciphertext and tag.
const utf8 = new TextEncoder();
const MAGIC = utf8.encode('CT01');
export const MAX_SIZE = 32 * 1024 * 1024;

export function validEnvelope(bytes) {
  return bytes.length > 48 && bytes.length <= MAX_SIZE &&
    MAGIC.every((value, i) => bytes[i] === value);
}

async function derive(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Open this tree over HTTPS or on localhost.');
  const material = await crypto.subtle.importKey(
    'raw', utf8.encode(password), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name:'PBKDF2', salt, iterations:750000, hash:'SHA-256' },
    material, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']
  );
}

function cipher(bytes) {
  return {name:'AES-GCM', iv:bytes.subarray(20,32), additionalData:bytes.subarray(0,20)};
}

function cleanAlbum(album) {
  if (!Array.isArray(album?.photos) || album.photos.length > 24) {
    throw new Error('The tree holds up to 24 photos.');
  }
  const photos = album.photos.map(({src, caption='', id}) => {
    if (typeof src !== 'string' || !/^data:image\/(jpeg|webp|png);base64,./.test(src) ||
        typeof caption !== 'string') throw new Error('Check the photo and its caption.');
    if (typeof id !== 'string' || !id || id.length > 80) return {src,caption};
    return {id,src,caption};
  });
  return {photos};
}

async function seal(key,salt,album) {
  const plain=utf8.encode(JSON.stringify(cleanAlbum(album)));
  if (plain.length+48>MAX_SIZE) throw new Error('The album is too large. Try fewer photos.');
  const bytes=new Uint8Array(32+plain.length+16);
  bytes.set(MAGIC);
  bytes.set(salt,4);
  crypto.getRandomValues(bytes.subarray(20,32));
  bytes.set(new Uint8Array(await crypto.subtle.encrypt(cipher(bytes),key,plain)),32);
  return bytes;
}

export async function createVault(password, album) {
  const salt=crypto.getRandomValues(new Uint8Array(16));
  return seal(await derive(password,salt),salt,album);
}

export async function openVault(password, bytes, onUnlock) {
  if(!validEnvelope(bytes)) throw new Error('Couldn’t read this album. Refresh the page.');
  const salt=bytes.slice(4,20);
  const key=await derive(password,salt);
  let plain;
  try{
    plain=await crypto.subtle.decrypt(cipher(bytes),key,bytes.subarray(32));
  }catch{
    throw new Error('Check your password and try again.');
  }
  const album=cleanAlbum(JSON.parse(new TextDecoder().decode(plain)));
  onUnlock?.(value=>seal(key,salt,value));
  return album;
}
