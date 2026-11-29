#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Codelingo: learn any programming language, a few minutes a day.
//!
//! A small Rust server that holds the curriculum, the spaced-repetition
//! scheduler and your progress, and serves the Gumdrop-styled web UI.

mod course;
mod discord;

use course::{build, Exercise, LangSpec};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::fs;
use std::io::Read;
use std::path::PathBuf;
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use tiny_http::{Header, Method, Request, Response, Server};

const INDEX: &str = include_str!("../static/index.html");
const APP_JS: &str = include_str!("../static/app.js");
const FX_JS: &str = include_str!("../static/fx.js");
const STYLES: &str = include_str!("../static/styles.css");
const TOKENS: &str = include_str!("../static/tokens.css");
const BUNDLE: &str = include_str!("../static/bundle.css");
const BUILTIN: &str = include_str!("languages.json");
const ENGINE_JS: &str = include_str!("../static/engine.js");
const CNC_JS: &str = include_str!("../static/cnc.js");
const MECH_JS: &str = include_str!("../static/mech.js");
const SOFTWARE_JS: &str = include_str!("../static/software.js");
const LEARN_JS: &str = include_str!("../static/learn.js");
const I18N_JS: &str = include_str!("../static/i18n.js");
mod packs;
/// Fields whose engine kit has role tracks (see trackUnits in cnc.js, mech.js and software.js).
const KIT_FIELDS: [&str; 3] = ["cnc", "mech", "software"];
const CATALOG: &str = include_str!("../static/catalog.json");
/// Intro videos and posters, built into the exe. Each video ships as WebM (VP9) and MP4 (H.264),
/// so every platform's webview has one it can play.
macro_rules! vid {
    ($n:literal, $t:literal) => {
        ($n, $t, include_bytes!(concat!("../static/videos/", $n)) as &[u8])
    };
}
static VIDEOS: &[(&str, &str, &[u8])] = &[
    vid!("code-intro.json", "application/json"),
    vid!("mech-intro.webm", "video/webm"),
    vid!("mech-intro.mp4", "video/mp4"),
    vid!("mech-intro.jpg", "image/jpeg"),
    vid!("cnc-intro.webm", "video/webm"),
    vid!("cnc-intro.mp4", "video/mp4"),
    vid!("cnc-intro.jpg", "image/jpeg"),
    vid!("code-python.webm", "video/webm"),
    vid!("code-python.mp4", "video/mp4"),
    vid!("code-python.jpg", "image/jpeg"),
    vid!("code-javascript.webm", "video/webm"),
    vid!("code-javascript.mp4", "video/mp4"),
    vid!("code-javascript.jpg", "image/jpeg"),
    vid!("code-rust.webm", "video/webm"),
    vid!("code-rust.mp4", "video/mp4"),
    vid!("code-rust.jpg", "image/jpeg"),
    vid!("code-java.webm", "video/webm"),
    vid!("code-java.mp4", "video/mp4"),
    vid!("code-java.jpg", "image/jpeg"),
    vid!("code-cpp.webm", "video/webm"),
    vid!("code-cpp.mp4", "video/mp4"),
    vid!("code-cpp.jpg", "image/jpeg"),
    vid!("code-go.webm", "video/webm"),
    vid!("code-go.mp4", "video/mp4"),
    vid!("code-go.jpg", "image/jpeg"),
    vid!("code-csharp.webm", "video/webm"),
    vid!("code-csharp.mp4", "video/mp4"),
    vid!("code-csharp.jpg", "image/jpeg"),
    vid!("code-ruby.webm", "video/webm"),
    vid!("code-ruby.mp4", "video/mp4"),
    vid!("code-ruby.jpg", "image/jpeg"),
    vid!("code-lua.webm", "video/webm"),
    vid!("code-lua.mp4", "video/mp4"),
    vid!("code-lua.jpg", "image/jpeg"),
    vid!("code-swift.webm", "video/webm"),
    vid!("code-swift.mp4", "video/mp4"),
    vid!("code-swift.jpg", "image/jpeg"),
    vid!("code-kotlin.webm", "video/webm"),
    vid!("code-kotlin.mp4", "video/mp4"),
    vid!("code-kotlin.jpg", "image/jpeg"),
];
const THREE_MODULE: &str = include_str!("../static/vendor/three.module.js");
const THREE_CORE: &str = include_str!("../static/vendor/three.core.js");
const THREE_LICENSE: &str = include_str!("../static/vendor/THREE-LICENSE.txt");

// Category ids become file names, so only short lowercase ids are accepted.
fn valid_cat(id: &str) -> bool {
    !id.is_empty() && id.len() <= 32 && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

const MAX_HEARTS: u32 = 5;
// A lesson pays 5 gems, so one lesson buys one hint with a little left over.
const HINT_COST: u32 = 3;
/// The gem shop: a full set of hearts, or a streak freeze that covers one missed day.
const HEARTS_COST: u32 = 10;
const FREEZE_COST: u32 = 20;
const MAX_FREEZES: u32 = 2;

// ---------- progress ----------

#[derive(Serialize, Deserialize, Clone)]
struct Card {
    ease: f64,
    interval: f64, // days
    due: i64,      // unix seconds
    reps: u32,
    lapses: u32,
}

#[derive(Serialize, Deserialize, Clone, Default)]
struct CourseProg {
    done: Vec<usize>,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct Progress {
    onboarded: bool,
    lang: String,
    goal: u32,
    motivation: String,
    experience: String,
    // The role track: a field id from catalog.json, a role name in it, and how well
    // the learner knows that field ("none", "study" or "work").
    field: String,
    role: String,
    field_level: String,
    // Show what you're learning as your Discord status, when Discord is running.
    discord: bool,
    xp: u32,
    xp_today: u32,
    today: String,
    streak: u32,
    last_day: String,
    hearts: u32,
    gems: u32,
    lessons_done: u32,
    // Streak freezes bought in the shop, and the numbers the badges are earned from.
    freezes: u32,
    best_combo: u32,
    perfect_lessons: u32,
    track_lessons: u32,
    courses: HashMap<String, CourseProg>,
    cards: HashMap<String, Card>,
}

impl Default for Progress {
    fn default() -> Self {
        Progress {
            onboarded: false,
            lang: String::new(),
            goal: 20,
            motivation: String::new(),
            experience: String::new(),
            field: String::new(),
            role: String::new(),
            field_level: String::new(),
            discord: true,
            xp: 0,
            xp_today: 0,
            today: String::new(),
            streak: 0,
            last_day: String::new(),
            hearts: MAX_HEARTS,
            gems: 0,
            lessons_done: 0,
            freezes: 0,
            best_combo: 0,
            perfect_lessons: 0,
            track_lessons: 0,
            courses: HashMap::new(),
            cards: HashMap::new(),
        }
    }
}

impl Progress {
    /// Start a new day: daily XP resets, hearts refill, a missed day ends the streak.
    fn roll(&mut self, date: &str) {
        if date.len() != 10 || date == self.today {
            return;
        }
        self.today = date.to_string();
        self.xp_today = 0;
        self.hearts = MAX_HEARTS;
        if !self.last_day.is_empty() && self.last_day != date && self.last_day != yesterday(date) {
            // Freezes cover missed days, one each. If there are enough, the streak carries on
            // as if the learner had practised yesterday.
            let missed = match (day_num(&self.last_day), day_num(date)) {
                (Some(a), Some(b)) if b > a => (b - a - 1) as u32,
                _ => u32::MAX,
            };
            if missed <= self.freezes {
                self.freezes -= missed;
                self.last_day = yesterday(date);
            } else {
                self.streak = 0;
            }
        }
    }

    fn extend_streak(&mut self, date: &str) {
        if self.last_day == date {
            return;
        }
        self.streak = if self.last_day == yesterday(date) { self.streak + 1 } else { 1 };
        self.last_day = date.to_string();
    }

    /// SM-2 style update: right answers stretch the gap, a miss brings it back soon.
    fn grade(&mut self, id: &str, correct: bool) {
        let now = now();
        let c = self.cards.entry(id.to_string()).or_insert(Card {
            ease: 2.5,
            interval: 0.0,
            due: now,
            reps: 0,
            lapses: 0,
        });
        if correct {
            c.reps += 1;
            c.interval = match c.reps {
                1 => 1.0,
                2 => 3.0,
                _ => (c.interval * c.ease).min(180.0),
            };
            c.ease = (c.ease + 0.1).min(3.0);
            c.due = now + (c.interval * 86400.0) as i64;
        } else {
            c.lapses += 1;
            c.reps = 0;
            c.interval = 0.0;
            c.ease = (c.ease - 0.2).max(1.3);
            c.due = now + 600; // ten minutes
        }
    }
}

fn now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

// Howard Hinnant's civil-date algorithms, so we need no date crate.
fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

fn civil_from_days(z: i64) -> (i64, i64, i64) {
    let z = z + 719468;
    let era = if z >= 0 { z } else { z - 146096 } / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + if m <= 2 { 1 } else { 0 }, m, d)
}

fn day_num(date: &str) -> Option<i64> {
    let p: Vec<i64> = date.split('-').filter_map(|x| x.parse().ok()).collect();
    (p.len() == 3).then(|| days_from_civil(p[0], p[1], p[2]))
}

fn yesterday(date: &str) -> String {
    let p: Vec<i64> = date.split('-').filter_map(|x| x.parse().ok()).collect();
    if p.len() != 3 {
        return String::new();
    }
    let (y, m, d) = civil_from_days(days_from_civil(p[0], p[1], p[2]) - 1);
    format!("{:04}-{:02}-{:02}", y, m, d)
}

// ---------- app state ----------

struct App {
    progress: Progress,
    langs: Vec<LangSpec>,
    builtin: usize,
    data: PathBuf,
    presence: discord::Presence,
}

impl App {
    fn load() -> App {
        let data = PathBuf::from(std::env::var("CODELINGO_DATA").unwrap_or_else(|_| "data".into()));
        let _ = fs::create_dir_all(data.join("langs"));
        let mut langs: Vec<LangSpec> = serde_json::from_str(BUILTIN).expect("languages.json is valid");
        let builtin = langs.len();
        if let Ok(dir) = fs::read_dir(data.join("langs")) {
            for e in dir.flatten() {
                if let Ok(txt) = fs::read_to_string(e.path()) {
                    if let Ok(spec) = serde_json::from_str::<LangSpec>(&txt) {
                        if !langs.iter().any(|l| l.id == spec.id) {
                            langs.push(spec);
                        }
                    }
                }
            }
        }
        let progress = fs::read_to_string(data.join("progress.json"))
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok())
            .unwrap_or_default();
        App { progress, langs, builtin, data, presence: discord::Presence::start() }
    }

    fn save(&self) {
        if let Ok(txt) = serde_json::to_string_pretty(&self.progress) {
            let tmp = self.data.join("progress.json.tmp");
            if fs::write(&tmp, txt).is_ok() {
                let _ = fs::rename(&tmp, self.data.join("progress.json"));
            }
        }
    }

    fn spec(&self, id: &str) -> Option<&LangSpec> {
        self.langs.iter().find(|l| l.id == id)
    }

    fn state(&self) -> Value {
        let mut v = serde_json::to_value(&self.progress).unwrap_or(json!({}));
        v["ai"] = json!(api_key().is_some());
        v["ui_packs"] = json!(packs::codes());
        v["discord_ready"] = json!(self.presence.available());
        v["hint_cost"] = json!(HINT_COST);
        v["shop"] = json!({ "hearts": HEARTS_COST, "freeze": FREEZE_COST, "max_freezes": MAX_FREEZES, "max_hearts": MAX_HEARTS });
        if let Some(o) = v.as_object_mut() {
            o.remove("cards");
        }
        v["learned"] = json!(self.progress.cards.len());
        let mut due = self.due_count(&self.progress.lang);
        // Fields with a kit keep role-track cards under track:<field>:<role>.
        if KIT_FIELDS.contains(&self.progress.field.as_str()) && !self.progress.role.is_empty() {
            due += self.due_count(&format!("track:{}:{}", self.progress.field, js_slug(&self.progress.role)));
        }
        v["due"] = json!(due);
        v
    }

    fn due_count(&self, lang: &str) -> usize {
        let t = now();
        let prefix = format!("{}:", lang);
        self.progress.cards.iter().filter(|(k, c)| k.starts_with(&prefix) && c.due <= t).count()
    }

    /// A short interleaved review: due items first, then the shakiest ones.
    fn review(&self, lang: &str) -> Vec<Exercise> {
        let Some(spec) = self.spec(lang) else { return vec![] };
        let mut rng = Rng::new();
        let units = build(spec, &self.langs, (rng.next() * 1e15) as u64 | 1);
        let t = now();
        let pool: Vec<&Exercise> = units.iter().flat_map(|u| u.exercises.iter()).filter(|e| e.kind != "learn").collect();
        let seen: Vec<(&Exercise, &Card)> =
            pool.iter().filter_map(|e| self.progress.cards.get(&e.id).map(|c| (*e, c))).collect();
        // Due cards come first: the most overdue dozen, eight of them at random.
        let mut due: Vec<&(&Exercise, &Card)> = seen.iter().filter(|(_, c)| c.due <= t).collect();
        due.sort_by_key(|(_, c)| c.due);
        due.truncate(12);
        rng.shuffle(&mut due);
        let mut picked: Vec<&Exercise> = due.iter().take(8).map(|(e, _)| *e).collect();
        if picked.len() < 8 {
            // Then a weighted random draw (Efraimidis-Spirakis): shaky cards and ones not
            // seen for a while are likelier, but any learned card can come up, so two
            // sessions in a row don't repeat the same eight.
            let mut rest: Vec<(f64, &Exercise)> = seen
                .iter()
                .filter(|(e, c)| c.due > t && !picked.iter().any(|p| p.id == e.id))
                .map(|(e, c)| {
                    let idle = ((t - (c.due - (c.interval * 86400.0) as i64)) as f64 / 86400.0).clamp(0.0, 7.0);
                    let w = 1.0 + (2.5 - c.ease).max(0.0) * 2.0 + c.lapses as f64 + idle / 7.0;
                    (rng.next().powf(1.0 / w), *e)
                })
                .collect();
            rest.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
            picked.extend(rest.into_iter().take(8 - picked.len()).map(|(_, e)| e));
        }
        if picked.is_empty() {
            // Nothing practised yet (e.g. placed ahead): draw from units marked done.
            let done = self.progress.courses.get(lang).map(|c| c.done.clone()).unwrap_or_default();
            let mut from: Vec<&Exercise> = pool.into_iter().filter(|e| done.contains(&e.unit)).collect();
            rng.shuffle(&mut from);
            picked = from.into_iter().take(8).collect();
        }
        rng.shuffle(&mut picked);
        // Interleave: round-robin across units so neighbouring questions differ.
        let mut by_unit: Vec<Vec<&Exercise>> = vec![Vec::new(); course::UNIT_TITLES.len()];
        for e in picked {
            by_unit[e.unit].push(e);
        }
        let mut out = Vec::new();
        loop {
            let mut any = false;
            for bucket in by_unit.iter_mut() {
                if !bucket.is_empty() {
                    out.push(bucket.remove(0).clone());
                    any = true;
                }
            }
            if !any {
                break;
            }
        }
        out
    }
}

/// The same slug as `slug()` in static/cnc.js and static/mech.js, so track card ids match.
fn js_slug(s: &str) -> String {
    let mut out = String::new();
    for c in s.to_lowercase().chars() {
        if c.is_ascii_alphanumeric() {
            out.push(c);
        } else if !out.ends_with('-') {
            out.push('-');
        }
    }
    out.trim_matches('-').to_string()
}

/// A small xorshift generator seeded from the clock. Practice only needs variety, not
/// cryptographic randomness, and this keeps the crate list as it is.
struct Rng(u64);
impl Rng {
    fn new() -> Self {
        let n = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(1);
        Rng(n | 1)
    }
    fn next(&mut self) -> f64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1u64 << 53) as f64
    }
    fn shuffle<T>(&mut self, v: &mut [T]) {
        for i in (1..v.len()).rev() {
            let j = (self.next() * (i + 1) as f64) as usize;
            v.swap(i, j.min(i));
        }
    }
}

// ---------- Claude: build a course for any language ----------

fn api_key() -> Option<String> {
    std::env::var("ANTHROPIC_API_KEY").ok().filter(|k| !k.trim().is_empty())
}

fn slug(name: &str) -> String {
    let s: String = name
        .to_lowercase()
        .chars()
        .map(|c| match c {
            '+' => 'p',
            '#' => 's',
            c if c.is_ascii_alphanumeric() => c,
            _ => '-',
        })
        .collect();
    s.trim_matches('-').to_string()
}

fn spec_schema() -> Value {
    let mut props = serde_json::Map::new();
    for k in [
        "id", "name", "short", "comment", "print", "decl", "decl_mut", "assign", "if_open", "else_line",
        "block_close", "indent", "for_open", "add_fn", "call", "list_decl", "list_index", "list_len", "int_div", "note",
    ] {
        props.insert(k.into(), json!({ "type": "string" }));
    }
    props.insert("index_base".into(), json!({ "type": "integer", "enum": [0, 1] }));
    let required: Vec<&String> = props.keys().collect();
    json!({ "type": "object", "properties": props, "required": required, "additionalProperties": false })
}

fn generate(name: &str, example: &LangSpec) -> Result<LangSpec, String> {
    let key = api_key().ok_or("Set ANTHROPIC_API_KEY and restart Codelingo to build courses for any language.")?;
    let example_json = serde_json::to_string_pretty(example).unwrap_or_default();
    let prompt = format!(
        "You are filling in a syntax table for a beginner coding course. The course is written once and \
rendered into each language from this table, so every template must be real, idiomatic, runnable {name} code.\n\n\
Placeholders: $ = any expression (print), $N = variable name, $V = value, $C = condition, \
$E = loop end (exclusive, the loop runs i = 0 .. $E-1), $L = last value of i (inclusive), \
$A/$B = function arguments, $I = list position (already adjusted for index_base). \
The loop variable must be called i. add_fn defines a function named add that returns a + b (use \\n for new lines, \
indent its body with the same `indent`). list_decl creates a list named nums from $V (\"4, 7, 9\"). \
block_close is the line that ends a block (empty string if the language uses indentation). \
else_line is the full line between the if block and the else block. int_div is exactly what printing 7 / 2 shows. \
short is a two-character tile label. note is one friendly sentence for a beginner about something distinctive in {name}. \
If {name} has no direct equivalent of a construct, use the closest idiomatic form.\n\n\
Here is the table for {ex}:\n{example_json}\n\nNow write the table for: {name}",
        name = name,
        ex = example.name,
        example_json = example_json
    );
    let body = json!({
        "model": "claude-opus-5-5",
        "max_tokens": 16000,
        "fallbacks": "default",
        "output_config": {
            "effort": "medium",
            "format": { "type": "json_schema", "schema": spec_schema() }
        },
        "messages": [{ "role": "user", "content": prompt }]
    });

    let resp = claude(&key, &body, 240)?;
    if resp["stop_reason"] == "refusal" {
        return Err(format!("Claude declined to build a course for \"{name}\". Try another language."));
    }
    let text = resp["content"]
        .as_array()
        .and_then(|blocks| blocks.iter().find(|b| b["type"] == "text"))
        .and_then(|b| b["text"].as_str())
        .ok_or("The reply had no course in it.")?;
    let mut spec: LangSpec = serde_json::from_str(text).map_err(|e| format!("The course came back malformed: {e}"))?;
    let ok = spec.print.contains('$')
        && spec.decl.contains("$N")
        && spec.decl.contains("$V")
        && spec.if_open.contains("$C")
        && (spec.for_open.contains("$E") || spec.for_open.contains("$L"))
        && spec.call.contains("$A")
        && spec.list_decl.contains("$V")
        && spec.list_index.contains("$I");
    if !ok {
        return Err("The generated course was missing pieces. Please try again.".into());
    }
    spec.name = name.trim().to_string();
    spec.id = format!("x-{}", slug(name));
    if spec.short.chars().count() > 2 {
        spec.short = spec.short.chars().take(2).collect();
    }
    Ok(spec)
}

/// One request to the Messages API through curl. The key goes in a header file, so it never
/// shows up in the process list, and the file is deleted straight after.
fn claude(key: &str, body: &Value, secs: u32) -> Result<Value, String> {
    let tag = format!("codelingo-{}-{}-{}", std::process::id(), now(), rand_tag());
    let dir = std::env::temp_dir();
    let body_path = dir.join(format!("{tag}-body.json"));
    let head_path = dir.join(format!("{tag}-headers.txt"));
    fs::write(&body_path, body.to_string()).map_err(|e| e.to_string())?;
    // Headers go in a file so the key never shows up in the process list.
    fs::write(
        &head_path,
        format!(
            "x-api-key: {key}\nanthropic-version: 2026-10-21\nanthropic-beta: server-side-fallback-2026-07-01\ncontent-type: application/json\n"
        ),
    )
    .map_err(|e| e.to_string())?;
    let out = Command::new("curl")
        .args(["-sS", "--max-time", &secs.to_string(), "https://api.anthropic.com/v1/messages"])
        .arg("-H")
        .arg(format!("@{}", head_path.display()))
        .arg("--data-binary")
        .arg(format!("@{}", body_path.display()))
        .output();
    let _ = fs::remove_file(&head_path);
    let _ = fs::remove_file(&body_path);
    let out = out.map_err(|e| format!("Could not run curl: {e}"))?;
    if !out.status.success() {
        return Err(format!("Network error: {}", String::from_utf8_lossy(&out.stderr).trim()));
    }
    let resp: Value = serde_json::from_slice(&out.stdout).map_err(|_| "Unexpected reply from the Claude API.".to_string())?;
    if let Some(err) = resp.get("error") {
        return Err(format!("Claude API: {}", err["message"].as_str().unwrap_or("request failed")));
    }
    Ok(resp)
}

fn rand_tag() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.subsec_nanos() as u64).unwrap_or(0)
}

// ---------- spoken languages ----------

/// Language codes become file names, so only short codes of letters, digits and dashes pass.
fn valid_ui_lang(code: &str) -> bool {
    !code.is_empty() && code.len() <= 48 && code != "en" && code.chars().all(|c| c.is_alphanumeric() || c == '-')
}

/// The tags and number slots a piece of text carries, sorted, so a translation can be checked
/// to have kept every one: <1>…</1>, <2/> and {0}.
fn marks(s: &str) -> Vec<String> {
    let mut out = Vec::new();
    let b: Vec<char> = s.chars().collect();
    let mut i = 0;
    while i < b.len() {
        let open = b[i];
        if open == '<' || open == '{' {
            let close = if open == '<' { '>' } else { '}' };
            if let Some(j) = b[i + 1..].iter().position(|&c| c == close) {
                let inner: String = b[i + 1..i + 1 + j].iter().collect();
                let core = inner.trim_start_matches('/').trim_end_matches('/');
                if !core.is_empty() && core.len() <= 3 && core.chars().all(|c| c.is_ascii_digit()) {
                    out.push(format!("{open}{inner}{close}"));
                    i += j + 2;
                    continue;
                }
            }
        }
        i += 1;
    }
    out.sort();
    out
}

fn ui_cache_path(data: &std::path::Path, code: &str) -> PathBuf {
    data.join("i18n").join(format!("{code}.json"))
}

fn ui_cache(data: &std::path::Path, code: &str) -> serde_json::Map<String, Value> {
    let mut m = packs::pack(code);
    if let Ok(t) = fs::read_to_string(ui_cache_path(data, code)) {
        if let Ok(Value::Object(saved)) = serde_json::from_str::<Value>(&t) {
            m.extend(saved);
        }
    }
    m
}

fn translate(key: &str, lang: &str, items: &[String]) -> Result<Vec<Option<String>>, String> {
    let list: Vec<Value> = items.iter().enumerate().map(|(i, t)| json!({ "i": i, "text": t })).collect();
    let prompt = format!(
        "Translate the interface and lesson text of Codelingo, a beginner app that teaches coding and engineering, from English into {lang}. Each item is one piece of text from the screen.\n\nRules:\n- Keep every tag exactly: <1>word</1> wraps words you translate in place (move the tag with them), <2/> is a part of the screen such as a code chip or a button that must stay. Keep {{0}}, {{1}} (numbers) and &lt; &gt; &amp; as they are.\n- Never translate code, variable names, file names, keyboard keys, units (N, mm, MPa, rpm), standard and source names (ISO 2768, NIST, Machinery's Handbook), or the names Codelingo, Tab and programming languages.\n- Keep the meaning exact: these are facts people learn from. Don't add, drop or soften anything.\n- Write it the way a friendly app in {lang} would: short, plain, and natural for a beginner.\n- If an item is only code or a name, return it unchanged.\n- Words the code prints or the learner types, such as Hello, Hi, Bye and Good morning, stay in English, because the code is in English.\n- Return one translation for every item, with the same i.\n\n{}",
        serde_json::to_string(&list).unwrap_or_default(),
        lang = lang
    );
    let schema = json!({
        "type": "object",
        "properties": { "items": { "type": "array", "items": {
            "type": "object",
            "properties": { "i": { "type": "integer" }, "t": { "type": "string" } },
            "required": ["i", "t"], "additionalProperties": false } } },
        "required": ["items"], "additionalProperties": false
    });
    let body = json!({
        "model": "claude-opus-5-5",
        "max_tokens": 16000,
        "fallbacks": "default",
        "output_config": { "effort": "low", "format": { "type": "json_schema", "schema": schema } },
        "messages": [{ "role": "user", "content": prompt }]
    });
    let resp = claude(key, &body, 180)?;
    if resp["stop_reason"] == "refusal" {
        return Err(format!("Claude declined to translate into {lang}."));
    }
    let text = resp["content"]
        .as_array()
        .and_then(|blocks| blocks.iter().find(|b| b["type"] == "text"))
        .and_then(|b| b["text"].as_str())
        .ok_or("The reply had no translation in it.")?;
    let v: Value = serde_json::from_str(text).map_err(|_| "The translation came back malformed.".to_string())?;
    let mut out = vec![None; items.len()];
    for it in v["items"].as_array().cloned().unwrap_or_default() {
        let (Some(i), Some(t)) = (it["i"].as_u64(), it["t"].as_str()) else { continue };
        let i = i as usize;
        // A translation that lost a tag or a number slot would drop a button or a value, so it's refused.
        if i < items.len() && !t.trim().is_empty() && marks(t) == marks(&items[i]) {
            out[i] = Some(t.to_string());
        }
    }
    Ok(out)
}

// ---------- http ----------

fn query(url: &str) -> HashMap<String, String> {
    let mut m = HashMap::new();
    if let Some((_, q)) = url.split_once('?') {
        for pair in q.split('&') {
            let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
            m.insert(decode(k), decode(v));
        }
    }
    m
}

fn decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        match b[i] {
            b'+' => out.push(b' '),
            b'%' if i + 2 < b.len() => {
                if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                    out.push(v);
                    i += 2;
                } else {
                    out.push(b'%');
                }
            }
            c => out.push(c),
        }
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn reply(req: Request, status: u16, ctype: &str, body: String) {
    let h = Header::from_bytes("Content-Type", ctype).unwrap();
    let nc = Header::from_bytes("Cache-Control", "no-store").unwrap();
    let _ = req.respond(Response::from_string(body).with_status_code(status).with_header(h).with_header(nc));
}

// Binary files. Honours a single "Range: bytes=a-b" so the video player can seek.
fn reply_bytes(req: Request, ctype: &str, data: &'static [u8]) {
    let range = req.headers().iter().find(|h| h.field.equiv("Range")).map(|h| h.value.as_str().to_string());
    let ct = Header::from_bytes("Content-Type", ctype).unwrap();
    let ar = Header::from_bytes("Accept-Ranges", "bytes").unwrap();
    let len = data.len();
    if let Some((a, b)) = range.as_deref().and_then(|r| r.strip_prefix("bytes=")).and_then(|r| r.split(',').next()).and_then(|r| r.split_once('-')) {
        let (start, end) = match (a.trim().parse::<usize>().ok(), b.trim().parse::<usize>().ok()) {
            (Some(s), Some(e)) => (s, e.min(len.saturating_sub(1))),
            (Some(s), None) => (s, len.saturating_sub(1)),
            (None, Some(n)) => (len.saturating_sub(n), len.saturating_sub(1)),
            _ => (1, 0),
        };
        if start <= end && end < len {
            let cr = Header::from_bytes("Content-Range", format!("bytes {start}-{end}/{len}")).unwrap();
            let _ = req.respond(Response::from_data(&data[start..=end]).with_status_code(206).with_header(ct).with_header(ar).with_header(cr));
        } else {
            let cr = Header::from_bytes("Content-Range", format!("bytes */{len}")).unwrap();
            let _ = req.respond(Response::from_data(Vec::new()).with_status_code(416).with_header(cr));
        }
        return;
    }
    let _ = req.respond(Response::from_data(data).with_header(ct).with_header(ar));
}

fn json_reply(req: Request, v: Value) {
    reply(req, 200, "application/json", v.to_string());
}

fn err_reply(req: Request, status: u16, msg: &str) {
    reply(req, status, "application/json", json!({ "error": msg }).to_string());
}

fn handle(mut req: Request, app: Arc<Mutex<App>>) {
    let url = req.url().to_string();
    let path = url.split('?').next().unwrap_or("/").to_string();
    let q = query(&url);
    let method = req.method().clone();
    // Imported machine models live apart from the scene: triangle positions as
    // little-endian f32 in data/models/<id>.f32, so a big STL can't push a scene past 4 MB.
    if let Some(rest) = path.strip_prefix("/api/models") {
        let dir = app.lock().unwrap().data.join("models");
        let id = rest.trim_start_matches('/');
        if method == Method::Post && id.is_empty() {
            let mut bytes = Vec::new();
            let _ = req.as_reader().take(64 << 20).read_to_end(&mut bytes);
            if bytes.is_empty() || bytes.len() % 36 != 0 {
                return err_reply(req, 400, "Send whole triangles: 9 floats each");
            }
            // FNV-1a of the bytes, so the same model imported twice is stored once.
            let mut h: u64 = 0xcbf29ce484222325;
            for b in &bytes { h = (h ^ *b as u64).wrapping_mul(0x100000001b3); }
            let id = format!("{h:016x}");
            let _ = fs::create_dir_all(&dir);
            return if fs::write(dir.join(format!("{id}.f32")), &bytes).is_ok() {
                json_reply(req, json!({ "id": id }))
            } else {
                err_reply(req, 500, "Couldn't save the model")
            };
        }
        if method == Method::Get && id.len() == 16 && id.chars().all(|c| c.is_ascii_hexdigit()) {
            return match fs::read(dir.join(format!("{id}.f32"))) {
                Ok(b) => {
                    let h = Header::from_bytes("Content-Type", "application/octet-stream").unwrap();
                    let _ = req.respond(Response::from_data(b).with_header(h));
                }
                Err(_) => err_reply(req, 404, "No such model"),
            };
        }
        return err_reply(req, 400, "Bad model request");
    }
    // The workshop: files people add (CNC programs, models, scenes, machines), kept on
    // this computer in data/workshop as <id>.bin with an <id>.json card beside it.
    if let Some(rest) = path.strip_prefix("/api/workshop") {
        let dir = app.lock().unwrap().data.join("workshop");
        let rest = rest.trim_start_matches('/');
        let (id, act) = rest.split_once('/').unwrap_or((rest, ""));
        let good_id = id.len() == 16 && id.chars().all(|c| c.is_ascii_hexdigit());
        if method == Method::Get && id.is_empty() {
            let mut items: Vec<Value> = fs::read_dir(&dir).into_iter().flatten().flatten()
                .filter(|e| e.path().extension().map_or(false, |x| x == "json"))
                .filter_map(|e| fs::read_to_string(e.path()).ok())
                .filter_map(|s| serde_json::from_str(&s).ok()).collect();
            items.sort_by(|a, b| b["added"].as_u64().cmp(&a["added"].as_u64()));
            return json_reply(req, json!({ "items": items }));
        }
        if method == Method::Post && id.is_empty() {
            let kind = q.get("kind").cloned().unwrap_or_default();
            let ext = q.get("ext").cloned().unwrap_or_default().to_lowercase();
            let ok = match kind.as_str() {
                "program" => ["nc", "tap", "gcode", "ngc", "txt"].contains(&ext.as_str()),
                "model" => ext == "stl" || ext == "obj",
                "scene" | "machine" => ext == "json",
                _ => false,
            };
            if !ok { return err_reply(req, 400, "That kind of file can't go in the workshop"); }
            let mut bytes = Vec::new();
            let _ = req.as_reader().take((64 << 20) + 1).read_to_end(&mut bytes);
            if bytes.is_empty() { return err_reply(req, 400, "The file is empty"); }
            if bytes.len() > 64 << 20 { return err_reply(req, 400, "The file is over 64 MB"); }
            let mut h: u64 = 0xcbf29ce484222325;
            for b in kind.as_bytes().iter().chain(&bytes) { h = (h ^ *b as u64).wrapping_mul(0x100000001b3); }
            let id = format!("{h:016x}");
            let clip = |k: &str, n: usize| q.get(k).map(|s| s.chars().filter(|c| !c.is_control()).take(n).collect::<String>()).unwrap_or_default();
            let field = clip("field", 40);
            let name = clip("name", 80);
            let name = if name.trim().is_empty() { "Untitled".to_string() } else { name };
            let card = json!({
                "id": id, "kind": kind, "ext": ext, "size": bytes.len(),
                "name": name,
                "note": clip("note", 400), "field": field,
                "added": SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0),
            });
            let _ = fs::create_dir_all(&dir);
            return if fs::write(dir.join(format!("{id}.bin")), &bytes).is_ok()
                && fs::write(dir.join(format!("{id}.json")), card.to_string()).is_ok() {
                json_reply(req, card)
            } else {
                err_reply(req, 500, "Couldn't save the file")
            };
        }
        if method == Method::Get && good_id && act.is_empty() {
            return match fs::read(dir.join(format!("{id}.bin"))) {
                Ok(b) => {
                    let h = Header::from_bytes("Content-Type", "application/octet-stream").unwrap();
                    let _ = req.respond(Response::from_data(b).with_header(h));
                }
                Err(_) => err_reply(req, 404, "No such file in the workshop"),
            };
        }
        if method == Method::Post && good_id && act == "delete" {
            let _ = fs::remove_file(dir.join(format!("{id}.bin")));
            let _ = fs::remove_file(dir.join(format!("{id}.json")));
            return json_reply(req, json!({ "ok": true }));
        }
        return err_reply(req, 400, "Bad workshop request");
    }
    let mut body = String::new();
    if method == Method::Post {
        // Engine scenes can be larger than progress posts; 4 MB covers a busy scene.
        let _ = req.as_reader().take(4 << 20).read_to_string(&mut body);
    }
    let input: Value = serde_json::from_str(&body).unwrap_or(json!({}));
    let date = q.get("date").cloned().or_else(|| input["date"].as_str().map(String::from)).unwrap_or_default();

    match (method, path.as_str()) {
        (Method::Get, "/") | (Method::Get, "/index.html") => reply(req, 200, "text/html; charset=utf-8", INDEX.into()),
        (Method::Get, "/app.js") => reply(req, 200, "text/javascript; charset=utf-8", APP_JS.into()),
        (Method::Get, "/fx.js") => reply(req, 200, "text/javascript; charset=utf-8", FX_JS.into()),
        (Method::Get, "/styles.css") => reply(req, 200, "text/css; charset=utf-8", STYLES.into()),
        (Method::Get, "/tokens.css") => reply(req, 200, "text/css; charset=utf-8", TOKENS.into()),
        (Method::Get, "/bundle.css") => reply(req, 200, "text/css; charset=utf-8", BUNDLE.into()),
        (Method::Get, "/engine.js") => reply(req, 200, "text/javascript; charset=utf-8", ENGINE_JS.into()),
        (Method::Get, "/cnc.js") => reply(req, 200, "text/javascript; charset=utf-8", CNC_JS.into()),
        (Method::Get, "/mech.js") => reply(req, 200, "text/javascript; charset=utf-8", MECH_JS.into()),
        (Method::Get, "/software.js") => reply(req, 200, "text/javascript; charset=utf-8", SOFTWARE_JS.into()),
        (Method::Get, "/learn.js") => reply(req, 200, "text/javascript; charset=utf-8", LEARN_JS.into()),
        (Method::Get, "/i18n.js") => reply(req, 200, "text/javascript; charset=utf-8", I18N_JS.into()),
        (Method::Get, p) if p.starts_with("/videos/") => match VIDEOS.iter().find(|v| p[8..] == *v.0) {
            Some(&(_, ctype, data)) => reply_bytes(req, ctype, data),
            None => err_reply(req, 404, "Not found"),
        },
        (Method::Get, "/catalog.json") => reply(req, 200, "application/json", CATALOG.into()),
        (Method::Get, "/vendor/three.module.js") => reply(req, 200, "text/javascript; charset=utf-8", THREE_MODULE.into()),
        (Method::Get, "/vendor/three.core.js") => reply(req, 200, "text/javascript; charset=utf-8", THREE_CORE.into()),
        (Method::Get, "/vendor/THREE-LICENSE.txt") => reply(req, 200, "text/plain; charset=utf-8", THREE_LICENSE.into()),

        // One saved scene per category, in data/engine/<cat>.json.
        (Method::Get, "/api/engine") => {
            let cat = q.get("cat").cloned().unwrap_or_default();
            if !valid_cat(&cat) {
                return err_reply(req, 400, "Unknown category");
            }
            let dir = app.lock().unwrap().data.join("engine");
            let v = fs::read_to_string(dir.join(format!("{cat}.json")))
                .ok()
                .and_then(|t| serde_json::from_str::<Value>(&t).ok())
                .unwrap_or(json!({}));
            json_reply(req, v);
        }
        (Method::Post, "/api/engine") => {
            let cat = input["cat"].as_str().unwrap_or_default().to_string();
            if !valid_cat(&cat) || !input["project"].is_object() {
                return err_reply(req, 400, "Send a category and a project");
            }
            let dir = app.lock().unwrap().data.join("engine");
            let _ = fs::create_dir_all(&dir);
            let tmp = dir.join(format!("{cat}.json.tmp"));
            let ok = fs::write(&tmp, input["project"].to_string()).is_ok() && fs::rename(&tmp, dir.join(format!("{cat}.json"))).is_ok();
            if ok { json_reply(req, json!({ "ok": true })) } else { err_reply(req, 500, "Couldn't save the scene") }
        }

        (Method::Get, "/api/state") => {
            let mut a = app.lock().unwrap();
            a.progress.roll(&date);
            let v = a.state();
            json_reply(req, v);
        }
        (Method::Get, "/api/languages") => {
            let a = app.lock().unwrap();
            let list: Vec<Value> = a
                .langs
                .iter()
                .enumerate()
                .map(|(i, l)| json!({ "id": l.id, "name": l.name, "short": l.short, "builtin": i < a.builtin }))
                .collect();
            json_reply(req, json!(list));
        }
        (Method::Get, "/api/course") => {
            let a = app.lock().unwrap();
            let id = q.get("lang").cloned().unwrap_or_default();
            match a.spec(&id) {
                Some(spec) => {
                    // ?v= picks the values for this playthrough; 0 or none is the original lesson.
                    let seed = q.get("v").and_then(|v| v.parse::<u64>().ok()).unwrap_or(0);
                    let units = build(spec, &a.langs, seed);
                    let done = a.progress.courses.get(&id).map(|c| c.done.clone()).unwrap_or_default();
                    json_reply(req, json!({ "lang": spec, "units": units, "done": done }));
                }
                None => err_reply(req, 404, "Unknown language"),
            }
        }
        (Method::Post, "/api/presence") => {
            let a = app.lock().unwrap();
            if a.progress.discord {
                let line = |k: &str| input[k].as_str().unwrap_or("").to_string();
                a.presence.set(Some((line("details"), line("state"))));
            }
            json_reply(req, json!({ "ok": true }));
        }
        (Method::Post, "/api/profile") => {
            let mut a = app.lock().unwrap();
            let p = &mut a.progress;
            if let Some(v) = input["lang"].as_str() {
                p.lang = v.to_string();
                p.courses.entry(v.to_string()).or_default();
            }
            if let Some(v) = input["goal"].as_u64() {
                p.goal = v.clamp(5, 200) as u32;
            }
            if let Some(v) = input["motivation"].as_str() {
                p.motivation = v.to_string();
            }
            if let Some(v) = input["experience"].as_str() {
                p.experience = v.to_string();
            }
            for (k, slot) in [("field", &mut p.field), ("role", &mut p.role), ("field_level", &mut p.field_level)] {
                if let Some(v) = input[k].as_str() {
                    *slot = v.chars().take(120).collect();
                }
            }
            if let Some(v) = input["onboarded"].as_bool() {
                p.onboarded = v;
            }
            if let Some(v) = input["discord"].as_bool() {
                p.discord = v;
            }
            if let Some(n) = input["start_unit"].as_u64() {
                let lang = p.lang.clone();
                let c = p.courses.entry(lang).or_default();
                for u in 0..(n as usize).min(course::UNIT_TITLES.len()) {
                    if !c.done.contains(&u) {
                        c.done.push(u);
                    }
                }
            }
            if input["discord"] == json!(false) {
                a.presence.set(None);
            }
            a.save();
            let v = a.state();
            json_reply(req, v);
        }
        (Method::Post, "/api/answer") => {
            let mut a = app.lock().unwrap();
            a.progress.roll(&date);
            let id = input["id"].as_str().unwrap_or("").to_string();
            let correct = input["correct"].as_bool().unwrap_or(false);
            let review = input["review"].as_bool().unwrap_or(false);
            if !id.is_empty() {
                a.progress.grade(&id, correct);
            }
            let p = &mut a.progress;
            if !correct && !review {
                p.hearts = p.hearts.saturating_sub(1);
            }
            if correct && review && p.hearts < MAX_HEARTS {
                p.hearts += 1; // practice earns hearts back
            }
            let hearts = p.hearts;
            a.save();
            json_reply(req, json!({ "hearts": hearts }));
        }
        (Method::Post, "/api/hint") => {
            let mut a = app.lock().unwrap();
            a.progress.roll(&date);
            if a.progress.gems < HINT_COST {
                return err_reply(req, 400, &format!("A hint costs {HINT_COST} gems. Finish a lesson to earn 5."));
            }
            a.progress.gems -= HINT_COST;
            let gems = a.progress.gems;
            a.save();
            json_reply(req, json!({ "gems": gems }));
        }
        (Method::Post, "/api/complete") => {
            let mut a = app.lock().unwrap();
            a.progress.roll(&date);
            let lang = input["lang"].as_str().unwrap_or("").to_string();
            let xp = input["xp"].as_u64().unwrap_or(0).min(100) as u32;
            let p = &mut a.progress;
            if let Some(u) = input["unit"].as_u64() {
                let c = p.courses.entry(lang).or_default();
                if !c.done.contains(&(u as usize)) {
                    c.done.push(u as usize);
                }
            }
            p.xp += xp;
            p.xp_today += xp;
            p.gems += 5;
            p.lessons_done += 1;
            if input["perfect"].as_bool().unwrap_or(false) {
                p.perfect_lessons += 1;
            }
            if input["track"].as_bool().unwrap_or(false) {
                p.track_lessons += 1;
            }
            let combo = input["combo"].as_u64().unwrap_or(0).min(500) as u32;
            p.best_combo = p.best_combo.max(combo);
            p.extend_streak(&date);
            a.save();
            let v = a.state();
            json_reply(req, v);
        }
        (Method::Post, "/api/buy") => {
            let mut a = app.lock().unwrap();
            a.progress.roll(&date);
            let p = &mut a.progress;
            let (cost, msg) = match input["item"].as_str().unwrap_or("") {
                "hearts" if p.hearts >= MAX_HEARTS => (0, Some("Your hearts are already full.")),
                "hearts" => (HEARTS_COST, None),
                "freeze" if p.freezes >= MAX_FREEZES => (0, Some("You already hold the most freezes you can.")),
                "freeze" => (FREEZE_COST, None),
                _ => (0, Some("There's no such item.")),
            };
            if let Some(m) = msg {
                return err_reply(req, 400, m);
            }
            if p.gems < cost {
                return err_reply(req, 400, &format!("That costs {cost} gems. You have {}.", p.gems));
            }
            p.gems -= cost;
            if input["item"] == json!("hearts") {
                p.hearts = MAX_HEARTS;
            } else {
                p.freezes += 1;
            }
            a.save();
            let v = a.state();
            json_reply(req, v);
        }
        (Method::Get, "/api/review") => {
            let a = app.lock().unwrap();
            let lang = q.get("lang").cloned().unwrap_or_else(|| a.progress.lang.clone());
            json_reply(req, json!(a.review(&lang)));
        }
        (Method::Get, "/api/cards") => {
            // SRS state for cards the client builds itself (role track cards).
            let a = app.lock().unwrap();
            let prefix = q.get("prefix").cloned().unwrap_or_default();
            if prefix.len() < 3 {
                return err_reply(req, 400, "Give a card id prefix.");
            }
            let m: serde_json::Map<String, Value> = a
                .progress
                .cards
                .iter()
                .filter(|(k, _)| k.starts_with(&prefix))
                .map(|(k, c)| (k.clone(), json!({ "due": c.due, "ease": c.ease, "interval": c.interval, "lapses": c.lapses })))
                .collect();
            json_reply(req, Value::Object(m))
        }
        (Method::Post, "/api/generate") => {
            let name = input["name"].as_str().unwrap_or("").trim().to_string();
            if name.is_empty() || name.len() > 40 {
                return err_reply(req, 400, "Type a language name (up to 40 characters).");
            }
            let (existing, example) = {
                let a = app.lock().unwrap();
                let lower = name.to_lowercase();
                let hit = a
                    .langs
                    .iter()
                    .find(|l| l.name.to_lowercase() == lower || l.id == format!("x-{}", slug(&name)) || l.id == lower)
                    .map(|l| l.id.clone());
                (hit, a.langs[0].clone())
            };
            if let Some(id) = existing {
                return json_reply(req, json!({ "id": id }));
            }
            // The lock is released while Claude writes the course.
            match generate(&name, &example) {
                Ok(spec) => {
                    let mut a = app.lock().unwrap();
                    let path = a.data.join("langs").join(format!("{}.json", spec.id));
                    let _ = fs::write(&path, serde_json::to_string_pretty(&spec).unwrap_or_default());
                    let id = spec.id.clone();
                    if !a.langs.iter().any(|l| l.id == id) {
                        a.langs.push(spec);
                    }
                    json_reply(req, json!({ "id": id }));
                }
                Err(e) => err_reply(req, 502, &e),
            }
        }
        (Method::Get, "/api/i18n") => {
            let code = q.get("lang").cloned().unwrap_or_default();
            if !valid_ui_lang(&code) {
                return json_reply(req, json!({ "items": {}, "key": api_key().is_some() }));
            }
            let data = app.lock().unwrap().data.clone();
            json_reply(req, json!({ "items": ui_cache(&data, &code), "key": api_key().is_some() }));
        }
        (Method::Post, "/api/translate") => {
            let code = input["lang"].as_str().unwrap_or("").to_string();
            let name: String = input["name"].as_str().unwrap_or("").chars().take(40).collect();
            if !valid_ui_lang(&code) || name.trim().is_empty() {
                return err_reply(req, 400, "Pick a language first.");
            }
            let items: Vec<String> = input["items"]
                .as_array()
                .map(|a| a.iter().filter_map(|x| x.as_str()).filter(|x| x.len() <= 4000).take(80).map(String::from).collect())
                .unwrap_or_default();
            let data = app.lock().unwrap().data.clone();
            let mut cache = ui_cache(&data, &code);
            let mut found = serde_json::Map::new();
            let mut missing = Vec::new();
            for it in items {
                match cache.get(&it) {
                    Some(t) => { found.insert(it, t.clone()); }
                    None => missing.push(it),
                }
            }
            let mut error = String::new();
            if !missing.is_empty() {
                match api_key() {
                    None if packs::pack(&code).is_empty() => error = format!("{name} isn't built in, so Claude has to translate it. Set ANTHROPIC_API_KEY and restart Codelingo. Until then the app stays in English."),
                    None => error = "Only the built-in words are translated. Set ANTHROPIC_API_KEY and restart Codelingo to translate everything.".into(),
                    // The lock is free while Claude translates.
                    Some(key) => match translate(&key, &name, &missing) {
                        Ok(got) => {
                            let _a = app.lock().unwrap();
                            let mut saved: serde_json::Map<String, Value> = fs::read_to_string(ui_cache_path(&data, &code))
                                .ok()
                                .and_then(|t| serde_json::from_str(&t).ok())
                                .unwrap_or_default();
                            for (src, t) in missing.iter().zip(got) {
                                if let Some(t) = t {
                                    saved.insert(src.clone(), json!(t));
                                    found.insert(src.clone(), json!(t));
                                    cache.insert(src.clone(), json!(t));
                                }
                            }
                            let _ = fs::create_dir_all(data.join("i18n"));
                            let _ = fs::write(ui_cache_path(&data, &code), serde_json::to_string_pretty(&saved).unwrap_or_default());
                        }
                        Err(e) => error = e,
                    },
                }
            }
            json_reply(req, json!({ "items": found, "error": error }));
        }
        (Method::Post, "/api/reset") => {
            let mut a = app.lock().unwrap();
            a.progress = Progress::default();
            a.progress.roll(&date);
            a.save();
            let v = a.state();
            json_reply(req, v);
        }
        _ => err_reply(req, 404, "Not found"),
    }
}

/// Serves the app on 127.0.0.1. Tries `want` first, then any free port.
fn start_server(want: u16) -> (Arc<Server>, u16) {
    let server = Server::http(("127.0.0.1", want))
        .or_else(|_| Server::http(("127.0.0.1", 0)))
        .expect("could not open a local port");
    let port = server.server_addr().to_ip().map(|a| a.port()).unwrap_or(want);
    let server = Arc::new(server);
    let app = Arc::new(Mutex::new(App::load()));
    let s = server.clone();
    std::thread::spawn(move || {
        for req in s.incoming_requests() {
            let app = app.clone();
            std::thread::spawn(move || handle(req, app));
        }
    });
    (server, port)
}

fn main() {
    // Run next to the exe, so a double-click finds its data folder.
    if std::env::var("CODELINGO_DATA").is_err() {
        if let Some(dir) = std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.to_path_buf())) {
            let _ = std::env::set_current_dir(dir);
        }
    }
    let want = std::env::var("PORT").ok().and_then(|p| p.parse::<u16>().ok()).unwrap_or(8137);
    let server_only = std::env::args().any(|a| a == "--server");
    let (_server, port) = start_server(want);
    if server_only {
        let ai = if api_key().is_some() { "on" } else { "off (set ANTHROPIC_API_KEY to build any language)" };
        println!("Codelingo is running at http://localhost:{port}  ·  any-language courses: {ai}");
        loop { std::thread::park(); }
    }
    window::run(&format!("http://127.0.0.1:{port}/"));
}

mod window {
    use tao::dpi::LogicalSize;
    use tao::event::{Event, WindowEvent};
    use tao::event_loop::{ControlFlow, EventLoopBuilder};
    use tao::window::{Fullscreen, WindowBuilder};
    use wry::WebViewBuilder;

    pub fn run(url: &str) {
        // The page asks for full screen with window.ipc.postMessage("fullscreen:on" | "fullscreen:off").
        let event_loop = EventLoopBuilder::<bool>::with_user_event().build();
        let proxy = event_loop.create_proxy();
        #[allow(unused_mut)]
        let mut builder = WindowBuilder::new()
            .with_title("Codelingo")
            .with_inner_size(LogicalSize::new(1180.0, 820.0))
            .with_min_inner_size(LogicalSize::new(380.0, 560.0));
        // The icon is resource 1 in the exe (assets/codelingo.rc, linked by build.rs).
        #[cfg(windows)]
        {
            use tao::platform::windows::{IconExtWindows, WindowBuilderExtWindows};
            use tao::window::Icon;
            if let Ok(icon) = Icon::from_resource(1, None) {
                builder = builder.with_window_icon(Some(icon));
            }
            if let Ok(icon) = Icon::from_resource(1, None) {
                builder = builder.with_taskbar_icon(Some(icon));
            }
        }
        let window = builder
            .build(&event_loop)
            .expect("could not open the window");
        let view = WebViewBuilder::new()
            .with_url(url)
            .with_devtools(cfg!(debug_assertions))
            .with_ipc_handler(move |req| {
                let on = match req.body().as_str() { "fullscreen:on" => true, "fullscreen:off" => false, _ => return };
                let _ = proxy.send_event(on);
            })
            .build(&window)
            .expect("could not start WebView2. Install the Microsoft Edge WebView2 Runtime.");
        event_loop.run(move |event, _, flow| {
            *flow = ControlFlow::Wait;
            match event {
                Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => *flow = ControlFlow::Exit,
                Event::UserEvent(on) => {
                    window.set_fullscreen(if on { Some(Fullscreen::Borderless(None)) } else { None });
                    let _ = view.evaluate_script(&format!("window.__clFull && window.__clFull({on})"));
                }
                _ => {}
            }
        });
    }
}
