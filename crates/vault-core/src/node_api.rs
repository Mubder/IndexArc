use napi::bindgen_prelude::*;
use napi_derive::napi;

const SALT: &[u8] = b"indexarc-napi-v1";

fn encode_hex(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push(HEX[(byte >> 4) as usize] as char);
        out.push(HEX[(byte & 0xf) as usize] as char);
    }
    out
}

fn decode_hex(text: &str) -> Result<Vec<u8>> {
    if text.len() % 2 != 0 {
        return Err(Error::from_reason("odd hex length"));
    }
    let mut out = Vec::with_capacity(text.len() / 2);
    let bytes = text.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        let hi = hex_value(bytes[i])?;
        let lo = hex_value(bytes[i + 1])?;
        out.push((hi << 4) | lo);
        i += 2;
    }
    Ok(out)
}

fn hex_value(byte: u8) -> Result<u8> {
    match byte {
        b'0'..=b'9' => Ok(byte - b'0'),
        b'a'..=b'f' => Ok(byte - b'a' + 10),
        b'A'..=b'F' => Ok(byte - b'A' + 10),
        _ => Err(Error::from_reason("bad hex")),
    }
}

#[napi]
pub fn version() -> &'static str {
    "0.1.0"
}

#[napi]
pub fn seal_text(password: String, aad: String, text: String) -> String {
    let key = crate::derive_key(&password, SALT);
    encode_hex(&crate::seal(&key, text.as_bytes(), aad.as_bytes()))
}

#[napi]
pub fn open_text(password: String, aad: String, blob: String) -> Result<String> {
    let key = crate::derive_key(&password, SALT);
    let raw = decode_hex(&blob)?;
    let plain = crate::open(&key, &raw, aad.as_bytes()).map_err(|_| Error::from_reason("open failed"))?;
    String::from_utf8(plain).map_err(|err| Error::from_reason(err.to_string()))
}
