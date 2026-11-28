//! Built-in translations of the interface, so the app reads in these languages without an
//! API key. Lesson text and anything else missing is translated by Claude when a key is set.
//! Keys are the English text as `static/i18n.js` reads it off the page.

use serde_json::{Map, Value};

const PACKS: &[(&str, &str)] = &[
    ("zh", include_str!("i18n/zh.json")),
    ("tr", include_str!("i18n/tr.json")),
    ("el", include_str!("i18n/el.json")),
    ("es", include_str!("i18n/es.json")),
    ("ar", include_str!("i18n/ar.json")),
    ("ru", include_str!("i18n/ru.json")),
];

pub fn pack(code: &str) -> Map<String, Value> {
    PACKS
        .iter()
        .find(|(c, _)| *c == code)
        .and_then(|(_, t)| serde_json::from_str(t).ok())
        .unwrap_or_default()
}

pub fn codes() -> Vec<&'static str> {
    PACKS.iter().map(|(c, _)| *c).collect()
}
