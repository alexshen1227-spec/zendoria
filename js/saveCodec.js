// js/saveCodec.js — centralized save serialization with integrity + obfuscation.
//
// HONEST SECURITY NOTE: this is a *single-player browser game*. The obfuscation
// key necessarily ships in the client, so this is NOT cryptographic security —
// a determined user can always read/edit their own save. What this DOES provide:
//   * Integrity: a checksum detects accidental corruption and casual tampering.
//   * Obfuscation: saves are no longer plain-readable JSON in DevTools, which
//     deters trivial "edit my HP to 999" save-scumming.
//   * One envelope used by ALL persistence paths (autosave, checkpoints).
//
// BACKWARD COMPATIBILITY is mandatory: decode() reads BOTH the new envelope and
// legacy plain-JSON saves, so existing players never lose progress. encode()
// always writes the new format, so old saves upgrade on next save.
//
// No engine deps — unit-testable under Node (uses global btoa/atob + TextEncoder,
// both available in modern browsers and Node >= 16).

const MAGIC = 'ZDS1';                       // envelope marker + version
const KEY = 'zendoria-aether-tide-v1';      // obfuscation key (ships in client)

// FNV-1a 32-bit checksum -> 8 hex chars. Fast, deterministic, dependency-free.
function checksum(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

function bytesToBase64(bytes) {
    let bin = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(bin);
}

function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function xorBytes(bytes) {
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] ^= KEY.charCodeAt(i % KEY.length) & 0xff;
    }
    return bytes;
}

/**
 * Encode a save object into the obfuscated, integrity-checked envelope string.
 * @param {object} obj
 * @returns {string}
 */
export function encodeSave(obj) {
    const json = JSON.stringify(obj);
    const sum = checksum(json);
    const bytes = xorBytes(new TextEncoder().encode(json));
    return `${MAGIC}${sum}:${bytesToBase64(bytes)}`;
}

/**
 * Decode a stored save string. Handles the new envelope, legacy plain JSON, and
 * corruption. Returns the parsed object, or null if unreadable. If the envelope
 * checksum fails, the object is returned (best-effort) with a non-enumerable
 * `__integrity: 'failed'` marker so callers may warn.
 * @param {string} str
 * @returns {object|null}
 */
export function decodeSave(str) {
    if (typeof str !== 'string' || !str) return null;

    // New envelope format.
    if (str.startsWith(MAGIC)) {
        try {
            const rest = str.slice(MAGIC.length);
            const sep = rest.indexOf(':');
            if (sep < 0) return null;
            const sum = rest.slice(0, sep);
            const payload = rest.slice(sep + 1);
            const bytes = xorBytes(base64ToBytes(payload));
            const json = new TextDecoder().decode(bytes);
            const obj = JSON.parse(json);
            if (checksum(json) !== sum && obj && typeof obj === 'object') {
                try { Object.defineProperty(obj, '__integrity', { value: 'failed', enumerable: false }); } catch (_) {}
            }
            return obj;
        } catch (_) {
            return null;
        }
    }

    // Legacy plain-JSON save (pre-codec). Read it so existing players don't lose progress.
    try {
        return JSON.parse(str);
    } catch (_) {
        return null;
    }
}

/** True if the string looks like an obfuscated envelope (vs legacy plain JSON). */
export function isEncoded(str) {
    return typeof str === 'string' && str.startsWith(MAGIC);
}

export default { encodeSave, decodeSave, isEncoded };
